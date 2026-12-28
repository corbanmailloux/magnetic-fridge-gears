// ============================================================================
//  Magnetic Fridge Gears  --  parametric OpenSCAD conversion of the Fusion 360
//  design "Magnet Gear - Back Screwed" (Mount - Base, Mount - Cap and Gear).
//
//  Units: millimeters / degrees.
//
//  Three printed parts:
//    * mount : base that holds the magnets (paused print) and the center post
//    * cap   : press-fits over the post teeth and is screwed on from the back
//    * gear  : spur gear with back cutaways for the mount flange and bearing
//
//  Parts are modeled in the coordinate system of the original Fusion exports:
//    * mount : top face at z = 0, body below, post pointing +z
//    * cap   : bottom (bore) face at z = 0, top face at z = cap_height
//    * gear  : back face at z = 0, front face at z = gear_thickness
//  "assembly" places them exactly like "Magnet Gear - Combined.step".
//
//  This file extends the earlier crank-only model with
//  inlaid face pattern and finger hole features under their own Customizer
//  groups (see FEATURES below), plus combinable mount variants:
//    * magnet_mount_style = "enclosed" (paused-print pockets) or "press_in"
//      (open-top holes pressed in after printing)
//    * center_post_style = "screwed" (default), "clip" (snap-in post, no cap
//      or screw) or "solid" (toothed post for a glue-on cap, no screw).
//  The gear geometry, cutaways, crank feature and crank styles are unchanged,
//  so the gears stay mechanically compatible with the existing ones.
//
//  The pattern is sized for multi-color FDM printing face down: the pattern
//  colors occupy only the first gear_pattern_depth mm at the gear front face
//  (default 0.8 mm, configurable 0 - 2 mm); above that depth the gear body is
//  one color.  For export, "gear" contains the body and every pattern object
//  in the same coordinate frame (export 3MF for colored objects); the parts
//  "gear_body", "gear_pattern_1" and "gear_pattern_2" export the same layers
//  separately for STL workflows, still aligned to the same origin.
//
//  The finger hole is a simple through-hole with 45 deg chamfers on the front
//  and back face edges, positioned by radius and angle like the crank hole and
//  clipped out of face patterns.  It is disabled by default.
//
//  See README.md for the project overview, docs/BASE_MODEL.md for the base
//  geometry and parameter reference, docs/FEATURES.md for the crank feature and
//  handle styles, docs/PATTERNS.md for the pattern feature, multi-color export
//  workflows and validation notes, and docs/FINGER_HOLE.md for the finger hole.
// ============================================================================

/* [Part] */
// Which output to generate
part = "assembly"; // [assembly, assembly_section, assembly_exploded, mount, cap, gear, gear_body, gear_pattern_1, gear_pattern_2, crank_handle, crank_insert, print_plate, print_plate_body, print_plate_pattern_1, print_plate_pattern_2]
// Show dummy bearing + magnets + screw in the assembly, exploded and section views
show_hardware = true;
// Facets per full circle; higher values give smoother curves but slower renders
curve_segments = 128;

/* [Mount - Base] */
// How magnets are held in the mount: enclosed in paused-print pockets or pressed into open holes after printing
magnet_mount_style = "enclosed"; // [enclosed, press_in]
// Outer diameter of the mount base
mount_diameter = 35;
// Total base height, top face to bottom
mount_thickness = 5.5;
// Number of magnets embedded in the base
num_magnets = 3;
// Magnet size preset: nominal diameter x thickness
magnet_size = "10x2"; // [10x2, 10x3, 8x2, 8x3, custom]
// Nominal magnet diameter when magnet_size is custom
magnet_diameter = 10.0;
// Nominal magnet thickness when magnet_size is custom
magnet_thickness = 2.0;
// Added to the nominal magnet diameter to size the printed pocket
magnet_hole_diameter_offset = 0.1;
// Clearance above each magnet before the pocket roof
magnet_extra_height = 0.7;
// Material between each magnet pocket and the mount bottom
magnet_bottom_wall_thickness = 0.4;
// Distance inward from the outer edge of the mount to each magnet center
magnet_edge_distance = 6.7625;
// Press-in magnets: add a radial vent/glue relief slot on the outer edge of each magnet hole
press_in_vent_slots = true;
// Press-in magnets: width of each outer vent slot
press_in_vent_slot_width = 1.0;
// Press-in magnets: radial length of each outer vent slot beyond the magnet hole (to the round hole center)
press_in_vent_slot_length = 0.6;
// Press-in magnets: diameter of the round vent hole at the outer end of each slot
press_in_vent_hole_diameter = 1.0;
// Press-in magnets: add a slight inner-edge retention roof over the pressed-in magnets
press_in_retention_roof = true;
// Press-in magnets: radial overhang of the retention roof into the magnet hole
press_in_roof_overhang = 1.1;
// Press-in magnets: clearance between the seated magnet top and the retention roof underside (minimum 0.2 mm)
press_in_roof_clearance = 0.4;
// Press-in magnets: retention roof thickness at the free tip of the overhang
press_in_roof_tip_thickness = 0.16;
// Preview/export color of the mount base (hex)
mount_preview_color = "#ea9e33";

/* [Mount - Center Post] */
// Center post design: back-screwed cap, snap-in clip post (no cap or screw), or solid post for a glue-on cap
center_post_style = "screwed"; // [screwed, clip, solid]
// Clip post: width of the vertical slot that splits the post into two flexible arms
center_post_slot_width = 1.5;
// Clip post: radial depth of each snap barb beyond the post wall
clip_barb_depth = 0.7;
// Clip post: angular width of each snap barb around the post
clip_barb_angle = 36;
// Clip post: height of the steep barb underside catch ramp
clip_barb_catch_height = 0.28;
// Clip post: height of the tapered lead-in ramp from the barb peak to the post top
clip_barb_lead_in_height = 2.2;
// Clip post: gap between the gear front face and the bottom of the clip barbs
clip_gear_clearance = 0.1;
// Clearance hole through the post (also the drive tooth inner radius); must be at least 0.6 mm smaller than the bearing inner diameter
center_post_screw_hole_diameter = 3.9;
// Diameter of the pocket in the mount bottom for the screw head
center_post_screw_head_diameter = 7.2;
// Depth of the screw head pocket from the mount bottom
center_post_screw_head_depth = 3.5;
// Height of the conical funnel from the head pocket to the screw hole
center_post_screw_head_taper_height = 0.6;

/* [Bearing] */
// Bearing outer diameter
bearing_od = 21.9;
// Bearing inner diameter; also sets the center post outer diameter
bearing_id = 7.95;
// Bearing thickness
bearing_thickness = 7.0;

/* [Gear] */
// Number of teeth
gear_teeth = 15;
// Tooth size (pitch diameter divided by tooth count); keep equal for meshing gears
gear_module = 5;
// Gear thickness, back face to front face
gear_thickness = 10;

/* [Cap] */
// Cap height, bottom face to top face
cap_height = 6.0;
// Cap outer diameter
cap_outer_diameter = 16.0;
// Gap between the cap bottom and the gear front face
cap_bottom_to_gear_face = 0.45;
// Pilot hole in the cap that the screw threads into; smaller than the post screw hole
cap_screw_hole_diameter = 2.7;
// M3 screw length under the head used in the assembly preview; lengthen it for thicker gears
screw_length = 16;
// Preview/export color of the cap (hex)
cap_preview_color = "#c64c42";

/* [Features - Pattern] */
// Inlaid front-face pattern on the gear
gear_pattern = "none"; // [none, spiral, radioactive, eccentric, pinwheel, sunburst, rosette, cog]
// Pattern inlay depth from the gear front face (mm; 0-2, 0 = no pattern)
gear_pattern_depth = 0.8;
// Width of pattern strokes
gear_pattern_line_width = 1.8;
// Rotation of the pattern around the gear axis
gear_pattern_rotation = 0;
// Clearance between the pattern and holes, cutouts, and tooth roots
gear_pattern_margin = 0.8;
// Preview/export color of the gear body (hex)
pattern_body_preview_color = "#3d7fb8";
// Preview/export color of pattern layer 1 (hex)
pattern_color_1_preview_color = "#f2a65a";
// Preview/export color of pattern layer 2 (hex)
pattern_color_2_preview_color = "#f4f1de";

/* [Features - Crank] */
// Add a crank hole to the gear and show a crank in the assembly and print plate
crank_enabled = false;
// Handle design; all styles share the same bore, snap pockets, and insert
crank_style = "original"; // [original, stubby, hex]
// Distance inward from the tooth roots to the crank axis
crank_hole_edge_distance = 6.625;
// Angle of the crank axis around the gear, measured from +X
crank_hole_angle = 132;
// Original handle height above the gear front face
crank_handle_height = 25;
// Overall stubby handle height above the gear front face
crank_stubby_height = 16;
// Narrowest neck diameter of the stubby handle
crank_stubby_neck_diameter = 11.6;
// Widest cap diameter of the stubby handle
crank_stubby_cap_diameter = 16.8;
// Flat top face diameter of the stubby handle
crank_stubby_top_diameter = 10.6;
// Width of the hex handle across flats at the bottom
crank_hex_across_flats = 16.5;
// Overall hex handle height above the gear front face
crank_hex_height = 17;
// Preview/export color of the crank handle (hex)
crank_handle_preview_color = "#669e5b";
// Preview/export color of the crank insert (hex)
crank_insert_preview_color = "#9e70bc";

/* [Features - Finger Hole] */
// Add a chamfered fingertip through-hole to the gear
finger_hole_enabled = false;
// Diameter of each fingertip through-hole
finger_hole_diameter = 15;
// Number of finger holes evenly spaced around the gear
finger_hole_count = 1;
// Distance inward from the tooth roots to each finger hole center
finger_hole_edge_distance = 10.25;
// Angle of the first finger hole around the gear, measured from +X
finger_hole_angle = 90;
// 45 deg chamfer on the front and back edges of each finger hole
finger_hole_chamfer = 1.5;

/* [Hidden] */
// Hidden parameters: not shown in the Customizer. To expose one, move its
// description and assignment into the matching group above. To hide a
// parameter, move it here with its description line.

// --- Part --------------------------------------------------------------
// Gap between parts when part = "print_plate"
print_plate_spacing = 4;

// --- Mount - Base ------------------------------------------------------
// 45 deg chamfer on the outer bottom edge
mount_bottom_chamfer = 0.6;
// 45 deg chamfer on the outer top edge
mount_top_chamfer = 1.077;
// Angle of the first magnet center (deg from +X)
magnet_start_angle = 90;
// Width of the keyhole slot and vent window over each magnet (= default pocket diameter / sqrt(10))
magnet_slot_width = 3.1939;
// Height of each of the two vent steps above the magnet pocket roof
magnet_vent_step = 0.4;

// --- Mount - Center Post -----------------------------------------------
// Height of the bearing shoulder above the mount top face (Fusion: center_post_standoff)
center_post_standoff = 0.6;
// Radial width of the bearing shoulder; also radial wall kept around the gear's upper recess
bearing_wall_thickness = 1.5;
// How far the post top rises above the gear front face
center_post_top_height = 1.2;
// Number of drive teeth on the post top (and matching recesses in the cap)
center_post_teeth = 4;
// Angular gap between teeth; tooth width = 360/teeth - gap
center_post_teeth_gap_angle = 40;
// Tooth height above the post top / depth of cap recesses
center_post_teeth_height = 1.5;
// Draft angle on every tooth face (deg)
center_post_teeth_taper = 7;
// Angle of the first tooth center (deg)
center_post_teeth_rotation = 45;

// --- Gear --------------------------------------------------------------
// Pressure angle (deg)
gear_pressure_angle = 20;
// Addendum in modules (tip radius = pitch radius + addendum * module)
gear_addendum = 1.0;
// Dedendum in modules (root radius = pitch radius - dedendum * module)
gear_dedendum = 1.25;
// 45 deg chamfer on the tooth tips, front and back
gear_tip_chamfer = 1.5;
// Polyline segments along each involute flank (raise for finer tooth curves)
gear_flank_steps = 14;
// How far the mount top face sits above the gear back face (skirt overlap)
gear_mount_overlap = 1.0;
// Radial gap between gear back pocket and mount edge (Fusion: tol_gear_to_mount)
gear_to_mount_clearance = 0.5;
// Axial gap between gear pocket ceiling and mount top face (Fusion: tol_mount_face_to_gear_face)
gear_back_to_mount_face = 0.7;
// Radial clearance of the bearing pocket (Fusion: tol_bearing_press_fit)
gear_bearing_press_fit = 0.08;
// Radial gap between gear top center hole and center post (Fusion: tol_post_to_gear)
gear_center_hole_to_center_post_edge = 0.4;

// --- Cap ---------------------------------------------------------------
// 45 deg chamfer on the outer top and bottom edges
cap_outer_chamfer = 0.814;
// Material left above the screw hole
cap_screw_hole_roof = 1.5;
// Radial clearance between the cap bore and the center post
cap_post_clearance = 0.1;
// 45 deg chamfer at the bore opening on the cap bottom
cap_bore_chamfer = 0.14;
// 45 deg chamfer at the outer opening edge of each drive recess
cap_tooth_chamfer = 0.069;

// --- Features - Crank --------------------------------------------------
// Through hole in the gear for the insert shaft
crank_hole_diameter = 7.3;
// Counterbore in the gear back face for the insert head
crank_counterbore_diameter = 11.3;
// Counterbore depth measured from the gear back face
crank_counterbore_depth = 5.0;
// Insert head diameter
crank_insert_head_diameter = 9.4;
// Insert head height
crank_insert_head_height = 2.0;
// 45 deg lead-in chamfer on the bottom of the insert head
crank_insert_head_chamfer = 0.6;
// Gap between insert head top and counterbore ceiling (axial play of the gear)
crank_axial_clearance = 0.3;
// Insert shaft diameter
crank_insert_shaft_diameter = 6.8;
// Radial clearance between insert shaft and handle bore (also between their D-flats)
crank_shaft_clearance = 0.1;
// Insert overall length, from the head bottom to the shaft tip
crank_insert_length = 13.2;
// Height of the 45 deg lead-in cone at the top of the insert
crank_insert_top_cone_height = 0.6;
// Width of the flex slot that splits the insert into two snap legs
crank_insert_slot_width = 2.5;
// Flex slot floor height above the insert head bottom
crank_insert_slot_floor = 5.945;
// Crank axis to D-flat of the handle bore (insert flat = this minus crank_shaft_clearance)
crank_flat_offset = 2.6926;
// Depth of the D-shaped blind bore in the handle bottom
crank_handle_bore_depth = 6.1;
// 45 deg lead-in chamfer at the bore opening
crank_handle_bore_lead_in = 0.6;
// Height of the widest point of the snap pockets above the handle bottom face
crank_snap_z = 2.896;
// Radial depth of the snap pockets beyond the bore wall
crank_snap_depth = 1.15;
// Half-angle from the crank axis of the undercut catch cone
crank_snap_catch_angle = 76.33;
// Half-angle from the crank axis of the lead-in slope cone
crank_snap_release_angle = 27.48;
// Center angle of the first barb/pocket; the second one sits at 180 - angle
crank_snap_angle = 30;
// Angular width of each snap pocket in the handle bore
crank_snap_pocket_angle = 60;
// Angular width of the barb arc at its widest point
crank_snap_barb_angle = 31.86;
// Original: radial scale of the grip profile (bore and pockets are not scaled)
crank_handle_grip_scale = 1.0;
// Hex: across-flats size at the top (same as bottom = straight prism)
crank_hex_top_across_flats = 14.0;
// Hex: 45 deg chamfer around the top face
crank_hex_top_chamfer = 1.6;
// Hex: 45 deg chamfer around the bottom edge
crank_hex_bottom_chamfer = 0.5;
// Hex: rotation about the crank axis (deg; 0 = corner toward +X, flat toward the D-flat)
crank_hex_rotation = 0;

// --- Assembly dummy hardware (preview only, not printed) ----------------
// 608 bearing preview: radial width of the steel inner and outer races
bearing_ring_width = 1.8;
// 45 deg chamfer on all four race edges
bearing_ring_chamfer = 0.3;
// Recess of the seal faces from the top and bottom bearing faces
bearing_seal_recess = 0.4;
// M3 x 16 pan-head screw modeled in the assembly preview (reference part
// M3x0.5 x 16 mm). Head diameter; must fit center_post_screw_head_diameter.
screw_head_diameter = 5.6;
// Pan head height; must fit center_post_screw_head_depth.
screw_head_height = 2.0;
// Flat crown diameter at the domed end of the pan head.
screw_head_crown_diameter = 4.4;
// Rounded crown height of the pan head (from the crown to the outer side).
screw_head_crown_height = 1.2;
// Screw shaft diameter; clears center_post_screw_hole_diameter and bites
// into cap_screw_hole_diameter.
screw_shaft_diameter = 3.0;
// 45 deg chamfer at the shaft tip (leaves a small flat tip face).
screw_tip_chamfer = 0.4;
// Width of each arm of the cross-slot drive recess on the head crown face
screw_drive_slot_width = 0.8;
// Overall arm-to-arm length of the cross-slot drive recess
screw_drive_slot_length = 3.2;
// Depth of the cross-slot drive recess into the head from the crown face
screw_drive_slot_depth = 1.0;
// Vertical gap between adjacent components in the exploded assembly preview
exploded_gap = 12;

