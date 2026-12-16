// HTML を単独でも開けるよう、許可するインラインコードのハッシュを各ファイルに保存する。
const { createHash } = require("node:crypto");
const { readFileSync, readdirSync, writeFileSync } = require("node:fs");
const { join, resolve } = require("node:path");

const root = resolve(__dirname, "..");
const charset = /^([ \t]*)<meta charset="utf-8">/m;
const generated = /\r?\n[ \t]*<meta http-equiv="Content-Security-Policy" content="[^"]*">\r?\n[ \t]*<script data-frame-guard>[^<]*<\/script>/i;
// GitHub Pages では frame-ancestors を応答ヘッダーに設定できない。親ページは遷移させない。
const guard = 'if (self !== top) { document.documentElement.hidden = true; document.documentElement.inert = true; location.replace("about:blank"); }';

function hash(text) {
  const digest = createHash("sha256").update(text.replace(/\r\n?/g, "\n")).digest("base64");
  return "'sha256-" + digest + "'";
}

function securePage(html) {
  const source = html.replace(generated, "");
  if (!charset.test(source) || /http-equiv="Content-Security-Policy"|data-frame-guard/i.test(source)) {
    throw new Error("Check the charset and CSP tags in the page header.");
  }
  const scripts = [hash(guard)];
  const styles = [];
  if (/<script src=/i.test(source)) scripts.push("'self'");
  if (/<link rel="stylesheet"/i.test(source)) styles.push("'self'");
  for (const [, code] of source.matchAll(/<script\s*>([\s\S]*?)<\/script\s*>/gi)) scripts.push(hash(code));
  for (const [, css] of source.matchAll(/<style\s*>([\s\S]*?)<\/style\s*>/gi)) styles.push(hash(css));
  const policy = [
    "default-src 'none'", "base-uri 'none'", "object-src 'none'", "form-action 'none'",
    "img-src 'self'", "font-src 'self'", "script-src " + scripts.join(" "),
    "style-src " + (styles.join(" ") || "'none'"),
  ].join("; ");
  const newline = source.includes("\r\n") ? "\r\n" : "\n";
  return source.replace(charset, (tag, indent) => [
    tag,
    '<meta http-equiv="Content-Security-Policy" content="' + policy + '">',
    '<script data-frame-guard>' + guard + '</script>',
  ].join(newline + indent));
}

function pages() {
  return [".", "doc", "doc/guide", "assets/readme", "assets/social", "prototype/boss"].flatMap(dir =>
    readdirSync(join(root, dir)).filter(name => name.endsWith(".html")).map(name => join(root, dir, name)));
}

if (require.main === module) {
  for (const file of pages()) {
    const html = readFileSync(file, "utf8");
    const updated = securePage(html);
    if (updated !== html) {
      writeFileSync(file, updated);
      console.log(file);
    }
  }
}
module.exports = { pages, securePage };
