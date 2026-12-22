// ============================================================================
//  Magnetic Fridge Gears  --  parametric OpenSCAD conversion of the Fusion 360
//  design "Magnet Gear - Back Screwed" (Mount - Base, Mount - Cap and Gear).
//
//  Units: millimetres / degrees.
//
//  Three printed parts:
//    * mount : base that holds the magnets (paused print) and the center post
//    * cap   : press-fits over the post teeth and is screwed on from the back
//    * gear  : spur gear with back cutaways for the mount flange and bearing
//
//  Parts are modelled in the coordinate system of the original Fusion exports:
//    * mount : top face at z = 0, body below, post pointing +z
//    * cap   : bottom (bore) face at z = 0, top face at z = cap_height
//    * gear  : back face at z = 0, front face at z = gear_thickness
//  "assembly" places them exactly like "Magnet Gear - Combined.step".
//
//  See README.md for a parameter reference and print notes.
// ============================================================================

/* [Part] */
// Which output to generate: assembly (preview), mount, cap, gear, or print_plate (all parts laid out for printing)
part = "assembly"; // [assembly, mount, cap, gear, print_plate]
show_hardware = true; // Show dummy bearing + magnets in the assembly view only
print_plate_spacing = 4; // Gap between parts when part = "print_plate"
curve_segments = 96; // Facets per full circle (raise for smoother STLs)

/* [Mount - Base] */
mount_diameter = 35; // Outer diameter of the mount base
mount_thickness = 5.5; // Total base height, top face to bottom (Fusion: enclosed_mount_thickness)
mount_bottom_chamfer = 0.6; // 45 deg chamfer on the outer bottom edge
mount_top_chamfer = 1.077; // 45 deg chamfer on the outer top edge
num_magnets = 3; // Number of magnets embedded in the base
magnet_diameter = 10.1; // Magnet diameter (pocket is printed to this size)
magnet_thickness = 2.0; // Magnet thickness (2.9 for 10x3 magnets)
magnet_extra_height = 0.7; // Pocket height above the magnet before the roof (Fusion: tol_enclosed_magnet_height)
magnet_bottom_wall_thickness = 0.2; // Material between magnet pocket bottom and bottom of the mount
magnet_center_radius = 10.7375; // Radius at which the magnet centres sit
magnet_start_angle = 90; // Angle of the first magnet centre (deg from +X)
magnet_slot_width = 3.1939; // Width of the keyhole slot and vent window over each magnet (= magnet_diameter / sqrt(10))
magnet_vent_step = 0.4; // Height of each of the two vent steps above the magnet pocket roof

/* [Mount - Center Post] */
center_post_standoff = 0.6; // Height of the bearing shoulder above the mount top face (Fusion: center_post_standoff)
bearing_wall_thickness = 1.5; // Radial width of the bearing shoulder; also radial wall kept around the gear's upper recess
center_post_top_height = 1.2; // How far the post top rises above the gear front face
center_post_screw_hole_diameter = 3.9; // Clearance hole through the whole post (must be <= bearing_id - 0.6)
center_post_screw_head_diameter = 7.2; // Pocket diameter for the screw head (Fusion: center_post_screw_hole_shoulder_diameter)
center_post_screw_head_depth = 3.5; // Depth of the screw head pocket, measured from the bottom of the mount
center_post_screw_head_taper_height = 0.6; // Height of the conical funnel from the head pocket down to the screw hole
center_post_teeth = 4; // Number of drive teeth on the post top (and matching recesses in the cap)
center_post_teeth_gap_angle = 40; // Angular gap between teeth; tooth width = 360/teeth - gap
center_post_teeth_height = 1.5; // Tooth height above the post top / depth of cap recesses
center_post_teeth_taper = 7; // Draft angle on every tooth face (deg)
center_post_teeth_rotation = 45; // Angle of the first tooth centre (deg)

/* [Bearing] */
bearing_od = 21.9; // Bearing outer diameter
bearing_id = 7.95; // Bearing inner diameter (also sets the center post outer diameter)
bearing_thickness = 7.0; // Bearing thickness

