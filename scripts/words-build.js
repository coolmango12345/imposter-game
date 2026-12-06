// Turns words.txt into src/words.js. Run by scripts/build.js (npm run build).
// words.txt holds one or more packs. Categories before any [Pack: Name] line form the default
// "General" pack. A [Pack: Name] line starts a new pack; words right under it go in a category
// named after the pack, and [Category] lines inside a pack add more categories to it.
const fs = require("fs");
const path = require("path");
const ROOT = path.join(__dirname, "..");
const KEYS = { "Places & Locations": "places", "Food & Drinks": "food", "Everyday Objects": "objects", "Movies & Pop Culture": "pop", "Animals": "animals", "Jobs & Professions": "jobs", "Desi Favourites": "india", "Hyderabad & Telangana": "hyderabad", "Telugu Movies": "telugu" };
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");
const cats = {}; const packs = {}; const problems = [];
let pack = null; let cur = null; let seen = {};

const newPack = (label) => {
  let key = label === "General" ? "general" : "p_" + slug(label);
  while (packs[key]) key += "_";
  pack = packs[key] = { label, categories: [] };
  cur = null; seen = {};
};
const newCat = (label) => {
  if (!pack) newPack("General");
  let key = KEYS[label] || "c_" + slug(label);
  while (cats[key]) key += "_";
  cur = cats[key] = { label, short: label, pack: Object.keys(packs).pop(), words: [] };
  pack.categories.push(key);
};

fs.readFileSync(path.join(ROOT, "words.txt"), "utf8").split(/\r?\n/).forEach((raw, i) => {
  const line = raw.trim();
  if (!line || line.startsWith("#")) return;
  const head = line.match(/^\[(.+)\]$/);
  if (head) {
    const label = head[1].trim();
    const p = label.match(/^pack\s*:\s*(.+)$/i);
    if (p) newPack(p[1].trim());
    else newCat(label);
    return;
  }
  if (!cur) {
    if (pack) newCat(pack.label);
    else return problems.push(`Line ${i + 1}: "${line}" comes before any [Category] line.`);
  }
  const [w, d = ""] = line.split("|").map((x) => x.trim());
  if (!w) return problems.push(`Line ${i + 1}: no secret word before the |.`);
  const n = w.toLowerCase();
  if (seen[n]) problems.push(`Line ${i + 1}: "${w}" is already in ${seen[n]} (kept both).`);
  seen[n] = cur.label;
  cur.words.push([w, d]);
});
for (const [k, c] of Object.entries(cats)) {
  if (!c.words.length) {
    problems.push(`[${c.label}] has no words, so it was left out.`);
    delete cats[k];
    packs[c.pack].categories = packs[c.pack].categories.filter((x) => x !== k);
    continue;
  }
  c.words.forEach((row, i) => {
    if (!row[1] || row[1].toLowerCase() === row[0].toLowerCase()) row[1] = c.words.length > 1 ? c.words[(i + 1) % c.words.length][0] : row[0];
  });
  if (c.words.length < 6) problems.push(`[${c.label}] has ${c.words.length} words; 6 or more works best.`);
}
for (const [k, p] of Object.entries(packs)) if (!p.categories.length) { problems.push(`[Pack: ${p.label}] has no words, so it was left out.`); delete packs[k]; }
if (!Object.keys(cats).length) { console.error("words.txt has no categories with words."); process.exit(1); }
fs.writeFileSync(path.join(ROOT, "src/words.js"), "// Generated from words.txt by words-build.js. Edit words.txt, not this file.\nexport const CATEGORIES = " + JSON.stringify(cats, null, 1) + ";\n\nexport const CATEGORY_KEYS = Object.keys(CATEGORIES);\n\nexport const PACKS = " + JSON.stringify(packs, null, 1) + ";\n\nexport const PACK_KEYS = Object.keys(PACKS);\n");
for (const p of Object.values(packs)) {
  console.log(`Pack: ${p.label}`);
  p.categories.forEach((k) => console.log(`  ${cats[k].label}: ${cats[k].words.length}`));
}
problems.forEach((p) => console.log("Note: " + p));
