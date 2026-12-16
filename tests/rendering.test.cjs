const { test } = require("node:test");
const assert = require("node:assert/strict");
const { game, loadPage } = require("./helpers/game.cjs");

test("the title screen draws and switches languages before the first game starts", () => {
  const run = loadPage();
  run("draw(0)");
  run.event("click", { target: "langEn" });
  run("update(5); draw(5)");
  assert.ok(run('state === "title" && laserButton.disabled && bombButton.disabled'));
  assert.equal(run("bombButton.textContent"), "X BOMB ×2");

  run.event("keydown", { key: " " });
  run("update(1 / 60); draw(5.1)");
  assert.ok(run('state === "play" && form.pattern === patternFor(1) && aliveN === TOTAL'));
  assert.ok(run("active.beam === 0 && nextLife === FIRST_LIFE && Number.isFinite(saucerDelay)"));
});

test("nebula images land on whole pixels and reuse the sky between refreshes", () => {
  const run = game();
  run(`
    const positions = [];
    sky.g.drawImage = (img, x, y) => positions.push([x, y]);
    refreshSky(0.35);
    refreshSky(0.35 + SKY_INTERVAL / 2);
  `);
  assert.equal(run("positions.length"), run("NEBULAE.length"));
  run("refreshSky(0.35 + 2 * SKY_INTERVAL)");
  assert.equal(run("positions.length"), run("2 * NEBULAE.length"));
  assert.ok(run("positions.flat().every(Number.isInteger)"));
});

test("dot labels reuse pixels across alignments but distinguish spacing, scale and color", () => {
  const run = game();
  run(`
    const blits = [];
    ctx.drawImage = (img, x, y) => blits.push({ img, x, y, alpha: ctx.globalAlpha });
    const style = { size: 11, color: GOLD };
    drawLabel("ACE", 100, 32, style);
    ctx.globalAlpha = 0.5;
    drawLabel("ACE", 100, 32, { ...style, align: "right" });
    drawLabel("ACE", 100, 32, { ...style, spacing: 1 });
    drawLabel("ACE", 100, 32, { ...style, size: 15 });
    drawLabel("ACE", 100, 32, { ...style, color: MINT });
  `);
  assert.equal(run("new Set(blits.map(b => b.img)).size"), 4);
  assert.ok(run("blits[0].img === blits[1].img && blits[1].alpha === 0.5"));
  assert.deepEqual(Array.from(run("blits.map(b => b.x)")), [92, 83, 91, 83, 92]);
  assert.deepEqual(Array.from(run("blits.map(b => b.y)")), [25, 25, 25, 18, 25]);
});

test("language changes and camera shake still use direct text when needed", () => {
  const run = game();
  run(`
    const lines = [];
    ctx.fillText = s => lines.push(s);
    applyLang("en"); drawTitle(0);
    applyLang("ja"); drawTitle(0);
  `);
  assert.ok(run("lines.includes(STRINGS.ja.titleStart)"));
  run('lines.length = 0; applyLang("en"); drawTitle(0)');
  assert.equal(run("lines.length"), 0);
  run(`
    let dots = 0;
    ctx.rect = () => dots++;
    shake = 0.25;
    drawLabel(T("titleStart"), W / 2, 500, { size: 20, color: "#ffe066" });
  `);
  assert.ok(run("dots > 0"));
});

test("changing scores, wave numbers and popups do not accumulate label images", () => {
  const run = game();
  run(`
    drawHud();
    const initialCount = labelImages.size;
    for (let i = 1; i <= 100; i++) {
      scoreShown = hi = i * 100;
      wave = i;
      popup(100, 200, String(i), GOLD);
      drawGame(0);
      drawHud();
      popups.length = 0;
    }
  `);
  assert.ok(run("initialCount > 0 && labelImages.size === initialCount"));
});
