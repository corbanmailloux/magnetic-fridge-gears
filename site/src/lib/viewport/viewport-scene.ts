import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import type { ViewportTab } from '../url-state';
import {
  currentThemeName,
  viewportThemeForName,
  watchTheme,
  type ThemeName,
  type ViewportTheme,
} from '../theme';
import {
  applyPrintPlateBedTheme,
  computePlateBedLayout,
  createPrintPlateBed,
  type PlateBedLayout,
} from './plate-bed';
import {
  applyPartHighlight,
  createModelGroup,
  disposeObject3D,
  frameBounds,
  pickPart,
  pointerToNdc,
  viewDirectionForTab,
  type PickedPart,
} from './scene-model';
import type { ThreeMfModel } from './three-mf';

const DRAG_CLICK_TOLERANCE_PX = 5;

export interface ViewportPartHighlight {
  objectId: string;
  name: string;
}

export interface ViewportSceneOptions {
  initialTab?: ViewportTab;
  onPartHighlightChange?: (part: ViewportPartHighlight | null) => void;
}

export class ViewportScene {
  private readonly container: HTMLElement;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly camera: THREE.PerspectiveCamera;
  private readonly controls: OrbitControls;
  private readonly resizeObserver: ResizeObserver;
  private readonly ground: THREE.Mesh<THREE.PlaneGeometry, THREE.ShadowMaterial>;
  private readonly keyLight: THREE.DirectionalLight;
  private readonly fillLight: THREE.DirectionalLight;
  private readonly bounceLight: THREE.DirectionalLight;
  private readonly hemisphereLight: THREE.HemisphereLight;
  private readonly raycaster = new THREE.Raycaster();
  private readonly pointer = new THREE.Vector2();
  private readonly onPartHighlightChange: (part: ViewportPartHighlight | null) => void;
  private readonly unwatchTheme: () => void;

  private theme: ViewportTheme;
  private tab: ViewportTab;
  private modelGroup: THREE.Group | null = null;
  private bedGroup: THREE.Group | null = null;
  private modelBounds: THREE.Box3 | null = null;
  private hasFramed = false;
  private animationFrame = 0;
  private disposed = false;
  private hoveredPart: PickedPart | null = null;
  private selectedPart: PickedPart | null = null;
  private notifiedPartId: string | null = null;
  private pointerDownPosition: { x: number; y: number } | null = null;

  constructor(container: HTMLElement, options: ViewportSceneOptions = {}) {
    this.container = container;
    this.tab = options.initialTab ?? 'assembly';
    this.onPartHighlightChange = options.onPartHighlightChange ?? (() => {});
    const size = this.containerSize();

    this.theme = viewportThemeForName(currentThemeName());
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.setSize(size.width, size.height, false);
    container.append(this.renderer.domElement);

    this.scene.background = new THREE.Color(this.theme.background);

    this.camera = new THREE.PerspectiveCamera(38, size.width / size.height, 0.1, 10_000);
    this.camera.position.set(0, 80, 140);

    this.hemisphereLight = new THREE.HemisphereLight(
      this.theme.hemisphereSky,
      this.theme.hemisphereGround,
      this.theme.hemisphereIntensity,
    );
    this.scene.add(this.hemisphereLight);

    this.keyLight = new THREE.DirectionalLight(this.theme.keyColor, this.theme.keyIntensity);
    this.keyLight.castShadow = true;
    this.keyLight.shadow.mapSize.set(2048, 2048);
    this.keyLight.shadow.bias = -0.0004;
    this.keyLight.shadow.normalBias = 0.03;
    this.keyLight.shadow.radius = 4;
    this.scene.add(this.keyLight, this.keyLight.target);

    this.fillLight = new THREE.DirectionalLight(this.theme.fillColor, this.theme.fillIntensity);
    this.scene.add(this.fillLight, this.fillLight.target);

    // Soft shadowless bounce from below keeps the underside readable without
    // changing the top-down key/fill shadowing.
    this.bounceLight = new THREE.DirectionalLight(this.theme.bounceColor, this.theme.bounceIntensity);
    this.scene.add(this.bounceLight, this.bounceLight.target);

    this.ground = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.ShadowMaterial({ opacity: this.theme.groundShadowOpacity }),
    );
    this.ground.rotation.x = -Math.PI / 2;
    this.ground.receiveShadow = true;
    this.ground.visible = this.tab !== 'print-plate';
    this.scene.add(this.ground);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.enablePan = false;
    this.controls.minPolarAngle = 0.08;
    // Allow orbiting all the way under the model so the underside is visible.
    this.controls.maxPolarAngle = Math.PI;
    this.controls.target.set(0, 0, 0);
    this.controls.update();

