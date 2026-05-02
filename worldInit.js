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
