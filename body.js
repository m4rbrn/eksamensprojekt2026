class Body {
  constructor(nodes, springs) {
    this.nodes = nodes;
    this.springs = springs;
  }

  update(walls) {
    for (let i = 0; i < N; i++) {
      // fjedre opdateres først — akkumulerer kræfter på noderne
      for (let j = 0; j < this.springs.length; j++) {
        this.springs[j].update();
      }
      for (let j = 0; j < this.nodes.length; j++) {
        this.nodes[j].update(walls);
      }
    }
  }

  draw_() {
    for (let i = 0; i < this.springs.length; i++) {
      stroke(springCol)
      strokeWeight(1)
      line(
        this.springs[i].node1.pos.x,
        this.springs[i].node1.pos.y,
        this.springs[i].node2.pos.x,
        this.springs[i].node2.pos.y
      );
    }

    for (let i = 0; i < this.nodes.length; i++) {
      noStroke()
      fill(nodeCol)
      this.nodes[i].draw_();
    }
  }
}

class Node {
  constructor(pos, vel = createVector(0, 0), diameter = 5) {
    this.pos = pos;
    this.vel = vel;
    this.diameter = diameter;
    this.radius = diameter / 2;
    this.springF = createVector(0, 0); // akkumuleret kraft, nulstilles hvert substep
  }

  update(walls) {
    // acceleration = fjeder-kræfter + tyngdekraft
    let adt = this.springF.copy().add(g);

    for (let wall of walls) {
      let out = wall.checkCollision(this);

      if (out.hit) {
        // opdel hastighed i normal- og tangentkomponent
        let vDotN = dot(this.vel, out.normalVect);

        if (vDotN < 0) { // kun hvis knuden bevæger sig ind i væggen
          let vNormal = p5.Vector.mult(out.normalVect, vDotN);
          let vTangent = p5.Vector.sub(this.vel, vNormal);

          vNormal.mult(-bounceFriction); // reflektér normalkomponent
          vTangent.mult(rollFriction);
          this.vel = p5.Vector.add(vNormal, vTangent);
        }
      }
    }

    // Euler-integration: acceleration → hastighed → position
    this.vel.add(adt.copy().mult(subDt));
    this.pos.add(this.vel.copy().mult(subDt));

    this.springF = createVector(0, 0);
  }

  draw_() {
    circle(this.pos.x, this.pos.y, this.diameter);
  }
}

// Hookes lov: F = k * x
class Spring {
  constructor(node1, node2, materialStiffness = K) {
    this.node1 = node1;
    this.node2 = node2;

    this.resting = p5.Vector.sub(node1.pos, node2.pos).mag(); // naturlig længde (x=0)

    // kortere fjedre bliver relativt stivere
    this.k = materialStiffness / max(this.resting, 0.001);
  }

  update() {
    let dir = p5.Vector.sub(this.node1.pos, this.node2.pos);
    let dist = dir.mag();
    dir.normalize();

    // undgå komprimering til under 20% af hvilelængde
    let minLength = this.resting * 0.2;
    if (dist < minLength) {
      let difference = minLength - dist;
      dir.normalize();
      let pushForce = dir.copy().mult(difference * 0.5);

      this.node1.pos.sub(pushForce);
      this.node2.pos.add(pushForce);

      return;
    }

    let x = dist - this.resting; // forskydning fra hvilelængde

    let springForce = -this.k * x;

    // dæmpning: modvirker relativ bevægelse langs fjederaksen
    let relVel = p5.Vector.sub(this.node1.vel, this.node2.vel);
    let dampForce = -dampingCoeff * dot(relVel, dir);

    let force = dir.copy().mult(springForce + dampForce);
    let antiForce = p5.Vector.mult(force, -1); // Newtons 3. lov

    this.node1.springF.add(force);
    this.node2.springF.add(antiForce);
  }
}