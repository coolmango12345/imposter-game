import React, { useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  VenetianMask, Users, Shuffle, Eye, EyeOff, Timer, Pause, Play, Plus, X, Vote, Crown, Trophy,
  RotateCcw, ChevronRight, Lightbulb, MapPin, UtensilsCrossed, Lamp, Clapperboard, Cat, Briefcase,
  Layers, Film, Landmark, Flower2, Check, Lock, ArrowRight, LogOut, Minus, UserPlus, Sparkles, ShieldAlert, Keyboard, LayoutGrid, Hand,
} from "lucide-react";
import { CATEGORIES, PACKS, PACK_KEYS } from "./words.js";

const CAT_ICONS = { places: MapPin, food: UtensilsCrossed, objects: Lamp, pop: Clapperboard, animals: Cat, jobs: Briefcase, india: Flower2, hyderabad: Landmark, telugu: Film, mixed: Layers };
// The pack in use, and its categories. Falls back to the first pack (General) if the saved one is gone.
const packOf = (settings) => (PACKS[settings.pack] ? settings.pack : PACK_KEYS[0]);
const packCats = (settings) => PACKS[packOf(settings)].categories;
const catOf = (settings) => (packCats(settings).includes(settings.category) ? settings.category : "mixed");
const QUICK_NAMES = ["Alex", "Priya", "Sam", "Jordan", "Maya", "Leo", "Zoe", "Ravi"];
const TIMER_OPTIONS = [1, 2, 3, 4, 5];
const IMPOSTER_TIPS = [
  "Listen to a few clues before giving yours.",
  "Keep your clue broad enough to fit many words.",
  "Agree with others and act confident.",
];