// ============================================================================
//  Derived values (expressions are hidden from the Customizer)
// ============================================================================
$fn = curve_segments;

eps = 1 / 1024;

// --- mount / post -----------------------------------------------------------
mount_r = mount_diameter / 2;
mount_bottom_z = -mount_thickness;
post_r = bearing_id / 2; // post OD = bearing ID
shoulder_r = post_r + bearing_wall_thickness; // bearing seat OD
hole_r = center_post_screw_hole_diameter / 2;
screw_head_r = center_post_screw_head_diameter / 2;
post_top_z = gear_thickness + center_post_top_height - gear_mount_overlap;
tooth_width_angle = 360 / center_post_teeth - center_post_teeth_gap_angle;
tooth_half_angle = tooth_width_angle / 2;
tooth_taper_slope = tan(center_post_teeth_taper);
tooth_inner_r = hole_r; // drive teeth reach down to the screw hole radius
tooth_outer_top_r = post_r - center_post_teeth_height * tooth_taper_slope;
tooth_inner_top_r = tooth_inner_r + center_post_teeth_height * tooth_taper_slope;

// --- center post variants ---------------------------------------------------
center_post_clip = center_post_style == "clip";
cap_used = !center_post_clip; // the clip post retains the gear directly, no cap
screw_used = center_post_style == "screwed";
clip_barb_r = post_r + clip_barb_depth;
// mount-local z: mount top face is at gear_mount_overlap above the gear back face
gear_top_mount_local_z = gear_thickness - gear_mount_overlap;
clip_barb_bottom_z = gear_top_mount_local_z + clip_gear_clearance;
clip_barb_peak_z = clip_barb_bottom_z + clip_barb_catch_height;
clip_post_top_z = clip_barb_peak_z + clip_barb_lead_in_height;
post_max_local_z = center_post_clip ? clip_post_top_z
    : post_top_z + center_post_teeth_height;

// --- magnets ----------------------------------------------------------------
magnet_center_radius = mount_r - magnet_edge_distance; // distance from mount axis to magnet centers
magnet_nominal_diameter = magnet_size == "10x2" || magnet_size == "10x3" ? 10
    : magnet_size == "8x2" || magnet_size == "8x3" ? 8
    : magnet_diameter;
magnet_nominal_thickness = magnet_size == "10x2" || magnet_size == "8x2" ? 2
    : magnet_size == "10x3" || magnet_size == "8x3" ? 3
    : magnet_thickness;
magnet_pocket_diameter = magnet_nominal_diameter + magnet_hole_diameter_offset;
magnet_r = magnet_pocket_diameter / 2;
magnet_pocket_bottom_z = mount_bottom_z + magnet_bottom_wall_thickness;
magnet_roof_z = magnet_pocket_bottom_z + magnet_nominal_thickness + magnet_extra_height;
magnet_strip_roof_z = magnet_roof_z + magnet_vent_step;
magnet_window_roof_z = magnet_roof_z + 2 * magnet_vent_step;
magnet_keyhole_depth = magnet_roof_z - magnet_pocket_bottom_z;

// --- press-in magnet holes --------------------------------------------------
press_in_active = magnet_mount_style == "press_in";
press_in_hole_depth = mount_thickness - magnet_bottom_wall_thickness;
press_in_vent_r = press_in_vent_hole_diameter / 2;
// radial offset (local +X, outward from the mount axis) to the outer vent hole center
press_in_vent_center_offset = magnet_r + press_in_vent_slot_length;
// retention roof on the inner side (local -X) at the mount top face; its
// vertical thickness dynamically fills the space above the seated magnet
press_in_roof_active = press_in_retention_roof && press_in_roof_overhang > eps;
press_in_roof_available = -(magnet_pocket_bottom_z + magnet_nominal_thickness);
press_in_roof_thickness = press_in_roof_available - press_in_roof_clearance;
press_in_roof_chord_x = -(magnet_r - press_in_roof_overhang);
press_in_roof_slope = (press_in_roof_thickness - press_in_roof_tip_thickness)
    / max(press_in_roof_overhang, eps);
// underside plane z = press_in_roof_plane_intercept + slope * x
press_in_roof_plane_intercept = press_in_roof_slope * magnet_r - press_in_roof_thickness;
press_in_roof_plane_angle = atan(press_in_roof_slope);

// --- gear -------------------------------------------------------------------
gear_rp = gear_module * gear_teeth / 2; // pitch radius
gear_rb = gear_rp * cos(gear_pressure_angle); // base radius
gear_ra = gear_rp + gear_addendum * gear_module; // tip radius
gear_rf = gear_rp - gear_dedendum * gear_module; // root radius
gear_r_start = max(gear_rb, gear_rf); // involute starts here (radial step below if rb > rf)
gear_pitch_angle = 360 / gear_teeth;
gear_flank_start_angle = _flank_theta_deg(gear_r_start, gear_teeth, gear_pressure_angle, gear_rb);
gear_flank_tip_angle = _flank_theta_deg(gear_ra, gear_teeth, gear_pressure_angle, gear_rb);
gear_has_radial_step = gear_rb > gear_rf + eps ? 1 : 0;
gear_root_steps = max(2, ceil((gear_pitch_angle - 2 * gear_flank_start_angle) / 3));
gear_tip_steps = max(1, ceil(2 * gear_flank_tip_angle / 1.5));
gear_back_pocket_r = mount_r + gear_to_mount_clearance;
gear_back_pocket_depth = gear_mount_overlap + gear_back_to_mount_face;
gear_bearing_pocket_r = bearing_od / 2 + gear_bearing_press_fit;
gear_bearing_pocket_top = gear_mount_overlap + center_post_standoff + bearing_thickness;
gear_upper_recess_r = gear_bearing_pocket_r - bearing_wall_thickness;
gear_center_hole_r = post_r + gear_center_hole_to_center_post_edge;
gear_center_hole_bottom_z = gear_bearing_pocket_top + center_post_standoff;

// --- cap --------------------------------------------------------------------
cap_r = cap_outer_diameter / 2;
cap_bore_r = post_r + cap_post_clearance;
cap_bore_depth = center_post_top_height - cap_bottom_to_gear_face;
cap_screw_hole_r = cap_screw_hole_diameter / 2;
cap_screw_hole_depth = cap_height - cap_bore_depth - cap_screw_hole_roof;
cap_recess_r_in = hole_r;
// the recess chamfer must stay inside the bore wall, so keep 0.01 mm margin
cap_recess_chamfer = max(0, min(cap_tooth_chamfer, cap_post_clearance - 0.01));

// --- crank feature ------------------------------------------------------------
crank_active = crank_enabled || part == "crank_handle" || part == "crank_insert";
crank_hole_placement_radius = gear_rf - crank_hole_edge_distance; // distance from gear axis to crank axis
crank_cx = crank_hole_placement_radius * cos(crank_hole_angle); // crank axis in gear coordinates
crank_cy = crank_hole_placement_radius * sin(crank_hole_angle);
crank_counterbore_r = crank_counterbore_diameter / 2;
crank_hole_r = crank_hole_diameter / 2;
crank_insert_head_r = crank_insert_head_diameter / 2;
crank_insert_shaft_r = crank_insert_shaft_diameter / 2;
crank_insert_asm_z = crank_counterbore_depth - crank_axial_clearance - crank_insert_head_height;
crank_bore_r = crank_insert_shaft_r + crank_shaft_clearance;
crank_insert_flat = crank_flat_offset - crank_shaft_clearance;
crank_shaft_top_z = crank_insert_length - crank_insert_top_cone_height; // insert-local z
crank_snap_mc = tan(crank_snap_catch_angle);
crank_snap_mr = tan(crank_snap_release_angle);
crank_snap_r_peak = crank_bore_r + crank_snap_depth;
crank_snap_pocket_z_lo = crank_snap_z - crank_snap_depth / crank_snap_mc;
crank_snap_pocket_z_hi = crank_snap_z + crank_snap_depth / crank_snap_mr;
crank_snap_barb_dz_lo = (crank_snap_r_peak - crank_insert_shaft_r) / crank_snap_mc;
crank_snap_barb_dz_hi = (crank_snap_r_peak - crank_insert_shaft_r) / crank_snap_mr;
crank_snap_barb_peak_i = gear_thickness + crank_snap_z - crank_insert_asm_z; // insert-local z of widest barb point
crank_snap_pocket_half = crank_snap_pocket_angle / 2;
crank_snap_barb_half = crank_snap_barb_angle / 2;
crank_style_h = crank_style == "stubby" ? crank_stubby_height
    : crank_style == "hex" ? crank_hex_height : crank_handle_height;
crank_stubby_neck_r = crank_stubby_neck_diameter / 2;
crank_stubby_cap_r = crank_stubby_cap_diameter / 2;
crank_stubby_top_r = crank_stubby_top_diameter / 2;
crank_hex_r_bottom = crank_hex_across_flats / 2; // hexagon inradius at the bottom (before the chamfer)
crank_hex_r_top = crank_hex_top_across_flats / 2; // hexagon inradius at the top (before the chamfer)
crank_hex_inset_bottom = crank_hex_r_bottom - crank_hex_bottom_chamfer;
crank_hex_inset_top = crank_hex_r_top - crank_hex_top_chamfer;
crank_handle_half_x = crank_style == "stubby" ? _crank_stubby_max_r() : crank_style == "hex" ? _crank_hex_max_r() : _crank_grip_max_r();
crank_handle_half_y = crank_handle_half_x; // all handle styles fit in a circle of this radius

// --- finger hole feature ------------------------------------------------------
finger_hole_n = max(1, floor(finger_hole_count)); // safe loop count when the parameter is invalid
finger_hole_r = finger_hole_diameter / 2;
finger_hole_placement_radius = gear_rf - finger_hole_edge_distance; // distance from gear axis to each hole axis
finger_hole_cx = finger_hole_placement_radius * cos(finger_hole_angle); // first finger hole axis in gear coordinates
finger_hole_cy = finger_hole_placement_radius * sin(finger_hole_angle);
finger_hole_centers = [for (i = [0:finger_hole_n - 1])
    _polar(finger_hole_placement_radius, finger_hole_angle + i * 360 / finger_hole_n)];
finger_hole_spacing = finger_hole_n > 1
    ? 2 * finger_hole_placement_radius * sin(180 / finger_hole_n) // chord between adjacent hole axes
    : 0;
finger_hole_outer_r = finger_hole_r + finger_hole_chamfer; // face opening radius incl. chamfer

// --- pattern feature ----------------------------------------------------------
pattern_active = gear_pattern != "none" && gear_pattern_depth > eps;
pattern_outer_r = gear_rf - gear_pattern_margin; // pattern stays inside the tooth roots
// keep the pattern on full-thickness front wall: outside the bearing pocket
// (which covers the thin front skin over the upper recess) plus a margin
pattern_inner_r = max(gear_center_hole_r, gear_upper_recess_r, gear_bearing_pocket_r) + gear_pattern_margin;
// clearance ring around the crank hole; widen it if the counterbore would
// reach into the pattern depth
pattern_crank_keepout_r = crank_enabled
    ? ((crank_counterbore_depth > gear_thickness - gear_pattern_depth + 0.05
        ? crank_counterbore_r : crank_hole_r) + gear_pattern_margin)
    : 0;
// clearance ring around the finger hole (the chamfer reaches the front face)
pattern_finger_keepout_r = finger_hole_enabled
    ? finger_hole_outer_r + gear_pattern_margin
    : 0;

// --- assembly ---------------------------------------------------------------
mount_assembly_z = gear_mount_overlap;
cap_assembly_z = gear_thickness + cap_bottom_to_gear_face;

// --- bearing dummy hardware (assembly preview) ------------------------------
bearing_inner_race_outer_r = bearing_id / 2 + bearing_ring_width;
bearing_outer_race_inner_r = bearing_od / 2 - bearing_ring_width;
bearing_seal_height = bearing_thickness - 2 * bearing_seal_recess;

// --- screw dummy hardware (assembly preview) --------------------------------
screw_head_radius = screw_head_diameter / 2;
screw_head_crown_radius = screw_head_crown_diameter / 2;
screw_shaft_radius = screw_shaft_diameter / 2;
// head bearing face seats at the mount screw-head pocket ceiling
screw_seat_z = mount_assembly_z + mount_bottom_z + center_post_screw_head_depth;
screw_tip_z = screw_seat_z + screw_length;
cap_pilot_bottom_z = cap_assembly_z + cap_bore_depth;
cap_top_z = cap_assembly_z + cap_height;

// --- exploded assembly preview (part = "assembly_exploded") ----------------
// Each component is shifted from its assembly position so the present parts
// stack bottom-to-top: screw (screwed post only), magnets, mount, bearing,
// crank insert, gear, cap (when used), crank handle. Every adjacent pair keeps
// an exploded_gap vertical clearance; hardware and crank parts are skipped
// when not shown. The lowest present component starts the stack at z = 0.
exploded_has_screw = show_hardware && screw_used;
exploded_screw_shift = screw_head_height - screw_seat_z;
exploded_screw_top_z = screw_head_height + screw_length;
exploded_magnets_min_z = exploded_has_screw
    ? exploded_screw_top_z + exploded_gap : 0;
exploded_magnets_shift = exploded_magnets_min_z
    - (mount_assembly_z + magnet_pocket_bottom_z);
exploded_magnets_top_z = exploded_magnets_min_z + magnet_nominal_thickness;
exploded_mount_min_z = show_hardware ? exploded_magnets_top_z + exploded_gap : 0;
exploded_mount_shift = exploded_mount_min_z
    - (mount_assembly_z + mount_bottom_z);
exploded_mount_top_z = exploded_mount_min_z + post_max_local_z - mount_bottom_z;
exploded_bearing_min_z = exploded_mount_top_z + exploded_gap;
exploded_bearing_shift = exploded_bearing_min_z
    - (gear_mount_overlap + center_post_standoff);
exploded_bearing_top_z = exploded_bearing_min_z + bearing_thickness;
exploded_hardware_top_z = show_hardware
    ? exploded_bearing_top_z : exploded_mount_top_z;
exploded_insert_min_z = exploded_hardware_top_z + exploded_gap;
exploded_insert_shift = exploded_insert_min_z - crank_insert_asm_z;
exploded_insert_top_z = exploded_insert_min_z + crank_insert_length;
exploded_insert_stack_top_z = crank_enabled
    ? exploded_insert_top_z : exploded_hardware_top_z;
exploded_gear_shift = exploded_insert_stack_top_z + exploded_gap;
exploded_gear_top_z = exploded_gear_shift + gear_thickness;
exploded_cap_min_z = exploded_gear_top_z + exploded_gap;
exploded_cap_shift = exploded_cap_min_z - cap_assembly_z;
exploded_cap_top_z = exploded_cap_min_z + cap_height;
exploded_handle_min_z = (cap_used ? exploded_cap_top_z : exploded_gear_top_z)
    + exploded_gap;
exploded_handle_shift = exploded_handle_min_z - gear_thickness;

// --- print plate layout -----------------------------------------------------
plate_s = print_plate_spacing;
plate_cap_x = mount_r + plate_s + cap_r;
plate_cap_w = cap_used ? 2 * cap_r : 0;
plate_cap_gap = cap_used ? plate_s : 0;
plate_gear_x = mount_r + plate_s + plate_cap_w + plate_cap_gap + gear_ra;
plate_row2_half = max(mount_r, cap_used ? cap_r : 0, crank_handle_half_y, crank_insert_length / 2);
plate_y2 = -(gear_ra + plate_s + plate_row2_half);
plate_wm = 2 * mount_r;
plate_wc = 2 * cap_r;
plate_wc_used = cap_used ? plate_wc : 0;
plate_wh = 2 * crank_handle_half_x;
plate_total = plate_wm + plate_wc_used + plate_wh + 2 * crank_insert_head_r
    + (cap_used ? 3 : 2) * plate_s;
plate_x0 = -plate_total / 2;
plate_mount_x = plate_x0 + mount_r;
plate_row2_cap_x = plate_x0 + plate_wm + plate_s + cap_r;
plate_handle_x = plate_x0 + plate_wm + plate_s + plate_wc_used + plate_cap_gap
    + crank_handle_half_x;
