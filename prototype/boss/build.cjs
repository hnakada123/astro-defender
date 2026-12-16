// 本体を編集せず、同じ描画・操作・戦闘処理を使う比較用の単一 HTML を作る。
const { readFileSync, mkdirSync, writeFileSync } = require("node:fs");
const { resolve, dirname } = require("node:path");
const { execFileSync } = require("node:child_process");
const { securePage } = require("../../scripts/csp.cjs");

const read = file => readFileSync(resolve(__dirname, file), "utf8");
// v3.1.0 の比較対象。タグが移動しても、試遊・テストするコードは変えない。
const baseCommit = "b8e9c2b131e10137b4c69890a78e96549130f275";
function build() {
  const base = execFileSync("git", ["--no-replace-objects", "show", baseCommit + ":game.html"], { cwd: __dirname, encoding: "utf8" });
  const match = base.match(/<script\s*>([\s\S]*?)<\/script\s*>/i);
  if (!match) throw new Error("game.html のスクリプトが見つかりません");
  const engine = match[1].replaceAll('"astro-defender-', '"boss-trial-');
  const script = [engine, read("lumina.js"), read("art.js"), read("trial.js")].join("\n");
  return securePage(read("screen.html").replace("<!-- game -->", () => "<script>" + script + "</script>"));
}

if (require.main === module) {
  const file = resolve(__dirname, "../../promo/boss-trial.html");
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, build());
  console.log(file);
}
module.exports = { build };
