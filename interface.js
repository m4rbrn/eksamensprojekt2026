var paused = true;

function keyPressed() {
  if (key === " " || keyCode === 32) {
    paused = !paused; // mellemrum: pause/kør
  }

  if (key === "r" || key === "R") {
    resetWorld(); // R: nulstil
  }
}

let draggedNode = null; // den knude brugeren trækker i (null = ingen)

function mousePressed() {
  let closestDist = 30; // interaktionsradius i pixels

  for (let body of wrld.bodies) {
    for (let node of body.nodes) {
      let d = dist(mouseX, mouseY, node.pos.x, node.pos.y);
      if (d < closestDist) {
        closestDist = d;
        draggedNode = node;
      }
    }
  }
}

function mouseReleased() {
  draggedNode = null;
}

function updateDragging() {
  if (draggedNode && !paused) {
    let mousePos = createVector(mouseX, mouseY);
    let pullDir = p5.Vector.sub(mousePos, draggedNode.pos);

    // begræns afstand til 150px — undgår at figuren rives fra hinanden
    let distance = min(pullDir.mag(), 150);
    pullDir.normalize();

    let pullForce = pullDir.mult(mouseForce * distance);
    draggedNode.springF.add(pullForce);

    // tegn linje fra mus til knude
    stroke(mouseCol);
    strokeWeight(3);
    line(mouseX, mouseY, draggedNode.pos.x, draggedNode.pos.y);
  }
}

function GUI_() {
  let gui = new dat.GUI();

  gui
    .add(physics, "g", 0, 1000)
    .name("Gravity")
    .onChange((val) => {
      g = createVector(0, val); // skalar → nedadrettet vektor
      physics.g = val;
    });

  gui
    .add(physics, "bounceFriction", 0, 1)
    .step(0.01)
    .name("Bounce Friction")
    .onChange((val) => {
      bounceFriction = val;
      physics.bounceFriction = val;
    });

  gui
    .add(physics, "rollFriction", 0.8, 1)
    .step(0.01)
    .name("Roll Friction")
    .onChange((val) => {
      rollFriction = val;
      physics.rollFriction = val;
    });

  gui
    .add(physics, "dampingCoeff", 0, 50)
    .name("Spring Damping")
    .onChange((val) => {
      dampingCoeff = val;
      physics.dampingCoeff = val;
    });

  gui
    .add(physics, "K", 1000, 100000)
    .name("Young's Modulus")
    .onChange((val) => {
      K = val;
      physics.K = val;

      // opdater alle fjedres k-værdier i realtid
      if (typeof wrld !== "undefined" && wrld.bodies) {
        for (let body of wrld.bodies) {
          for (let spring of body.springs) {
            spring.k = K / max(spring.resting, 0.001);
          }
        }
      }
    });

  gui
    .add(physics, "mouseForce", 100, 10000)
    .name("Dragging Force")
    .onChange((val) => {
      mouseForce = val;
      physics.mouseForce = val;
    });
}