plate_insert_x = plate_x0 + plate_wm + plate_s + plate_wc_used + plate_cap_gap
    + plate_wh + plate_s + crank_insert_head_r;
plate_gear_pos_x = crank_enabled ? 0 : plate_gear_x;

// ============================================================================
//  Design-rule checks
// ============================================================================
assert(curve_segments >= 3 && floor(curve_segments) == curve_segments,
    "curve_segments must be a whole number >= 3");
assert(print_plate_spacing >= 0, "print_plate_spacing must be >= 0");
assert(magnet_mount_style == "enclosed" || magnet_mount_style == "press_in",
    "magnet_mount_style must be enclosed or press_in");
assert(center_post_style == "screwed" || center_post_style == "clip" ||
    center_post_style == "solid",
    "center_post_style must be screwed, clip or solid");
assert(cap_used || part != "cap",
    "part \"cap\" is not used with center_post_style = \"clip\" (the clip post needs no cap)");

assert(mount_diameter > 0, "mount_diameter must be > 0");
assert(mount_thickness > 0, "mount_thickness must be > 0");
assert(mount_top_chamfer >= 0 && mount_bottom_chamfer >= 0,
    "mount top/bottom chamfers must be >= 0");
assert(mount_top_chamfer < mount_r && mount_bottom_chamfer < mount_r,
    "mount chamfers must be smaller than the mount radius");
assert(mount_top_chamfer + mount_bottom_chamfer < mount_thickness, "mount chamfers exceed mount_thickness");

if (screw_used) {
    assert(center_post_screw_hole_diameter > 0, "center_post_screw_hole_diameter must be > 0");
    assert(center_post_screw_hole_diameter <= bearing_id - 0.6 + eps,
        str("center_post_screw_hole_diameter (", center_post_screw_hole_diameter,
            ") must be at least 0.6 mm smaller than bearing_id (", bearing_id, ")"));
    assert(screw_head_r >= hole_r, "center_post_screw_head_diameter must be >= center_post_screw_hole_diameter");
    assert(center_post_screw_head_depth >= 0, "center_post_screw_head_depth must be >= 0");
    assert(center_post_screw_head_depth <= eps && center_post_screw_head_taper_height <= eps ||
        screw_head_r < magnet_center_radius - magnet_r,
        "screw head pocket overlaps the magnet pockets (reduce center_post_screw_head_diameter or move/enlarge the magnets)");
    assert(center_post_screw_head_depth + center_post_screw_head_taper_height < mount_thickness - 0.1,
        "screw head pocket + funnel must leave room below the post");
    assert(center_post_screw_head_taper_height >= 0, "center_post_screw_head_taper_height must be >= 0");
}
if (!center_post_clip) {
    assert(center_post_top_height > 0, "center_post_top_height must be > 0");
    assert(post_top_z > 0, "post top must be above the mount top face");
    assert(center_post_standoff > 0.05 && center_post_standoff < post_top_z,
        "center_post_standoff must be positive (bearing seat height) and below the post top");
}
if (center_post_clip) {
    assert(center_post_standoff > 0.05,
        "center_post_standoff must be positive (bearing seat height)");
    assert(center_post_slot_width > 0 &&
        center_post_slot_width < 2 * (post_r - 0.5) - eps,
        "center_post_slot_width must leave at least 0.5 mm wall in each clip arm");
    assert(clip_barb_depth > 0, "clip_barb_depth must be > 0");
    assert(clip_barb_angle > 0 && clip_barb_angle < 180,
        "clip_barb_angle must be between 0 and 180 deg");
    assert(clip_barb_catch_height > 0, "clip_barb_catch_height must be > 0");
    assert(clip_barb_lead_in_height > 0, "clip_barb_lead_in_height must be > 0");
    assert(clip_gear_clearance >= 0, "clip_gear_clearance must be >= 0");
    assert(clip_barb_bottom_z > center_post_standoff + 0.1,
        "clip barbs must sit above the bearing shoulder");
    assert(clip_barb_r > gear_center_hole_r + 0.05,
        str("clip_barb_r (", clip_barb_r,
            ") must exceed the gear center hole radius (", gear_center_hole_r,
            ") so the clip can retain the gear: increase clip_barb_depth or reduce gear_center_hole_to_center_post_edge"));
}

assert(mount_bottom_z + magnet_bottom_wall_thickness < 0, "magnet_bottom_wall_thickness exceeds mount thickness");
assert(magnet_nominal_diameter > 0, "magnet_diameter must be > 0");
assert(magnet_nominal_thickness >= 0, "magnet_thickness must be >= 0");
assert(magnet_pocket_diameter > 0,
    "magnet pocket diameter (magnet_diameter + magnet_hole_diameter_offset) must be > 0");
assert(magnet_extra_height >= 0, "magnet_extra_height must be >= 0");
assert(magnet_bottom_wall_thickness >= 0, "magnet_bottom_wall_thickness must be >= 0");
assert(magnet_nominal_thickness + magnet_extra_height > 0, "magnet pocket has no height");
if (magnet_mount_style == "enclosed") {
    assert(magnet_window_roof_z < -0.2, "magnet pockets/vent steps break through the mount top face");
    assert(magnet_slot_width > 0 && magnet_slot_width < magnet_pocket_diameter,
        "magnet_slot_width must be between 0 and the magnet pocket diameter");
    assert(magnet_vent_step >= 0, "magnet_vent_step must be >= 0");
}
if (magnet_mount_style == "press_in") {
    assert(press_in_hole_depth >= magnet_nominal_thickness + 0.05 - eps,
        str("press-in magnet hole too shallow for the magnet: depth ", press_in_hole_depth,
            " must be at least magnet thickness ", magnet_nominal_thickness,
            " + 0.05 (increase mount_thickness or reduce magnet_thickness/magnet_bottom_wall_thickness)"));
    assert(magnet_center_radius - magnet_r >= shoulder_r + 0.1 - eps,
        "press-in magnet hole leaves less than 0.1 mm wall to the bearing shoulder (increase magnet_edge_distance or reduce magnet diameter/offset)");
    if (press_in_vent_slots) {
        assert(press_in_vent_slot_width > 0 && press_in_vent_slot_width < magnet_pocket_diameter,
            "press_in_vent_slot_width must be between 0 and the magnet pocket diameter");
        assert(press_in_vent_slot_length >= 0, "press_in_vent_slot_length must be >= 0");
        assert(press_in_vent_hole_diameter > 0 &&
            press_in_vent_hole_diameter < magnet_pocket_diameter,
            "press_in_vent_hole_diameter must be positive and smaller than the magnet pocket diameter");
    }
    if (press_in_roof_active) {
        assert(press_in_roof_overhang < magnet_r - 0.2 + eps,
            "press_in_roof_overhang must leave room to press the magnet in (keep it below the magnet hole radius - 0.2 mm)");
        assert(press_in_roof_tip_thickness > 0, "press_in_roof_tip_thickness must be > 0");
        assert(press_in_roof_clearance >= 0.2 - eps,
            str("press_in_roof_clearance (", press_in_roof_clearance,
                ") must be at least 0.2 mm so the magnet can slip into place under the roof"));
        assert(press_in_roof_thickness >= press_in_roof_tip_thickness - eps,
            str("press-in retention roof leaves too little thickness above the magnet: available ",
                press_in_roof_available, " mm minus clearance ", press_in_roof_clearance,
                " mm leaves ", press_in_roof_thickness, " mm, which must be at least press_in_roof_tip_thickness ",
                press_in_roof_tip_thickness, " mm (reduce press_in_roof_clearance or press_in_roof_tip_thickness)"));
    }
}
assert(magnet_center_radius - magnet_r >= shoulder_r - eps,
    "magnet pockets overlap the bearing shoulder (reduce magnet_edge_distance or magnet diameter/offset)");
assert(magnet_edge_distance >= magnet_r + 0.2 - eps,
    "magnet pockets break through the mount outer wall (increase magnet_edge_distance or reduce magnet diameter/offset)");
assert(num_magnets >= 1 && floor(num_magnets) == num_magnets,
    "num_magnets must be a whole number >= 1");
assert(num_magnets <= 1 || 2 * magnet_center_radius * sin(180 / num_magnets) >= magnet_pocket_diameter - eps,
    "adjacent magnet pockets overlap (reduce magnet_edge_distance / num_magnets / magnet diameter/offset, or enlarge the mount)");

if (!center_post_clip) {
    assert(center_post_teeth >= 1 && floor(center_post_teeth) == center_post_teeth,
        "center_post_teeth must be a whole number >= 1");
    assert(center_post_teeth_height >= 0, "center_post_teeth_height must be >= 0");
    assert(center_post_teeth_taper >= 0 && center_post_teeth_taper < 90,
        "center_post_teeth_taper must be between 0 and 90 deg");
    assert(tooth_width_angle > 0 && center_post_teeth_gap_angle > 0, "invalid drive tooth angles");
    assert(tooth_outer_top_r > tooth_inner_top_r,
        "center_post_teeth_taper/height too large: tapered teeth would vanish at the top");
    assert(tooth_inner_r < post_r, "screw hole must be smaller than the center post");
}
assert(bearing_id > 0, "bearing_id must be > 0");
assert(bearing_thickness > 0, "bearing_thickness must be > 0");
assert(bearing_wall_thickness > 0, "bearing_wall_thickness must be > 0");
if (cap_used) {
    assert(cap_height > 0, "cap_height must be > 0");
    assert(cap_outer_diameter > 0, "cap_outer_diameter must be > 0");
    assert(cap_bottom_to_gear_face >= 0, "cap_bottom_to_gear_face must be >= 0");
    assert(cap_bore_depth > 0, "cap would not overlap the center post");
    assert(cap_bore_depth + center_post_teeth_height < cap_height,
        "cap drive recesses would break through the cap top (reduce center_post_teeth_height or increase cap_height)");
    assert(cap_bore_r < cap_r - cap_outer_chamfer, "cap bore leaves no wall");
    assert(cap_recess_r_in < post_r, "cap recess inner radius must be smaller than the post radius");
    assert(cap_outer_chamfer >= 0, "cap_outer_chamfer must be >= 0");
    assert(cap_outer_chamfer * 2 < cap_height, "cap_outer_chamfer too large for cap_height");
    assert(cap_bore_chamfer >= 0, "cap_bore_chamfer must be >= 0");
    assert(cap_bore_chamfer < cap_bore_depth, "cap_bore_chamfer must be smaller than the bore depth");
    assert(cap_tooth_chamfer >= 0, "cap_tooth_chamfer must be >= 0");
    assert(cap_post_clearance >= 0.02, "cap_post_clearance must be at least 0.02 mm");
    assert(cap_screw_hole_r < cap_recess_r_in, "cap screw pilot hole must stay inside the drive recess inner radius");
}
if (screw_used) {
    assert(cap_height > cap_bore_depth + cap_screw_hole_roof, "cap_height too small for bore depth + screw hole roof");
    assert(cap_screw_hole_diameter > 0, "cap_screw_hole_diameter must be > 0");
    assert(cap_screw_hole_roof >= 0, "cap_screw_hole_roof must be >= 0");
    assert(cap_screw_hole_diameter < center_post_screw_hole_diameter,
        "cap_screw_hole_diameter must be smaller than center_post_screw_hole_diameter so the screw bites into the cap");
}

// --- bearing dummy hardware (assembly preview; hidden parameters) -----------
assert(bearing_ring_width > 0, "bearing_ring_width must be > 0");
assert(2 * bearing_ring_width < (bearing_od - bearing_id) / 2 - eps,
    "bearing_ring_width too large: inner and outer races must not touch");
assert(bearing_ring_chamfer > 0 &&
    bearing_ring_chamfer < min(bearing_ring_width / 2, bearing_thickness / 2) - eps,
    "bearing_ring_chamfer must be > 0 and smaller than half the ring width and half the thickness");
assert(bearing_seal_recess >= 0 && bearing_seal_recess < bearing_thickness / 2 - eps,
    "bearing_seal_recess must be >= 0 and smaller than half the bearing thickness");

// --- screw dummy hardware (assembly preview; hidden parameters) -------------
if (screw_used) {
    assert(screw_head_diameter > 0, "screw_head_diameter must be > 0");
    assert(screw_head_height > 0, "screw_head_height must be > 0");
    assert(screw_shaft_diameter > 0, "screw_shaft_diameter must be > 0");
    assert(screw_length > 0, "screw_length must be > 0");
    assert(screw_head_crown_diameter > 0 && screw_head_crown_diameter < screw_head_diameter,
        "screw_head_crown_diameter must be between 0 and screw_head_diameter");
    assert(screw_head_crown_height > 0 && screw_head_crown_height < screw_head_height,
        "screw_head_crown_height must be between 0 and screw_head_height");
    assert(screw_drive_slot_width > 0, "screw_drive_slot_width must be > 0");
    assert(screw_drive_slot_length > screw_drive_slot_width + eps,
        "screw_drive_slot_length must be larger than screw_drive_slot_width");
    assert(screw_drive_slot_depth > 0 && screw_drive_slot_depth < screw_head_height - eps,
        "screw_drive_slot_depth must be > 0 and smaller than screw_head_height");
    assert(sqrt(pow(screw_drive_slot_length / 2, 2) + pow(screw_drive_slot_width / 2, 2))
            < screw_head_crown_radius + eps,
        "screw cross slot must fit inside the head crown face (screw_head_crown_diameter)");
    assert(screw_tip_chamfer >= 0 && screw_tip_chamfer < screw_shaft_radius,
        "screw_tip_chamfer must be >= 0 and smaller than half the shaft diameter (leave a flat tip face)");
    assert(screw_tip_chamfer < screw_length - eps,
        "screw_tip_chamfer must be smaller than screw_length (leave a straight shaft section)");
    assert(screw_shaft_diameter < screw_head_diameter,
        "screw_shaft_diameter must be smaller than screw_head_diameter");
    assert(screw_head_diameter <= center_post_screw_head_diameter + eps,
        str("screw_head_diameter (", screw_head_diameter,
            ") must fit the mount screw head pocket (center_post_screw_head_diameter ",
            center_post_screw_head_diameter, ")"));
    assert(screw_head_height <= center_post_screw_head_depth + eps,
        str("screw_head_height (", screw_head_height,
            ") must fit the mount screw head pocket depth (center_post_screw_head_depth ",
            center_post_screw_head_depth, ")"));
    assert(screw_shaft_diameter < center_post_screw_hole_diameter - eps,
        str("screw_shaft_diameter (", screw_shaft_diameter,
            ") must clear the center post screw hole (center_post_screw_hole_diameter ",
            center_post_screw_hole_diameter, ")"));
    assert(screw_shaft_diameter > cap_screw_hole_diameter + eps,
        str("screw_shaft_diameter (", screw_shaft_diameter,
            ") must exceed the cap pilot hole (cap_screw_hole_diameter ",
            cap_screw_hole_diameter, ") so the screw bites into it"));
    assert(screw_tip_z > cap_pilot_bottom_z + eps,
        str("screw_length (", screw_length,
            ") must reach into the cap pilot hole: tip z ", screw_tip_z,
            " must exceed the pilot hole start z ", cap_pilot_bottom_z));
    assert(screw_tip_z <= cap_top_z - 0.2 + eps,
        str("screw_length (", screw_length,
            ") must not break through the cap top: tip z ", screw_tip_z,
            " must stay at least 0.2 mm below the cap top z ", cap_top_z));
}
assert(bearing_od > bearing_id, "bearing_od must exceed bearing_id");
assert(gear_teeth >= 6 && floor(gear_teeth) == gear_teeth, "gear_teeth must be a whole number >= 6");
assert(gear_module > 0, "gear_module must be > 0");
assert(gear_pressure_angle > 0 && gear_pressure_angle < 90,
    "gear_pressure_angle must be between 0 and 90 deg");
assert(gear_addendum >= 0, "gear_addendum must be >= 0");
assert(gear_dedendum >= 0, "gear_dedendum must be >= 0");
assert(gear_flank_steps >= 1 && floor(gear_flank_steps) == gear_flank_steps,
    "gear_flank_steps must be a whole number >= 1");
assert(gear_thickness > 0 && gear_tip_chamfer >= 0 && gear_tip_chamfer * 2 + 0.1 < gear_thickness, "gear_tip_chamfer too large for gear_thickness");
assert(gear_ra - gear_tip_chamfer > gear_rf, "gear_tip_chamfer cuts past the tooth root");
assert(gear_to_mount_clearance >= 0, "gear_to_mount_clearance must be >= 0");
assert(gear_back_to_mount_face >= 0, "gear_back_to_mount_face must be >= 0");
assert(gear_back_pocket_depth >= 0, "gear_mount_overlap + gear_back_to_mount_face must be >= 0");
assert(gear_center_hole_to_center_post_edge >= 0,
    "gear_center_hole_to_center_post_edge must be >= 0");
