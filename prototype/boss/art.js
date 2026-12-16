// 傘は片側だけ描いて左右対称に展開。目・触手・反撃の星はそれぞれ独立して動く。
const bellHalf = [
  "...................ccccc",
  "...............ccccwwwww",
  "............cccwwwwccccs",
  "..........ccwwwcccsssssb",
  "........ccwwccsssssbbbbb",
  ".......cwccsswwssbbbbbbb",
  "......cwcsswwwsbbbbbbbsb",
  ".....cwcswwwsbbbbbbbbssb",
  "....cwcswwsbbbbbbbbbbssb",
  "...cwcscssbbbbbvvvbbbsbb",
  "...wcssbbbbbbvvvvvvbbbbb",
  "..cwcbbbbbbvvvvvvvvvbbvv",
  "..wcsbbbbbvvvvvvvbbvvvvv",
  ".cwcsbbvvvbbvvvbbbbvvvvv",
  ".wcsbbvvvbbbbbssccssbbbb",
  "cwssbbbbbsscccwwwwwwcccc",
  "wcccwwwccwwwwwccccccwwww",
  "cwvwcccwccvvvvvvvvvvvvcc",
  ".cvvvvvvvvvvdddddddddddd",
  "..vvvvbbvvvddddddddddddd",
  "...vvbbpvvpddddddddddddd",
  "....vpppvvppvddddddddddd",
  "....pp..vp.pvddddddddddd",
  "....p....p..vpvddddddddd",
  ".............vppvvvvvvpp",
  "...............ppppppppp"
];
const bells = [
  { w:"#e5ffff", c:"#62f5ff", s:"#3cabea", b:"#4a58c8", v:"#34236d", d:"#100e38", p:"#eb72ff" },
  { w:"#fff0f3", c:"#ff869d", s:"#ff4782", b:"#aa2f88", v:"#601e71", d:"#260f36", p:"#ffb452" },
  { w:"#fffedd", c:"#ffdf60", s:"#ffad4b", b:"#c74e6e", v:"#692d79", d:"#240f3d", p:"#fff08a" }
].map(palette => {
  const img = prerender(144, 78, g => {
    bellHalf.forEach((line, y) => [...line].forEach((c, x) => {
      if (c === ".") return;
      g.fillStyle = palette[c];
      for (const i of [x, 47 - x]) g.fillRect(i * 3, y * 3, 3, 3);
    }));
  });
  return { img, glow: withGlow(img, 6, 0.65) };
});
const starGlow = glowDot(GOLD, 36), stingGlow = glowDot("#ff326a", 34);
const halo = [glowDot("#5939ec", 150), glowDot("#ef336c", 150), glowDot("#ffad40", 150)];
const starArt = prerender(34, 34, g => {
  const points = [".......XXX.......",".......XXX.......","......XXXXX......","......XXXXX......",
    ".....XXXXXXX.....","XXXXXXXXXXXXXXXXX",".XXXXXXXXXXXXXXX.","..XXXXXXXXXXXXX..",
    "...XXXXXXXXXXX...","....XXXXXXXXX....","...XXXXXXXXXXX...","...XXXXXXXXXXX...",
    "..XXXXX...XXXXX..","..XXX.......XXX..","..X...........X.."];
  const img = makeSprite(points, GOLD);
  g.shadowBlur = 4; g.shadowColor = "#ff8423";
  g.drawImage(img, 0, 2); g.shadowBlur = 0;
  g.fillStyle = "#fffbe8"; g.fillRect(15, 9, 4, 13); g.fillRect(10, 14, 14, 4);
});