/* [Gear] */
gear_teeth = 15; // Number of teeth
gear_module = 5; // Module (mm)
gear_pressure_angle = 20; // Pressure angle (deg)
gear_addendum = 1.0; // Addendum in modules (tip radius = pitch radius + addendum * module)
gear_dedendum = 1.25; // Dedendum in modules (root radius = pitch radius - dedendum * module)
gear_thickness = 10; // Gear thickness, back face to front face
gear_tip_chamfer = 1.5; // 45 deg chamfer on the tooth tips, front and back
gear_flank_steps = 14; // Polyline segments along each involute flank (raise for finer tooth curves)
gear_mount_overlap = 1.0; // How far the mount top face sits above the gear back face (skirt overlap)
gear_to_mount_clearance = 0.5; // Radial gap between gear back pocket and mount edge (Fusion: tol_gear_to_mount)
gear_back_to_mount_face = 0.7; // Axial gap between gear pocket ceiling and mount top face (Fusion: tol_mount_face_to_gear_face)
gear_bearing_press_fit = 0.08; // Radial clearance of the bearing pocket (Fusion: tol_bearing_press_fit)
gear_center_hole_to_center_post_edge = 0.4; // Radial gap between gear top center hole and center post (Fusion: tol_post_to_gear)

/* [Cap] */
cap_height = 6.0; // Cap thickness, bottom face to top face
cap_outer_diameter = 16.0; // Cap outer diameter (Fusion: post_cap_outer_diameter)
cap_bottom_to_gear_face = 0.45; // Gap between cap bottom face and gear front face
cap_outer_chamfer = 0.814; // 45 deg chamfer on the outer top and bottom edges
cap_screw_hole_diameter = 2.7; // Pilot hole that the screw cuts its thread into (smaller than center_post_screw_hole_diameter)
cap_screw_hole_roof = 1.5; // Material left above the screw hole
cap_post_clearance = 0.1; // Radial clearance between the cap bore and the center post
cap_bore_chamfer = 0.14; // 45 deg chamfer at the bore opening on the cap bottom
cap_tooth_chamfer = 0.069; // 45 deg chamfer at the outer opening edge of each drive recess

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

// --- magnets ----------------------------------------------------------------
magnet_r = magnet_diameter / 2;
magnet_pocket_bottom_z = mount_bottom_z + magnet_bottom_wall_thickness;
magnet_roof_z = magnet_pocket_bottom_z + magnet_thickness + magnet_extra_height;
magnet_strip_roof_z = magnet_roof_z + magnet_vent_step;
magnet_window_roof_z = magnet_roof_z + 2 * magnet_vent_step;
magnet_keyhole_depth = magnet_roof_z - magnet_pocket_bottom_z;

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

// --- assembly ---------------------------------------------------------------
mount_assembly_z = gear_mount_overlap;
cap_assembly_z = gear_thickness + cap_bottom_to_gear_face;

// ============================================================================
//  Design-rule checks
// ============================================================================
assert(center_post_screw_hole_diameter <= bearing_id - 0.6 + eps,
    str("center_post_screw_hole_diameter (", center_post_screw_hole_diameter,
        ") must be at least 0.6 mm smaller than bearing_id (", bearing_id, ")"));
assert(screw_head_r >= hole_r, "center_post_screw_head_diameter must be >= center_post_screw_hole_diameter");
assert(center_post_screw_head_depth + center_post_screw_head_taper_height < mount_thickness - 0.1,
    "screw head pocket + funnel must leave room below the post");
assert(center_post_screw_head_taper_height >= 0, "center_post_screw_head_taper_height must be >= 0");
assert(mount_top_chamfer + mount_bottom_chamfer < mount_thickness, "mount chamfers exceed mount_thickness");
assert(post_top_z > 0, "post top must be above the mount top face");
assert(center_post_standoff > 0.05 && center_post_standoff < post_top_z,
    "center_post_standoff must be positive (bearing seat height) and below the post top");
assert(mount_bottom_z + magnet_bottom_wall_thickness < 0, "magnet_bottom_wall_thickness exceeds mount thickness");
assert(magnet_thickness + magnet_extra_height > 0, "magnet pocket has no height");
assert(magnet_window_roof_z < -0.2, "magnet pockets/vent steps break through the mount top face");
assert(magnet_center_radius - magnet_r >= shoulder_r - eps,
    "magnet pockets overlap the bearing shoulder (reduce magnet_center_radius or magnet_diameter)");
assert(magnet_center_radius + magnet_r <= mount_r - 0.2 + eps,
    "magnet pockets break through the mount outer wall");
assert(magnet_slot_width > 0 && magnet_slot_width < 2 * magnet_r, "magnet_slot_width must be between 0 and magnet_diameter");
assert(magnet_vent_step >= 0, "magnet_vent_step must be >= 0");
assert(num_magnets >= 1, "num_magnets must be >= 1");
assert(num_magnets <= 1 || 2 * magnet_center_radius * sin(180 / num_magnets) >= magnet_diameter - eps,
    "adjacent magnet pockets overlap (increase magnet_center_radius or reduce num_magnets / magnet_diameter)");
