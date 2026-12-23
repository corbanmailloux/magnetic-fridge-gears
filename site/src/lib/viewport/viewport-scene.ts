import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createModelGroup, disposeObject3D, frameBounds } from './scene-model';
import type { ThreeMfModel } from './three-mf';

const BACKGROUND_COLOR = 0xf5f6f8;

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
  private readonly hemisphereLight: THREE.HemisphereLight;

  private modelGroup: THREE.Group | null = null;
  private modelBounds: THREE.Box3 | null = null;
  private hasFramed = false;
  private animationFrame = 0;
  private disposed = false;

  constructor(container: HTMLElement) {
    this.container = container;
    const size = this.containerSize();

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setClearColor(BACKGROUND_COLOR, 1);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.setSize(size.width, size.height, false);
    container.append(this.renderer.domElement);

    this.scene.background = new THREE.Color(BACKGROUND_COLOR);

    this.camera = new THREE.PerspectiveCamera(38, size.width / size.height, 0.1, 10_000);
    this.camera.position.set(0, 80, 140);

    this.hemisphereLight = new THREE.HemisphereLight(0xffffff, 0xd4cec2, 1.3);
    this.scene.add(this.hemisphereLight);

    this.keyLight = new THREE.DirectionalLight(0xffffff, 2.2);
    this.keyLight.castShadow = true;
    this.keyLight.shadow.mapSize.set(2048, 2048);
    this.keyLight.shadow.bias = -0.0004;
    this.keyLight.shadow.normalBias = 0.03;
    this.scene.add(this.keyLight, this.keyLight.target);

    this.fillLight = new THREE.DirectionalLight(0xfff0dc, 0.6);
    this.scene.add(this.fillLight, this.fillLight.target);

    this.ground = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.ShadowMaterial({ opacity: 0.18 }),
    );
    this.ground.rotation.x = -Math.PI / 2;
    this.ground.receiveShadow = true;
    this.scene.add(this.ground);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.enablePan = false;
    this.controls.minPolarAngle = 0.08;
    this.controls.maxPolarAngle = Math.PI * 0.48;
    this.controls.target.set(0, 0, 0);
    this.controls.update();

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(container);
    this.animationFrame = requestAnimationFrame(this.tick);
  }

  setModel(model: ThreeMfModel, options: { frame?: boolean } = {}): void {
    if (this.disposed) {
      return;
    }

    if (this.modelGroup) {
      this.scene.remove(this.modelGroup);
      disposeObject3D(this.modelGroup);
      this.modelGroup = null;
    }

    const group = createModelGroup(model);
    this.scene.add(group);
    group.updateMatrixWorld(true);
    const bounds = new THREE.Box3().setFromObject(group);
    const sphere = bounds.getBoundingSphere(new THREE.Sphere());
    const radius = Math.max(sphere.radius, 1);

    this.modelGroup = group;
    this.modelBounds = bounds;

    this.ground.scale.set(radius * 7, radius * 7, 1);
    this.ground.position.set(sphere.center.x, bounds.min.y - radius * 0.001, sphere.center.z);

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
    const { position, target } = frameBounds(this.modelBounds, this.camera.aspect);
    this.camera.position.copy(position);
    this.controls.target.copy(target);
    this.camera.lookAt(target);
    this.controls.saveState();
    this.controls.reset();
  }

  dispose(): void {
    if (this.disposed) {
      return;
    }
    this.disposed = true;
    cancelAnimationFrame(this.animationFrame);
    this.resizeObserver.disconnect();
    this.controls.dispose();
    if (this.modelGroup) {
      this.scene.remove(this.modelGroup);
      disposeObject3D(this.modelGroup);
      this.modelGroup = null;
    }
    this.ground.geometry.dispose();
    this.ground.material.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }

  private readonly tick = (): void => {
    if (this.disposed) {
      return;
    }
    this.controls.update();
    this.renderer.render(this.scene, this.camera);
    this.animationFrame = requestAnimationFrame(this.tick);
  };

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
