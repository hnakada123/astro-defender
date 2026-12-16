const assert = require("node:assert/strict");
const { test } = require("node:test");
const { game } = require("./helpers/game.cjs");

test("four formations descend into the same slots used for hits, then repeat after Lumina", () => {
  const run = game();
  const shapes = [];
  for (const w of [1, 2, 3, 4, 6]) {
    run(`wave = ${w}; makeWave(); draw(0)`);
    assert.equal(run("aliveN"), 50);
    assert.ok(run("alienRect(aliens[0]).y < 0"));
    run("updatePlay(0.7); draw(0.7)");
    assert.ok(run("aliens.every(a => alienRect(a).y === form.oy + a.r * CELL_H + pattern.dy[a.c])"));
    assert.ok(run("formLayer.sy + formLayer.sh <= FORM_H"));
    shapes.push(run("pattern.dy.join()"));
  }
  assert.equal(new Set(shapes).size, 4);
  assert.equal(shapes[4], shapes[0]);
});

test("a shot at the gold ace counts the four real enemies once, including one already shot", () => {
  const run = game();
  run(`
    updateSquad(0.21); updateSquad(1.5);
    const [ace, wing] = squad.members;
    killAlien(wing, alienRect(wing));
    const target = alienRect(ace);
    pBullets = [{x: target.x + 14, y: target.y, w: 2, h: 14}];
    freezeT = 0; updatePlay(0); draw(0);
    killAlien(ace, target);
  `);
  assert.equal(run("squad"), null);
  assert.equal(run("aliveN"), 46);
  assert.equal(run("combo.n"), 4);
  assert.equal(run("score"), 160);
  assert.equal(run("special.charge"), 24);
  assert.equal(run("arcFlash.points.length"), 3);
  assert.equal(run("aceHits"), 1);
  run("updateCommon(0.4)");
  assert.equal(run("arcFlash"), null);
});

test("all attacks award one ace and four kills for an isolated squad, without recharging a firing laser", () => {
  for (const attack of ["shot", "beam", "laser", "bomb"]) {
    const run = game();
    run(`
      updateSquad(0.21); updateSquad(1.5);
      // レーザーが背後の編隊まで貫いた分と、ノーダメージのクリアボーナスを除く。
      for (const a of aliens) if (!a.flight) a.alive = false;
      aliveN = 4; waveNoDamage = false;
      const target = alienRect(squad.members[0]);
      player.x = mouseX = target.x + 15;
      if ("${attack}" === "laser") {
        special.charge = 100; activateLaser(); updateLaser(0.05);
      } else if ("${attack}" === "bomb") activateBomb();
      else {
        pBullets.push({ x: player.x - 1, y: target.y, w: 2, h: 14, beam: ${attack === "beam"} });
        updatePlay(0);
      }
    `);
    assert.equal(run("aceHits"), 1);
    assert.equal(run("totalAces"), 1);
    assert.equal(run("aliveN"), 0);
    assert.equal(run("combo.n"), 4);
    assert.equal(run("score"), 160);
    assert.equal(run("special.charge"), attack === "laser" ? 0 : 24);
  }
});

test("a missed squad stays in bounds, returns to its slots and awards nothing", () => {
  const run = game();
  for (const w of [1, 2, 3, 4, 29]) {
    run(`wave = ${w}; makeWave(); bannerT = 0; updateSquad(0.21)`);
    assert.ok(run(`(() => {
      for (let i = 0; i < 100 && squad; i++) {
        for (const a of squad.members) {
          const r = alienRect(a);
          if (r.x < 0 || r.x + r.w > W || r.y + r.h >= barriers[0].y) return false;
        }
        if (wave === 2 && alienRect(squad.members[0]).x < 240) return false;
        updateSquad(0.05);
      }
      return !squad && aliens.every(a => a.alive && !a.flight);
    })()`));
    assert.equal(run("aceSent"), 1);
    assert.equal(run("aceHits + score"), 0);
    assert.equal(run("aliveN"), 50);
  }
});

