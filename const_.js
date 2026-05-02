var FPS = 60;
var dt = 1 / FPS;        // sekunder per frame
var N = 10;               // substeps per frame
var subDt = dt / N;      // sekunder per substep

var g = 400;
var bounceFriction = 0.9;
var rollFriction = 0.9;
var dampingCoeff = 10;
var K = 20000;            // fjeder-stivhed
var mouseForce = 2000;

// farver (gråtone 0–255)
var nodeCol = 250
var springCol = 150
var backCol = 20
var mouseCol = 50

// bruges af dat.GUI til realtidskontrol
var physics = {
  g: g,
  bounceFriction: bounceFriction,
  rollFriction: rollFriction,
  dampingCoeff: dampingCoeff,
  K: K,
  mouseForce: mouseForce,
};