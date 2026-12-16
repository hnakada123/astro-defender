const test = require("node:test");
const assert = require("node:assert/strict");
const { loadPage } = require("../../tests/helpers/game.cjs");
const { build } = require("./build.cjs");
const { securePage } = require("../../scripts/csp.cjs");
const page = build();
const script = page.match(/<script\s*>([\s\S]*?)<\/script\s*>/i)[1];

function duel() {
  const run = loadPage(page, script);
  run("startGame(); bannerT = 0");
  return run;
}

test("the offline trial compiles and isolates stored settings from the main game", () => {
  assert.ok(securePage(page) === page, "trial CSP must include the final combined script");
  assert.doesNotThrow(() => new Function(script));
  for (const key of ["hiscore", "muted", "lang"]) {
    assert.ok(script.includes('"boss-trial-' + key + '"'));
    assert.ok(!script.includes('"astro-defender-' + key + '"'));
  }
});

test("both encounters start with the same loadout and a fresh position after a keyboard restart", () => {
  const run = duel();
  for (const key of ["2", "1"]) {
    run("player.x = 400; active.beam = 4; special.charge = 0; special.bombs = 0; score = 300");
    run.event("keydown", { key });
    run.event("keydown", { key: " " });
    assert.equal(run("!!boss.lumina"), key === "1");
    assert.equal(run("[wave,player.x,lives,active.beam,special.charge,special.bombs,score].join()"), "5,240,3,1,50,2,0");
    if (key === "2") assert.equal(run("boss.parts.map(p => p.hp).join()"), "9,9,28");
    run("draw(0)");
  }
});

test("a star can be reflected only once and the reward starts on impact", () => {
  const run = duel();
  run("launchStar(boss); const target = { x: boss.star.x, y: boss.star.y, w: 2, h: 10 }");
  assert.ok(run("hitBoss(target, 1)"));
  assert.ok(!run("hitBoss(target, 1)"));
  assert.equal(run("boss.stun + score"), 0);
  run("for(let i=0; i<29; i++) updateBoss(1/60)");
  assert.ok(run("boss.stun > 2 && boss.returns === 1 && !boss.star"));
  assert.equal(run("score"), 250);
  assert.equal(run("special.charge"), 90);
  assert.equal(run("damageBossPart(boss.parts[0],1); LUMINA_HP-boss.parts[0].hp"), 10);
  run("for(let i=0; i<140; i++) updateBoss(1/60)");
  assert.equal(run("damageBossPart(boss.parts[0],1); LUMINA_HP-boss.parts[0].hp"), 11);
});

test("a second mouse button fires the laser while the first keeps shooting", () => {
  const run = duel();
  run("special.charge=100");
  run.event("pointerdown", { button: 0, buttons: 1, clientX: 240 });
  run.event("pointermove", { button: 2, buttons: 3, clientX: 240 });
  assert.ok(run("shooting && special.charge === 0 && special.laserT > 0"));
});

test("missing the star releases three shots, a laser can return it and a bomb cancels the warning", () => {
  const run = duel();
  run("launchStar(boss); boss.star.y = 447; updateBoss(0.02)");
  assert.equal(run("eBullets.length"), 3);
  assert.equal(run("boss.star"), null);
  run("launchStar(boss); player.x=boss.star.x; special.charge=100; activateLaser(); updateLaser(0.02)");
  assert.ok(run("boss.star.back"));
  run("telegraph(boss); activateBomb()");
  assert.equal(run("boss.warning + boss.laserT + eBullets.length"), 0);
  assert.ok(run("boss.star.back && special.bombs===1"));
});

test("a strike stays where it was announced and the pair leaves a safe gap", () => {
  const run = duel();
  run("player.inv=0; player.x=240; telegraph(boss); player.x=300; draw(0)");
  assert.equal(run("boss.lanes.join()"), "240");
  run("for(let i=0; i<68; i++) updateBoss(1/60)");
  assert.ok(run("lives===3 && boss.laserT>0"));
  run("player.x=240; updateBoss(1/60)");
  assert.equal(run("lives"), 2);
  run("startGame(); bannerT=0; player.inv=0; damageBossPart(boss.parts[0], LUMINA_HP/2); telegraph(boss)");
  assert.equal(run("boss.lanes.length"), 2);
  run("player.x=(boss.lanes[0]+boss.lanes[1])/2; for(let i=0;i<64;i++) updateBoss(1/60)");
  assert.ok(run("lives===3 && boss.laserT>0"));
});

test("a reflected killing blow ends the fight once and waits at the results screen", () => {
  const run = duel();
  run("boss.parts[0].hp=8; launchStar(boss); reflectStar(boss, { ...boss.star,w:2,h:5 }); for(let i=0;i<200;i++) update(1/60)");
  assert.equal(run("state"), "clear");
  assert.equal(run("score"), 3150);
  assert.equal(run("trial.returns"), 1);
  assert.equal(run("special.bombs"), 3);
  assert.equal(run("wave"), 5);
  run.event("keydown", { key: " " });
  assert.ok(run("state==='play' && boss.lumina && trial.returns===0 && trial.elapsed===0"));
});