function drawJelly(x, y, time, fury, stun, flash = 0, pulse = 0) {
  const k = stun ? 2 : fury ? 1 : 0;
  const accent = [MINT, PINK, GOLD][k];
  const { img, glow } = bells[k];
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.globalAlpha = 0.54;
  ctx.drawImage(halo[k], -150, -150);
  ctx.globalAlpha = 1;
  const wobble = time * (fury ? 4.4 : 3.2);
  for (const sign of [-1, 1]) for (let i = 0; i < 3; i++) {
    const n = [16, 11, 14][i];
    for (let j = 0; j <= n; j++) {
      const u = j / n, angle = wobble - u * 4.5 + i * 1.6;
      const dx = sign * (14 + i * 18 + u * (i * 14 + 11) + Math.sin(angle) * (4 + u * 10));
      const dy = 18 + u * (stun ? 53 : n * 5.5 + Math.sin(angle * 0.72) * 9);
      const xx = Math.round(dx / 2) * 2, yy = Math.round(dy / 2) * 2;
      ctx.fillStyle = fury ? "#89205f" : "#412888";
      ctx.fillRect(xx - 5, yy - 5, 10, 10);
      ctx.fillStyle = (j - Math.floor(time * 13) + i) % 9 === 0 || j === n ? "#ffffff" :
        j % 3 ? accent : fury ? GOLD : "#e890ff";
      ctx.fillRect(xx - 3, yy - 3, 6, 7);
      if (j === n) {
        ctx.globalAlpha = 0.5;
        ctx.drawImage(halo[k], xx - 20, yy - 20, 40, 40);
        ctx.globalAlpha = 1;
        ctx.fillStyle = accent; ctx.fillRect(xx - 5, yy - 2, 10, 6);
        ctx.fillStyle = "#fff"; ctx.fillRect(xx - 2, yy - 1, 4, 4);
      }
    }
  }
  ctx.translate(0, Math.round(3 * Math.sin(wobble)) - (pulse ? 4 : 0));
  ctx.drawImage(glow.img, -72 - glow.pad, -43 - glow.pad);
  ctx.drawImage(img, -72, -43);
  for (const sign of [-1, 1]) {
    ctx.fillStyle = "#fff";
    if (stun) {
      for (let j = -2; j <= 2; j++) {
        ctx.fillRect(sign * 20 + 2 * j - 1, 15 + 2 * j, 3, 3);
        ctx.fillRect(sign * 20 + 2 * j - 1, 15 - 2 * j, 3, 3);
      }
    } else {
      const blink = time % 3.2 < 0.12;
      ctx.fillStyle = accent;
      ctx.fillRect(sign * 20 - 5, blink ? 17 : 10, 10, blink ? 2 : 12);
      if (fury) {
        ctx.fillStyle = "#260f36";
        ctx.fillRect(sign * 17 - 3, 10, 6, 4);
      }
      ctx.fillStyle = "#fff"; ctx.fillRect(sign * 20 - 2, blink ? 17 : 14, 4, blink ? 2 : 6);
    }
  }
  ctx.fillStyle = flash > 0 ? "#fff" : GOLD;
  for (let j = -3; j <= 3; j++) {
    const w = (4 - Math.abs(j)) * 2;
    ctx.fillRect(-w, -11 + j * 3, w * 2, 3);
  }
  ctx.fillStyle = "#fff"; ctx.fillRect(-2, -15, 4, 10);
  if (flash > 0) {
    ctx.globalAlpha = 0.55;
    ctx.globalCompositeOperation = "lighter";
    ctx.drawImage(img, -72, -43);
  }
  ctx.restore();
}

function drawStar(s, t) {
  ctx.save();
  ctx.translate(Math.round(s.x), Math.round(s.y));
  ctx.drawImage(starGlow, -36, -36);
  ctx.rotate(Math.sin(t * 5) * 0.22);
  ctx.drawImage(starArt, -17, -17);
  ctx.rotate(t * 2);
  ctx.strokeStyle = s.back ? MINT : GOLD;
  ctx.lineWidth = 2;
  for (let i = 0; i < 4; i++) {
    ctx.rotate(Math.PI / 2);
    ctx.beginPath(); ctx.arc(0, 0, 22, 0, 0.72); ctx.stroke();
  }
  ctx.restore();
}