assert(gear_back_pocket_r < gear_rf, "gear back pocket reaches the tooth roots");
assert(gear_bearing_pocket_r < gear_back_pocket_r, "bearing pocket must be smaller than the gear back pocket");
assert(gear_bearing_pocket_top > gear_back_pocket_depth, "bearing pocket has no height");
assert(gear_upper_recess_r > gear_center_hole_r, "gear upper recess must be wider than the center hole");
assert(gear_upper_recess_r < gear_bearing_pocket_r, "gear upper recess must be narrower than the bearing pocket");
assert(gear_ra > gear_r_start + eps,
    "gear tip radius must exceed the involute start radius (check gear_pressure_angle/addendum/dedendum/module)");
assert(gear_flank_start_angle > 0 && 2 * gear_flank_start_angle < gear_pitch_angle,
    "tooth roots would overlap: check gear_pressure_angle or gear tooth proportions");
assert(gear_flank_tip_angle > 0 && gear_flank_tip_angle < gear_flank_start_angle,
    "tooth tips would vanish or cross: check gear_pressure_angle, gear_addendum or gear_dedendum");
assert(gear_thickness > gear_center_hole_bottom_z + 0.2,
    str("gear_thickness (", gear_thickness, ") too small: the bearing pocket stack (overlap ",
        gear_mount_overlap, " + standoff ", center_post_standoff, " + bearing ", bearing_thickness,
        " + standoff ", center_post_standoff, ") leaves no room for the front wall"));
assert(gear_r_start > gear_center_hole_r, "gear center hole cuts through the teeth");
assert(!cap_used || gear_center_hole_r < cap_r - cap_outer_chamfer,
    "gear_center_hole_to_center_post_edge too large: the gear center hole must stay inside the cap footprint");

// --- crank feature (only checked when the crank is used) ----------------------
assert(!crank_active || (crank_hole_edge_distance > crank_counterbore_r + 0.1 &&
    gear_rf - crank_hole_edge_distance - crank_counterbore_r > gear_back_pocket_r + 0.1),
    str("crank counterbore must sit between the gear back pocket and the tooth roots (check crank_hole_edge_distance ",
        crank_hole_edge_distance, ", diameters and gear size)"));
assert(!crank_active || (crank_counterbore_diameter > crank_insert_head_diameter + 0.2),
    "crank_counterbore_diameter must exceed crank_insert_head_diameter by at least 0.2 mm");
assert(!crank_active || (crank_hole_diameter > crank_insert_shaft_diameter + 0.1),
    "crank_hole_diameter must exceed crank_insert_shaft_diameter");
assert(!crank_active || (crank_counterbore_depth > 0.5 && crank_counterbore_depth < gear_thickness - 0.5),
    "crank_counterbore_depth must leave a through section of the gear");
assert(!crank_active || (crank_insert_asm_z > 0.2),
    str("insert head would stick out of the gear back face: counterbore_depth - axial_clearance - head_height = ",
        crank_insert_asm_z, " (needs > 0.2)"));
assert(!crank_active || (crank_axial_clearance >= 0), "crank_axial_clearance must be >= 0");
assert(!crank_active || (crank_insert_head_chamfer >= 0.05 && crank_insert_head_height > crank_insert_head_chamfer + 0.1),
    "crank_insert_head_height must exceed crank_insert_head_chamfer (+0.1)");
assert(!crank_active || (crank_insert_head_r > crank_insert_shaft_r + 0.3),
    "insert head must be wider than the insert shaft");
assert(!crank_active || (crank_insert_length > crank_insert_head_height + crank_insert_top_cone_height + 0.5),
    "crank_insert_length too short");
assert(!crank_active || (crank_insert_top_cone_height >= 0.05 && crank_insert_top_cone_height < crank_insert_shaft_r - 0.2),
    "invalid crank_insert_top_cone_height (must leave a flat top face)");
assert(!crank_active || (crank_insert_flat > 0 && crank_insert_flat < crank_insert_shaft_r - 0.1),
    "crank_flat_offset leaves too little of the insert shaft (D-flat would cut too deep)");
assert(!crank_active || (crank_flat_offset > 0 && crank_flat_offset < crank_bore_r - 0.1),
    "crank_flat_offset leaves too little of the handle bore");
assert(!crank_active || (crank_shaft_clearance > 0 && crank_shaft_clearance < 1),
    "crank_shaft_clearance must be between 0 and 1 mm");
assert(!crank_active || (crank_insert_slot_width > 0.5 && crank_insert_slot_width <= crank_insert_shaft_diameter - 2.0),
    "crank_insert_slot_width too large: each snap leg needs at least 1 mm of material");
assert(!crank_active || (crank_insert_slot_floor > crank_insert_head_height + 0.3),
    "crank_insert_slot_floor must be above the insert head");
assert(!crank_active || (crank_snap_depth > 0.1), "crank_snap_depth must be positive");
assert(!crank_active || (crank_snap_catch_angle > 30 && crank_snap_catch_angle < 89),
    "crank_snap_catch_angle must be between 30 and 89 deg");
assert(!crank_active || (crank_snap_release_angle > 5 && crank_snap_release_angle < crank_snap_catch_angle),
    "crank_snap_release_angle must be between 5 deg and crank_snap_catch_angle");
assert(!crank_active || (crank_snap_pocket_z_lo > crank_handle_bore_lead_in + 0.2),
    "snap pockets would cut into the bore lead-in (increase crank_snap_z or reduce crank_handle_bore_lead_in)");
assert(!crank_active || (crank_snap_pocket_z_hi < crank_handle_bore_depth - 0.2),
    "snap pocket top too close to the bore ceiling (increase crank_handle_bore_depth)");
assert(!crank_active || (crank_handle_bore_depth < crank_style_h - 1.0),
    str("handle height (", crank_style_h, ") too small for the bore and snap pockets (needs > ", crank_handle_bore_depth + 1.0, ")"));
assert(!crank_active || (crank_handle_bore_lead_in > 0 && crank_handle_bore_lead_in < crank_snap_pocket_z_lo - 0.2),
    "invalid crank_handle_bore_lead_in");
assert(!crank_active || (crank_snap_barb_peak_i - crank_snap_barb_dz_lo > crank_insert_slot_floor + 0.5),
    "insert flex slot must reach below the snap barbs so the legs can flex");
assert(!crank_active || (crank_snap_barb_peak_i + crank_snap_barb_dz_hi <= crank_shaft_top_z + 0.01),
    str("snap barbs would run into the insert top cone: set crank_insert_length >= ",
        crank_snap_barb_peak_i + crank_snap_barb_dz_hi + crank_insert_top_cone_height,
        " (or reduce crank_snap_depth / gear_thickness / crank_snap_z)"));
assert(!crank_active || (crank_snap_barb_peak_i - crank_snap_barb_dz_lo > crank_insert_head_height),
    "snap barbs would overlap the insert head");
assert(!crank_active || (crank_snap_barb_angle > 5 && crank_snap_barb_angle < crank_snap_pocket_angle - 2),
    "crank_snap_barb_angle must be smaller than crank_snap_pocket_angle");
assert(!crank_active || (crank_snap_angle - crank_snap_pocket_half >= -eps &&
    crank_snap_angle + crank_snap_pocket_half < _crank_slot_limit_angle() &&
    (180 - crank_snap_angle) - crank_snap_pocket_half > 180 - _crank_slot_limit_angle()),
    "snap sector overlaps the flex slot / flat side (adjust crank_snap_angle or crank_snap_pocket_angle)");
// --- crank handle styles (checked for the selected crank_style only) ----------
assert(!crank_active || crank_style == "original" || crank_style == "stubby" || crank_style == "hex",
    str("Unknown crank_style '", crank_style, "' (use original, stubby or hex)"));
// original
assert(!crank_active || crank_style != "original" || (crank_handle_grip_scale > 0.4 && crank_handle_grip_scale < 3),
    "crank_handle_grip_scale out of range (original style)");
assert(!crank_active || crank_style != "original" || (_crank_grip_r(crank_snap_pocket_z_hi) > crank_snap_r_peak + 0.5),
    "original handle too thin around the snap pockets (increase crank_handle_grip_scale / height, or reduce snap depth)");
assert(!crank_active || crank_style != "original" || (_crank_grip_r(0) > crank_bore_r + crank_handle_bore_lead_in + 0.5),
    "original handle too thin at the bottom around the bore opening (increase crank_handle_grip_scale)");
// stubby
assert(!crank_active || crank_style != "stubby" || (crank_stubby_neck_r > crank_snap_r_peak + 0.5),
    "crank_stubby_neck_diameter too small: the neck must leave >= 0.5 mm wall around the snap pockets");
assert(!crank_active || crank_style != "stubby" || (crank_stubby_cap_r > crank_stubby_neck_r + 0.5 &&
    crank_stubby_cap_r > crank_stubby_top_r + 0.5 && crank_stubby_top_r > 0.3 * crank_stubby_cap_r),
    "crank_stubby diameters: need cap > neck + 0.5, cap > top + 0.5, top > 0.3 * cap");
assert(!crank_active || crank_style != "stubby" || (_crank_stubby_r(0) > crank_bore_r + crank_handle_bore_lead_in + 0.5),
    "stubby handle too thin at the bottom around the bore opening");
// hex
assert(!crank_active || crank_style != "hex" || (crank_hex_r_bottom > 0 && crank_hex_r_top > 0 && crank_hex_r_top <= crank_hex_r_bottom + eps),
    "crank_hex_top_across_flats must be > 0 and <= crank_hex_across_flats (top equal to or smaller than bottom)");
assert(!crank_active || crank_style != "hex" || (crank_hex_bottom_chamfer >= 0 && crank_hex_top_chamfer >= 0 &&
    crank_hex_top_chamfer < crank_hex_r_top - 0.5 && crank_hex_bottom_chamfer < crank_hex_r_bottom - 0.5),
    "crank_hex chamfers must be >= 0 and leave a flat top and bottom face");
assert(!crank_active || crank_style != "hex" || (crank_hex_bottom_chamfer + crank_hex_top_chamfer < crank_hex_height - 1.5),
    "crank_hex chamfers leave no straight section in the hex height");
assert(!crank_active || crank_style != "hex" || (_crank_hex_inradius(0) > crank_bore_r + crank_handle_bore_lead_in + 0.6),
    "crank_hex_across_flats too small at the bottom around the bore opening (increase crank_hex_across_flats or reduce the bottom chamfer)");
assert(!crank_active || crank_style != "hex" || (_crank_hex_inradius(min(crank_hex_height, crank_handle_bore_depth)) > crank_bore_r + 0.6),
    "crank_hex taper too strong: hex too narrow around the bore (increase crank_hex_top_across_flats / crank_hex_across_flats)");
assert(!crank_active || crank_style != "hex" || (_crank_hex_inradius(crank_snap_pocket_z_hi) > crank_snap_r_peak + 0.8),
    "crank_hex taper too strong: hex too narrow around the snap pockets (increase crank_hex_top_across_flats / crank_hex_across_flats or lower crank_hex_height)");

// --- finger hole feature (only checked when the finger hole is enabled) ------
assert(!finger_hole_enabled || (finger_hole_count >= 1 && floor(finger_hole_count) == finger_hole_count),
    str("finger_hole_count must be a whole number >= 1 (got ", finger_hole_count, ")"));
assert(!finger_hole_enabled || (finger_hole_diameter > 2),
    str("finger_hole_diameter must be > 2 mm (got ", finger_hole_diameter, ")"));
assert(!finger_hole_enabled || (finger_hole_chamfer >= 0),
    "finger_hole_chamfer must be >= 0");
assert(!finger_hole_enabled || (2 * finger_hole_chamfer < gear_thickness - 0.5),
    str("finger_hole_chamfer (", finger_hole_chamfer, ") too large: need 2 * chamfer < gear_thickness - 0.5 (",
        gear_thickness - 0.5, ")"));
assert(!finger_hole_enabled || (finger_hole_edge_distance > finger_hole_outer_r + 0.1),
    str("finger hole would cut into the tooth roots: finger_hole_edge_distance (", finger_hole_edge_distance,
        ") must exceed hole + chamfer radius (", finger_hole_outer_r, ") + 0.1 (",
        finger_hole_outer_r + 0.1, ")"));
assert(!finger_hole_enabled || (finger_hole_placement_radius - finger_hole_outer_r > gear_bearing_pocket_r + 0.1),
    str("finger hole would cut into the bearing pocket: gear_rf (", gear_rf, ") - edge distance (",
        finger_hole_edge_distance, ") leaves placement radius ", finger_hole_placement_radius,
        ", which must exceed hole + chamfer radius (", finger_hole_outer_r,
        ") + gear_bearing_pocket_r + 0.1 (", gear_bearing_pocket_r + finger_hole_outer_r + 0.1, ")"));
assert(!finger_hole_enabled || finger_hole_n <= 1 ||
    (finger_hole_spacing > 2 * finger_hole_outer_r + 0.1),
    str("finger holes would overlap: count ", finger_hole_count, " gives adjacent axis spacing ",
        finger_hole_spacing, " mm, which must exceed 2 * finger_hole_outer_r + 0.1 (",
        2 * finger_hole_outer_r + 0.1, ") (reduce finger_hole_count or the hole diameter/chamfer)"));
assert(!(finger_hole_enabled && crank_enabled) ||
    (min([for (p = finger_hole_centers) norm([p[0] - crank_cx, p[1] - crank_cy])])
        > finger_hole_outer_r + crank_counterbore_r + 0.1),
    str("finger hole overlaps the crank counterbore: increase the angular separation (finger_hole_angle ",
        finger_hole_angle, ", crank_hole_angle ", crank_hole_angle, ") or reduce the hole diameters/count"));

// --- pattern feature ----------------------------------------------------------
assert(gear_pattern == "none" || gear_pattern == "spiral" || gear_pattern == "radioactive" ||
    gear_pattern == "eccentric" || gear_pattern == "pinwheel" || gear_pattern == "sunburst" ||
    gear_pattern == "rosette" || gear_pattern == "cog",
    str("Unknown gear_pattern '", gear_pattern,
        "' (use none, spiral, radioactive, eccentric, pinwheel, sunburst, rosette or cog)"));
assert(gear_pattern_depth >= 0 && gear_pattern_depth <= 2 + eps,
    "gear_pattern_depth must be between 0 and 2 mm");
assert(gear_pattern_depth < gear_thickness - 0.5 + eps,
    "gear_pattern_depth must leave a solid gear body below the pattern (depth < gear_thickness - 0.5)");
assert(gear_pattern_line_width >= 0.4 && gear_pattern_line_width <= 3.0 + eps,
    "gear_pattern_line_width must be between 0.4 and 3.0 mm");
assert(gear_pattern_margin > 0.05 && gear_pattern_margin < gear_rf * 0.5,
    "gear_pattern_margin out of range (must leave a usable face area inside the tooth roots)");
assert(!pattern_active || (pattern_outer_r > pattern_inner_r + 4 * gear_pattern_line_width),
    str("Pattern area too small: outer radius ", pattern_outer_r, " must exceed inner radius ",
        pattern_inner_r, " by at least 4 * gear_pattern_line_width (reduce gear_pattern_margin / line width)"));
assert(!pattern_active || (gear_pattern_depth < gear_thickness - gear_back_pocket_depth - 0.2 + eps),
    str("gear_pattern_depth (", gear_pattern_depth, ") must stay above the gear back pocket ceiling (",
        gear_back_pocket_depth, "): need depth < gear_thickness - gear_back_pocket_depth - 0.2"));
assert(part != "gear_pattern_1" || (pattern_active && _pattern_slot_count() >= 1),
    "part='gear_pattern_1' needs a pattern with depth > 0 (set gear_pattern and gear_pattern_depth)");
assert(part != "gear_pattern_2" || (pattern_active && _pattern_slot_count() >= 2),
    str("part='gear_pattern_2' needs a two-color pattern with depth > 0 (selected pattern has ",
        _pattern_slot_count(), " pattern color layer(s))"));
assert(part != "print_plate_pattern_1" || (pattern_active && _pattern_slot_count() >= 1),
    "part='print_plate_pattern_1' needs a pattern with depth > 0 (set gear_pattern and gear_pattern_depth)");
assert(part != "print_plate_pattern_2" || (pattern_active && _pattern_slot_count() >= 2),
    str("part='print_plate_pattern_2' needs a two-color pattern with depth > 0 (selected pattern has ",
        _pattern_slot_count(), " pattern color layer(s))"));

