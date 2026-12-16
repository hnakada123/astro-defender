// ルミナは本体のボスと同じショット・レーザー・ボムの判定経路を使う。
// 星を狙わずに撃ち続けてもダメージは通る。返した星が命中すると反撃のチャンス。
const STUN_TIME = 2.25;
const STING_RADIUS = 24;
const LUMINA_HP = 186;
const GOLD = "#ffdc60", MINT = "#6effee", PINK = "#ff659a";
const classic = { makeBoss, bossPartRect, damageBossPart, hitBoss, updateLaser, updateBoss, drawBoss };
let useLumina = true;

makeBoss = function () {
  if (!useLumina) return classic.makeBoss();
  boss = {
    lumina: true, x: 240, y: 172, t: 0, motion: 0, stun: 0, enraged: false,
    parts: [{ hp: LUMINA_HP, max: LUMINA_HP, flash: 0 }],
    attackT: 0.45, next: "sting", afterSting: "star", warning: 0, laserT: 0, lanes: [],
    star: null, returns: 0, pulse: 0, lastSide: 1
  };
};

bossPartRect = function (part) {
  if (!boss.lumina) return classic.bossPartRect(part);
  return { x: boss.x - 66, y: boss.y - 34, w: 132, h: 72 };
};

damageBossPart = function (part, amount, source = "shot") {
  if (!boss?.lumina) return classic.damageBossPart(part, amount, source);
  const b = boss;
  if (source === "bomb") {
    // 本体側で弾と予告は解除済み。反射済みの星は消さずに飛ばす。
    if (!b.star?.back) b.star = null;
    b.attackT = 1.4;
  }
  const boosted = b.stun > 0 && (source === "shot" || source === "laser");
  const damage = Math.min(part.hp, amount * (boosted ? 2 : 1));
  part.hp = Math.max(0, part.hp - damage);
  if (source === "shot") {
    gainCharge(1.5 * damage);
    spawnBurst(b.x, b.y + 30, boosted ? GOLD : MINT, 4, 70);
    sfx.spark();
  }
  part.flash = 0.065;
  if (!b.enraged && part.hp <= part.max / 2 && part.hp > 0) {
    b.enraged = true;
    spawnRing(b.x, b.y, PINK, 250, 0.6);
    beep({ f0: 160, f1: 450, dur: 0.35, type: "sawtooth", vol: 0.07 });
  }
  if (part.hp > 0) return;
  spawnBurst(b.x, b.y, MINT, 55, 220);
  spawnBurst(b.x, b.y + 30, PINK, 55, 190);
  spawnBurst(b.x, b.y, GOLD, 36, 265);
  spawnRing(b.x, b.y, GOLD, 280, 0.85);
  spawnRing(b.x, b.y, PINK, 400, 0.75);
  boom(0.65, 0.27, 900);
  shake = 0.55;
  addScore(1900);
  special.bombs = Math.min(BOMB_MAX, special.bombs + 1);
  boss = null;
  eBullets = [];
};

function reflectStar(b, rect) {
  const s = b.star;
  if (!s || s.back || !hit(rect, { x: s.x - 18, y: s.y - 18, w: 36, h: 36 })) return false;
  s.back = true;
  s.fromX = s.x; s.fromY = s.y; s.age = 0;
  spawnRing(s.x, s.y, GOLD, 160, 0.35);
  spawnBurst(s.x, s.y, GOLD, 16, 150);
  popup(clamp(s.x, 62, W - 62), s.y - 26, "RETURN!", GOLD, 16);
  beep({ f0: 550, f1: 1500, dur: 0.23, type: "triangle", vol: 0.24 });
  return true;
}

hitBoss = function (rect, damage) {
  if (!boss?.lumina) return classic.hitBoss(rect, damage);
  if (reflectStar(boss, rect)) return true;
  const body = boss.parts[0];
  if (!hit(rect, bossPartRect(body))) return false;
  damageBossPart(body, damage);
  return true;
};

updateLaser = function (dt) {
  if (boss?.lumina && special.laserT > 0)
    reflectStar(boss, { x: player.x - special.laserW / 2, y: 58, w: special.laserW, h: PLAYER_Y - 58 });
  classic.updateLaser(dt);
};

function launchStar(b) {
  // 本体と星のどちらを追うか選べるよう、傘の端から反対側へ放つ。
  const side = Math.abs(b.x - 240) < 35 ? -b.lastSide : Math.sign(240 - b.x);
  b.lastSide = side;
  const x = b.x + side * 102;
  b.star = { x, y: b.y + 54, home: x, side, age: 0, back: false };
  b.next = "sting";
  b.afterSting = "fan";
  b.attackT = 2.6;
  beep({ f0: 880, f1: 660, dur: 0.33, type: "triangle", vol: 0.22 });
}