function drawSting(b, x) {
  const live = b.laserT > 0, w = STING_RADIUS * 2;
  const top = 286;
  ctx.save();
  ctx.fillStyle = live ? "#ff387d95" : "#ff387d24";
  ctx.fillRect(x - w / 2, top, w, GROUND_Y - top);
  ctx.strokeStyle = "#ff477c"; ctx.lineWidth = 2;
  if (!live) ctx.setLineDash([7, 5]);
  ctx.strokeRect(x - w / 2, top, w, GROUND_Y - top);
  ctx.setLineDash([]);
  const rootX = b.x + (b.x < x ? 57 : -57);
  for (let pass = 0; pass < 2; pass++) {
    ctx.lineWidth = pass ? 4 : 10;
    ctx.strokeStyle = pass ? "#ff96cc" : "#bb2774";
    ctx.beginPath(); ctx.moveTo(rootX, b.y + 12);
    ctx.bezierCurveTo(rootX, top, x, top - 70, x, top);
    ctx.stroke();
  }
  ctx.drawImage(stingGlow, x - 34, top - 34);
  if (live) {
    ctx.fillStyle = "#ffeffb";
    ctx.fillRect(x - 6, top, 12, GROUND_Y - top);
    for (let i = 0; i < 10; i++) ctx.fillRect(x - 16, top + i * 32, 32, 6);
  } else {
    for (let i = 0; i < 4; i++) {
      const y = top + 4 + (i * 36 + b.t * 98) % 144;
      ctx.beginPath(); ctx.moveTo(x - 11, y); ctx.lineTo(x, y + 9); ctx.lineTo(x + 11, y); ctx.stroke();
    }
    ctx.fillStyle = "#490f39";
    ctx.fillRect(x - 20, 453, 40, 23);
    drawText("!", x, 471, { size: 16, color: "#fff" });
    ctx.fillStyle = "#ff5783";
    const r = Math.ceil(STING_RADIUS * b.warning / (b.enraged ? 0.9 : 1.05));
    ctx.fillRect(x - r, 564, 2 * r, 4);
  }
  ctx.restore();
}

drawBoss = function (t) {
  if (!boss?.lumina) return classic.drawBoss(t);
  const b = boss, hp = b.parts[0];
  if (b.warning || b.laserT) for (const x of b.lanes) drawSting(b, x);
  drawJelly(b.x, b.y, b.t, b.enraged, b.stun, hp.flash, b.pulse);
  if (b.star) drawStar(b.star, b.t);
};

// レーザーの光で目やゲージを隠さない。命中時は傘の下端で発光させる。
const baseSpecials = drawSpecials, baseHud = drawHud;
drawSpecials = function (t) {
  if (!boss?.lumina || special.laserT <= 0) return baseSpecials(t);
  const onTarget = Math.abs(player.x - boss.x) < 66 + special.laserW / 2;
  const top = onTarget ? Math.round(boss.y + 33) : 84;
  ctx.save();
  ctx.beginPath(); ctx.rect(0, top, W, H - top); ctx.clip();
  baseSpecials(t);
  ctx.restore();
  if (onTarget) ctx.drawImage(starGlow, player.x - 36, top - 36);
};

drawHud = function () {
  baseHud();
  if (!boss?.lumina) return;
  const b = boss, hp = b.parts[0];
  const col = b.stun ? GOLD : b.enraged ? PINK : MINT;
  ctx.fillStyle = "#05091be6"; ctx.fillRect(14, 59, 452, 25);
  drawText(b.enraged ? "LUMINA II" : "LUMINA I", 20, 78, { size: 15, align: "left", color: col });
  ctx.fillStyle = "#2e214e"; ctx.fillRect(140, 68, 320, 9);
  ctx.fillStyle = col; ctx.fillRect(140, 68, Math.ceil(320 * hp.hp / hp.max), 9);
  ctx.fillStyle = "#070c20"; ctx.fillRect(299, 68, 2, 9);
  if (b.stun) {
    const x = clamp(b.x, 95, W - 95);
    drawText("CHANCE!  ×2", x, b.y - 62, { size: 17, color: GOLD });
    ctx.fillStyle = GOLD; ctx.fillRect(x - 66, b.y - 55, 132 * b.stun / STUN_TIME, 3);
  }
  if (b.star && !b.star.back) {
    const x = clamp(b.star.x, 64, W - 64), y = b.star.y + 40;
    ctx.fillStyle = "#1a1022df"; ctx.fillRect(x - 50, y - 14, 100, 18);
    drawText("星を撃ち返せ！", x, y, { size: 13, color: GOLD });
  }
};
