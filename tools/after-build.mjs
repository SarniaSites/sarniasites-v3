// Tidies the build for GitHub Pages: adds .nojekyll and drops full-size originals no page uses.
import fs from "node:fs"; import path from "node:path";
fs.writeFileSync("docs/.nojekyll", "");
const all = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? all(path.join(d, e.name)) : [path.join(d, e.name)]));
const files = all("docs"), text = files.filter((f) => /\.(html|css|js|xml)$/.test(f)).map((f) => fs.readFileSync(f, "utf8")).join("\n");
let n = 0; for (const f of files) if (f.includes("/_a/") && /\.(jpe?g|webp|png)$/.test(f) && !text.includes(path.basename(f))) { fs.unlinkSync(f); n++; }
console.log(`docs/ is ready to push (removed ${n} unused images)`);
