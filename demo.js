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
    let next = nodes[(i % numNodes) + 1]; // næste nabo
    let skip = nodes[((i + 1) % numNodes) + 1]; // næst-næste nabo (kryds-afstivning)

    springs.push(new Spring(current, next, K)); // perimeterfjeder
    springs.push(new Spring(current, skip, K)); // kryds-fjeder
    springs.push(new Spring(centerNode, current, K * 1.5)); // ege-fjeder til center
  }

  return new Body(nodes, springs);
}