// ============================================================================
//  2D helpers
// ============================================================================
// Involute function inv(a) = tan(a) - a, for angle a in degrees (result in radians)
function _inv(a_deg) = tan(a_deg) - a_deg * PI / 180;

// Polar angle (deg) of the tooth flank measured from the tooth centerline
function _flank_theta_deg(r, z, pa_deg, rb) =
    90 / z + (_inv(pa_deg) - _inv(acos(min(1, rb / r)))) * 180 / PI;

function _polar(r, a_deg) = [r * cos(a_deg), r * sin(a_deg)];

function _rot2(p, a_deg) = [p[0] * cos(a_deg) - p[1] * sin(a_deg), p[0] * sin(a_deg) + p[1] * cos(a_deg)];

// ----------------------------------------------------------------------------
//  Gear outline: true involute flanks, radial step from root to base circle
//  (when base circle > root circle), root arcs, tip lands. Tooth 0 is centerd
//  on +X, matching the exported STEP.
// ----------------------------------------------------------------------------
function gear_outline() =
    let (
        z = gear_teeth,
        rf = gear_rf,
        rb = gear_rb,
        ra = gear_ra,
        r_start = gear_r_start,
        pitch = gear_pitch_angle,
        a0 = gear_flank_start_angle,
        a_tip = gear_flank_tip_angle,
        n = gear_flank_steps,
        rs = [for (i = [0:n]) r_start + (ra - r_start) * i / n],
        as = [for (r = rs) _flank_theta_deg(r, z, gear_pressure_angle, rb)],
        // One tooth plus the root arc that follows it (tooth centerd on +X)
        unit = concat(
            [for (j = [0:gear_root_steps - 1])
                _polar(rf, -pitch + a0 + j * (pitch - 2 * a0) / gear_root_steps)],
            [_polar(rf, -a0)],
            gear_has_radial_step ? [_polar(rb, -a0)] : [],
            [for (i = [1:n]) _polar(rs[i], -as[i])],
            [for (j = [1:gear_tip_steps]) _polar(ra, -a_tip + 2 * a_tip * j / gear_tip_steps)],
            [for (i = [n:-1:0]) _polar(rs[i], as[i])],
            gear_has_radial_step ? [_polar(rf, a0)] : []
        )
    )
    [for (k = [0:z - 1]) for (p = unit) _rot2(p, k * pitch)];

// Meridian profile of the revolved solid that trims the tooth tips (tip
// chamfer). Both 45 deg cones pass exactly through (ra - c, 0)/(ra, c) and
// (ra, t - c)/(ra - c, t). The revolved "cylinder" is a curve_segments-gon that
// circumscribes the tip circle (radius ro) so that it never grazes the
// polygonal tooth tips; only the cones cut the gear.
function gear_tip_chamfer_profile() =
    let (ra = gear_ra, t = gear_thickness, c = gear_tip_chamfer,
         ro = ra / cos(180 / curve_segments) + 1 / 1000,
         d = ro - ra)
    [[0, 0], [ra - c, 0], [ro, c + d], [ro, t - c - d], [ra - c, t], [0, t]];

// ----------------------------------------------------------------------------
//  Mount disc meridian profile (with 45 deg chamfers)
// ----------------------------------------------------------------------------
function mount_disc_profile() =
    let (h = mount_thickness, r = mount_r, cb = mount_bottom_chamfer, ct = mount_top_chamfer)
    concat(
        [[0, -h]],
        cb > eps ? [[r - cb, -h], [r, -h + cb]] : [[r, -h]],
        ct > eps ? [[r, -ct], [r - ct, 0]] : [[r, 0]],
        [[0, 0]]
    );

// ----------------------------------------------------------------------------
//  Cap meridian profile
// ----------------------------------------------------------------------------
function cap_profile() =
    let (h = cap_height, r = cap_r, c = cap_outer_chamfer)
    c > eps
        ? [[0, 0], [r - c, 0], [r, c], [r, h - c], [r - c, h], [0, h]]
        : [[0, 0], [r, 0], [r, h], [0, h]];

// ============================================================================
//  Mount - Base
// ============================================================================
// One magnet pocket (plus its raised strip and vent window), magnet center on
// the +X axis. z range: magnet_pocket_bottom_z ... magnet_window_roof_z.
//   * cylindrical pocket for the magnet, roof at magnet_roof_z
//   * strip  = (circle intersected with a radial slot) going magnet_vent_step higher
//   * window = central square slot going one more magnet_vent_step higher
module magnet_pocket_cut() {
    w = magnet_slot_width;
    mr = magnet_r;
    translate([magnet_center_radius, 0, magnet_pocket_bottom_z]) {
        // cylindrical pocket for the magnet
        cylinder(h = magnet_keyhole_depth, r = mr);
        // raised radial strip above the pocket roof (circle clipped to slot width)
        translate([0, 0, magnet_keyhole_depth - eps])
            intersection() {
                cylinder(h = magnet_vent_step + eps, r = mr);
                linear_extrude(height = magnet_vent_step + eps)
                    translate([-mr, -w / 2]) square([2 * mr, w]);
            }
        // central square vent window above the strip
        translate([0, 0, magnet_keyhole_depth + magnet_vent_step - eps])
            linear_extrude(height = magnet_vent_step + eps)
                translate([-w / 2, -w / 2]) square([w, w]);
    }
}

// Solid volume kept for the slight inner-edge retention roof of one press-in
// magnet hole, in magnet-centered coordinates (local +X is radially outward,
// local -X is toward the mount axis). The roof is a circular cap over the
// inner side of the hole opening, flush with the mount top face, with a sloped
// underside tapering from press_in_roof_thickness at the hole wall to
// press_in_roof_tip_thickness at the free edge.
module _press_in_roof_keepout() {
    R = magnet_r;
    big = R + 2;
    bottom = -press_in_roof_thickness - 1;
    top = 2;
    h = top - bottom;
    a = press_in_roof_plane_intercept;
    theta = press_in_roof_plane_angle;
    translate([magnet_center_radius, 0, 0])
        intersection() {
            // cap footprint; overlaps the hole wall slightly so it fuses cleanly
            translate([0, 0, bottom])
                cylinder(h = h, r = R + 0.5);
            // inner side only: local x <= x_chord
            translate([-(R + 1), -big, bottom])
                cube([press_in_roof_chord_x + R + 1, 2 * big, h]);
            // region above the sloped underside plane z = a + slope * x
            rotate([0, -theta, 0])
                translate([-big, -big, a * cos(theta)])
                    cube([2 * big, 2 * big, 2 * big]);
        }
}

// One press-in magnet hole (open at the mount top face down to the bottom
// wall), with optional outer-edge vent/glue relief slot and inner-edge
// retention roof. Magnet center on the +X axis, local mount coordinates (top
// face at z = 0).
module press_in_magnet_hole_cut() {
    cut_h = -magnet_pocket_bottom_z + 1;
    w = press_in_vent_slot_width;
    xc = press_in_vent_center_offset;
    difference() {
        union() {
            translate([magnet_center_radius, 0, magnet_pocket_bottom_z])
                cylinder(h = cut_h, r = magnet_r);
            if (press_in_vent_slots) {
                // radial slot on the outer side (+X) only, ending in a round vent
                translate([magnet_center_radius, 0, magnet_pocket_bottom_z]) {
                    translate([magnet_r - 0.5, -w / 2, 0])
                        cube([xc - (magnet_r - 0.5), w, cut_h]);
                    translate([xc, 0, 0])
                        cylinder(h = cut_h, r = press_in_vent_r);
                }
            }
        }
        if (press_in_roof_active) _press_in_roof_keepout();
    }
}

// One drive tooth on top of the center post, before rotation.
// Local frame: tooth centerd on +X, z = 0 at the post top.
// The outer and inner faces are drafted cones; the two radial side faces lean
// inward by center_post_teeth_taper degrees, pivoting on the post top plane.
module _drive_tooth_profile(half_angle, taper_deg, height) {
    L = 4 * post_r;
    H = 3 * height;
    difference() {
        intersection() {
            // outer conical face (half-facet twist keeps its facet vertices off
            // the tooth side planes, avoiding degenerate tangencies)
            rotate([0, 0, 180 / curve_segments])
                cylinder(h = height, r1 = post_r, r2 = post_r - height * tan(taper_deg));
            // tilted half-space for the side face at +half_angle
            rotate([0, 0, half_angle]) rotate([taper_deg, 0, 0])
                translate([-L, -L, 0]) cube([2 * L, L, H]);
            // tilted half-space for the side face at -half_angle
            rotate([0, 0, -half_angle]) rotate([-taper_deg, 0, 0])
                translate([-L, 0, 0]) cube([2 * L, L, H]);
        }
        // inner conical face (= screw hole continued through the teeth)
        rotate([0, 0, 180 / curve_segments])
            cylinder(h = H, r1 = tooth_inner_r, r2 = tooth_inner_r + H * tan(taper_deg));
    }
}

module center_post_teeth() {
    for (k = [0:center_post_teeth - 1])
        rotate([0, 0, center_post_teeth_rotation + k * 360 / center_post_teeth])
            translate([0, 0, post_top_z])
                _drive_tooth_profile(tooth_half_angle, center_post_teeth_taper, center_post_teeth_height);
}

module mount_screw_cuts() {
    z_head_floor = mount_bottom_z + center_post_screw_head_depth;
    z_funnel_top = z_head_floor + center_post_screw_head_taper_height;
    // screw head pocket from the bottom
    translate([0, 0, mount_bottom_z - 1])
        cylinder(h = center_post_screw_head_depth + 1, r = screw_head_r);
    // conical funnel (optional)
    if (center_post_screw_head_taper_height > eps)
        translate([0, 0, z_head_floor])
            cylinder(h = center_post_screw_head_taper_height, r1 = screw_head_r, r2 = hole_r);
    // clearance hole up to the post top (the teeth continue it upward)
    translate([0, 0, z_funnel_top])
        cylinder(h = post_top_z - z_funnel_top, r = hole_r);
}

// Clip post meridian profile (r, z), local z = 0 at the barb bottom: a steep
// underside catch ramp followed by a long tapered lead-in back to post_r.
function clip_barb_profile() =
    let (rb = post_r - 0.5, r0 = post_r - 0.05, d = clip_barb_r,
        c = clip_barb_catch_height, l = clip_barb_lead_in_height)
    [[rb, 0], [r0, 0], [d, c], [r0, c + l], [rb, c + l]];

// One snap barb bump on the outer post wall, centered on +X.
module _clip_barb_sector() {
    h = clip_barb_catch_height + clip_barb_lead_in_height;
    intersection() {
        rotate_extrude() polygon(clip_barb_profile());
        linear_extrude(height = h + 2 * eps)
            translate([0, 0, -eps])
                polygon([[0, 0],
                    _polar(clip_barb_r + 2, -clip_barb_angle / 2),
                    _polar(clip_barb_r + 2, clip_barb_angle / 2)]);
    }
}

// Slotted two-arm snap post. Arms extend from the bearing shoulder to the
// clip top; two opposite barbs on +/-X snap over the gear front face.
module clip_post_body() {
    w = center_post_slot_width;
    h = clip_post_top_z - center_post_standoff + eps;
    difference() {
        union() {
            translate([0, 0, center_post_standoff - eps])
                cylinder(h = h, r = post_r);
            translate([0, 0, clip_barb_bottom_z]) {
                _clip_barb_sector();
                rotate([0, 0, 180]) _clip_barb_sector();
            }
        }
        // vertical slot splitting the post into two flexible arms
        translate([-w / 2, -4 * post_r, center_post_standoff - eps])
            cube([w, 8 * post_r, h + 1]);
    }
}

module mount_base() {
    difference() {
        union() {
            // base disc with outer chamfers
            rotate_extrude() polygon(mount_disc_profile());
            // bearing shoulder
            cylinder(h = center_post_standoff, r = shoulder_r);
            if (center_post_clip) {
                // slotted snap post (retains the gear directly)
                clip_post_body();
            } else {
                // center post
                cylinder(h = post_top_z, r = post_r);
                // drive teeth on top of the post
                center_post_teeth();
            }
        }
        // magnet pockets (embedded) or press-in holes
        for (i = [0:num_magnets - 1])
            rotate([0, 0, magnet_start_angle + i * 360 / num_magnets]) {
                if (press_in_active)
                    press_in_magnet_hole_cut();
                else
                    magnet_pocket_cut();
            }
        // screw pocket, funnel and clearance hole (screwed post only)
        if (screw_used) mount_screw_cuts();
    }
}

// ============================================================================
//  Mount - Cap
// ============================================================================
// Annular solid with a 45 deg chamfer on its outer bottom edge, revolved
// about Z. Local z: 0 ... h; outer radius post_r (+chamfer at the bottom).
function cap_recess_meridian() =
    let (h = center_post_teeth_height, r = post_r, c = cap_recess_chamfer)
    c > eps
        ? [[0, 0], [r + c, 0], [r, c], [r, h], [0, h]]
        : [[0, 0], [r, 0], [r, h], [0, h]];

// One drive recess in the cap underside, centerd on +X, before rotation.
// A sector of the annulus [cap_recess_r_in, post_r] cut upward from the bore
// ceiling, with a 45 deg chamfer on its outer opening edge (z local to the
// bore ceiling).
module _cap_drive_recess() {
    half = tooth_half_angle;
    R = post_r + cap_recess_chamfer + 2;
    twist = 180 / curve_segments; // keep ring facet vertices off the sector planes
    translate([0, 0, cap_bore_depth]) {
        intersection() {
            // chamfered ring
            difference() {
                rotate([0, 0, twist]) rotate_extrude() polygon(cap_recess_meridian());
                translate([0, 0, -1])
                    rotate([0, 0, twist])
                        cylinder(h = center_post_teeth_height + 2, r = cap_recess_r_in);
            }
            // angular sector
            linear_extrude(height = center_post_teeth_height + eps)
                polygon([[0, 0], _polar(R, -half), _polar(R, half)]);
        }
    }
}

module cap() {
    difference() {
        // cap body with outer chamfers
        rotate_extrude() polygon(cap_profile());
        // bore over the center post, with chamfered opening
        cylinder(h = cap_bore_depth, r = cap_bore_r);
        if (cap_bore_chamfer > eps)
            cylinder(h = cap_bore_chamfer, r1 = cap_bore_r + cap_bore_chamfer, r2 = cap_bore_r);
        // drive recesses that receive the post teeth
        for (k = [0:center_post_teeth - 1])
            rotate([0, 0, center_post_teeth_rotation + k * 360 / center_post_teeth])
                _cap_drive_recess();
        // screw pilot hole from the bore ceiling (blind hole below the roof)
        if (screw_used)
            translate([0, 0, cap_bore_depth])
                cylinder(h = cap_screw_hole_depth, r = cap_screw_hole_r);
    }
}

// ============================================================================
//  Gear
// ============================================================================
// Gear blank: involute profile extruded over gear_thickness and trimmed by the
// revolved tip-chamfer profile (45 deg chamfers on all tooth tip edges).
module gear_blank() {
    if (gear_tip_chamfer > eps) {
        intersection() {
            linear_extrude(height = gear_thickness) polygon(gear_outline());
            // half-facet twist keeps the revolved facet vertices off the tooth
            // tip vertices, avoiding degenerate tangencies in the boolean
            rotate([0, 0, 180 / curve_segments])
                rotate_extrude() polygon(gear_tip_chamfer_profile());
        }
    } else {
        linear_extrude(height = gear_thickness) polygon(gear_outline());
    }
}

// Gear solid without any face pattern (base gear + crank hole when enabled).
// The pattern feature carves its inlays out of this and adds them back as
// colored pattern objects; with no pattern this is the complete gear.
module gear_core() {
    difference() {
        gear_blank();
        // back pocket that wraps around the mount flange
        translate([0, 0, -1])
            cylinder(h = gear_back_pocket_depth + 1, r = gear_back_pocket_r);
        // bearing press-fit pocket
        cylinder(h = gear_bearing_pocket_top, r = gear_bearing_pocket_r);
        // upper relief recess (wall thickness = bearing_wall_thickness)
        translate([0, 0, gear_bearing_pocket_top])
            cylinder(h = center_post_standoff + eps, r = gear_upper_recess_r);
        // center hole through the front face
        translate([0, 0, gear_center_hole_bottom_z])
            cylinder(h = gear_thickness - gear_center_hole_bottom_z + 1, r = gear_center_hole_r);
        // crank hole: counterbore from the back face + through hole (feature)
        if (crank_enabled) gear_crank_hole_cut();
        // finger hole: chamfered through hole for spinning by fingertip (feature)
        if (finger_hole_enabled) gear_finger_hole_cut();
    }
}

