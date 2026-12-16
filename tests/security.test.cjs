const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { createHash } = require("node:crypto");
const { relative } = require("node:path");
const vm = require("node:vm");
const { pages, securePage } = require("../scripts/csp.cjs");
const { loadPage } = require("./helpers/game.cjs");

test("every page restricts scripts and styles before loading resources", () => {
  for (const path of pages()) {
    const file = relative(process.cwd(), path);
    const html = readFileSync(path, "utf8");
    assert.ok(securePage(html) === html, file + ": run node scripts/csp.cjs");
    const meta = /<meta http-equiv="Content-Security-Policy" content="([^"]+)">/.exec(html);
    assert.ok(meta && meta.index < html.search(/<(?:link|script|style)\b/i), file);
    assert.match(meta[1], /default-src 'none'; base-uri 'none'; object-src 'none'; form-action 'none'/, file);
    assert.doesNotMatch(meta[1], /unsafe-|\*|https?:|data:|frame-ancestors/, file);
    assert.ok(!/<[a-z][^<>]*\s(?:style|on\w+)\s*=|\.innerHTML\s*=/i.test(html), file);
    for (const [, tag, attrs, text] of html.matchAll(/<(style|script)\b([^>]*)>([\s\S]*?)<\/\1>/g)) {
      const allowed = meta[1].split("; ").find(rule => rule.startsWith(tag + "-src "));
      if (/\bsrc=/.test(attrs)) {
        assert.match(attrs, / src="(?:\.\.\/|doc\/)?(?:guide|home)\.js\?v=[\d-]+"/, file);
        assert.ok(allowed.includes("'self'"), file);
      } else {
        const sha = createHash("sha256").update(text.replace(/\r\n?/g, "\n")).digest("base64");
        assert.ok(allowed.includes("'sha256-" + sha + "'"), file);
      }
    }
  }
});

test("framed pages hide their own content and only replace their own location", () => {
  const html = readFileSync(require.resolve("../game.html"), "utf8");
  const script = html.match(/<script data-frame-guard>(.*?)<\/script>/i)[1];
  for (const embedded of [true, false]) {
    const self = {}, top = embedded ? {} : self;
    const documentElement = { hidden: false, inert: false };
    const location = { replace(url) { this.url = url; } };
    vm.runInNewContext(script, { self, top, document: { documentElement }, location });
    assert.equal(documentElement.hidden, embedded);
    assert.equal(documentElement.inert, embedded);
    assert.equal(location.url, embedded ? "about:blank" : undefined);
  }
});

test("language is a full query parameter and the hint stays plain text", () => {
  const run = loadPage();
  run('var location = { search: "" }; localStorage.setItem(LANG_KEY, "ja")');
  for (const query of ["?lang=en-US", "?other=?lang=en", "?lang=constructor", "?lang=__proto__"]) {
    assert.equal(run(`location.search = ${JSON.stringify(query)}; detectLang()`), "ja");
  }
  assert.equal(run('location.search = "?other=1&lang=en"; detectLang()'), "en");
  assert.equal(run('document.getElementById("hint").textContent'), run('STRINGS.ja.hint.join("\\n")'));
});
