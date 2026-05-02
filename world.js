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