assert(center_post_teeth >= 1, "center_post_teeth must be >= 1");
assert(tooth_width_angle > 0 && center_post_teeth_gap_angle > 0, "invalid drive tooth angles");
assert(tooth_outer_top_r > tooth_inner_top_r,
    "center_post_teeth_taper/height too large: tapered teeth would vanish at the top");
assert(tooth_inner_r < post_r, "screw hole must be smaller than the center post");
assert(cap_height > cap_bore_depth + cap_screw_hole_roof, "cap_height too small for bore depth + screw hole roof");
assert(cap_bore_depth > 0, "cap would not overlap the center post");
assert(cap_bore_r < cap_r - cap_outer_chamfer, "cap bore leaves no wall");
assert(cap_recess_r_in < post_r, "cap recess inner radius must be smaller than the post radius");
assert(cap_outer_chamfer * 2 < cap_height, "cap_outer_chamfer too large for cap_height");
assert(cap_bore_chamfer < cap_bore_depth, "cap_bore_chamfer must be smaller than the bore depth");
assert(cap_post_clearance >= 0.02, "cap_post_clearance must be at least 0.02 mm");
assert(cap_screw_hole_diameter < center_post_screw_hole_diameter,
    "cap_screw_hole_diameter must be smaller than center_post_screw_hole_diameter so the screw bites into the cap");
assert(cap_screw_hole_r < cap_recess_r_in, "cap screw pilot hole must stay inside the drive recess inner radius");
assert(bearing_od > bearing_id, "bearing_od must exceed bearing_id");
assert(gear_teeth >= 6, "gear_teeth too small");
assert(gear_thickness > 0 && gear_tip_chamfer >= 0 && gear_tip_chamfer * 2 + 0.1 < gear_thickness, "gear_tip_chamfer too large for gear_thickness");
assert(gear_ra - gear_tip_chamfer > gear_rf, "gear_tip_chamfer cuts past the tooth root");
assert(gear_back_pocket_r < gear_rf, "gear back pocket reaches the tooth roots");
assert(gear_bearing_pocket_r < gear_back_pocket_r, "bearing pocket must be smaller than the gear back pocket");
assert(gear_bearing_pocket_top > gear_back_pocket_depth, "bearing pocket has no height");
assert(gear_upper_recess_r > gear_center_hole_r, "gear upper recess must be wider than the center hole");
assert(gear_upper_recess_r < gear_bearing_pocket_r, "gear upper recess must be narrower than the bearing pocket");
assert(gear_thickness > gear_center_hole_bottom_z + 0.2,
    str("gear_thickness (", gear_thickness, ") too small: the bearing pocket stack (overlap ",
        gear_mount_overlap, " + standoff ", center_post_standoff, " + bearing ", bearing_thickness,
        " + standoff ", center_post_standoff, ") leaves no room for the front wall"));
assert(gear_r_start > gear_center_hole_r, "gear center hole cuts through the teeth");
assert(gear_center_hole_r < cap_r - cap_outer_chamfer,
    "gear_center_hole_to_center_post_edge too large: the gear center hole must stay inside the cap footprint");

// ============================================================================
//  2D helpers
// ============================================================================
// Involute function inv(a) = tan(a) - a, for angle a in degrees (result in radians)
function _inv(a_deg) = tan(a_deg) - a_deg * PI / 180;

// Polar angle (deg) of the tooth flank measured from the tooth centreline
function _flank_theta_deg(r, z, pa_deg, rb) =
    90 / z + (_inv(pa_deg) - _inv(acos(min(1, rb / r)))) * 180 / PI;

function _polar(r, a_deg) = [r * cos(a_deg), r * sin(a_deg)];

function _rot2(p, a_deg) = [p[0] * cos(a_deg) - p[1] * sin(a_deg), p[0] * sin(a_deg) + p[1] * cos(a_deg)];

// ----------------------------------------------------------------------------
//  Gear outline: true involute flanks, radial step from root to base circle
//  (when base circle > root circle), root arcs, tip lands. Tooth 0 is centred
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
        // One tooth plus the root arc that follows it (tooth centred on +X)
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
// One magnet pocket (plus its raised strip and vent window), magnet centre on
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

// One drive tooth on top of the center post, before rotation.
// Local frame: tooth centred on +X, z = 0 at the post top.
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

