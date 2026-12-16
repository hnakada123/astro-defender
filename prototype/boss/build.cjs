// 本体を編集せず、同じ描画・操作・戦闘処理を使う比較用の単一 HTML を作る。
const { readFileSync, mkdirSync, writeFileSync } = require("node:fs");
const { resolve, dirname } = require("node:path");
const { execFileSync } = require("node:child_process");

const read = file => readFileSync(resolve(__dirname, file), "utf8");
function build() {
  // 比較対象は、本編へのルミナ採用前に試遊した v3.1.0 に固定する。
  const base = execFileSync("git", ["show", "v3.1.0:game.html"], { cwd: __dirname, encoding: "utf8" });
  const match = base.match(/<script>([\s\S]*?)<\/script>/);
  if (!match) throw new Error("game.html のスクリプトが見つかりません");
  const engine = match[1].replaceAll('"astro-defender-', '"boss-trial-');
  const script = [engine, read("lumina.js"), read("art.js"), read("trial.js")].join("\n");
  return read("screen.html").replace("<!-- game -->", () => "<script>" + script + "</script>");
}

if (require.main === module) {
  const file = resolve(__dirname, "../../promo/boss-trial.html");
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, build());
  console.log(file);
}
module.exports = { build };