    const canvas = this.renderer.domElement;
    canvas.addEventListener('pointermove', this.handlePointerMove);
    canvas.addEventListener('pointerleave', this.handlePointerLeave);
    canvas.addEventListener('pointerdown', this.handlePointerDown);
    canvas.addEventListener('click', this.handleClick);

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(container);
    this.applyTheme();
    this.unwatchTheme = watchTheme((name) => this.setTheme(name));
    this.animationFrame = requestAnimationFrame(this.tick);
  }

  /** Switch viewport colors to the named theme and redraw immediately. */
  setTheme(name: ThemeName): void {
    if (this.disposed) {
      return;
    }
    this.theme = viewportThemeForName(name);
    this.applyTheme();
  }

  setTab(tab: ViewportTab): void {
    if (this.disposed || this.tab === tab) {
      return;
    }
    this.tab = tab;
    this.ground.visible = tab !== 'print-plate';
    if (this.bedGroup) {
      this.bedGroup.visible = tab === 'print-plate';
    }
    this.hasFramed = false;
    this.clearPartHighlight();
  }

  setModel(model: ThreeMfModel, options: { frame?: boolean } = {}): void {
    if (this.disposed) {
      return;
    }

    this.clearPartHighlight();
    if (this.modelGroup) {
      this.scene.remove(this.modelGroup);
      disposeObject3D(this.modelGroup);
      this.modelGroup = null;
    }

    const group = createModelGroup(model);
    this.scene.add(group);
    group.updateMatrixWorld(true);
    const bounds = new THREE.Box3().setFromObject(group);

    this.modelGroup = group;

    let viewBounds = bounds;
    if (this.tab === 'print-plate') {
      const layout = this.rebuildBed(bounds);
      viewBounds = new THREE.Box3(
        new THREE.Vector3(layout.minX, bounds.min.y, layout.minZ),
        new THREE.Vector3(layout.maxX, bounds.max.y, layout.maxZ),
      );
      this.ground.visible = false;
    } else {
      this.disposeBed();
      this.ground.visible = true;
    }

    const sphere = viewBounds.getBoundingSphere(new THREE.Sphere());
    const radius = Math.max(sphere.radius, 1);
    this.modelBounds = viewBounds;

    this.ground.scale.set(radius * 7, radius * 7, 1);
    this.ground.position.set(
      sphere.center.x,
      viewBounds.min.y - radius * 0.001,
      sphere.center.z,
    );

    this.keyLight.position
      .copy(sphere.center)
      .add(new THREE.Vector3(radius * 1.5, radius * 2.4, radius * 1.8));
    this.keyLight.target.position.copy(sphere.center);
    this.keyLight.target.updateMatrixWorld();
    const shadowCamera = this.keyLight.shadow.camera;
    const extent = radius * 2.4;
    shadowCamera.left = -extent;
    shadowCamera.right = extent;
    shadowCamera.top = extent;
    shadowCamera.bottom = -extent;
    shadowCamera.near = Math.max(0.1, radius * 0.1);
    shadowCamera.far = radius * 12;
    shadowCamera.updateProjectionMatrix();

    this.fillLight.position
      .copy(sphere.center)
      .add(new THREE.Vector3(-radius * 1.9, radius * 1.3, -radius * 1.4));
    this.fillLight.target.position.copy(sphere.center);
    this.fillLight.target.updateMatrixWorld();

    this.bounceLight.position
      .copy(sphere.center)
      .add(new THREE.Vector3(-radius * 0.7, -radius * 2.2, -radius * 1.1));
    this.bounceLight.target.position.copy(sphere.center);
    this.bounceLight.target.updateMatrixWorld();

    this.controls.minDistance = radius * 1.15;
    this.controls.maxDistance = radius * 8;

    if (!this.hasFramed || options.frame) {
      this.resetView();
      this.hasFramed = true;
    }
  }

  resetView(): void {
    if (!this.modelBounds || this.disposed) {
      return;
    }
    const { position, target } = frameBounds(
      this.modelBounds,
      this.camera.aspect,
      38,
      1.12,
      viewDirectionForTab(this.tab),
    );
    this.camera.position.copy(position);
    this.controls.target.copy(target);
    this.camera.lookAt(target);
    this.controls.saveState();
    this.controls.reset();
  }

  /** Clear the pinned part selection and hover state. */
  clearSelection(): void {
    if (this.disposed) {
      return;
    }
    this.clearPartHighlight();
  }

  dispose(): void {
    if (this.disposed) {
      return;
    }
    this.disposed = true;
    this.unwatchTheme?.();
    cancelAnimationFrame(this.animationFrame);
    this.resizeObserver.disconnect();
    const canvas = this.renderer.domElement;
    canvas.removeEventListener('pointermove', this.handlePointerMove);
    canvas.removeEventListener('pointerleave', this.handlePointerLeave);
    canvas.removeEventListener('pointerdown', this.handlePointerDown);
    canvas.removeEventListener('click', this.handleClick);
    this.controls.dispose();
    if (this.modelGroup) {
      this.scene.remove(this.modelGroup);
      disposeObject3D(this.modelGroup);
      this.modelGroup = null;
    }
    this.disposeBed();
    this.ground.geometry.dispose();
    this.ground.material.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }

  private applyTheme(): void {
    this.renderer.setClearColor(this.theme.background, 1);
    (this.scene.background as THREE.Color).setHex(this.theme.background);
    this.hemisphereLight.color.setHex(this.theme.hemisphereSky);
    this.hemisphereLight.groundColor.setHex(this.theme.hemisphereGround);
    this.hemisphereLight.intensity = this.theme.hemisphereIntensity;
    this.keyLight.color.setHex(this.theme.keyColor);
    this.keyLight.intensity = this.theme.keyIntensity;
    this.fillLight.color.setHex(this.theme.fillColor);
    this.fillLight.intensity = this.theme.fillIntensity;
    this.bounceLight.color.setHex(this.theme.bounceColor);
    this.bounceLight.intensity = this.theme.bounceIntensity;
    this.ground.material.opacity = this.theme.groundShadowOpacity;
    applyPrintPlateBedTheme(this.bedGroup, this.theme);
    this.updatePartHighlight();
  }

  private readonly tick = (): void => {
    if (this.disposed) {
      return;
    }
    this.controls.update();
    this.renderer.render(this.scene, this.camera);
    this.animationFrame = requestAnimationFrame(this.tick);
  };

  private readonly handlePointerMove = (event: PointerEvent): void => {
    if (this.tab !== 'print-plate' || !this.modelGroup) {
      return;
    }
    if (event.buttons !== 0) {
      return;
    }
    const hit = this.pickFromEvent(event);
    if (hit?.objectId === this.hoveredPart?.objectId) {
      return;
    }
    this.hoveredPart = hit;
    this.updatePartHighlight();
  };

  private readonly handlePointerLeave = (): void => {
    if (!this.hoveredPart) {
      return;
    }
    this.hoveredPart = null;
    this.updatePartHighlight();
  };

  private readonly handlePointerDown = (event: PointerEvent): void => {
    if (this.tab !== 'print-plate') {
      return;
    }
    this.pointerDownPosition = { x: event.clientX, y: event.clientY };
  };

  private readonly handleClick = (event: MouseEvent): void => {
    if (this.tab !== 'print-plate' || !this.modelGroup) {
      return;
    }
    const down = this.pointerDownPosition;
    this.pointerDownPosition = null;
    if (
      down &&
      Math.hypot(event.clientX - down.x, event.clientY - down.y) > DRAG_CLICK_TOLERANCE_PX
    ) {
      return;
    }
    this.selectedPart = this.pickFromEvent(event);
    this.updatePartHighlight();
  };

  private pickFromEvent(event: MouseEvent): PickedPart | null {
    if (!this.modelGroup) {
      return null;
    }
    const rect = this.renderer.domElement.getBoundingClientRect();
    const ndc = pointerToNdc(event.clientX, event.clientY, rect);
    this.pointer.set(ndc.x, ndc.y);
    this.scene.updateMatrixWorld();
    this.raycaster.setFromCamera(this.pointer, this.camera);
    return pickPart(this.modelGroup, this.raycaster);
  }

  private updatePartHighlight(): void {
    const active = this.hoveredPart ?? this.selectedPart;
    applyPartHighlight(this.modelGroup, this.tab === 'print-plate' ? (active?.objectId ?? null) : null);
    this.renderer.domElement.style.cursor =
      this.tab === 'print-plate' && active ? 'pointer' : '';
    const activeId = active?.objectId ?? null;
    if (activeId !== this.notifiedPartId) {
      this.notifiedPartId = activeId;
      this.onPartHighlightChange(
        active ? { objectId: active.objectId, name: active.name } : null,
      );
    }
  }

  private clearPartHighlight(): void {
    this.hoveredPart = null;
    this.selectedPart = null;
    this.pointerDownPosition = null;
    applyPartHighlight(this.modelGroup, null, {
      emissive: this.theme.highlightEmissive,
      intensity: this.theme.highlightIntensity,
    });
    if (this.renderer) {
      this.renderer.domElement.style.cursor = '';
    }
    if (this.notifiedPartId !== null) {
      this.notifiedPartId = null;
      this.onPartHighlightChange(null);
    }
  }

  private rebuildBed(bounds: THREE.Box3): PlateBedLayout {
    this.disposeBed();
    const layout = computePlateBedLayout({
      minX: bounds.min.x,
      maxX: bounds.max.x,
      minZ: bounds.min.z,
      maxZ: bounds.max.z,
    });
    const bed = createPrintPlateBed(layout, this.theme);
    bed.position.y = bounds.min.y - 0.05;
    bed.visible = this.tab === 'print-plate';
    this.scene.add(bed);
    this.bedGroup = bed;
    return layout;
  }

  private disposeBed(): void {
    if (!this.bedGroup) {
      return;
    }
    this.scene.remove(this.bedGroup);
    disposeObject3D(this.bedGroup);
    this.bedGroup = null;
  }

  private handleResize(): void {
    if (this.disposed) {
      return;
    }
    const size = this.containerSize();
    this.camera.aspect = size.width / size.height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(size.width, size.height, false);
  }

  private containerSize(): { width: number; height: number } {
    const rect = this.container.getBoundingClientRect();
    return {
      width: Math.max(1, Math.round(rect.width)),
      height: Math.max(1, Math.round(rect.height)),
    };
  }
}
