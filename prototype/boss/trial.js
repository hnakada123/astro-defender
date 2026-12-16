// どちらも WAVE 5。道中の抽選や前のプレイヤーの位置に左右されない条件で試す。
const trial = { elapsed: 0, returns: 0 };
const original = { startGame, update, drawOverlay, handlePress };
const selectNew = document.getElementById("newBoss");
const selectOld = document.getElementById("oldBoss");
const retry = document.getElementById("retry");
lang = "ja";
special.charge = 50;
applyLang();

startGame = function () {
  original.startGame();
  wave = 5;
  active.beam = 1;
  special.charge = 50;
  player.x = W / 2;
  if (inputMode === "keys") mouseX = W / 2;
  trial.elapsed = trial.returns = 0;
  shake = 0;
  makeWave();
  ensureLoop();
};

function selectBoss(lumina) {
  useLumina = lumina;
  selectNew.setAttribute("aria-pressed", String(lumina));
  selectOld.setAttribute("aria-pressed", String(!lumina));
  releaseControls();
  paused = false;
  shake = 0;
  boss = null;
  special.charge = 50;
  special.bombs = 2;
  musicStop();
  setState("title");
  ensureLoop();
}

function restart() {
  inputMode = "keys";
  ac(); musicStart();
  startGame();
}

selectNew.addEventListener("click", () => selectBoss(true));
selectOld.addEventListener("click", () => selectBoss(false));
retry.addEventListener("click", restart);
// 左を押しながら右も押すと、Chromium は2つ目のボタンを pointermove で通知する。
cvs.addEventListener("pointermove", e => {
  if (e.button === 2 && (e.buttons & 3) === 3) activateLaser();
});
window.addEventListener("keydown", e => {
  if (e.repeat || e.ctrlKey || e.altKey || e.metaKey) return;
  if (e.key === "1" || e.key === "2") selectBoss(e.key === "1");
  if (e.key.toLowerCase() === "r") restart();
  if ((e.key === " " || e.key === "Enter") && (state === "title" || state === "gameover" || state === "clear"))
    inputMode = "keys";
}, true);

handlePress = function () {
  if (state === "clear" && stateT > 0.6) startGame();
  else original.handlePress();
};

update = function (dt) {
  if (state === "clear") {
    // 通常の次ウェーブへの自動遷移を止め、タイムとスコアを比較できるようにする。
    stateT += dt;
    updateCommon(dt);
    return;
  }
  if (state === "play" || state === "dying") trial.elapsed += dt;
  const current = boss;
  original.update(dt);
  if (current?.lumina) trial.returns = current.returns;
  if (state === "clear") { releaseControls(); musicStop(); }
  if (state === "gameover") musicStop();
};

drawTitle = function (t) {
  const color = useLumina ? MINT : "#ffaa67";
  drawText("ASTRO DEFENDER", 240, 42, { size: 17, spacing: 3, color: "#b6c3f9" });
  drawText("B O S S   T R I A L    /    0" + (useLumina ? 1 : 2), 240, 68, { color: "#ff83d7" });
  ctx.save();
  ctx.translate(240, 215);
  for (let i = 0; i < 2; i++) {
    ctx.strokeStyle = i ? "#374272" : "#252551";
    ctx.beginPath();
    ctx.setLineDash(i ? [1, 8] : [45, 9]);
    ctx.arc(0, 0, i ? 128 : 118, t / 12, t / 12 + 2 * Math.PI);
    ctx.stroke();
  }
  ctx.setLineDash([]);
  ctx.imageSmoothingEnabled = false;
  if (useLumina) {
    ctx.scale(1.36, 1.36);
    drawJelly(0, -25 + 5 * Math.sin(t * 2), t, false, 0);
    drawStar({ x: -98, y: 32 }, t);
    drawStar({ x: 98, y: 32 }, t + 1);
  } else {
    ctx.translate(Math.sin(t) * 20, 3 * Math.cos(t * 2));
    ctx.scale(1.68, 1.68);
    ctx.drawImage(BOSS_HULL, -80 - BOSS_HULL_PAD, -28 - BOSS_HULL_PAD);
    for (const offset of [-54, 0, 54]) {
      ctx.fillStyle = offset ? color : "#6373a5"; ctx.fillRect(offset - 14, -10, 28, 30);
      ctx.fillStyle = "#221a31"; ctx.fillRect(offset - 9, -6, 18, 16);
      ctx.fillStyle = offset ? GOLD : MINT;
      ctx.fillRect(offset - 4, offset ? 4 : -2, 8, offset ? 20 : 8);
    }
  }
  ctx.restore();
  drawText(useLumina ? "LUMINA" : "DREADNOUGHT", 240, 392, { size: 39, spacing: 4, color });
  drawText(useLumina ? "星喰いクラゲ　ルミナ" : "大型戦艦　Lv.1", 240, 426, { size: 18, color: "#fff" });
  drawText(useLumina ? "金の星を撃ち返せ！" : "左右の砲台を壊せ！", 240, 476, { size: 19, color: GOLD });
  drawText(useLumina ? "ひるんだら攻撃力が2倍。赤い帯からは逃げよう" : "赤い予告をかわし、最後に中央のコアを狙おう", 240, 505, { size: 14 });
  ctx.fillStyle = "#131937"; ctx.fillRect(72, 540, 336, 48);
  ctx.strokeStyle = color; ctx.lineWidth = 1;
  ctx.strokeRect(72.5, 540.5, 335, 47);
  drawText("スペース / クリックで開始", 240, 570, { size: 17, color: "#fff" });
  drawText("WAVE 05    LIFE ×3    LINK ×1    LASER 50%    BOMB ×2", 240, 619, { color: "#9caadf" });
};

drawOverlay = function (t) {
  if (state !== "clear" && state !== "gameover") return original.drawOverlay(t);
  if (stateT < 0.55) return;
  const won = state === "clear";
  const color = won ? MINT : PINK;
  ctx.fillStyle = "#030516b5"; ctx.fillRect(0, 0, W, H);
  drawText(useLumina ? "LUMINA" : "DREADNOUGHT", 240, 192, { size: 16, color: "#adb9fa", spacing: 3 });
  drawText(won ? "BOSS DOWN!" : "GAME OVER", 240, 251, { size: 42, color });
  drawText("TIME " + trial.elapsed.toFixed(1) + "s    SCORE " + pad6(score), 240, 306, { size: 17, color: "#fff" });
  if (useLumina) drawText("星の撃ち返し　" + trial.returns + " 回", 240, 346, { size: 16, color: GOLD });
  if (won && perfectBonus) drawText("PERFECT! +" + perfectBonus, 240, 380, { size: 15, color: GOLD });
  drawText("スペース / クリックで再挑戦", 240, 449, { size: 17, color });
  drawText("1 ルミナ　　2 大型戦艦", 240, 482, { size: 14 });
};
