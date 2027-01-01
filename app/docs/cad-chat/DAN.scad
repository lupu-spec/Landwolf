// Dimensions in millimetres.
length = 304.8;
height = 101.6;
thickness = 50.8;
label = "DAN";
depth = 3.175;
$fn = 72;
translate([0,thickness,0]) rotate([90,0,0])
difference() {
  color("#C58C58") cube([length,height,thickness]);
  color("#462D21") translate([length/2,height/2,thickness-depth])
    linear_extrude(depth+0.1) text(label,font="Geist",size=min(height*0.58,length*0.74/max(1,len(label))),halign="center",valign="center");
}