// ============================================================================
//  FEATURES
// ============================================================================
// ----------------------------------------------------------------------------
//  Crank (feature)
//    * gear      : stepped crank hole (counterbore from the back, through hole)
//    * crank_handle : grip knob with a D-shaped blind bore and two undercut snap
//                     pockets; prints standing on its bottom face (z = 0)
//    * crank_insert : snap-in rivet (head + D-shaped shaft split into two flex
//                     legs with barbs); prints lying on its D-flat
//
//  Crank-local frames (axis on +Z, D-flat facing -Y):
//    * handle : z = 0 at the face that sits on the gear front face
//    * insert : z = 0 at the bottom of the head
//  In the assembly the handle sits at z = gear_thickness and the insert head
//  bottom at z = crank_insert_asm_z.
// ----------------------------------------------------------------------------

// ---- numeric helpers ---------------------------------------------------------
// Index i of the table segment [i, i+1] containing x (table x ascending)
function _seg_index(tab, x) =
    let (cand = [for (i = [1:len(tab) - 2]) if (tab[i][0] <= x) i])
    len(cand) == 0 ? 0 : cand[len(cand) - 1];

// Piecewise-linear interpolation of a [[x, y], ...] table
function _pwl(tab, x) =
    let (i = _seg_index(tab, x), x0 = tab[i][0], x1 = tab[i + 1][0], y0 = tab[i][1], y1 = tab[i + 1][1])
    y0 + (y1 - y0) * (x - x0) / (x1 - x0);

// Finite-difference tangent for cubic Hermite interpolation
function _tangent(tab, i) =
    let (n = len(tab),
         h0 = i > 0 ? tab[i][0] - tab[i - 1][0] : 1,
         h1 = i < n - 1 ? tab[i + 1][0] - tab[i][0] : 1,
         d0 = i > 0 ? (tab[i][1] - tab[i - 1][1]) / h0 : 0,
         d1 = i < n - 1 ? (tab[i + 1][1] - tab[i][1]) / h1 : 0)
    i == 0 ? d1 : i == n - 1 ? d0 : (h1 * d0 + h0 * d1) / (h0 + h1);

// C1 cubic Hermite interpolation of a [[x, y], ...] table (x ascending)
function _hermite(tab, x) =
    let (i = _seg_index(tab, x), x0 = tab[i][0], x1 = tab[i + 1][0], h = x1 - x0,
         t = max(0, min(1, (x - x0) / h)),
         y0 = tab[i][1], y1 = tab[i + 1][1], m0 = _tangent(tab, i), m1 = _tangent(tab, i + 1))
    (2 * t * t * t - 3 * t * t + 1) * y0 + (t * t * t - 2 * t * t + t) * h * m0
    + (-2 * t * t * t + 3 * t * t) * y1 + (t * t * t - t * t) * h * m1;

// ---- crank handle grip profile ------------------------------------------------
// Outer radius of the handle versus height above its bottom face, sampled from
// the Fusion crank (27 control points, z in mm at the nominal 25 mm height).
// The curve is C1-interpolated, scaled in z by crank_handle_height / 25 and in
// radius by crank_handle_grip_scale.
function crank_grip_table() = [
    [0.00, 6.2910], [1.00, 6.3132], [2.00, 6.3211], [3.00, 6.3092], [4.00, 6.2671],
    [5.00, 6.1715], [6.00, 5.9525], [7.00, 5.3421], [8.00, 4.4181], [9.00, 3.8406],
    [10.00, 3.4846], [11.00, 3.2504], [12.00, 3.0989], [13.00, 3.0176], [14.00, 3.0132],
    [15.00, 3.1139], [16.00, 3.3518], [17.00, 3.7094], [18.00, 4.1194], [19.00, 4.5206],
    [20.00, 4.8704], [21.00, 5.1328], [22.00, 5.2673], [23.00, 5.2214], [24.00, 4.9208],
    [24.50, 4.6410], [25.00, 4.2482]
];

function _crank_grip_r(z_h) =
    crank_handle_grip_scale * _hermite(crank_grip_table(), z_h * 25 / crank_handle_height);

function _crank_grip_max_r() = crank_handle_grip_scale * 6.3211; // table maximum (z_h = 2)

function _crank_handle_profile_pts() =
    let (h = crank_handle_height, n = 72)
    concat([[0, 0]], [for (i = [0:n]) let (z = h * i / n) [max(0.2, _crank_grip_r(z)), z]], [[0, h]]);

// ---- alternative handle styles -----------------------------------------------
// Stubby: short, thick-necked mushroom knob. Profile through control points,
// C1-interpolated like the original: base -> slight belly -> thick neck ->
// wide cap -> flat top.
function _crank_stubby_table() =
    let (h = crank_stubby_height, nb = 6.30, nr = crank_stubby_neck_r, cr = crank_stubby_cap_r, tr = crank_stubby_top_r)
    [[0, nb], [0.09 * h, nb + 0.12], [0.24 * h, nb - 0.45 * (nb - nr)], [0.42 * h, nr],
     [0.60 * h, nr + 0.45 * (cr - nr)], [0.76 * h, cr], [0.90 * h, cr - 0.38 * (cr - tr)], [h, tr]];

function _crank_stubby_r(z) = _hermite(_crank_stubby_table(), z);

function _crank_stubby_max_r() = max([for (i = [0:40]) _crank_stubby_r(crank_stubby_height * i / 40)]);

function _crank_stubby_profile_pts() =
    let (h = crank_stubby_height, n = 48)
    concat([[0, 0]], [for (i = [0:n]) let (z = h * i / n) [max(0.2, _crank_stubby_r(z)), z]], [[0, h]]);

// Hex: hexagonal knob - a hexagonal prism with chamfered ends and an optional
// taper. The body is the convex hull of coaxial regular-hexagon slices, so all
// faces are planar. Inradius profile: bottom chamfer (45 deg) -> straight/tapered
// body -> top chamfer (45 deg).
function _crank_hex_inradius(z) =
    let (rb = crank_hex_r_bottom, rt = crank_hex_r_top, cb = crank_hex_bottom_chamfer,
         ct = crank_hex_top_chamfer, h = crank_hex_height)
    z <= cb ? (rb - cb) + z
    : z >= h - ct ? (rt - ct) + (h - z)
    : rb + (rt - rb) * (z - cb) / max(0.001, h - ct - cb);

// Circumradius at the bottom (the farthest hexagon corner from the axis)
function _crank_hex_max_r() = crank_hex_r_bottom / cos(30);

// Regular hexagon with the given inradius (distance between opposite flats)
function _crank_hex_pts(inradius) =
    [for (i = [0:5]) _polar(inradius / cos(30), crank_hex_rotation + 60 * i)];

// ---- half-space cutters ------------------------------------------------------
// Region y >= a + b*z for z in [z0, z1] (large in x and y)
module _halfspace_y_ge(a, b, z0, z1) {
    L = 80;
    zh = (z1 - z0) / 2 + 2 + abs(b) * L;
    translate([0, a, 0]) rotate([-atan2(b, 1), 0, 0])
        translate([-L, 0, -zh]) cube([2 * L, L + 20, 2 * zh]);
}

// ---- gear crank hole ---------------------------------------------------------
// Stepped hole in the gear: counterbore from the back face, through hole to the front
module gear_crank_hole_cut() {
    translate([crank_cx, crank_cy, -1])
        cylinder(h = crank_counterbore_depth + 1, r = crank_counterbore_r);
    translate([crank_cx, crank_cy, crank_counterbore_depth])
        cylinder(h = gear_thickness - crank_counterbore_depth + 1, r = crank_hole_r);
}

// ---- gear finger hole --------------------------------------------------------
// One or more simple through holes in the gear, evenly spaced around the gear
// axis, with 45 deg chamfers on the front and back face edges. Chamfer cones
// start eps outside the faces so the cylinder and cone cutters overlap cleanly,
// and pass exactly through the nominal face opening radius r + chamfer at
// z = 0 and z = gear_thickness.
module gear_finger_hole_cut() {
    r = finger_hole_r;
    c = finger_hole_chamfer;
    t = gear_thickness;
    for (p = finger_hole_centers)
        translate([p[0], p[1], 0]) {
            // straight through bore
            translate([0, 0, -eps]) cylinder(h = t + 2 * eps, r = r);
            if (c > eps) {
                // 45 deg chamfer at the back face (z = 0)
                translate([0, 0, -eps])
                    cylinder(h = c + eps, r1 = r + c + eps, r2 = r);
                // 45 deg chamfer at the front face (z = t)
                translate([0, 0, t - c])
                    cylinder(h = c + eps, r1 = r, r2 = r + c + eps);
            }
        }
}

// ---- crank handle ------------------------------------------------------------
// D-shaped blind bore with 45 deg lead-in (the flat faces -Y)
module _crank_handle_bore_cut() {
    rb = crank_bore_r;
    li = crank_handle_bore_lead_in;
    fo = crank_flat_offset;
    dep = crank_handle_bore_depth;
    ov = 0.05; // overlap so the lead-in cone ends inside the bore void
    twist = 180 / curve_segments; // keeps bore facet edges off the radial pocket planes
    // D-shaped bore: cylinder clipped by the flat plane y = -fo
    intersection() {
        translate([0, 0, -1]) rotate([0, 0, twist]) cylinder(h = dep + 1, r = rb);
        translate([-60, -fo, -2]) cube([120, 60 + rb + 2, dep + 4]);
    }
    // lead-in cone; the flat side is beveled by the plane y = -(fo + li - z)
    if (li > eps) intersection() {
        rotate([0, 0, twist]) cylinder(h = li + ov, r1 = rb + li, r2 = rb - ov);
        _halfspace_y_ge(-(fo + li), 1, -1, li + 1);
    }
}

// Two undercut snap pockets in the bore wall (sectors of a double-cone groove).
// The revolved groove ring starts at rb0 < bore radius so the two pocket
// cutters never meet on the axis (that would leave a non-manifold axis edge);
// the inner part is inside the bore void anyway.
module _crank_handle_snap_pockets() {
    rb = crank_bore_r;
    rb0 = rb - 0.5;
    R = crank_snap_r_peak;
    zlo = crank_snap_pocket_z_lo;
    zp = crank_snap_z;
    zhi = crank_snap_pocket_z_hi;
    half = crank_snap_pocket_half;
    Rw = R + 2;
    twist = 180 / curve_segments; // keep groove facet vertices off the sector planes
    // extend the two cone lines inward along the same lines to rb0
    zlo_ext = zlo - (rb - rb0) / crank_snap_mc;
    zhi_ext = zhi + (rb - rb0) / crank_snap_mr;
    for (a = [crank_snap_angle, 180 - crank_snap_angle])
        rotate([0, 0, a])
            intersection() {
                rotate([0, 0, twist]) rotate_extrude()
                    polygon([[rb0, zlo_ext], [R, zp], [rb0, zhi_ext]]);
                translate([0, 0, zlo_ext - 1])
                    linear_extrude(height = zhi_ext - zlo_ext + 2)
                        polygon([[0, 0], _polar(Rw, -half), _polar(Rw, half)]);
            }
}

// ---- crank handle bodies (before the common bore + snap pocket cuts) ---------
// Every style provides at least the lower hub (r >= 6.3 at z = 0) that houses
// the D-bore and the two snap pockets.
module _crank_body_original() {
    // Fusion grip knob: surface of revolution from the sampled profile
    rotate_extrude() polygon(_crank_handle_profile_pts());
}

module _crank_body_stubby() {
    rotate_extrude() polygon(_crank_stubby_profile_pts());
}

module _crank_body_hex() {
    rb = crank_hex_r_bottom; // nominal inradius at the bottom
    rt = crank_hex_r_top; // nominal inradius at the top
    cb = crank_hex_bottom_chamfer;
    ct = crank_hex_top_chamfer;
    h = crank_hex_height;
    t = 0.01; // slice thickness
    // The (inradius, z) profile is concave, so the hull of these thin slices is
    // exactly the chamfered, tapered hexagonal solid.
    hull() {
        if (cb > eps) {
            linear_extrude(height = t) polygon(_crank_hex_pts(_crank_hex_inradius(0)));
            translate([0, 0, cb - t]) linear_extrude(height = t) polygon(_crank_hex_pts(rb));
        } else {
            linear_extrude(height = t) polygon(_crank_hex_pts(rb));
        }
        if (ct > eps) {
            translate([0, 0, h - ct]) linear_extrude(height = t) polygon(_crank_hex_pts(rt));
            translate([0, 0, h - t]) linear_extrude(height = t) polygon(_crank_hex_pts(_crank_hex_inradius(h)));
        } else {
            translate([0, 0, h - t]) linear_extrude(height = t) polygon(_crank_hex_pts(rt));
        }
    }
}

module crank_handle_body() {
    if (crank_style == "stubby") _crank_body_stubby();
    else if (crank_style == "hex") _crank_body_hex();
    else _crank_body_original();
}

module crank_handle() {
    difference() {
        crank_handle_body();
        _crank_handle_bore_cut();
        _crank_handle_snap_pockets();
    }
}

// ---- crank insert ------------------------------------------------------------
// Angle (deg) where the straight barb side edge from the outer arc point
// (R, ao) to the shaft point (rs, ai) reaches the buried radius re
function _crank_barb_ext_angle(R, ao, ai, rs, re) =
    let (po = _polar(R, ao), pi = _polar(rs, ai), d = [pi[0] - po[0], pi[1] - po[1]],
         dd = d[0] * d[0] + d[1] * d[1])
    dd < 1e-12 ? ao :
        let (pd = pi[0] * d[0] + pi[1] * d[1], disc = pd * pd - dd * (rs * rs - re * re),
             t = (-pd - sqrt(max(0, disc))) / dd, // smaller root: first crossing of radius re
             pe = [pi[0] + t * d[0], pi[1] + t * d[1]])
        atan2(pe[1], pe[0]);

// Taper of the barb outer arc below its widest point: fraction of half-width
// lost at normalized height s = 0 (root) ... 1 (widest point), measured from
// the Fusion insert (the barb starts across the full pocket width and narrows).
function _crank_barb_taper(s) =
    _pwl([[0, 0], [0.084, 0], [0.189, 0.154], [0.354, 0.375], [0.519, 0.565],
          [0.683, 0.731], [0.848, 0.878], [0.946, 0.960], [1.0, 1.0]], s);

// Internal shape constants of the barb plan shape (measured from the Fusion part)
function _crank_barb_inner_shift() = 0.56; // deg of shaft-side half width lost at the widest point
function _crank_barb_lead_s() = 0.78; // where the shaft-side taper starts (catch zone)
function _crank_barb_yb() = crank_snap_r_peak * sin(crank_snap_angle - crank_snap_barb_half);
// angle between the flex slot edge and the +X axis, measured on the shaft
function _crank_slot_limit_angle() = acos(min(1, crank_insert_slot_width / 2 / crank_insert_shaft_r));

// Barb outer radius at insert-local height z (double cone: catch below, release above)
function _crank_barb_outer_r(z) =
    let (zp = crank_snap_barb_peak_i, R = crank_snap_r_peak)
    z <= zp ? R - (zp - z) * crank_snap_mc : R - (z - zp) * crank_snap_mr;

// Half-angle (deg, relative to the barb center) of the outer arc at height z
function _crank_barb_outer_half(z) =
    let (zp = crank_snap_barb_peak_i, dz = crank_snap_barb_dz_lo,
         s = max(0, min(1, (z - (zp - dz)) / dz)),
         R = _crank_barb_outer_r(z))
    z <= zp
        ? crank_snap_pocket_half - (crank_snap_pocket_half - crank_snap_barb_half) * _crank_barb_taper(s)
        : crank_snap_angle - asin(min(1, _crank_barb_yb() / R));

// Half-angle (deg, relative to the barb center) where the barb meets the shaft
function _crank_barb_inner_half(z) =
    let (zp = crank_snap_barb_peak_i, dzlo = crank_snap_barb_dz_lo, dzhi = crank_snap_barb_dz_hi,
         s = (z - (zp - dzlo)) / dzlo, u = max(0, min(1, (z - zp) / dzhi)),
         shift = _crank_barb_inner_shift(),
         tip_half = crank_snap_angle - asin(min(1, _crank_barb_yb() / crank_insert_shaft_r)),
         peak_half = crank_snap_pocket_half - shift)
    z <= zp
        ? crank_snap_pocket_half - shift * max(0, min(1, (s - _crank_barb_lead_s()) / (1 - _crank_barb_lead_s())))
        : peak_half + (tip_half - peak_half) * u;

