const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync, readdirSync } = require("node:fs");
const { join } = require("node:path");
const vm = require("node:vm");

const read = file => readFileSync(join(__dirname, "..", file), "utf8");

test("old chapter bookmarks resolve relative to home.js on all three landing pages", () => {
  for (const page of ["index.html", "doc/index.html", "doc/index.en.html"]) {
    const html = read(page);
    const base = new URL("https://example.org/astro-defender/");
    const src = new URL(html.match(/<script src="([^"]*home\.js[^"]*)"/)[1], new URL(page, base));
    const lang = html.match(/<html lang="(\w+)"/)[1];
    const location = { hash: "#s07", replace: url => { location.href = url; } };
    const document = { currentScript: { src: src.href }, documentElement: { lang } };
    let hashchange;
    vm.runInNewContext(read("doc/home.js"), {
      URL, document, window: { location, addEventListener(type, fn) { if (type === "hashchange") hashchange = fn; } },
    });
    const guide = lang === "en" ? "doc/source.en.html" : "doc/source.html";
    assert.equal(location.href, new URL(guide + "#s07", base).href);
    document.currentScript = null;
    location.hash = "#s22";
    hashchange();
    assert.equal(location.href, new URL(guide + "#s22", base).href);
    assert.ok(read(guide).includes('id="s22"'));
  }
});

test("the numbered excerpts in both guides match their source files", () => {
  const files = ["game.html", "tests/helpers/game.cjs", "tests/arcade-features.test.cjs"];
  const sources = new Map(files.map(file => [file, read(file).split(/\r?\n/)]));
  const entities = { "&lt;": "<", "&gt;": ">", "&quot;": '"', "&#x27;": "'", "&#39;": "'", "&amp;": "&" };
  const decode = text => text.replace(/&(?:lt|gt|quot|#x27|#39|amp);/g, e => entities[e]);
  const pages = readdirSync(join(__dirname, "../doc/guide")).filter(f => f.endsWith(".html"));
  const ja = /<pre [^>]*aria-label="([^"]+) · L(\d+)–(\d+)"><code>([\s\S]*?)<\/code><\/pre>/g;
  const en = /<span class="file">([^<]+)<\/span><span class="lines">L(\d+)–(\d+)<\/span>.*?<pre><code>([\s\S]*?)<\/code><\/pre>/g;
  for (const [html, pattern] of [[pages.map(f => read("doc/guide/" + f)).join("\n"), ja], [read("doc/source.en.html"), en]]) {
    const matches = [...html.matchAll(pattern)];
    const labels = pattern === ja ? /aria-label="[^"]+ · L/g : /<span class="lines">L/g;
    assert.ok(matches.length > 0);
    assert.equal(matches.length, html.match(labels).length, "every numbered excerpt should be checked");
    for (const [, file, from, to, block] of matches) {
      const label = file + " L" + from + "–" + to;
      const lines = sources.get(file);
      assert.ok(lines && +from >= 1 && +to >= +from && +to <= lines.length, label);
      let line = +from;
      const code = block.replace(/<span class="ln">(\d+)<\/span>/g, (_, n) => {
        assert.equal(+n, line++, label);
        return "";
      }).replace(/<\/?span[^>]*>/g, "");
      if (pattern === en) assert.equal(line, +to + 1, label);
      else assert.ok(html.includes(file + "#L" + from + "-L" + to + '"'), label);
      assert.equal(decode(code), lines.slice(+from - 1, +to).join("\n"), label);
    }
  }
});