function moveStar(b, dt) {
  const s = b.star;
  s.age += dt;
  if (s.back) {
    const u = Math.min(1, s.age / 0.46);
    s.x = s.fromX + (b.x - s.fromX) * u;
    s.y = s.fromY + (b.y - s.fromY) * u - Math.sin(Math.PI * u) * 33;
    if (u < 1) return;
    b.star = null;
    b.returns++;
    b.warning = b.laserT = 0;
    b.stun = STUN_TIME;
    b.attackT = 0.4;
    b.next = "sting"; b.afterSting = "fan";
    spawnRing(b.x, b.y, GOLD, 240, 0.5);
    spawnBurst(b.x, b.y, GOLD, 30);
    shake = 0.28;
    freezeT = 0.055;
    addScore(250);
    gainCharge(40);
    sfx.tier(5);
    damageBossPart(b.parts[0], 8, "counter");
  } else {
    s.x = s.home + s.side * 64 * Math.sin(Math.min(s.age, 1.5) * Math.PI / 3);
    s.y += (b.enraged ? 146 : 128) * dt;
    if (s.y < 448) return;
    // 見送った星はバリアの手前で分裂。破片は通常の敵弾と同じく撃ち消せる。
    spawnBurst(s.x, s.y, GOLD, 14);
    for (const vx of [-88, 0, 88]) enemyShot(s.x, s.y, false, vx);
    b.star = null;
    sfx.spark();
  }
}

function telegraph(b) {
  const x = clamp(player.x, 26, W - 26);
  b.lanes = [x];
  if (b.enraged) b.lanes.push(x + (x < W / 2 ? 146 : -146));
  b.warning = b.enraged ? 0.9 : 1.05;
  b.next = b.afterSting;
  b.attackT = 0.46;
  beep({ f0: 370, f1: 700, dur: 0.32, type: "square", vol: 0.055 });
}

function fan(b) {
  const n = b.enraged ? 3 : 2;
  const center = clamp((player.x - b.x) * 0.48, -105, 105);
  for (let i = -n; i <= n; i++) {
    eBullets.push({ x: b.x - 1.5, y: b.y + 37, w: 3, h: 9,
      vx: center + i * 51, vy: b.enraged ? 218 : 190, aimed: i === 0 });
  }
  b.pulse = 0.24;
  b.next = "star";
  b.attackT = b.enraged ? 0.8 : 1.05;
  beep({ f0: 240, f1: 70, dur: 0.32, type: "sawtooth", vol: 0.07 });
}

updateBoss = function (dt) {
  if (!boss?.lumina) return classic.updateBoss(dt);
  const b = boss;
  b.t += dt;
  b.parts[0].flash = Math.max(0, b.parts[0].flash - dt);
  b.pulse = Math.max(0, b.pulse - dt);
  if (bannerT > 0) return;
  if (b.stun > 0) {
    b.stun = Math.max(0, b.stun - dt);
    b.y += (234 - b.y) * Math.min(1, dt * 7);
    return;
  }
  // ひるんだ位置から連続して復帰する。予告中も本体は泳ぎ、攻撃地点だけ固定。
  // 星が自動的に射線に入らないよう、射出中は本体がゆっくり漂う。
  b.motion += dt * (b.star ? 0.16 : b.enraged ? 1.3 : 1);
  b.x = 240 + 125 * Math.sin(b.motion * 0.94);
  b.y += (176 + 25 * Math.sin(b.motion * 1.7) - b.y) * Math.min(1, dt * 5);
  if (b.star) {
    moveStar(b, dt);
    if (!boss || b.stun > 0 || b.star?.back) return;
  }
  if (b.warning > 0) {
    b.warning = Math.max(0, b.warning - dt);
    if (!b.warning) {
      b.laserT = 0.34;
      for (const x of b.lanes) spawnRing(x, PLAYER_Y, PINK, 148, 0.28);
      boom(0.22, 0.14, 540);
    }
  } else if (b.laserT > 0) {
    b.laserT = Math.max(0, b.laserT - dt);
    if (b.laserT && player.inv <= 0 && b.lanes.some(x => Math.abs(player.x - x) < STING_RADIUS + playerRect().w / 2))
      damagePlayer();
  } else {
    b.attackT -= dt;
    if (b.attackT > 0) return;
    if (b.next === "sting") telegraph(b);
    else if (b.next === "star") launchStar(b);
    else fan(b);
  }
};
