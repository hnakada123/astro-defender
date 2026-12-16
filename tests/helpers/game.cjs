const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const vm = require("node:vm");

const html = readFileSync(join(__dirname, "..", "..", "game.html"), "utf8");
const source = html.match(/<script\s*>([\s\S]*?)<\/script\s*>/i)[1];

function eventTarget() {
  const listeners = new Map();
  return {
    addEventListener(type, fn, capture = false) {
      if (!listeners.has(type)) listeners.set(type, []);
      const list = listeners.get(type);
      if (capture) list.unshift(fn);
      else list.push(fn);
    },
    dispatch(event) {
      for (const fn of listeners.get(event.type) || []) fn(event);
    },
  };
}

// 本番コードを実行し、描画・音声・タイマーとブラウザのイベント配送だけを置き換える。
function loadPage(page = html, script = source) {
  const noop = () => {};
  const gradient = { addColorStop: noop };
  const ctx = new Proxy({ createLinearGradient: () => gradient, createRadialGradient: () => gradient },
    { get: (target, key) => target[key] ?? noop });
  const elements = new Map();
  const document = {
    ...eventTarget(), documentElement: {}, hidden: false,
    getElementById: id => elements.get(id) ?? null,
    createElement: tag => ({
      ...eventTarget(), tagName: tag.toUpperCase(), style: {}, setAttribute: noop,
      focus() { document.activeElement = this; },
      getContext: () => ctx,
      getBoundingClientRect: () => ({ left: 0, top: 0, width: 480, height: 640 }),
    }),
  };
  for (const [, tag, id] of page.matchAll(/<(\w+)\b[^>]*\bid="([^"]+)"/g)) {
    elements.set(id, Object.assign(document.createElement(tag), { id }));
  }
  const window = { ...eventTarget(), AudioContext: class { state = "running"; } };
  const storage = new Map([["astro-defender-muted", "1"], ["boss-trial-muted", "1"]]);
  const context = vm.createContext({
    document, window, URLSearchParams,
    localStorage: { getItem: key => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, String(value)) },
    navigator: { language: "ja" },
    performance: { now: () => 0 },
    requestAnimationFrame: noop,
  });
  vm.runInContext(script, context);
  const run = code => vm.runInContext(code, context);
  run.event = (type, details = {}) => {
    let fallback = window;
    if (type === "visibilitychange") fallback = document;
    else if (type.startsWith("pointer")) fallback = elements.get("game");
    else if (type.startsWith("key")) fallback = document.activeElement ?? window;
    const target = typeof details.target === "string" ? elements.get(details.target) : details.target ?? fallback;
    if (!target) throw new Error("Unknown event target: " + details.target);
    const event = { type, defaultPrevented: false, preventDefault() { this.defaultPrevented = true; },
      repeat: false, button: 0, pointerId: 1, ...details, target };
    target.dispatch(event);
    if (target !== window && target !== document) document.dispatch(event);
    if (target !== window && type !== "visibilitychange") window.dispatch(event);
    return event;
  };
  return run;
}

function game() {
  const run = loadPage();
  const update = run("update");
  run.advance = (frames, fps = 60) => {
    for (let i = 0; i < frames; i++) update(1 / fps);
  };
  run.wave = run("n => { wave = n; makeWave(); prepareWave(); }");
  run.keep = run(`count => {
    aliens.forEach((a, i) => a.alive = i < count);
    aliveN = aliens.filter(a => a.alive).length;
  }`);
  run(`
    function prepareWave() {
      player.inv = 0; bannerT = 0;
      form.fireT = form.flightT = saucerDelay = Infinity;
    }
    startGame(); prepareWave();
    function collectBeam(times = 1) {
      for (let i = 0; i < times; i++) { powerups.push({ x: player.x, y: PLAYER_Y, type: "beam", ph: 0 }); updatePlay(0); }
    }
  `);
  return run;
}

module.exports = { game, loadPage };