module mount_base() {
    difference() {
        union() {
            // base disc with outer chamfers
            rotate_extrude() polygon(mount_disc_profile());
            // bearing shoulder
            cylinder(h = center_post_standoff, r = shoulder_r);
            // center post
            cylinder(h = post_top_z, r = post_r);
            // drive teeth on top of the post
            center_post_teeth();
        }
        // embedded magnets
        for (i = [0:num_magnets - 1])
            rotate([0, 0, magnet_start_angle + i * 360 / num_magnets])
                magnet_pocket_cut();
        // screw pocket, funnel and clearance hole
        mount_screw_cuts();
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

// One drive recess in the cap underside, centred on +X, before rotation.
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

module gear() {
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
    }
}

// ============================================================================
//  Assembly / layout
// ============================================================================
// Dummy hardware for the assembly view (references only, not printed)
module _bearing_dummy() {
    z0 = gear_mount_overlap + center_post_standoff;
    translate([0, 0, z0])
        difference() {
            cylinder(h = bearing_thickness, r = bearing_od / 2);
            translate([0, 0, -1]) cylinder(h = bearing_thickness + 2, r = bearing_id / 2);
        }
}

module _magnets_dummy() {
    z0 = mount_assembly_z + magnet_pocket_bottom_z;
    for (i = [0:num_magnets - 1])
        rotate([0, 0, magnet_start_angle + i * 360 / num_magnets])
            translate([magnet_center_radius, 0, z0])
                cylinder(h = magnet_thickness, r = magnet_r - 0.05);
}

module assembly() {
    color([0.24, 0.52, 0.78])
        gear();
    color([0.92, 0.62, 0.20])
        translate([0, 0, mount_assembly_z]) mount_base();
    color([0.78, 0.30, 0.26])
        translate([0, 0, cap_assembly_z]) cap();
    if (show_hardware) {
        color([0.55, 0.55, 0.58]) _bearing_dummy();
        color([0.20, 0.20, 0.22]) _magnets_dummy();
    }
}

module print_plate() {
    // All parts sitting on z = 0 in a ready-to-slice layout:
    //   mount: bottom on the bed, post up, magnet pockets open at z = 0.2..2.9
    //   cap  : flipped top-down, so the bore, recesses and screw hole all open upward
    //   gear : back face on the bed, cutaways open upward
    translate([0, 0, mount_thickness]) mount_base();
    translate([mount_r + print_plate_spacing + cap_r, 0, cap_height])
        rotate([180, 0, 0]) cap();
    translate([mount_r + 2 * print_plate_spacing + 2 * cap_r + gear_ra, 0, 0]) gear();
}

// ============================================================================
//  Top-level output
// ============================================================================
// Every component is emitted as its own top-level statement. With OpenSCAD's
// experimental "lazy-union" feature enabled (GUI: Preferences -> Features ->
// lazy-union; CLI: --enable lazy-union), a 3MF export keeps each statement as
// a separate object/part so the slicer can assign a filament per part (e.g.
// a different color for the cap). Without lazy-union the statements are
// implicitly unioned into the same single solid as before.
if (part == "mount") translate([0, 0, mount_thickness]) mount_base();
if (part == "cap") cap();
if (part == "gear") gear();

// Assembly view (preview only; separate parts under lazy-union)
if (part == "assembly") color([0.24, 0.52, 0.78]) gear();
if (part == "assembly") color([0.92, 0.62, 0.20]) translate([0, 0, mount_assembly_z]) mount_base();
if (part == "assembly") color([0.78, 0.30, 0.26]) translate([0, 0, cap_assembly_z]) cap();
if (part == "assembly" && show_hardware) color([0.55, 0.55, 0.58]) _bearing_dummy();
if (part == "assembly" && show_hardware) color([0.20, 0.20, 0.22]) _magnets_dummy();

// Print plate: mount upright, cap flipped top-down, gear back face down
if (part == "print_plate") color([0.92, 0.62, 0.20])
    translate([0, 0, mount_thickness]) mount_base();
if (part == "print_plate") color([0.78, 0.30, 0.26])
    translate([mount_r + print_plate_spacing + cap_r, 0, cap_height])
        rotate([180, 0, 0]) cap();
if (part == "print_plate") color([0.24, 0.52, 0.78])
    translate([mount_r + 2 * print_plate_spacing + 2 * cap_r + gear_ra, 0, 0]) gear();

if (part != "assembly" && part != "mount" && part != "cap" && part != "gear" && part != "print_plate")
    assert(false, str("Unknown part '", part, "' (use assembly, mount, cap, gear or print_plate)"));
