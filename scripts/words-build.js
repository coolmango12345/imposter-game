// Turns words.txt into src/words.js. Run by scripts/build.js (npm run build).
const fs = require("fs");
const path = require("path");
const ROOT = path.join(__dirname, "..");
const KEYS = { "Places & Locations": "places", "Food & Drinks": "food", "Everyday Objects": "objects", "Movies & Pop Culture": "pop", "Animals": "animals", "Jobs & Professions": "jobs", "Desi Favourites": "india", "Hyderabad & Telangana": "hyderabad", "Telugu Movies": "telugu" };
const cats = {}; let cur = null; const problems = []; const seen = {};
fs.readFileSync(path.join(ROOT, "words.txt"), "utf8").split(/\r?\n/).forEach((raw, i) => {
  const line = raw.trim();
  if (!line || line.startsWith("#")) return;
  const head = line.match(/^\[(.+)\]$/);
  if (head) {
    const label = head[1].trim();
    let key = KEYS[label] || "c_" + label.toLowerCase().replace(/[^a-z0-9]+/g, "_");
    while (cats[key]) key += "_";
    cur = cats[key] = { label, short: label, words: [] };
    return;
  }
  if (!cur) return problems.push(`Line ${i + 1}: "${line}" comes before any [Category] line.`);
  const [w, d = ""] = line.split("|").map((x) => x.trim());
  if (!w) return problems.push(`Line ${i + 1}: no secret word before the |.`);
  const n = w.toLowerCase();
  if (seen[n]) problems.push(`Line ${i + 1}: "${w}" is already in ${seen[n]} (kept both).`);
  seen[n] = cur.label;
  cur.words.push([w, d]);
});
for (const [k, c] of Object.entries(cats)) {
  if (!c.words.length) { problems.push(`[${c.label}] has no words, so it was left out.`); delete cats[k]; continue; }
  c.words.forEach((row, i) => {
    if (!row[1] || row[1].toLowerCase() === row[0].toLowerCase()) row[1] = c.words.length > 1 ? c.words[(i + 1) % c.words.length][0] : row[0];
  });
  if (c.words.length < 6) problems.push(`[${c.label}] has ${c.words.length} words; 6 or more works best.`);
}
if (!Object.keys(cats).length) { console.error("words.txt has no categories with words."); process.exit(1); }
fs.writeFileSync(path.join(ROOT, "src/words.js"), "// Generated from words.txt by words-build.js. Edit words.txt, not this file.\nexport const CATEGORIES = " + JSON.stringify(cats, null, 1) + ";\n\nexport const CATEGORY_KEYS = Object.keys(CATEGORIES);\n");
console.log(Object.values(cats).map((c) => `${c.label}: ${c.words.length}`).join("\n"));
problems.forEach((p) => console.log("Note: " + p));