// Cross-section of one barb at insert-local height z, relative to the barb
// center: outer arc (lo -> hi) followed by the inner arc buried in the shaft
// (hi -> lo), both arcs sampled with the same number of points.
function _crank_barb_ring(z) =
    let (rs = crank_insert_shaft_r, re = rs - 0.35,
         R = _crank_barb_outer_r(z),
         bo = _crank_barb_outer_half(z),
         bi = _crank_barb_inner_half(z),
         em = 6, // segments per arc
         ae_hi = _crank_barb_ext_angle(R, bo, bi, rs, re),
         ae_lo = _crank_barb_ext_angle(R, -bo, -bi, rs, re))
    concat(
        [for (j = [0:em]) _polar(R, -bo + 2 * bo * j / em)],
        [for (j = [0:em]) _polar(re, ae_hi - (ae_hi - ae_lo) * j / em)]
    );

// Loft stations along the barb: 10 in the catch zone (s = 0 ... 1) and 8 in
// the release zone. The last release station stops at u = 0.99 so the barb tip
// (radius shaft_r + 1% of the barb depth) always stays strictly outside the
// shaft cylinder and merges into it transversally, for any insert length.
function _crank_barb_stations() =
    let (zp = crank_snap_barb_peak_i, dzlo = crank_snap_barb_dz_lo, dzhi = crank_snap_barb_dz_hi)
    concat(
        [for (s = [0, 0.06, 0.14, 0.25, 0.38, 0.52, 0.66, 0.79, 0.9, 1.0]) zp - dzlo * (1 - s)],
        [for (u = [0.08, 0.18, 0.3, 0.43, 0.57, 0.71, 0.85, 0.99]) zp + dzhi * u]
    );

// One snap barb as a lofted solid (polyhedron), centerd on +X
module _crank_barb() {
    zs = _crank_barb_stations();
    rings = [for (z = zs) _crank_barb_ring(z)];
    nz = len(rings);
    m = len(rings[0]); // 2 * (arc segments + 1)
    h = m / 2; // points per arc
    pts = [for (i = [0:nz - 1]) for (p = rings[i]) [p[0], p[1], zs[i]]];
    sides = [for (i = [0:nz - 2]) for (k = [0:m - 1])
        let (k2 = (k + 1) % m) [i * m + k, i * m + k2, (i + 1) * m + k2, (i + 1) * m + k]];
    bot = [for (k = [0:h - 2]) [k, m - 1 - k, m - 2 - k, k + 1]];
    ot = (nz - 1) * m;
    top = [for (k = [0:h - 2]) [ot + k, ot + k + 1, ot + m - 2 - k, ot + m - 1 - k]];
    polyhedron(points = pts, faces = concat(sides, bot, top), convexity = 8);
}

module _crank_insert_barbs() {
    for (a = [crank_snap_angle, 180 - crank_snap_angle])
        rotate([0, 0, a]) _crank_barb();
}

// Cutter for the D-flat on the -Y side of the insert, beveled at the bottom
// (head chamfer) and top (lead-in cone) so the part prints lying on that flat.
module _crank_insert_flat_cut() {
    L = crank_insert_length;
    big = crank_insert_head_r + 2;
    // Stop the bevels 0.002 mm short of the head-chamfer and top-cone seams;
    // exact coincidence there makes the boolean produce degenerate triangles.
    b1 = crank_insert_head_chamfer - 0.002;
    b2 = crank_insert_top_cone_height - 0.002;
    fo = crank_insert_flat;
    // Extend both 45 deg bevels past the bottom (z = 0) and top (z = L)
    // faces: a cutter corner exactly on a face plane produces tiny sliver
    // triangles at some insert lengths (e.g. 13.3 and 13.4 mm).
    pts = [[-big, -1], [-(fo - b1 - 1), -1], [-fo, b1], [-fo, L - b2],
           [-(fo - b2 - 1), L + 1], [-big, L + 1]];
    // polygon (u, v) -> 3D (x from extrusion, y = u, z = v)
    rotate([0, 0, 90]) rotate([90, 0, 0])
        linear_extrude(height = 2 * big, center = true) polygon(pts);
}

// Crank insert, modeled with its axis along +Z and the D-flat facing -Y,
// z = 0 at the bottom of the head.
module crank_insert() {
    hh = crank_insert_head_height;
    hr = crank_insert_head_r;
    ch = crank_insert_head_chamfer;
    sr = crank_insert_shaft_r;
    L = crank_insert_length;
    tc = crank_insert_top_cone_height;
    big = L + 2;
    difference() {
        union() {
            // head with 45 deg lead-in chamfer
            cylinder(h = ch, r1 = hr - ch, r2 = hr);
            translate([0, 0, ch]) cylinder(h = hh - ch, r = hr);
            // shaft
            translate([0, 0, hh]) cylinder(h = L - tc - hh, r = sr);
            // top lead-in cone
            translate([0, 0, L - tc]) cylinder(h = tc, r1 = sr, r2 = sr - tc);
            // snap barbs on the two flex legs
            _crank_insert_barbs();
        }
        // D-flat with bottom/top bevels
        _crank_insert_flat_cut();
        // flex slot between the two legs
        translate([-crank_insert_slot_width / 2, -big, crank_insert_slot_floor])
            cube([crank_insert_slot_width, 2 * big, big]);
    }
}

// Crank insert in print orientation: lying on its D-flat (z = 0), footprint
// centerd on the origin, axis along Y.
module crank_insert_print() {
    translate([0, crank_insert_length / 2, crank_insert_flat])
        rotate([90, 0, 0]) crank_insert();
}
// ----------------------------------------------------------------------------
//  Pattern (feature)
//    * front face carries a thin inlaid pattern for multi-color printing
//    * gear_body : gear_core minus the pattern inlays (recess from the front face)
//    * _pattern_slot_inlay(k) : pattern color layer k (1 or 2) filling that recess
//
//  Pattern-local frame: XY is the gear front face, +Z points out of the face.
//  All pattern geometry is clipped in 2D to the full-thickness face annulus
//  (inside the tooth roots, outside the bearing pocket + margin, clear of the
//  crank hole) and extruded exactly gear_pattern_depth from the front face.
//  gear_body is gear_core minus those prisms, so body + inlays reconstruct the
//  exact original gear solid and never touch the back-pockets or thin front wall.
// ----------------------------------------------------------------------------

// Number of pattern color layers (objects) for the selected pattern
function _pattern_slot_count() =
    gear_pattern == "spiral" ? 2
    : gear_pattern == "sunburst" ? 2
    : gear_pattern == "pinwheel" ? 2
    : gear_pattern == "rosette" ? 2
    : gear_pattern == "radioactive" ? 1
    : gear_pattern == "eccentric" ? 1
    : gear_pattern == "cog" ? 1 : 0;

// ---- 2D pattern helpers ------------------------------------------------------
function _pat_arc(r, a0, a1, n) =
    [for (i = [0:n]) _polar(r, a0 + (a1 - a0) * i / n)];

function _pat_arc_steps(span_deg) = max(2, ceil(abs(span_deg) / 360 * curve_segments));

// Closed stroke polygon around an open polyline (flat end caps)
function _pat_stroke_pts(pts, width) =
    let (n = len(pts), hw = width / 2)
    concat(
        [for (i = [0:n - 1])
            let (p0 = pts[max(0, i - 1)], p1 = pts[min(n - 1, i + 1)],
                 d = [p1[0] - p0[0], p1[1] - p0[1]],
                 l = max(1e-9, sqrt(d[0] * d[0] + d[1] * d[1])),
                 nx = -d[1] / l, ny = d[0] / l)
            [pts[i][0] + nx * hw, pts[i][1] + ny * hw]],
        [for (i = [n - 1:-1:0])
            let (p0 = pts[max(0, i - 1)], p1 = pts[min(n - 1, i + 1)],
                 d = [p1[0] - p0[0], p1[1] - p0[1]],
                 l = max(1e-9, sqrt(d[0] * d[0] + d[1] * d[1])),
                 nx = -d[1] / l, ny = d[0] / l)
            [pts[i][0] - nx * hw, pts[i][1] - ny * hw]]
    );

// ---- pattern shape builders (slot 1 / slot 2 are separate color layers) -----
// Two-arm Archimedean spiral: one arm per color layer; the radial pitch adapts
// to the stroke width so the arms never touch.
function _pat_spiral_arm_pts(r0, r1, a0, turns, width, n) =
    let (hw = width / 2)
    concat(
        [for (i = [0:n]) let (t = i / n, a = a0 + 360 * turns * t, r = r0 + (r1 - r0) * t)
            _polar(r + hw, a)],
        [for (i = [n:-1:0]) let (t = i / n, a = a0 + 360 * turns * t, r = r0 + (r1 - r0) * t)
            _polar(r - hw, a)]
    );

module _pat_spiral(slot) {
    w = gear_pattern_line_width;
    r0 = pattern_inner_r + w;
    r1 = pattern_outer_r - w;
    span = r1 - r0;
    turns = min(3.5, span / (2 * (w + max(0.6, 0.45 * w))));
    n = max(24, ceil(turns * curve_segments));
    for (arm = [0, 1])
        if ((slot == 1 && arm == 0) || (slot == 2 && arm == 1))
            polygon(_pat_spiral_arm_pts(r0, r1, 180 * arm, turns, w, n));
}

// Classic trefoil: hub ring around the center hole and three 60 degree blades.
module _pat_radioactive(slot) {
    if (slot == 1) {
        w = gear_pattern_line_width;
        hub_r = max(pattern_inner_r + 1.5 * w, 0.22 * pattern_outer_r);
        blade_in = max(hub_r + 1.4 * w, 0.36 * pattern_outer_r);
        blade_out = pattern_outer_r + 0.2;
        half = 30;
        n = _pat_arc_steps(2 * half);
        circle(r = hub_r);
        for (k = [0:2])
            rotate([0, 0, k * 120])
                polygon(concat(
                    _pat_arc(blade_out, -half, half, n),
                    [for (i = [n:-1:0]) _polar(blade_in, -half + 2 * half * i / n)]
                ));
    }
}

// Three equal ring outlines, each eccentric from the gear axis (3-fold symmetric).
module _pat_eccentric(slot) {
    if (slot == 1) {
        w = gear_pattern_line_width;
        R = pattern_outer_r;
        e = 0.40 * R;
        rho = 0.50 * R;
        for (k = [0:2])
            rotate([0, 0, k * 120])
                translate([e, 0])
                    difference() {
                        circle(r = rho + w / 2);
                        circle(r = rho - w / 2);
                    }
    }
}

// Six curved pinwheel vanes, alternating color layers.
module _pat_pinwheel(slot) {
    w = 1.6 * gear_pattern_line_width;
    r0 = max(pattern_inner_r + 0.5 * w, 0.24 * pattern_outer_r);
    r1 = pattern_outer_r + 0.5 * w;
    sweep = 75;
    n = 32;
    for (k = [0:5])
        if ((slot == 1 && k % 2 == 0) || (slot == 2 && k % 2 == 1)) {
            cpts = [for (i = [0:n])
                let (t = i / n, r = r0 + (r1 - r0) * t, a = k * 60 + sweep * t)
                _polar(r, a)];
            polygon(_pat_stroke_pts(cpts, w));
        }
}

// Inner ring plus 16 tapered rays, alternating color layers.
module _pat_sunburst(slot) {
    w = gear_pattern_line_width;
    n_rays = 16;
    r_start = max(pattern_inner_r + 1.5 * w, 0.30 * pattern_outer_r);
    r_end = pattern_outer_r + 1;
    if (slot == 1)
        circle(r = pattern_inner_r + 1.0 * w);
    for (k = [0:n_rays - 1])
        if ((slot == 1 && k % 2 == 0) || (slot == 2 && k % 2 == 1))
            rotate([0, 0, k * 360 / n_rays])
                polygon([[r_start, -w / 2], [r_end, -0.85 * w], [r_end, 0.85 * w], [r_start, w / 2]]);
}

// Six tapered petals around the axis, alternating color layers.
function _pat_petal_pts(r0, r1, hw, n) =
    let (left = [for (i = [1:n - 1])
                    let (t = i / n, x = r0 + (r1 - r0) * t, y = hw * pow(sin(180 * t), 0.65))
                    [x, y]],
         right = [for (i = [n - 1:-1:1])
                    let (t = i / n, x = r0 + (r1 - r0) * t, y = hw * pow(sin(180 * t), 0.65))
                    [x, -y]])
    concat([[r0, 0]], left, [[r1, 0]], right);

module _pat_rosette(slot) {
    n_pet = 6;
    r0 = pattern_inner_r + 0.5 * gear_pattern_line_width;
    r1 = pattern_outer_r + 0.2;
    hw = 0.20 * pattern_outer_r;
    for (k = [0:n_pet - 1])
        if ((slot == 1 && k % 2 == 0) || (slot == 2 && k % 2 == 1))
            rotate([0, 0, k * 360 / n_pet])
                polygon(_pat_petal_pts(r0, r1, hw, 28));
}

// Toothed cog ring with 12 chunky teeth (echoes the gear teeth).
module _pat_cog(slot) {
    if (slot == 1) {
        R = pattern_outer_r;
        n_teeth = 12;
        r_in = 0.64 * R;
        r_root = 0.84 * R;
        r_tip = R + 1;
        a_root = 8;
        a_tip = 5;
        union() {
            difference() {
                circle(r = r_root);
                circle(r = r_in);
            }
            for (k = [0:n_teeth - 1])
                rotate([0, 0, k * 360 / n_teeth])
                    polygon([
                        [r_root - 0.5, -r_root * tan(a_root)],
                        [r_tip, -r_tip * tan(a_tip)],
                        [r_tip, r_tip * tan(a_tip)],
                        [r_root - 0.5, r_root * tan(a_root)]
                    ]);
        }
    }
}

module _pat_slot_2d(slot) {
    if (gear_pattern == "spiral") _pat_spiral(slot);
    else if (gear_pattern == "radioactive") _pat_radioactive(slot);
    else if (gear_pattern == "eccentric") _pat_eccentric(slot);
    else if (gear_pattern == "pinwheel") _pat_pinwheel(slot);
    else if (gear_pattern == "sunburst") _pat_sunburst(slot);
    else if (gear_pattern == "rosette") _pat_rosette(slot);
    else if (gear_pattern == "cog") _pat_cog(slot);
}

// Safe face area: annulus between the full-thickness front wall and the tooth
// roots, minus a clearance ring around the crank hole when the crank is
// enabled and around every finger hole when the finger hole is enabled.
module _pattern_clip_2d() {
    difference() {
        circle(r = pattern_outer_r);
        circle(r = pattern_inner_r);
        if (crank_enabled)
            translate([crank_cx, crank_cy]) circle(r = pattern_crank_keepout_r);
        if (finger_hole_enabled)
            for (p = finger_hole_centers)
                translate([p[0], p[1]]) circle(r = pattern_finger_keepout_r);
    }
}

// 2D shape of one color layer in the gear frame (rotated + clipped)
module _pattern_slot_shape(slot) {
    intersection() {
        rotate([0, 0, gear_pattern_rotation]) _pat_slot_2d(slot);
        _pattern_clip_2d();
    }
}

// Inlay solid for one color layer: exact prism of gear_pattern_depth at the
// gear front face (top flush with z = gear_thickness)
module _pattern_slot_inlay(slot) {
    translate([0, 0, gear_thickness - gear_pattern_depth])
        linear_extrude(height = gear_pattern_depth) _pattern_slot_shape(slot);
}

// Matching recess cutter (extends 1 mm past the front face for a clean cut)
module _pattern_slot_cut(slot) {
    translate([0, 0, gear_thickness - gear_pattern_depth])
        linear_extrude(height = gear_pattern_depth + 1) _pattern_slot_shape(slot);
}

module _pattern_cut() {
    if (pattern_active) {
        _pattern_slot_cut(1);
        if (_pattern_slot_count() >= 2)
            _pattern_slot_cut(2);
    }
}

// Gear body with the pattern inlays carved out as a recess from the front face
module gear_body() {
    if (pattern_active)
        difference() {
            gear_core();
            _pattern_cut();
        }
    else
        gear_core();
}

// Colored composite: body + all pattern color layers, aligned in gear frame.
// Exported as 3MF, OpenSCAD preserves the object colors on the union faces;
// exported as STL, the union is the complete (single-color) patterned gear.
module gear_with_pattern() {
    color(pattern_body_preview_color) gear_body();
    if (pattern_active) {
        color(pattern_color_1_preview_color) _pattern_slot_inlay(1);
        if (_pattern_slot_count() >= 2)
            color(pattern_color_2_preview_color) _pattern_slot_inlay(2);
    }
}

// Face-down print orientation: front face (pattern) on the bed at z = 0,
// back face up so the back cutaways open upward without bridges.
module _gear_print_face_down() {
    translate([0, 0, gear_thickness]) rotate([180, 0, 0]) gear_with_pattern();
}

// Body-only face-down gear (used by print_plate_body / print_plate) and the
// matching pattern layers at the print-plate gear position (row 1, origin).
module _gear_body_print_face_down() {
    translate([0, 0, gear_thickness]) rotate([180, 0, 0]) gear_body();
}