// Unbiased random integer in [0, n) from the browser's crypto source, with a Math.random fallback.
const rand = (n) => {
  try {
    const buf = new Uint32Array(1);
    const limit = Math.floor(0x100000000 / n) * n;
    do crypto.getRandomValues(buf); while (buf[0] >= limit);
    return buf[0] % n;
  } catch (e) {
    return Math.floor(Math.random() * n);
  }
};
const shuffle = (arr) => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = rand(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
const pick = (arr) => arr[rand(arr.length)];
const norm = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
const maxImposters = (n) => Math.max(1, Math.min(3, Math.floor((n - 1) / 2)));
const fmt = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
const uid = () => Math.random().toString(36).slice(2, 9);

const DEFAULT_SETTINGS = { imposters: 1, pack: "general", category: "mixed", minutes: 3, hint: true, undercover: false, undercoverKnows: false, secretBallot: false };

function loadSaved() {
  try {
    const raw = localStorage.getItem("imposter-setup-v1");
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    return null;
  }
}

/* ---------- small UI pieces ---------- */

function Btn({ children, onClick, variant = "primary", className = "", disabled, ...rest }) {
  const styles = {
    primary: "bg-cyan-400 text-slate-950 hover:bg-cyan-300 shadow-[0_0_24px_rgba(34,211,238,.35)]",
    emerald: "bg-emerald-400 text-slate-950 hover:bg-emerald-300 shadow-[0_0_24px_rgba(52,211,153,.35)]",
    danger: "bg-rose-500 text-white hover:bg-rose-400 shadow-[0_0_24px_rgba(244,63,94,.4)]",
    ghost: "bg-slate-800/80 text-slate-100 hover:bg-slate-700 ring-1 ring-slate-600/60",
  };
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`min-h-[56px] px-5 rounded-2xl font-bold text-lg flex items-center justify-center gap-2 transition active:scale-[.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300 disabled:opacity-40 disabled:pointer-events-none ${styles[variant]} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}

function Panel({ title, icon: Icon, children, right }) {
  return (
    <section className="rounded-3xl bg-slate-900/70 ring-1 ring-indigo-400/20 p-4 sm:p-5">
      <div className="flex items-center justify-between gap-3 mb-3">
        <h2 className="flex items-center gap-2 font-bold text-slate-100 text-lg">
          {Icon && <Icon size={20} className="text-indigo-300" />}
          {title}
        </h2>
        {right}
      </div>
      {children}
    </section>
  );
}

function Toggle({ id, label, desc, checked, onChange, disabled }) {
  return (
    <label htmlFor={id} className={`flex items-start gap-3 py-3 cursor-pointer ${disabled ? "opacity-40" : ""}`}>
      <span className="flex-1">
        <span className="block font-semibold text-slate-100">{label}</span>
        <span className="block text-sm text-slate-400 leading-snug">{desc}</span>
      </span>
      <input id={id} type="checkbox" className="sr-only peer" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
      <span className={`mt-1 relative w-14 h-8 shrink-0 rounded-full transition peer-focus-visible:ring-2 peer-focus-visible:ring-cyan-300 ${checked ? "bg-emerald-400" : "bg-slate-700"}`}>
        <span className={`absolute top-1 left-1 w-6 h-6 rounded-full bg-white transition ${checked ? "translate-x-6" : ""}`} />
      </span>
    </label>
  );
}

function Screen({ children, tone = "neutral" }) {
  const glow = {
    neutral: "from-indigo-600/25",
    crew: "from-cyan-500/25",
    imposter: "from-rose-600/30",
    win: "from-emerald-500/25",
  }[tone];
  return (
    <div className={`min-h-full bg-gradient-to-b ${glow} to-transparent`}>
      <div className="max-w-md mx-auto px-4 pt-4 pb-8 flex flex-col gap-4 min-h-full">{children}</div>
    </div>
  );
}

function TopBar({ round, onScores, onQuit }) {
  return (
    <header className="flex items-center justify-between gap-2">
      <div className="flex items-center gap-2 font-display text-xl tracking-tight text-white">
        <VenetianMask className="text-rose-400" size={26} />
        Imposter
      </div>
      <div className="flex items-center gap-2">
        {round > 0 && <span className="text-sm text-slate-400 mr-1">Round {round}</span>}
        {onScores && (
          <button onClick={onScores} aria-label="Scoreboard" className="w-11 h-11 rounded-xl bg-slate-800/80 ring-1 ring-slate-600/60 flex items-center justify-center text-amber-300">
            <Trophy size={20} />
          </button>
        )}
        {onQuit && (
          <button onClick={onQuit} aria-label="Quit to setup" className="w-11 h-11 rounded-xl bg-slate-800/80 ring-1 ring-slate-600/60 flex items-center justify-center text-slate-300">
            <LogOut size={20} />
          </button>
        )}
      </div>
    </header>
  );
}

function Scoreboard({ players, scores, deltas, highlight = [] }) {
  const rows = [...players].sort((a, b) => (scores[b.id] || 0) - (scores[a.id] || 0));
  const top = Math.max(...rows.map((p) => scores[p.id] || 0));
  return (
    <ol className="flex flex-col gap-2">
      {rows.map((p, i) => {
        const s = scores[p.id] || 0;
        const d = deltas ? deltas[p.id] || 0 : 0;
        return (
          <li key={p.id} className={`flex items-center gap-3 rounded-2xl px-4 py-3 ${highlight.includes(p.id) ? "bg-rose-500/15 ring-1 ring-rose-400/50" : "bg-slate-800/70"}`}>
            <span className="w-6 text-slate-400 tabular-nums">{i + 1}</span>
            <span className="flex-1 font-semibold text-slate-100 truncate flex items-center gap-2">
              {p.name}
              {s > 0 && s === top && <Crown size={16} className="text-amber-300 shrink-0" />}
              {highlight.includes(p.id) && <VenetianMask size={16} className="text-rose-400 shrink-0" />}
            </span>
            {d > 0 && <span className="text-emerald-300 font-bold tabular-nums">+{d}</span>}
            <span className="w-10 text-right font-display text-xl text-white tabular-nums">{s}</span>
          </li>
        );
      })}
    </ol>
  );
}

function Modal({ children, onClose }) {
  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-4" onClick={onClose}>
      <div className="w-full max-w-md rounded-3xl bg-slate-900 ring-1 ring-indigo-400/30 p-5 max-h-[85vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        {children}
      </div>
    </div>
  );
}

// Shield buttons stay disabled briefly so a double tap on "Hide and pass" cannot open the next player's card.
function ArmedBtn({ children, onClick, delay = 900 }) {
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setArmed(true), delay);
    return () => clearTimeout(t);
  }, []);
  return (
    <Btn className="w-full min-h-[72px] text-xl" disabled={!armed} onClick={onClick}>
      {children}
    </Btn>
  );
}

/* ---------- main app ---------- */

function App({ initial }) {
  const saved = initial.players ? initial : loadSaved() || {};
  const [players, setPlayers] = useState(saved.players || []);
  const [settings, setSettings] = useState({ ...DEFAULT_SETTINGS, ...(saved.settings || {}) });
  const [scores, setScores] = useState(saved.scores || {});
  const [phase, setPhase] = useState(saved.phase || "setup");
  const [round, setRound] = useState(saved.round || null);
  const [roundNo, setRoundNo] = useState(saved.roundNo || 0);
  const [used, setUsed] = useState(saved.used || []);
  const [nameInput, setNameInput] = useState("");
  const [setupError, setSetupError] = useState("");
  const [modal, setModal] = useState(null);

  const stateRef = useRef();
  stateRef.current = { players, settings, scores, phase, round, roundNo, used };
  useEffect(() => {
    window.claude?.hot?.snapshot?.(() => stateRef.current);
  }, []);
  useEffect(() => {
    try {
      localStorage.setItem("imposter-setup-v1", JSON.stringify({ players, settings, scores }));
    } catch (e) {}
  }, [players, settings, scores]);

  const cap = maxImposters(players.length);
  const impCount = Math.min(settings.imposters, cap);
  const setS = (patch) => setSettings((s) => ({ ...s, ...patch }));
  const upd = (patch) => setRound((r) => ({ ...r, ...patch }));
  const nameOf = (id) => players.find((p) => p.id === id)?.name || "";

  /* timer */
  useEffect(() => {
    if (phase !== "discuss" || !round?.running) return;
    const t = setInterval(() => {
      setRound((r) => {
        if (!r.running) return r;
        const left = r.timeLeft - 1;
        return left <= 0 ? { ...r, timeLeft: 0, running: false } : { ...r, timeLeft: left };
      });
    }, 1000);
    return () => clearInterval(t);
  }, [phase, round?.running]);

  /* setup actions */
  const addPlayer = (raw) => {
    const name = raw.trim().slice(0, 16);
    if (!name) return;
    if (players.length >= 12) return setSetupError("12 players is the maximum.");
    if (players.some((p) => p.name.toLowerCase() === name.toLowerCase())) return setSetupError(`${name} is already in the game.`);
    setPlayers((ps) => [...ps, { id: uid(), name }]);
    setNameInput("");
    setSetupError("");
  };
  const removePlayer = (id) => setPlayers((ps) => ps.filter((p) => p.id !== id));
  const quickFill = () => {
    const have = new Set(players.map((p) => p.name.toLowerCase()));
    const extra = QUICK_NAMES.filter((n) => !have.has(n.toLowerCase())).slice(0, Math.max(0, Math.min(8, 12) - players.length));
    const add = extra.length ? extra : [];
    setPlayers((ps) => [...ps, ...add.map((name) => ({ id: uid(), name }))].slice(0, 12));
    setSetupError("");
  };

  const startRound = (nextRoundNo) => {
    if (players.length < 3) return setSetupError("Add at least 3 players to start.");
    const catKey = catOf(settings) === "mixed" ? pick(packCats(settings)) : settings.category;
    const cat = CATEGORIES[catKey];
    let pool = cat.words.filter(([w]) => !used.includes(w));
    let nextUsed = used;
    if (!pool.length) {
      pool = cat.words;
      nextUsed = used.filter((w) => !cat.words.some(([x]) => x === w));
    }
    const [word, decoy] = pick(pool);
    const imposterIds = shuffle(players.map((p) => p.id)).slice(0, impCount);
    const start = (nextRoundNo - 1) % players.length;
    const order = [...players.slice(start), ...players.slice(0, start)].map((p) => p.id);
    setUsed([...nextUsed, word]);
    setRoundNo(nextRoundNo);
    setRound({
      catKey, word, decoy, imposterIds, order,
      revealIdx: 0, showing: false,
      firstId: pick(players).id, // uniform over everyone, independent of roles
      timeLeft: settings.minutes * 60, total: settings.minutes * 60, running: false, started: false,
      votes: {}, ballotIdx: 0, ballotShowing: false, tieIds: null, votedOutId: null,
      guessMode: "grid", guessText: "", guess: null, guessCorrect: false,
      options: shuffle([word, ...shuffle(cat.words.filter(([w]) => w !== word).map(([w]) => w).filter((w) => w !== decoy)).slice(0, settings.undercover ? 4 : 5), ...(settings.undercover ? [decoy] : [])]),
      outcome: null, deltas: {}, out: [], clueRound: 1, lastGuess: null,
    });
    setPhase("reveal");
    setSetupError("");
  };

  const aliveIds = (out) => players.map((p) => p.id).filter((id) => !out.includes(id));

  // Each vote removes one player. The round goes on until every imposter is out (crew win)
  // or the imposters still in play equal or outnumber the crew still in play (imposters win).
  const finishVote = (outId, extra = {}) => {
    const r0 = { ...round, ...extra };
    const out = [...r0.out, outId];
    if (r0.imposterIds.includes(outId)) {
      setRound({ ...r0, out, lastOut: outId, lastGuess: null, guessText: "", tieIds: null, confirmId: null });
      setPhase("guess");
    } else afterElim({ ...r0, out, lastOut: outId, lastGuess: null, tieIds: null, confirmId: null });
  };

  const afterElim = (r1) => {
    const alive = aliveIds(r1.out);
    const impsLeft = alive.filter((id) => r1.imposterIds.includes(id)).length;
    const crewLeft = alive.length - impsLeft;
    if (impsLeft === 0) settle("caught", r1);
    else if (impsLeft >= crewLeft) settle("escaped", r1);
    else {
      setRound(r1);
      setPhase("out");
    }
  };

  const nextClueRound = () => {
    const alive = aliveIds(round.out);
    upd({
      clueRound: round.clueRound + 1, firstId: pick(alive),
      timeLeft: settings.minutes * 60, total: settings.minutes * 60, running: false, started: false,
      votes: {}, ballotIdx: 0, ballotShowing: false, tieIds: null, confirmId: null,
    });
    setPhase("discuss");
  };

  const settle = (outcome, r) => {
    const deltas = {};
    const inPlay = (id) => !r.out.includes(id);
    if (outcome === "caught") {
      players.filter((p) => !r.imposterIds.includes(p.id)).forEach((p) => (deltas[p.id] = inPlay(p.id) ? 2 : 1));
    } else {
      r.imposterIds.forEach((id) => (deltas[id] = inPlay(id) ? 3 : 2));
      if (outcome === "stolen") deltas[r.lastOut] = 3;
    }
    setScores((s) => {
      const n = { ...s };
      Object.entries(deltas).forEach(([id, d]) => (n[id] = (n[id] || 0) + d));
      return n;
    });
    setRound({ ...r, outcome, deltas });
    setPhase("summary");
  };

  const quit = () => {
    setModal(null);
    setPhase("setup");
    setRound(null);
  };

  const topBar = <TopBar round={phase === "setup" ? 0 : roundNo} onScores={() => setModal("scores")} onQuit={phase === "setup" ? null : () => setModal("quit")} />;

  const modals = (
    <>
      {modal === "scores" && (
        <Modal onClose={() => setModal(null)}>
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-2xl text-white">Scoreboard</h2>
            <button onClick={() => setModal(null)} aria-label="Close" className="w-11 h-11 rounded-xl bg-slate-800 flex items-center justify-center text-slate-300"><X size={20} /></button>
          </div>
          {players.length ? <Scoreboard players={players} scores={scores} /> : <p className="text-slate-400">No players yet.</p>}
          <p className="text-sm text-slate-400 mt-4 leading-snug">Crew win when every imposter is voted out: +1 each, +2 if still in the game. Imposters win when they equal or outnumber the crew left: +2 each, +3 if still in the game. A caught imposter who guesses the word wins it for the imposters: +3 for them, +2 for the others.</p>
          {roundNo > 0 && phase === "setup" && (
            <Btn variant="ghost" className="w-full mt-4" onClick={() => { setScores({}); setRoundNo(0); setModal(null); }}>
              <RotateCcw size={20} /> Reset scores
            </Btn>
          )}
        </Modal>
      )}
      {modal === "quit" && (
        <Modal onClose={() => setModal(null)}>
          <h2 className="font-display text-2xl text-white mb-2">Leave this round?</h2>
          <p className="text-slate-300 mb-5">The round ends with no points. Players and scores are kept.</p>
          <div className="grid grid-cols-2 gap-3">
            <Btn variant="ghost" onClick={() => setModal(null)}>Keep playing</Btn>
            <Btn variant="danger" onClick={quit}>Leave round</Btn>
          </div>
        </Modal>
      )}
    </>
  );

  /* ---------- SETUP ---------- */
  if (phase === "setup") {
    const curPack = packOf(settings);
    const catChoices = packCats(settings).length > 1 ? [...packCats(settings), "mixed"] : [];
    return (
      <Screen>
        {topBar}
        <div className="pt-2">
          <h1 className="font-display text-4xl leading-[1.05] tracking-tight text-white">One phone.<br />One word.<br /><span className="text-rose-400">Someone is lying.</span></h1>
          <p className="text-slate-300 mt-3">Everyone gets the secret word except the imposter. Give clues, find the liar.</p>
        </div>

        <Panel title={`Players (${players.length})`} icon={Users} right={
          <button onClick={quickFill} disabled={players.length >= 12} className="min-h-[44px] px-3 rounded-xl bg-indigo-500/20 text-indigo-200 ring-1 ring-indigo-400/40 font-semibold text-sm flex items-center gap-1.5 disabled:opacity-40">
            <Sparkles size={16} /> Quick-fill
          </button>
        }>
          <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); addPlayer(nameInput); }}>
            <input
              id="player-name"
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              placeholder="Player name"
              maxLength={16}
              autoComplete="off"
              className="flex-1 min-h-[52px] rounded-2xl bg-slate-950/70 ring-1 ring-slate-600 focus:ring-2 focus:ring-cyan-400 outline-none px-4 text-base text-white placeholder:text-slate-500"
            />
            <button type="submit" aria-label="Add player" className="w-[52px] h-[52px] rounded-2xl bg-cyan-400 text-slate-950 flex items-center justify-center"><UserPlus size={22} /></button>
          </form>
          {setupError && <p className="text-rose-300 text-sm mt-2">{setupError}</p>}
          {players.length > 0 ? (
            <ul className="flex flex-wrap gap-2 mt-3">
              {players.map((p) => (
                <li key={p.id} className="flex items-center gap-1 pl-4 pr-1 rounded-full bg-slate-800 ring-1 ring-slate-600/60 text-slate-100 font-semibold">
                  {p.name}
                  <button onClick={() => removePlayer(p.id)} aria-label={`Remove ${p.name}`} className="w-10 h-10 rounded-full flex items-center justify-center text-slate-400 hover:text-rose-300"><X size={18} /></button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-slate-400 text-sm mt-3">Add 3 to 12 players, or tap Quick-fill to test with sample names.</p>
          )}
        </Panel>

        <Panel title="Imposters" icon={VenetianMask} right={<span className="text-sm text-slate-400">max {cap} for {Math.max(players.length, 3)} players</span>}>
          <div className="flex items-center gap-3">
            <button aria-label="Fewer imposters" onClick={() => setS({ imposters: Math.max(1, impCount - 1) })} className="w-14 h-14 rounded-2xl bg-slate-800 ring-1 ring-slate-600/60 flex items-center justify-center text-white disabled:opacity-40" disabled={impCount <= 1}><Minus /></button>
            <div className="flex-1 flex justify-center gap-2">
              {[1, 2, 3].map((n) => (
                <VenetianMask key={n} size={36} className={n <= impCount ? "text-rose-400 drop-shadow-[0_0_10px_rgba(251,113,133,.7)]" : n <= cap ? "text-slate-600" : "text-slate-800"} />
              ))}
            </div>
            <button aria-label="More imposters" onClick={() => setS({ imposters: Math.min(cap, impCount + 1) })} className="w-14 h-14 rounded-2xl bg-slate-800 ring-1 ring-slate-600/60 flex items-center justify-center text-white disabled:opacity-40" disabled={impCount >= cap}><Plus /></button>
          </div>
        </Panel>

        {PACK_KEYS.length > 1 && (
          <Panel title="Word pack" icon={Layers}>
            <div className="grid grid-cols-2 gap-2">
              {PACK_KEYS.map((k) => {
                const on = curPack === k;
                const n = PACKS[k].categories.reduce((t, c) => t + CATEGORIES[c].words.length, 0);
                return (
                  <button key={k} onClick={() => setS({ pack: k, category: "mixed" })} aria-pressed={on}
                    className={`min-h-[56px] rounded-2xl px-3 py-2 flex flex-col justify-center text-left font-semibold text-sm leading-tight transition ${on ? "bg-cyan-400/15 text-cyan-200 ring-2 ring-cyan-400" : "bg-slate-800/80 text-slate-200 ring-1 ring-slate-600/60"}`}>
                    {PACKS[k].label}
                    <span className={`text-xs font-normal mt-0.5 ${on ? "text-cyan-300/80" : "text-slate-400"}`}>{n} words</span>
                  </button>
                );
              })}
            </div>
          </Panel>
        )}

        {catChoices.length > 0 && (
        <Panel title="Category" icon={LayoutGrid}>
          <div className="grid grid-cols-2 gap-2">
            {catChoices.map((k) => {
              const Icon = CAT_ICONS[k] || Sparkles;
              const on = catOf(settings) === k;
              return (
                <button key={k} onClick={() => setS({ category: k })} aria-pressed={on}
                  className={`min-h-[56px] rounded-2xl px-3 flex items-center gap-2 text-left font-semibold text-sm leading-tight transition ${k === "mixed" && catChoices.length % 2 ? "col-span-2" : ""} ${on ? "bg-cyan-400/15 text-cyan-200 ring-2 ring-cyan-400" : "bg-slate-800/80 text-slate-200 ring-1 ring-slate-600/60"}`}>
                  <Icon size={20} className="shrink-0" />
                  {k === "mixed" ? "All Mixed" : CATEGORIES[k].label}
                </button>
              );
            })}
          </div>
        </Panel>
        )}

        <Panel title="Discussion timer" icon={Timer}>
          <div className="grid grid-cols-5 gap-2">
            {TIMER_OPTIONS.map((m) => (
              <button key={m} onClick={() => setS({ minutes: m })} aria-pressed={settings.minutes === m}
                className={`min-h-[52px] rounded-2xl font-bold ${settings.minutes === m ? "bg-cyan-400 text-slate-950" : "bg-slate-800/80 text-slate-200 ring-1 ring-slate-600/60"}`}>
                {m}m
              </button>
            ))}
          </div>
        </Panel>

        <Panel title="Modes" icon={Lightbulb}>
          <div className="divide-y divide-slate-700/60">
            <Toggle id="t-hint" label="Imposter hint" desc="Imposters see the category name. Off is hard mode." checked={settings.hint} onChange={(v) => setS({ hint: v })} disabled={settings.undercover && !settings.undercoverKnows} />
            <Toggle id="t-under" label="Undercover mode" desc="Imposters get a closely related decoy word instead of a blank card (crew: Coffee, imposter: Tea)." checked={settings.undercover} onChange={(v) => setS({ undercover: v })} />
            {settings.undercover && (
              <Toggle id="t-knows" label="Imposters know their role" desc="Off: the decoy card looks exactly like a crew card, so imposters may not realise." checked={settings.undercoverKnows} onChange={(v) => setS({ undercoverKnows: v })} />
            )}
            <Toggle id="t-ballot" label="Secret ballot" desc="Pass the phone so everyone votes privately. Off: the group agrees out loud and taps once." checked={settings.secretBallot} onChange={(v) => setS({ secretBallot: v })} />
          </div>
        </Panel>

        <div className="sticky bottom-0 -mx-4 px-4 pt-3 pb-4 bg-gradient-to-t from-[#070a18] via-[#070a18] to-transparent">
          <Btn className="w-full" onClick={() => startRound(roundNo + 1)} disabled={players.length < 3}>
            <Play size={22} /> {roundNo > 0 ? `Start round ${roundNo + 1}` : "Start game"}
          </Btn>
          {players.length < 3 && <p className="text-center text-sm text-slate-400 mt-2">Add {3 - players.length} more player{3 - players.length === 1 ? "" : "s"} to start.</p>}
        </div>
        {modals}
      </Screen>
    );
  }

  const r = round;
  const cat = CATEGORIES[r.catKey] || { label: "" };

  /* ---------- REVEAL ---------- */
  if (phase === "reveal") {
    const pid = r.order[r.revealIdx];
    const isImp = r.imposterIds.includes(pid);
    const hidden = settings.undercover && !settings.undercoverKnows;
    const next = () => {
      if (r.revealIdx + 1 >= r.order.length) {
        upd({ showing: false });
        setPhase("discuss");
      } else upd({ revealIdx: r.revealIdx + 1, showing: false });
    };
    const progress = (
      <div className="flex gap-1.5" aria-label={`Player ${r.revealIdx + 1} of ${r.order.length}`}>
        {r.order.map((id, i) => (
          <span key={id} className={`h-1.5 flex-1 rounded-full ${i < r.revealIdx ? "bg-emerald-400" : i === r.revealIdx ? "bg-cyan-300" : "bg-slate-700"}`} />
        ))}
      </div>
    );

    if (!r.showing) {
      return (
        <Screen>
          {topBar}
          {progress}
          <div className="flex-1 flex flex-col items-center justify-center text-center gap-6 py-8">
            <div className="w-28 h-28 rounded-full bg-indigo-500/15 ring-2 ring-indigo-400/40 flex items-center justify-center">
              <Lock size={48} className="text-indigo-300" />
            </div>
            <div>
              <p className="text-slate-400 text-lg">Pass the phone to</p>
              <p className="font-display text-5xl text-white mt-1 break-words">{nameOf(pid)}</p>
            </div>
            <p className="text-slate-400 max-w-xs">Everyone else, look away. Only {nameOf(pid)} should see the next screen.</p>
          </div>
          <ArmedBtn key={pid} onClick={() => upd({ showing: true })}>
            <Eye size={24} /> Tap to reveal secret word
          </ArmedBtn>
          {modals}
        </Screen>
      );
    }

    const showImposterCard = isImp && !hidden;
    return (
      <Screen>
        {topBar}
        {progress}
        <div className="flex-1 flex flex-col justify-center py-4">
          {/* Both cards share one neutral frame, size and button so nothing shows across the table. */}
          <div className="rounded-[28px] bg-slate-900 ring-2 ring-indigo-400/40 p-6 text-center min-h-[400px] flex flex-col justify-center">
            {showImposterCard ? (
              <>
                <VenetianMask size={56} className="mx-auto text-rose-400" />
                <p className="font-display text-3xl sm:text-4xl leading-tight text-rose-400 mt-3">You are the imposter</p>
                {settings.undercover ? (
                  <div className="mt-4">
                    <p className="text-slate-400 text-sm">Your decoy word (the crew has a similar one)</p>
                    <p className="font-display text-3xl text-white mt-1 break-words">{r.decoy.toUpperCase()}</p>
                  </div>
                ) : settings.hint ? (
                  <div className="mt-4">
                    <p className="text-slate-400 text-sm">Category hint</p>
                    <p className="font-display text-2xl text-white mt-1">{cat.label}</p>
                  </div>
                ) : (
                  <p className="mt-4 text-slate-300">No hint this time. Listen closely.</p>
                )}
                {r.imposterIds.length > 1 && <p className="mt-3 text-slate-300 text-sm">There {r.imposterIds.length === 2 ? "is 1 other imposter" : `are ${r.imposterIds.length - 1} other imposters`}. You do not know who.</p>}
                <p className="mt-4 text-slate-300 text-sm">{IMPOSTER_TIPS[r.revealIdx % IMPOSTER_TIPS.length]}</p>
              </>
            ) : (
              <>
                <p className="text-slate-400 font-semibold">{hidden ? "Your secret word" : "You are crew. The secret word is"}</p>
                <p className="font-display text-[clamp(2rem,11vw,3.4rem)] leading-tight text-cyan-300 my-5 break-words">{(isImp ? r.decoy : r.word).toUpperCase()}</p>
                <p className="text-slate-300 text-sm">{hidden ? "Give a clue that fits your word without saying it." : "Give one clue that proves you know it, without giving it away."}</p>
              </>
            )}
          </div>
        </div>
        <Btn className="w-full min-h-[72px] text-xl" onClick={next}>
          <EyeOff size={24} /> Got it. Hide and pass
        </Btn>
        {modals}
      </Screen>
    );
  }

  /* ---------- DISCUSSION ---------- */
  if (phase === "discuss") {
    const pct = r.total ? r.timeLeft / r.total : 0;
    const R = 88, C = 2 * Math.PI * R;
    const done = r.timeLeft === 0;
    const impsLeft = r.imposterIds.filter((id) => !r.out.includes(id)).length;
    return (
      <Screen>
        {topBar}
        {r.clueRound > 1 && (
          <div className="rounded-3xl bg-slate-900/70 ring-1 ring-indigo-400/20 p-4">
            <p className="font-semibold text-slate-100">Clue round {r.clueRound}. {impsLeft} imposter{impsLeft === 1 ? "" : "s"} still hidden.</p>
            <ul className="flex flex-wrap gap-2 mt-2">
              {r.order.map((id) => (
                <li key={id} className={`px-3 py-1 rounded-full text-sm font-semibold ${r.out.includes(id) ? "bg-slate-800/50 text-slate-500 line-through" : "bg-slate-800 text-slate-100"}`}>{nameOf(id)}</li>
              ))}
            </ul>
          </div>
        )}
        <div className="rounded-3xl bg-slate-900/70 ring-1 ring-indigo-400/20 p-4 flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-amber-300/15 ring-1 ring-amber-300/50 flex items-center justify-center"><Hand className="text-amber-300" /></div>
          <div>
            <p className="text-slate-400 text-sm">Goes first</p>
            <p className="font-display text-2xl text-white">{nameOf(r.firstId)}</p>
          </div>
        </div>

        <div className="relative mx-auto w-[220px] h-[220px]">
          <svg viewBox="0 0 200 200" className="w-full h-full -rotate-90">
            <circle cx="100" cy="100" r={R} fill="none" stroke="#1e293b" strokeWidth="14" />
            <circle cx="100" cy="100" r={R} fill="none" stroke={pct < 0.2 ? "#fb7185" : "#22d3ee"} strokeWidth="14" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - pct)} style={{ transition: "stroke-dashoffset 1s linear, stroke .3s" }} />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className={`font-display text-5xl tabular-nums ${pct < 0.2 ? "text-rose-300" : "text-white"}`}>{fmt(r.timeLeft)}</span>
            <span className="text-slate-400 text-sm mt-1">{done ? "Time is up" : r.running ? "Discuss" : r.started ? "Paused" : "Ready"}</span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Btn variant={r.running ? "ghost" : "primary"} disabled={done} onClick={() => upd({ running: !r.running, started: true })}>
            {r.running ? <><Pause size={20} /> Pause</> : <><Play size={20} /> {r.started ? "Resume" : "Start timer"}</>}
          </Btn>
          <Btn variant="ghost" onClick={() => upd({ timeLeft: r.timeLeft + 30, total: Math.max(r.total, r.timeLeft + 30) })}>
            <Plus size={20} /> 30s
          </Btn>
        </div>

        <div className="rounded-3xl bg-slate-900/70 ring-1 ring-indigo-400/20 p-4 text-slate-300 leading-snug">
          <p className="font-semibold text-slate-100 mb-1">How to play</p>
          Go around the circle starting with {nameOf(r.firstId)}. Each player says one word or short clue related to the secret word without giving it away. Then talk it out and vote one player out. {r.clueRound === 1 ? `There ${r.imposterIds.length > 1 ? `are ${r.imposterIds.length} imposters` : "is 1 imposter"} this round. ` : ""}Voting continues until every imposter is out or the imposters equal the crew left.
          {settings.hint && !(settings.undercover && !settings.undercoverKnows) && <p className="mt-2 text-indigo-200">Category: {cat.label}</p>}
        </div>

        <Btn variant="danger" className="w-full mt-auto" onClick={() => { upd({ running: false }); setPhase("vote"); }}>
          <Vote size={22} /> End discussion and vote
        </Btn>
        {modals}
      </Screen>
    );
  }

  /* ---------- VOTING ---------- */
  if (phase === "vote") {
    const PlayerGrid = ({ ids, onPick, exclude }) => (
      <div className="grid grid-cols-2 gap-2">
        {ids.filter((id) => id !== exclude).map((id) => (
          <button key={id} onClick={() => onPick(id)} className="min-h-[64px] rounded-2xl bg-slate-800/80 ring-1 ring-slate-600/60 hover:ring-rose-400 active:bg-rose-500/20 px-3 font-bold text-lg text-white break-words">
            {nameOf(id)}
          </button>
        ))}
      </div>
    );

    if (r.tieIds) {
      return (
        <Screen>
          {topBar}
          <h1 className="font-display text-3xl text-white">It is a tie</h1>
          <p className="text-slate-300">{r.tieIds.map(nameOf).join(", ")} got the same number of votes. Talk it over and tap who the group sends out.</p>
          <PlayerGrid ids={r.tieIds} onPick={finishVote} />
          {modals}
        </Screen>
      );
    }

    if (!settings.secretBallot) {
      return (
        <Screen>
          {topBar}
          <h1 className="font-display text-3xl text-white">Group vote</h1>
          <p className="text-slate-300">On three, everyone points at their suspect. Tap the player the group votes out.</p>
          <PlayerGrid ids={aliveIds(r.out)} onPick={(id) => upd({ confirmId: id })} />
          {r.confirmId && (
            <Modal onClose={() => upd({ confirmId: null })}>
              <p className="text-slate-400">Vote out</p>
              <p className="font-display text-4xl text-white mb-5 break-words">{nameOf(r.confirmId)}?</p>
              <div className="grid grid-cols-2 gap-3">
                <Btn variant="ghost" onClick={() => upd({ confirmId: null })}>Back</Btn>
                <Btn variant="danger" onClick={() => finishVote(r.confirmId)}>Vote out</Btn>
              </div>
            </Modal>
          )}
          {modals}
        </Screen>
      );
    }

    const voters = r.order.filter((id) => !r.out.includes(id));
    const voterId = voters[r.ballotIdx];
    const castVote = (target) => {
      const votes = { ...r.votes, [voterId]: target };
      if (r.ballotIdx + 1 < voters.length) {
        upd({ votes, ballotIdx: r.ballotIdx + 1, ballotShowing: false });
        return;
      }
      const tally = {};
      Object.values(votes).forEach((t) => (tally[t] = (tally[t] || 0) + 1));
      const top = Math.max(...Object.values(tally));
      const leaders = Object.keys(tally).filter((id) => tally[id] === top);
      if (leaders.length > 1) upd({ votes, tieIds: leaders, ballotShowing: false });
      else finishVote(leaders[0], { votes, ballotShowing: false });
    };
    return (
      <Screen>
        {topBar}
        <div className="flex gap-1.5">
          {voters.map((id, i) => <span key={id} className={`h-1.5 flex-1 rounded-full ${i < r.ballotIdx ? "bg-emerald-400" : i === r.ballotIdx ? "bg-cyan-300" : "bg-slate-700"}`} />)}
        </div>
        {!r.ballotShowing ? (
          <>
            <div className="flex-1 flex flex-col items-center justify-center text-center gap-5 py-8">
              <div className="w-24 h-24 rounded-full bg-indigo-500/15 ring-2 ring-indigo-400/40 flex items-center justify-center"><Vote size={44} className="text-indigo-300" /></div>
              <div>
                <p className="text-slate-400 text-lg">Secret ballot. Pass the phone to</p>
                <p className="font-display text-5xl text-white mt-1 break-words">{nameOf(voterId)}</p>
              </div>
            </div>
            <ArmedBtn key={voterId} onClick={() => upd({ ballotShowing: true })}><Lock size={22} /> Tap to vote privately</ArmedBtn>
          </>
        ) : (
          <>
            <h1 className="font-display text-3xl text-white">{nameOf(voterId)}, who is the imposter?</h1>
            <p className="text-slate-300">Your vote stays hidden until the reveal.</p>
            <PlayerGrid ids={voters} exclude={voterId} onPick={castVote} />
          </>
        )}
        {modals}
      </Screen>
    );
  }

  /* ---------- IMPOSTER FINAL GUESS ---------- */
  if (phase === "guess") {
    const submit = (g) => {
      const lastGuess = { text: g, correct: norm(g) === norm(r.word) };
      if (lastGuess.correct) settle("stolen", { ...r, lastGuess });
      else afterElim({ ...r, lastGuess });
    };
    return (
      <Screen tone="imposter">
        {topBar}
        <div className="rounded-3xl bg-rose-500/15 ring-1 ring-rose-400/50 p-5 text-center">
          <p className="text-rose-200">Caught</p>
          <p className="font-display text-4xl text-white break-words">{nameOf(r.lastOut)}</p>
          <p className="text-rose-100 mt-1">was an imposter.</p>
        </div>
        <div>
          <h1 className="font-display text-2xl text-white">Final guess</h1>
          <p className="text-slate-300">{nameOf(r.lastOut)}, guess the crew's secret word. Get it right and the imposters win the round. Get it wrong and you are out.</p>
          {settings.hint && <p className="text-indigo-200 mt-1 text-sm">Category: {cat.label}</p>}
        </div>
        <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-slate-900 ring-1 ring-slate-700">
          {[["grid", LayoutGrid, "Pick from 6"], ["text", Keyboard, "Type it"]].map(([m, Icon, l]) => (
            <button key={m} onClick={() => upd({ guessMode: m })} aria-pressed={r.guessMode === m} className={`min-h-[48px] rounded-xl font-semibold flex items-center justify-center gap-2 ${r.guessMode === m ? "bg-slate-700 text-white" : "text-slate-400"}`}>
              <Icon size={18} /> {l}
            </button>
          ))}
        </div>
        {r.guessMode === "grid" ? (
          <div className="grid grid-cols-2 gap-2">
            {r.options.map((w) => (
              <button key={w} onClick={() => submit(w)} className="min-h-[64px] rounded-2xl bg-slate-800/80 ring-1 ring-slate-600/60 hover:ring-rose-300 px-3 font-bold text-lg text-white break-words">{w}</button>
            ))}
          </div>
        ) : (
          <form className="flex flex-col gap-3" onSubmit={(e) => { e.preventDefault(); if (r.guessText.trim()) submit(r.guessText.trim()); }}>
            <input id="guess-input" value={r.guessText} onChange={(e) => upd({ guessText: e.target.value })} placeholder="Type the secret word" autoComplete="off"
              className="min-h-[60px] rounded-2xl bg-slate-950/70 ring-1 ring-slate-600 focus:ring-2 focus:ring-rose-400 outline-none px-4 text-xl text-white placeholder:text-slate-500" />
            <Btn variant="danger" disabled={!r.guessText.trim()}><ArrowRight size={22} /> Lock in guess</Btn>
          </form>
        )}
        {modals}
      </Screen>
    );
  }

  /* ---------- PLAYER VOTED OUT, GAME GOES ON ---------- */
  if (phase === "out") {
    const wasImp = r.imposterIds.includes(r.lastOut);
    const alive = aliveIds(r.out);
    const impsLeft = alive.filter((id) => r.imposterIds.includes(id)).length;
    return (
      <Screen>
        {topBar}
        <div className={`rounded-[28px] p-6 text-center ring-2 ${wasImp ? "bg-emerald-500/15 ring-emerald-400/60" : "bg-rose-500/15 ring-rose-400/60"}`}>
          {wasImp ? <VenetianMask size={52} className="mx-auto text-emerald-300" /> : <Users size={52} className="mx-auto text-rose-300" />}
          <p className="font-display text-4xl text-white mt-2 break-words">{nameOf(r.lastOut)}</p>
          <p className={`text-xl font-semibold mt-1 ${wasImp ? "text-emerald-200" : "text-rose-200"}`}>{wasImp ? "was an imposter" : "was crew"}</p>
          {wasImp && r.lastGuess && <p className="text-slate-300 mt-2">Their guess "{r.lastGuess.text}" was wrong.</p>}
        </div>
        <div className="rounded-3xl bg-slate-900/70 ring-1 ring-indigo-400/20 p-5 text-center">
          <p className="font-display text-3xl text-white">{impsLeft} imposter{impsLeft === 1 ? "" : "s"} still hidden</p>
          <p className="text-slate-300 mt-1">among {alive.length} players. {alive.length - 2 * impsLeft - 1 === 0 ? "One more crew member out and the imposters win." : `The crew can lose ${alive.length - 2 * impsLeft - 1} more before the imposters win.`}</p>
        </div>
        <p className="text-slate-400 text-center">{nameOf(r.lastOut)} is out: no more clues or votes, and keep the word to yourself.</p>
        <Btn className="w-full min-h-[64px] mt-auto" onClick={nextClueRound}>
          <ArrowRight size={22} /> Next clue round
        </Btn>
        {modals}
      </Screen>
    );
  }

  /* ---------- SUMMARY ---------- */
  const crewWon = r.outcome === "caught";
  const headline = { caught: "Crew wins", escaped: "Imposters win", stolen: "Imposters steal it" }[r.outcome];
  const reason = {
    caught: r.imposterIds.length > 1 ? "Every imposter was voted out." : `${nameOf(r.lastOut)} was voted out and guessed the word wrong.`,
    escaped: `${nameOf(r.lastOut)} was crew. The imposters now equal the crew left.`,
    stolen: `${nameOf(r.lastOut)} was caught but guessed the word.`,
  }[r.outcome];
  return (
    <Screen tone={crewWon ? "win" : "imposter"}>
      {topBar}
      <div className={`rounded-[28px] p-6 text-center ring-2 ${crewWon ? "bg-emerald-500/15 ring-emerald-400/60" : "bg-rose-500/15 ring-rose-400/60"}`}>
        {crewWon ? <Trophy size={52} className="mx-auto text-emerald-300" /> : <VenetianMask size={52} className="mx-auto text-rose-300" />}
        <p className={`font-display text-4xl mt-2 ${crewWon ? "text-emerald-200" : "text-rose-200"}`}>{headline}</p>
        <p className="text-slate-200 mt-2">{reason}</p>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-3xl bg-cyan-400/10 ring-1 ring-cyan-400/40 p-4">
          <p className="text-cyan-200 text-sm">Secret word</p>
          <p className="font-display text-2xl text-white break-words">{r.word}</p>
          <p className="text-slate-400 text-sm mt-1">{cat.label}</p>
        </div>
        <div className="rounded-3xl bg-rose-500/10 ring-1 ring-rose-400/40 p-4">
          <p className="text-rose-200 text-sm">Imposter{r.imposterIds.length > 1 ? "s" : ""}</p>
          <p className="font-display text-xl text-white break-words">{r.imposterIds.map(nameOf).join(", ")}</p>
          {settings.undercover && <p className="text-slate-400 text-sm mt-1">Decoy: {r.decoy}</p>}
        </div>
      </div>
      <Panel title="Voted out" icon={Vote}>
        <ol className="flex flex-col gap-2">
          {r.out.map((id, i) => (
            <li key={id} className="flex items-center gap-3 rounded-2xl bg-slate-800/70 px-4 py-2.5">
              <span className="w-6 text-slate-400 tabular-nums">{i + 1}</span>
              <span className="flex-1 font-semibold text-slate-100 truncate">{nameOf(id)}</span>
              <span className={`text-sm font-semibold ${r.imposterIds.includes(id) ? "text-rose-300" : "text-cyan-300"}`}>{r.imposterIds.includes(id) ? "Imposter" : "Crew"}</span>
            </li>
          ))}
        </ol>
      </Panel>
      <Panel title="Scoreboard" icon={Trophy}>
        <Scoreboard players={players} scores={scores} deltas={r.deltas} highlight={r.imposterIds} />
      </Panel>
      <Btn className="w-full min-h-[64px]" onClick={() => startRound(roundNo + 1)}>
        <Shuffle size={22} /> Play next round (same players)
      </Btn>
      <Btn variant="ghost" className="w-full" onClick={() => { setPhase("setup"); setRound(null); }}>
        Change players or settings <ChevronRight size={20} />
      </Btn>
      {modals}
    </Screen>
  );
}

{
  const root = createRoot(document.getElementById("root"));
  const start = (data) => root.render(<App initial={data || {}} />);
  if (window.claude?.hot?.ready) window.claude.hot.ready(start);
  else start(window.claude?.hot?.data ?? {});
}
