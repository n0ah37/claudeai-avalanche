// node test/patches.mjs <folder of downloaded snow modules>: every edit must match exactly once and still parse.
import fs from "node:fs"; import path from "node:path"; import vm from "node:vm";
const dir = process.argv[2]; const code = fs.readFileSync(new URL("../snow.js", import.meta.url), "utf8");
const ctx = vm.createContext({ console, localStorage: { getItem: () => null }, setInterval() {}, document: {
  querySelector: () => null, createElement: () => ({ remove() {} }), head: { append: (s) => vm.runInContext(s.textContent, ctx) } } });
ctx.self = ctx; vm.runInContext(code, ctx);
for (const f of fs.readdirSync(dir).filter((f) => f.endsWith(".js"))) {
  const text = fs.readFileSync(path.join(dir, f), "utf8").replace(/^export\{\};/m, "");
  if (/ploppedInHand|flakeScale|unthrownArea/.test(text)) vm.runInContext(text.slice(text.indexOf("(self.$lk$")), ctx);
}
const { applied, missed } = ctx.__avalanche; console.log({ applied, missed });
if (missed.length || applied.length !== 14) process.exit(1);
