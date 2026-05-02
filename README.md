# Soft-Body Fysik Simulation — Kildekode

## index.html

```html
<!DOCTYPE html>
<html lang="en">
  <head>
    <script src="p5.js"></script>
    <script src="p5.sound.min.js"></script>
    <script src="dat.gui.min.js"></script>
    <link rel="stylesheet" type="text/css" href="style.css" />
  </head>
  <body>
    <script src="const_.js"></script>
    <script src="functions.js"></script>
    <script src="body.js"></script>
    <script src="wall.js"></script>
    <script src="world.js"></script>
    <script src="worldInit.js"></script>
    <script src="demo.js"></script>
    <script src="interface.js"></script>
    <script src="sketch.js"></script>
  </body>
</html>
```

---

## style.css

```css
html,
* {
  margin: 0;
  padding: 0;
}

body {
  display: flex;
  justify-content: center;
  align-items: center;
  height: 100vh;
  background-color: #909090;
}
```

---

## const_.js

```js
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
```

---

## functions.js

```js
// prikprodukt af to 2D-vektorer
function dot(v1, v2) {
  return v1.x * v2.x + v1.y * v2.y;
}
```

---

## body.js

```js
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
```

---

## wall.js

```js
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
```

---

## world.js

```js
class World {
  constructor(barriers, bodies) {
    this.barriers = barriers;
    this.bodies = bodies;
  }

  engine() {
    updateDragging();
    for (let i = 0; i < this.bodies.length; i++) {
      if (!paused) {
        this.bodies[i].update(this.barriers);
      }
      this.bodies[i].draw_();
    }

    for (let i = 0; i < this.barriers.length; i++) {
      this.barriers[i].draw_();
    }
  }
}
```

---

## worldInit.js

```js
function resetWorld() {
  let b = createJellyBox(260, 160, 30, 4, 4);
  let b_ = createBlob(100, 200, 50, 10);

  // fire barrierer = lukket boks
  let b1 = new Barrier(createVector(0, 400), createVector(400, 400));
  let b2 = new Barrier(createVector(0, 0), createVector(0, 400));
  let b3 = new Barrier(createVector(400, 400), createVector(400, 0));
  let b4 = new Barrier(createVector(400, 0), createVector(0, 0));

  wrld = new World([b1, b2, b3, b4], [b_, b]);

  paused = true;
}
```

---

## demo.js

```js
function createJellyBox(startX, startY, spacing, cols, rows) {
  let nodes = [];
  let springs = [];

  // opret noder i et gitter
  for (let i = 0; i < cols; i++) {
    for (let j = 0; j < rows; j++) {
      let x = startX + i * spacing;
      let y = startY + j * spacing;
      nodes.push(new Node(createVector(x, y), createVector(0, 0), 2));
    }
  }

  let index = (i, j) => i * rows + j; // gitterkoordinater → array-indeks

  for (let i = 0; i < cols; i++) {
    for (let j = 0; j < rows; j++) {
      let current = nodes[index(i, j)];

      // strukturelle fjedre (højre + ned)
      if (i < cols - 1)
        springs.push(new Spring(current, nodes[index(i + 1, j)], K));
      if (j < rows - 1)
        springs.push(new Spring(current, nodes[index(i, j + 1)], K));

      // skæve fjedre — 2.5x stivere for at forhindre foldning
      let shearK = K * 2.5;

      if (i < cols - 1 && j < rows - 1)
        springs.push(new Spring(current, nodes[index(i + 1, j + 1)], shearK));

      if (i > 0 && j < rows - 1)
        springs.push(new Spring(current, nodes[index(i - 1, j + 1)], shearK));
    }
  }

  // kryds-afstivning mellem modsatte hjørner (K*10 = meget stiv)
  springs.push(
    new Spring(nodes[index(0, 0)], nodes[index(rows - 1, cols - 1)], K * 10)
  );
  springs.push(
    new Spring(nodes[index(0, cols - 1)], nodes[index(rows - 1, 0)], K * 10)
  );

  return new Body(nodes, springs);
}

function createBlob(cx, cy, radius, numNodes) {
  let nodes = [];
  let springs = [];

  let centerNode = new Node(createVector(cx, cy), createVector(0, 0), 2);
  nodes.push(centerNode);

  // perimeternoder jævnt fordelt langs cirklen
  for (let i = 0; i < numNodes; i++) {
    let angle = map(i, 0, numNodes, 0, TWO_PI); // indeks → vinkel i radianer
    let x = cx + cos(angle) * radius;
    let y = cy + sin(angle) * radius;
    nodes.push(new Node(createVector(x, y), createVector(0, 0), 2));
  }

  for (let i = 1; i <= numNodes; i++) {
    let current = nodes[i];
    let next = nodes[(i % numNodes) + 1];       // næste nabo
    let skip = nodes[((i + 1) % numNodes) + 1]; // næst-næste nabo (kryds-afstivning)

    springs.push(new Spring(current, next, K));        // perimeterfjeder
    springs.push(new Spring(current, skip, K));        // kryds-fjeder
    springs.push(new Spring(centerNode, current, K * 1.5)); // ege-fjeder til center
  }

  return new Body(nodes, springs);
}
```

---

## interface.js

```js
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
```

---

## sketch.js

```js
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
```
