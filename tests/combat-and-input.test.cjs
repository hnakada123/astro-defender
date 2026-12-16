const { test } = require("node:test");
const assert = require("node:assert/strict");
const { game } = require("./helpers/game.cjs");

test("opposing shots cancel even when they cross between two frames", () => {
  for (const fps of [20, 30, 60, 120]) {
    const run = game();
    run(`
      pBullets = [{ x: 240, y: 300, w: 2, h: SHOT_H, vx: 0 }];
      eBullets = [{ x: 240, y: 270, w: 3, h: 9, vx: 0, vy: 200 }];
    `);
    run.advance(fps / 10, fps);
    assert.equal(run("pBullets.length + eBullets.length"), 0, fps + " fps");
  }
});

test("a falling star uses its previous position for hits and stops tracking it on return", () => {
  const run = game();
  run.wave(5);
  run(`
    launchStar(boss);
    const star = boss.star;
    const shot = { x: star.x, y: star.y - 17, w: 2, h: 2 };
    moveStar(boss, 0.05);
  `);
  assert.ok(run("shot.y + shot.h < star.y - 18"));
  assert.ok(run("reflectStar(boss, shot)"));
  const previous = run("star.previousRect");
  run("moveStar(boss, 0.05)");
  assert.equal(run("star.previousRect"), previous);
});

test("one main shot intercepts an approaching diver even at 20 fps", () => {
  for (const fps of [20, 30, 60]) {
    const run = game();
    run.wave(11);
    run(`
      const diver = aliens[0];
      launchFlight(diver, "dive");
      Object.assign(diver.flight, { warning: 0, x: 230, y: 400, vx: 0 });
      pBullets = [{ x: 240, y: 420, w: 2, h: SHOT_H, vx: 0 }];
    `);
    run.advance(fps / 10, fps);
    assert.equal(run("diver.alive"), false, fps + " fps");
  }
});

test("diagonal paths need to overlap at the same time, edge contact alone is not a hit", () => {
  const contact = game()("contactTime");
  const p = { x: 40, y: 0, previous: { x: 0, y: 40 }, w: 2, h: 2 };
  assert.equal(contact(p, { x: 20, y: 20, w: 2, h: 2 }), 0.45);
  assert.equal(contact(p, { x: 20, y: 30, w: 2, h: 2 }), Infinity);
  assert.equal(contact(p, { x: 22, y: 22, w: 2, h: 2 }), Infinity);
  assert.equal(contact(p, { ...p, x: 42, previous: { x: 2, y: 40 } }), Infinity);
});

test("a diver returning to its slot does not sweep through shots along the way", () => {
  const run = game();
  run(`
    launchFlight(aliens[0], "dive");
    Object.assign(aliens[0].flight, { warning: 0, x: 70, y: 637, vx: 0 });
    pBullets = [{ x: 78, y: 400, w: 2, h: SHOT_H, vx: 0 }];
  `);
  run.advance(1);
  assert.ok(run("!aliens[0].flight && aliens[0].alive && pBullets.length === 1"));
});

test("a shot cancels an enemy bullet before hurting an overlapping alien", () => {
  const run = game();
  run(`
    const r = alienRect(aliens[0]);
    pBullets = [{ x: r.x, y: r.y, w: 2, h: SHOT_H }];
    eBullets = [{ x: r.x, y: r.y, w: 3, h: 9, vy: 200 }];
    updatePlay(0);
  `);
  assert.ok(run("aliens[0].alive && !pBullets.length && !eBullets.length"));
});

test("the first enemy on a path wins even when the array lists a farther one first", () => {
  const run = game();
  run(`
    const far = aliens[0], near = aliens[10];
    const r = alienRect(near);
    pBullets = [{ x: r.x + 10, y: r.y + 10, w: 4, h: 28 }];
  `);
  run.advance(1, 20);
  assert.ok(run("far.alive && !near.alive"));
});

test("a hit on the last frame of a wave is resolved before awarding a clear", () => {
  const run = game();
  run.keep(1);
  run(`
    pBullets = [alienRect(aliens[0])];
    eBullets = [{ x: player.x, y: PLAYER_Y, w: 3, h: 9, vy: 0 }];
  `);
  run.advance(1);
  assert.ok(run("aliveN === 0 && state === 'dying' && lives === 2"));
  run.advance(80);
  assert.ok(run("state === 'clear' && perfectBonus === 0"));
});

test("a 3-way volley waits for three free slots and never exceeds twelve main shots", () => {
  const run = game();
  run.wave(5);
  run("applyPU('wide'); applyPU('rapid')");
  run.event("keydown", { key: " " });
  let peak = 0;
  for (let i = 0; i < 120; i++) {
    run.advance(1);
    peak = Math.max(peak, run("pBullets.length"));
  }
  assert.equal(peak, 12);
});

test("bombing the last enemy preserves laser charge until the next wave", () => {
  const run = game();
  run.keep(1);
  run("player.x = input.mouseX = 96; special.charge = LASER_MAX");
  run.advance(120);
  run.event("keydown", { key: "x" });
  assert.equal(run("aliveN"), 0);
  run.event("keydown", { key: "z" });
  run.advance(120);
  assert.ok(run("wave === 2 && special.charge === LASER_MAX"));
});

