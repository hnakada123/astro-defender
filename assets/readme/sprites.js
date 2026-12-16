// Exports the sprites used in banner.html from the drawing code in game.html, at 4 image pixels per game pixel.
// Open game.html in Chromium, paste this file into the developer console and save the downloads in sprites/.
(() => {
  const SCALE = 4;
  const ctx = document.createElement("canvas").getContext("2d");
  // The game's own canvas is opaque, so rebuild its drawing functions around this transparent one.
  const { drawJelly, drawStar, drawAce } = Function("ctx",
    [window.drawJelly, window.drawStar, window.drawAce, window.drawLabel, "return { drawJelly, drawStar, drawAce };"].join("\n"))(ctx);
  const beetle = TYPES.c;
  const drawGlow = ({ img, pad }, x, y) => ctx.drawImage(img, x - pad, y - pad);
  const sprites = { // name: [width, height, origin x, origin y, paint]
    lumina: [236, 190, 118, 62, () => drawJelly(0, 0, 0.5, false, false)],
    star: [76, 76, 38, 38, () => drawStar({ x: 0, y: 0 }, 0.3)],
    ace: [72, 60, 36, 36, () => drawAce(0, 0, 0)],
    ship: [88, 50, 44, 30, () => {
      ctx.fillStyle = BEAM_COLOR;
      ctx.fillRect(-24, 2, 48, 2);
      for (const x of [-24, 24]) {
        drawGlow(CANNON_GLOW, x - 5, -13);
        ctx.drawImage(CANNON_IMG, x - 5, -13);
      }
      drawGlow(SHIP_GLOW, -13, -8);
      ctx.drawImage(SHIP_IMG, -13, -8);
    }],
    wingman: [44, 36, 22, 18, () => {
      drawGlow(beetle.glow[0], -12, -8);
      ctx.drawImage(beetle.img[0], -12, -8);
    }],
  };
  // Keep pixels square and glows smooth. Leave out the boss's large halo: banner.html paints its own.
  const glows = new Set([...halo, starGlow, ...[ACE_GLOW, SHIP_GLOW, CANNON_GLOW, ...beetle.glow, ...bells.map(b => b.glow)].map(g => g.img)]);
  const { drawImage } = CanvasRenderingContext2D.prototype;
  ctx.drawImage = (img, ...at) => {
    if (halo.includes(img) && at.length === 2) return;
    ctx.imageSmoothingEnabled = glows.has(img);
    drawImage.call(ctx, img, ...at);
  };
  for (const [name, [w, h, x, y, paint]] of Object.entries(sprites)) {
    ctx.canvas.width = w * SCALE;
    ctx.canvas.height = h * SCALE;
    ctx.setTransform(SCALE, 0, 0, SCALE, x * SCALE, y * SCALE);
    paint();
    Object.assign(document.createElement("a"), { href: ctx.canvas.toDataURL("image/png"), download: name + ".png" }).click();
  }
})();
