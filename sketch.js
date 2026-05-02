function setup() {
  g = createVector(0, g); // skalar → 2D-vektor
  createCanvas(400, 400);

  resetWorld();
  GUI_();

  frameRate(FPS);
  noStroke();
}

function draw() {
  background(backCol); // ryd lærred
  wrld.engine();
}
