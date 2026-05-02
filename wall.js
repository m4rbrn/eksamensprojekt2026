class Barrier {
  constructor(point1, point2) {
    this.point1 = point1;
    this.point2 = point2;

    this.barrierDir = p5.Vector.sub(point1, point2); // vektor langs muren
    this.length = this.barrierDir.mag();

    let x = this.barrierDir.x;
    let y = this.barrierDir.y;

    this.orthoVect = createVector(-y, x); // normalvektor (90° drejet)

    this.barrierDir.normalize();
    this.orthoVect.normalize();
  }

  checkCollision(node) {
    let v = p5.Vector.sub(node.pos, this.point2); // vektor fra point2 til node

    let dist_ = dot(v, this.orthoVect); // afstand til murlinjen
    let proj = dot(v, this.barrierDir); // projektion langs muren
    let radius = node.diameter / 2;

    let wouldHit = proj >= 0 && proj <= this.length; // inden for murens endepunkter
    let hasHit = Math.abs(dist_) < radius;

    let h; // hit flag
    if (wouldHit && hasHit) {
      let overlap = radius - Math.abs(dist_);

      if (dist_ > 0) {
        node.pos.add(p5.Vector.mult(this.orthoVect, overlap));
      } else if (dist_ < 0) {
        node.pos.add(p5.Vector.mult(this.orthoVect, -overlap));
      }

      h = true;
    }

    return {
      hit: h,
      normalVect: this.orthoVect,
    };
  }

  draw_() {
    line(this.point1.x, this.point1.y, this.point2.x, this.point2.y);
  }
}