test("three ace bonuses total 1000 points, reset each wave and never spawn on boss waves", () => {
  const run = game();
  run(`
    let normal = 0;
    const countScore = a => normal += TYPES[a.type].pts * combo.mult;
    for (const threshold of ACE_THRESHOLDS) {
      for (const a of aliens) {
        if (aliveN <= threshold) break;
        if (a.alive) { killAlien(a, alienRect(a)); countScore(a); }
      }
      updateSquad(1);
      const group = squad.members.slice();
      for (const a of group.slice(1)) { killAlien(a, alienRect(a)); countScore(a); }
      killAlien(group[0], alienRect(group[0])); countScore(group[0]);
    }
  `);
  assert.equal(run("score - normal"), 1000);
  assert.equal(run("aceHits"), 3);
  run("wave = 5; makeWave(); bannerT = 0; updateSquad(5)");
  assert.equal(run("aceSent + aceHits"), 0);
  assert.ok(run("boss && !squad && !arcFlash"));
  assert.equal(run("totalAces"), 3);
  run("startGame()");
  assert.equal(run("totalAces"), 0);
});

test("a squad can launch even when a laser leaves only one column", () => {
  const run = game();
  run("aliens.forEach(a => a.alive = a.c === 9); aliveN = 5; updateSquad(0.21)");
  assert.equal(run("new Set(squad.members).size"), 4);
  run("killAlien(squad.members[0], alienRect(squad.members[0])); updateSquad(1)");
  assert.equal(run("aliveN"), 1);
  assert.equal(run("squad"), null);
});

test("the last three warn in sequence, lock their routes and can be intercepted", () => {
  const run = game();
  run(`
    aliens.forEach((a,i) => a.alive = i < 3); aliveN = 3;
    player.x = 180; updateFlights(0.2); draw(0);
    const first = aliens[0], path = first.flight;
  `);
  assert.equal(run("path.mode"), "rush");
  assert.ok(run("path.warning > 0 && !aliens[1].flight"));
  run("player.x = 390; for (let i = 0; i < 32; i++) updateFlights(0.05)");
  assert.equal(run("path.x + TYPES[first.type].w / 2"), 180);
  assert.equal(run("aliens[1].flight.target + TYPES[aliens[1].type].w / 2"), 390);
  run("pBullets = [{x:180, y:path.y, w:2, h:14}]; updatePlay(0)");
  assert.equal(run("aliveN"), 2);
  assert.equal(run("first.alive"), false);
  assert.equal(run("lives"), 3);
});

test("staying in the last dive's path costs one life and leaves the wave playable", () => {
  const run = game();
  run(`
    aliens.forEach((a,i) => a.alive = !i); aliveN = 1;
    for (let i = 0; i < 70 && state === "play"; i++) updatePlay(0.05);
  `);
  assert.equal(run("state"), "dying");
  assert.equal(run("lives"), 2);
  run("update(1.2); updatePlay(0.05)");
  assert.ok(run('state === "play" && player.inv > 0 && aliveN === 1'));
});

test("pause freezes the squad and title demonstrations leave scores and resources untouched", () => {
  const run = game();
  run("updateSquad(0.3); setPaused(true); const snap = JSON.stringify(squad); frame(last + 50)");
  assert.equal(run("JSON.stringify(squad) === snap"), true);
  run(`
    setPaused(false); score = hi = 500; totalAces = 1; gameOver();
    update(14); draw(14);
  `);
  assert.equal(run("state"), "gameover");
  run("update(1.1); for (let i=0; i<100; i++) { update(0.1); draw(i*0.1); }");
  assert.ok(run('state === "title" && hi === 500 && score === hi && totalAces === 1 && special.bombs === 2'));
  run("player.x = mouseX = 40; inputMode = 'mouse'");
  run.event("keydown", { key: " " });
  run("update(0.05)");
  assert.ok(run('state === "play" && player.x === 240 && score === 0 && hi === 500 && totalAces === 0'));
});