test("a diving enemy erodes the same cells even if the formation is empty", () => {
  for (const count of [1, 2]) {
    const run = game();
    run.keep(count);
    run(`
      form.ox = 78;
      player.x = input.mouseX = 96;
      launchFlight(aliens[0], "rush");
      Object.assign(aliens[0].flight, { t: 1.4, warning: 0 });
    `);
    run.advance(1);
    assert.equal(run("barriers[0].g.flat().filter(Boolean).length"), 72);
  }
});

test("barriers use half-open cells and stop a fast shot at the first solid cell", () => {
  const run = game();
  run(`
    const b = barriers[0];
    const rect = { x: b.x + 20, y: b.y, w: 4, h: 4 };
    b.g.forEach(row => row.fill(0));
    b.g[1][5] = b.g[3][5] = 1;
  `);
  assert.equal(run("barrierHit(rect, 0)"), false);
  run("rect.previous = { x: rect.x, y: rect.y }; rect.y += 16");
  assert.equal(run("barrierHit(rect, 0)"), true);
  assert.ok(run("!b.g[1][5] && b.g[3][5]"));
});

test("the bomb scores a squad and another enemy in a stable order", () => {
  for (const reorder of [false, true]) {
    const run = game();
    run(`
      form.oy = 278;
      updateSquad(0.21); updateSquad(1.5);
      const extra = aliens[4];
      for (const a of aliens) a.alive = !!a.flight || a === extra;
      aliveN = 5;
    `);
    if (reorder) run("aliens.splice(4, 1); aliens.push(extra)");
    assert.ok(run("activateBomb()"));
    assert.equal(run("[aliveN, combo.n, form.aceHits, score, freezeT].join()"), "0,5,1,200,0.055");
  }
});

test("only the firing pointer releases fire, including left-up outside the canvas", () => {
  const run = game();
  run("special.charge = 100");
  run.event("pointerdown", { clientX: 240, buttons: 1 });
  run.event("pointermove", { clientX: 240, button: 2, buttons: 3 });
  run.event("pointerup", { pointerId: 2 });
  run.event("pointercancel", { pointerId: 2 });
  assert.ok(run("input.shooting && special.laserT > 0"));
  run.event("pointermove", { button: 0, buttons: 2, target: "hint" });
  assert.equal(run("input.shooting"), false);
});

test("buttons and links keep their keyboard activation and dispatch only their own clicks", () => {
  const run = game();
  run("setState('title')");
  for (const target of ["langEn", "shareLink", "laserButton", "bombButton"]) {
    for (const key of ["Enter", " "]) {
      assert.equal(run.event("keydown", { key, target }).defaultPrevented, false);
      assert.ok(run("state === 'title' && !input.fire"));
    }
  }
  run.event("click", { target: "langEn" });
  assert.equal(run("lang"), "en");
  run("setState('play'); special.charge = LASER_MAX");
  run.event("click", { target: "bombButton" });
  assert.ok(run("special.bombs === 1 && special.charge === LASER_MAX"));
  assert.equal(run("document.getElementById('missing')"), null);
});

test("alternative keys remain active independently until released", () => {
  const run = game();
  for (const key of ["ArrowRight", "d", " ", "Enter"]) run.event("keydown", { key });
  for (const key of ["d", "Enter"]) run.event("keyup", { key });
  assert.ok(run("input.fire && input.direction === 1"));
  run.event("blur");
  assert.ok(run("paused && !input.fire && input.direction === 0"));
});

for (const phase of ["dying", "clear"]) {
  test("blur or hiding the page releases held controls during " + phase, () => {
    for (const event of ["blur", "visibilitychange"]) {
      const run = game();
      run.event("pointerdown", { clientX: 240 });
      run.event("keydown", { key: "ArrowRight" });
      if (phase === "dying") run("hitPlayer()");
      else { run.keep(0); run.advance(1); }
      assert.equal(run("state"), phase);
      if (event === "visibilitychange") run("document.hidden = true");
      run.event(event);
      assert.ok(run("!input.fire && input.direction === 0"));
    }
  });
}

test("a lower result cannot overwrite a record saved by another tab", () => {
  const run = game();
  run("addScore(500); localStorage.setItem(HI_KEY, '4500'); gameOver()");
  assert.equal(run("localStorage.getItem(HI_KEY)"), "4500");
  assert.ok(run("hi === 4500 && !newRecord"));
  run("localStorage.setItem(HI_KEY, '6000')");
  run.event("storage", { key: run("HI_KEY"), newValue: "6000" });
  assert.equal(run("hi"), 6000);
  run("localStorage.setItem(HI_KEY, '500')");
  run.event("storage", { key: run("HI_KEY"), newValue: "500" });
  assert.equal(run("localStorage.getItem(HI_KEY)"), "6000");
});

test("the game still ends with the local record if browser storage is disabled", () => {
  const run = game();
  run("localStorage.getItem = localStorage.setItem = () => { throw Error('disabled'); }; addScore(123); gameOver()");
  assert.ok(run("state === 'gameover' && hi === 123 && newRecord"));
});