module _print_plate_pattern_layer(slot) {
    // same x position as the gear in print_plate_body: origin with crank parts
    // (two-row layout), shifted in the base one-row layout (crank disabled)
    translate([plate_gear_pos_x, 0, gear_thickness]) rotate([180, 0, 0]) _pattern_slot_inlay(slot);
}

// ============================================================================
//  Assembly / layout
// ============================================================================
// Dummy hardware for the assembly view (references only, not printed)
module _bearing_ring(r_in, r_out, h, c) {
    rotate_extrude()
        polygon([
            [r_in + c, 0], [r_out - c, 0], [r_out, c], [r_out, h - c],
            [r_out - c, h], [r_in + c, h], [r_in, h - c], [r_in, c]
        ]);
}

// Steel inner and outer races of the 608 bearing preview.
module _bearing_dummy() {
    z0 = gear_mount_overlap + center_post_standoff;
    translate([0, 0, z0]) {
        _bearing_ring(bearing_id / 2, bearing_inner_race_outer_r,
            bearing_thickness, bearing_ring_chamfer);
        _bearing_ring(bearing_outer_race_inner_r, bearing_od / 2,
            bearing_thickness, bearing_ring_chamfer);
    }
}

// Black rubber shields filling the full radial gap between the races (where
// the balls would sit), inset from both bearing faces. Radii match the race
// boundaries exactly, with no radial overlap, so the cut faces in
// assembly_section meet cleanly instead of z-fighting.
module _bearing_seals_dummy() {
    z0 = gear_mount_overlap + center_post_standoff;
    translate([0, 0, z0 + bearing_seal_recess])
        difference() {
            cylinder(h = bearing_seal_height, r = bearing_outer_race_inner_r);
            translate([0, 0, -eps])
                cylinder(h = bearing_seal_height + 2 * eps,
                    r = bearing_inner_race_outer_r);
        }
}

module _magnets_dummy() {
    z0 = mount_assembly_z + magnet_pocket_bottom_z;
    for (i = [0:num_magnets - 1])
        rotate([0, 0, magnet_start_angle + i * 360 / num_magnets])
            translate([magnet_center_radius, 0, z0])
                // Nominal magnet size centered in the pocket; the hole offset only
                // changes the printed pocket diameter, so the gap/overlap is visible.
                cylinder(h = magnet_nominal_thickness, r = magnet_nominal_diameter / 2);
}

// Pan-head screw meridian profile (r, z), local z = 0 at the head bearing
// face (seated against the pocket ceiling). The head extends down to
// -screw_head_height; the shaft runs up through the post clearance hole and
// into the cap pilot hole to screw_length. The crown is a quarter-ellipse
// from the flat crown face to the cylindrical outer side.
function _screw_profile() =
    let (
        hr = screw_head_radius,
        cr = screw_head_crown_radius,
        h = screw_head_height,
        ch = screw_head_crown_height,
        sr = screw_shaft_radius,
        L = screw_length,
        tc = screw_tip_chamfer,
        n = max(3, ceil(curve_segments / 16)),
        crown_arc = [for (i = [1:n])
            [cr + (hr - cr) * sin(90 * i / n), -h + ch * (1 - cos(90 * i / n))]],
        tip = tc > eps ? [[sr - tc, L]] : []
    )
    concat(
        [[0, -h], [cr, -h]],
        crown_arc,
        [[hr, 0], [sr, 0], [sr, L - tc]],
        tip,
        [[0, L]]
    );

module _screw_dummy() {
    translate([0, 0, screw_seat_z])
        difference() {
            rotate_extrude() polygon(_screw_profile());
            // Plain cross-slot recess cut into the flat crown face (bottom of
            // the head); both arms start below the face and stop at depth.
            for (a = [0, 90])
                rotate([0, 0, a])
                    translate([
                        -screw_drive_slot_length / 2,
                        -screw_drive_slot_width / 2,
                        -screw_head_height - eps
                    ])
                        cube([
                            screw_drive_slot_length,
                            screw_drive_slot_width,
                            screw_drive_slot_depth + eps
                        ]);
        }
}

module assembly() {
    if (pattern_active)
        gear_with_pattern();
    else
        color([0.24, 0.52, 0.78]) gear_core();
    color(mount_preview_color)
        translate([0, 0, mount_assembly_z]) mount_base();
    if (cap_used)
        color(cap_preview_color)
            translate([0, 0, cap_assembly_z]) cap();
    if (crank_enabled) {
        color(crank_handle_preview_color)
            translate([crank_cx, crank_cy, gear_thickness]) crank_handle();
        color(crank_insert_preview_color)
            translate([crank_cx, crank_cy, crank_insert_asm_z]) crank_insert();
    }
    if (show_hardware) {
        color([0.55, 0.55, 0.58]) _bearing_dummy();
        color([0.12, 0.12, 0.14]) _bearing_seals_dummy();
        color([0.20, 0.20, 0.22]) _magnets_dummy();
        if (screw_used) color([0.55, 0.55, 0.58]) _screw_dummy();
    }
}

// Vertical mid-plane cross-section (preview only): keep the x <= 0 half so
// the cut plane x = 0 passes through the assembly axis (and the first magnet
// at the default magnet_start_angle = 90). Intersecting each solid with the
// keep-half box leaves a solid capped cut face; callers emit one top-level
// statement per component so lazy-union 3MF export keeps the preview colors.
module _section_cut() {
    s = 4 * (gear_ra + max(mount_r, cap_r) + abs(crank_cx) + abs(crank_cy)
        + max(crank_handle_half_x, crank_insert_length)) + 100;
    intersection() {
        children();
        translate([-s, -s, -s]) cube([s, 2 * s, 2 * s]);
    }
}

// Positioned print-plate parts, shared by print_plate_body() and the colored
// top-level print_plate output. Every part is oriented for printing:
//   mount : upright, bottom on the bed, magnet pockets subtracted and opening upward
//   cap   : flipped top-down so the bore, drive recesses and screw hole open upward
//   gear  : front face on the bed (flipped) so every back cutaway opens upward;
//           with a pattern, the pattern slab sits on the bed (z = 0..depth)
//   crank handle : standing on its bottom face
//   crank insert : lying on its D-flat
module _print_plate_mount() {
    if (crank_enabled)
        translate([plate_mount_x, plate_y2, mount_thickness]) mount_base();
    else
        translate([0, 0, mount_thickness]) mount_base();
}

module _print_plate_cap() {
    if (crank_enabled)
        translate([plate_row2_cap_x, plate_y2, cap_height]) rotate([180, 0, 0]) cap();
    else
        translate([plate_cap_x, 0, cap_height]) rotate([180, 0, 0]) cap();
}

module _print_plate_gear_body() {
    translate([plate_gear_pos_x, 0, 0]) _gear_body_print_face_down();
}

module _print_plate_crank_handle() {
    translate([plate_handle_x, plate_y2, 0]) crank_handle();
}

module _print_plate_crank_insert() {
    translate([plate_insert_x, plate_y2, 0]) crank_insert_print();
}

// Print-plate layout without the pattern inlays. The gear body is always face
// down (cutaways open upward, pattern recess at z = 0 if active); pattern layers
// are exported separately as print_plate_pattern_1/2 and fill that recess.
module print_plate_body() {
    _print_plate_mount();
    if (cap_used) _print_plate_cap();
    _print_plate_gear_body();
    if (crank_enabled) {
        _print_plate_crank_handle();
        _print_plate_crank_insert();
    }
}

module print_plate() {
    print_plate_body();
    if (pattern_active) {
        color(pattern_color_1_preview_color) _print_plate_pattern_layer(1);
        if (_pattern_slot_count() >= 2)
            color(pattern_color_2_preview_color) _print_plate_pattern_layer(2);
    }
}

// ============================================================================
//  Top-level output
// ============================================================================
// Every component (and every pattern color layer) is emitted as its own
// top-level statement. With OpenSCAD's experimental "lazy-union" feature
// enabled (GUI: Preferences -> Features -> lazy-union; CLI: --enable
// lazy-union), a 3MF export keeps each statement as a separate object/part so
// the slicer can assign a filament per part (cap, mount, gear body, pattern
// layers, crank, ...). Without lazy-union the statements are implicitly
// unioned into the same single solid as before.
if (part == "mount") translate([0, 0, mount_thickness]) mount_base();
if (part == "cap" && cap_used) cap();
if (part == "gear" && !pattern_active) gear_core();
if (part == "gear" && pattern_active) color(pattern_body_preview_color) gear_body();
if (part == "gear" && pattern_active)
    color(pattern_color_1_preview_color) _pattern_slot_inlay(1);
if (part == "gear" && pattern_active && _pattern_slot_count() >= 2)
    color(pattern_color_2_preview_color) _pattern_slot_inlay(2);
if (part == "gear_body") gear_body();
if (part == "gear_pattern_1") color(pattern_color_1_preview_color) _pattern_slot_inlay(1);
if (part == "gear_pattern_2") color(pattern_color_2_preview_color) _pattern_slot_inlay(2);
if (part == "crank_handle") crank_handle();
if (part == "crank_insert") crank_insert_print();

// Assembly view (preview only; separate parts under lazy-union)
if (part == "assembly" && !pattern_active) color([0.24, 0.52, 0.78]) gear_core();
if (part == "assembly" && pattern_active) color(pattern_body_preview_color) gear_body();
if (part == "assembly" && pattern_active)
    color(pattern_color_1_preview_color) _pattern_slot_inlay(1);
if (part == "assembly" && pattern_active && _pattern_slot_count() >= 2)
    color(pattern_color_2_preview_color) _pattern_slot_inlay(2);
if (part == "assembly") color(mount_preview_color) translate([0, 0, mount_assembly_z]) mount_base();
if (part == "assembly" && cap_used) color(cap_preview_color) translate([0, 0, cap_assembly_z]) cap();
if (part == "assembly" && crank_enabled)
    color(crank_handle_preview_color) translate([crank_cx, crank_cy, gear_thickness]) crank_handle();
if (part == "assembly" && crank_enabled)
    color(crank_insert_preview_color) translate([crank_cx, crank_cy, crank_insert_asm_z]) crank_insert();
if (part == "assembly" && show_hardware) color([0.55, 0.55, 0.58]) _bearing_dummy();
if (part == "assembly" && show_hardware)
    color([0.12, 0.12, 0.14]) _bearing_seals_dummy();
if (part == "assembly" && show_hardware) color([0.20, 0.20, 0.22]) _magnets_dummy();
if (part == "assembly" && show_hardware && screw_used) color([0.55, 0.55, 0.58]) _screw_dummy();

// Cross-section view (preview only; vertical cut at x = 0 through the
// assembly axis, keeping the x <= 0 half; separate parts under lazy-union)
if (part == "assembly_section" && !pattern_active)
    color([0.24, 0.52, 0.78]) _section_cut() gear_core();
if (part == "assembly_section" && pattern_active)
    color(pattern_body_preview_color) _section_cut() gear_body();
if (part == "assembly_section" && pattern_active)
    color(pattern_color_1_preview_color) _section_cut() _pattern_slot_inlay(1);
if (part == "assembly_section" && pattern_active && _pattern_slot_count() >= 2)
    color(pattern_color_2_preview_color) _section_cut() _pattern_slot_inlay(2);
if (part == "assembly_section")
    color(mount_preview_color)
        _section_cut() translate([0, 0, mount_assembly_z]) mount_base();
if (part == "assembly_section" && cap_used)
    color(cap_preview_color)
        _section_cut() translate([0, 0, cap_assembly_z]) cap();
if (part == "assembly_section" && crank_enabled)
    color(crank_handle_preview_color)
        _section_cut() translate([crank_cx, crank_cy, gear_thickness]) crank_handle();
if (part == "assembly_section" && crank_enabled)
    color(crank_insert_preview_color)
        _section_cut() translate([crank_cx, crank_cy, crank_insert_asm_z]) crank_insert();
if (part == "assembly_section" && show_hardware)
    color([0.55, 0.55, 0.58]) _section_cut() _bearing_dummy();
if (part == "assembly_section" && show_hardware)
    color([0.12, 0.12, 0.14]) _section_cut() _bearing_seals_dummy();
if (part == "assembly_section" && show_hardware)
    color([0.20, 0.20, 0.22]) _section_cut() _magnets_dummy();
if (part == "assembly_section" && show_hardware && screw_used)
    color([0.55, 0.55, 0.58]) _section_cut() _screw_dummy();

// Exploded assembly view (preview only; separate parts under lazy-union).
// The stack runs along +Z in assembly order with exploded_gap between parts.
if (part == "assembly_exploded" && !pattern_active)
    color([0.24, 0.52, 0.78]) translate([0, 0, exploded_gear_shift]) gear_core();
if (part == "assembly_exploded" && pattern_active)
    color(pattern_body_preview_color)
        translate([0, 0, exploded_gear_shift]) gear_body();
if (part == "assembly_exploded" && pattern_active)
    color(pattern_color_1_preview_color)
        translate([0, 0, exploded_gear_shift]) _pattern_slot_inlay(1);
if (part == "assembly_exploded" && pattern_active && _pattern_slot_count() >= 2)
    color(pattern_color_2_preview_color)
        translate([0, 0, exploded_gear_shift]) _pattern_slot_inlay(2);
if (part == "assembly_exploded")
    color(mount_preview_color)
        translate([0, 0, mount_assembly_z + exploded_mount_shift]) mount_base();
if (part == "assembly_exploded" && cap_used)
    color(cap_preview_color)
        translate([0, 0, cap_assembly_z + exploded_cap_shift]) cap();
if (part == "assembly_exploded" && crank_enabled)
    color(crank_handle_preview_color)
        translate([crank_cx, crank_cy, gear_thickness + exploded_handle_shift])
            crank_handle();
if (part == "assembly_exploded" && crank_enabled)
    color(crank_insert_preview_color)
        translate([crank_cx, crank_cy, crank_insert_asm_z + exploded_insert_shift])
            crank_insert();
if (part == "assembly_exploded" && show_hardware)
    color([0.55, 0.55, 0.58])
        translate([0, 0, exploded_bearing_shift]) _bearing_dummy();
if (part == "assembly_exploded" && show_hardware)
    color([0.12, 0.12, 0.14])
        translate([0, 0, exploded_bearing_shift]) _bearing_seals_dummy();
if (part == "assembly_exploded" && show_hardware)
    color([0.20, 0.20, 0.22])
        translate([0, 0, exploded_magnets_shift]) _magnets_dummy();
if (part == "assembly_exploded" && show_hardware && screw_used)
    color([0.55, 0.55, 0.58])
        translate([0, 0, exploded_screw_shift]) _screw_dummy();

// Print plate: all parts in their print-ready orientations (mount upright,
// cap flipped top-down, gear front face down, crank handle standing, crank
// insert lying on its D-flat).
if (part == "print_plate")
    color(mount_preview_color) _print_plate_mount();
if (part == "print_plate" && cap_used)
    color(cap_preview_color) _print_plate_cap();
if (part == "print_plate" && !pattern_active)
    color([0.24, 0.52, 0.78]) _print_plate_gear_body();
if (part == "print_plate" && pattern_active)
    color(pattern_body_preview_color) _print_plate_gear_body();
if (part == "print_plate" && pattern_active)
    color(pattern_color_1_preview_color) _print_plate_pattern_layer(1);
if (part == "print_plate" && pattern_active && _pattern_slot_count() >= 2)
    color(pattern_color_2_preview_color) _print_plate_pattern_layer(2);
if (part == "print_plate" && crank_enabled)
    color(crank_handle_preview_color) _print_plate_crank_handle();
if (part == "print_plate" && crank_enabled)
    color(crank_insert_preview_color) _print_plate_crank_insert();

if (part == "print_plate_body") print_plate_body();
if (part == "print_plate_pattern_1")
    color(pattern_color_1_preview_color) _print_plate_pattern_layer(1);
if (part == "print_plate_pattern_2")
    color(pattern_color_2_preview_color) _print_plate_pattern_layer(2);

if (part != "assembly" && part != "assembly_exploded" && part != "assembly_section" &&
    part != "mount" && part != "cap" &&
    part != "gear" && part != "gear_body" && part != "gear_pattern_1" && part != "gear_pattern_2" &&
    part != "crank_handle" && part != "crank_insert" && part != "print_plate" &&
    part != "print_plate_body" && part != "print_plate_pattern_1" && part != "print_plate_pattern_2")
    assert(false, str("Unknown part '", part,
        "' (use assembly, assembly_exploded, assembly_section, mount, cap, gear, gear_body, gear_pattern_1, gear_pattern_2, crank_handle, crank_insert, print_plate, print_plate_body, print_plate_pattern_1 or print_plate_pattern_2)"));
