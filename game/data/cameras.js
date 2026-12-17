// Camera views. Every battle gets these three unless its mode sets `cameras` to override.
// The engine only works out WHERE each camera looks (src/engine/camera.js); a renderer decides
// how to draw it. The 2D renderer uses focus and span; a 3D renderer should also use pitch,
// height and yaw (degrees; yaw 0 = looking from the English side toward the enemy).
//   fit:    'map' frames the whole field
//   anchor: 'line' centres on your line (the goal tiles), pushed `ahead` tiles toward the enemy
//   follow: 'hero' tracks the hero (or the selected company if there is no hero)
//   span:   how many tiles wide the view is
export const CAMERAS = {
  field: { name: 'Field', fit: 'map', pitch: 70, height: 40, yaw: 0,
    blurb: 'The whole field from high above, for planning and placing.' },
  line: { name: 'Line', anchor: 'line', ahead: 6, span: 8, pitch: 22, height: 4, yaw: 0,
    blurb: 'Low behind your archers, looking up the field into the arrows.' },
  hero: { name: 'Commander', follow: 'hero', span: 6.5, pitch: 50, height: 9, yaw: 0,
    blurb: 'Follows the hero (or the selected company) and his retinue.' },
};
export const CAMERA_ORDER = ['field', 'line', 'hero'];
