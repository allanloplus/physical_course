// 檢查課程資料與 3D 場景的對應：node tools/check.js
const path = require("path"), fs = require("fs"); global.window = {};
["spots", "lessons-h", "lessons-1", "lessons-2", "games", "drills", "policy", "findings", "controls", "quiz"].forEach(f => require(path.join(__dirname, "../js/data-" + f + ".js")));
const W = window, src = fs.readFileSync(path.join(__dirname, "../js/scenes.js"), "utf8"), err = [];
const CUES = { site: "overview hero gate close fence office plant dock gen zones intrude secure manual", office: "overview recep door tail desks desk print cabinet meet", dc: "overview door rack env power fire cable mess heat out", equip: "overview asset maint offsite media dispose scrap" };
Object.keys(CUES).forEach(k => { if (!src.includes('G3.def("' + k + '"')) err.push("scene missing " + k); CUES[k] = CUES[k].split(" "); });
function stage(s, where) { if (!s) return; if (!CUES[s[0]]) return err.push(where + " scene " + s[0]); if (!CUES[s[0]].includes(s[1])) err.push(where + " cue " + s.join("/")); }
function spot(sc, id, where) { if (!W.PS_SPOTS[sc] || !W.PS_SPOTS[sc][id]) err.push(where + " spot " + sc + "/" + id); }
W.PS_LESSONS.forEach(l => { let sc = null; if (!l.steps[0].s && !l.steps[0].b) err.push("L" + l.id + " first step has no stage");
  l.steps.forEach((s, i) => { const w = "L" + l.id + "#" + i; stage(s.s, w); if (s.s) sc = s.s[0]; if (s.b) sc = s.s ? sc : sc; if (!W.PS_GAMES.fb || !"ARDFM".includes(s.w)) err.push(w + " speaker");
    if (Array.isArray(s.sp)) s.sp.forEach(id => spot(s.s ? s.s[0] : sc, id, w)); if (s.find) { if (!s.s || !s.sp) err.push(w + " find needs s+sp"); else spot(s.s[0], s.find.id, w); }
    if (s.ask && !(s.ask.a >= 0 && s.ask.a < s.ask.o.length)) err.push(w + " ask.a"); }); });
const G = W.PS_GAMES; if (W.PS_LESSONS.length !== 8) err.push("lessons " + W.PS_LESSONS.length);
for (let k = 1; k <= 8; k++) if (!G[k] || !G[k].name || !G[k].intro) err.push("game " + k);
G[2].items.forEach(t => { if (!G[2].zones.some(z => z[0] === t[1])) err.push("g2 zone " + t[1]); });
G[3].rules.forEach(r => { if (!G[3].acts.some(a => a[0] === r.a)) err.push("g3 act " + r.a); });
G[4].tasks.forEach((t, i) => t.a.forEach(id => spot("dc", id, "g4#" + i)));
G[5].stops.forEach((t, i) => { stage(["office", t.v], "g5#" + i); spot("office", t.sp, "g5#" + i); });
G[7].rounds.forEach((r, i) => { if (r.e.filter(e => e[1]).length !== 3) err.push("g7#" + i); });
G[8].qs.forEach((q, i) => { if (q.type === "rows") { if (!q.res || q.res.length !== 3) err.push("g8 res"); q.rows.forEach(r => { if (r.length !== 8) err.push("g8 row"); }); } else if (!q.o[q.best || 0]) err.push("g8#" + i); });
W.PS_DRILLS.forEach(d => { const ids = d.steps.filter(s => s.id).map(s => s.id); let best = 0;
  d.steps.forEach((s, i) => { const w = "D" + d.id + "#" + i; stage(s.s, w); if (s.cls) { if (!s.id) best += s.best; return; } if (s.o[0][1] !== 10) err.push(w + " best not first"); if (!s.id) best += s.o[0][2]; s.o.forEach(o => { if (o[4] && !ids.includes(o[4])) err.push(w + " goto " + o[4]); }); });
  if (best !== d.best) err.push("D" + d.id + " best " + d.best + " vs " + best); });
if (W.PS_DRILLS.map(d => d.id).sort().join() !== "1,2,3,4,5,6") err.push("drill ids");
const P = W.PS_POLICY, T = P.types.map(t => t.id); P.rows.forEach(r => { if (r.length !== 10) err.push("policy row"); r[9].forEach(t => { if (!T.includes(t)) err.push("policy type " + t); }); });
W.PS_FINDINGS.forEach(f => { if (!W.PS_TALKS[f.g]) err.push("talk " + f.g); if (!f[{ MC: "M", NC: "N", OBS: "O" }[f.r]]) err.push("finding " + f.n); });
const by = {}; W.PS_QUIZ.bank.forEach(q => { by[q.ch] = (by[q.ch] || 0) + 1; if (!(q.a >= 0 && q.a < q.o.length)) err.push("quiz a"); }); if (Object.keys(by).length !== 8) err.push("quiz chapters");
console.log("lessons", W.PS_LESSONS.map(l => l.steps.length).join(","), "| drills", W.PS_DRILLS.length, "| findings", W.PS_FINDINGS.length, "| controls", W.PS_CONTROLS.length, "| quiz", W.PS_QUIZ.bank.length);
console.log(err.length ? err.join("\n") : "OK"); process.exit(err.length ? 1 : 0);
