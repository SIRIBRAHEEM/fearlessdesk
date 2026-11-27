import { useEffect, useMemo, useRef, useState } from "react";
import {
  PHASES,
  ROLES,
  applyAction,
  bansFor,
  canSelect,
  createSeries,
  currentPhase,
  damageBalance,
  fearlessUnavailable,
  nextGame,
  parseSeries,
  picksFor,
  roleCoverage,
  serializeSeries,
  seriesScore,
  seriesWinner,
  undoAction,
} from "./lib/draft.js";
import { FALLBACK_VERSION, fallbackChampions, fetchChampions, iconUrl } from "./lib/champions.js";

const STORAGE_KEY = "fearlessdesk-series-v1";
const TURN_SECONDS = 30;
const LANE_FILTERS = ["All lanes", "Top", "Jungle", "Mid", "ADC", "Support"];
const TAG_FILTERS = ["All classes", "Fighter", "Tank", "Mage", "Assassin", "Marksman", "Support"];

function loadSeries() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return parseSeries(raw);
  } catch {
    // fall through to a fresh series
  }
  return createSeries({ blueTeam: "Blue Team", redTeam: "Red Team", bestOf: 5 });
}

function ChampIcon({ version, champ, size = 40, dim = false }) {
  return (
    <img
      src={iconUrl(version, champ.id)}
      alt={champ.name}
      width={size}
      height={size}
      loading="lazy"
      className={`bg-desk-800 ${dim ? "opacity-30 grayscale" : ""}`}
      onError={(e) => {
        e.currentTarget.style.visibility = "hidden";
      }}
    />
  );
}

function TeamColumn({ side, teamName, game, version, champMap, onRoleChange, isTurn }) {
  const picks = picksFor(game, side);
  const bans = bansFor(game, side);
  const accent = side === "blue" ? "border-side-blue" : "border-side-red";
  const text = side === "blue" ? "text-side-blue" : "text-side-red";
  return (
    <section className={`panel-clip border-t-4 ${accent} bg-desk-900 p-3`}>
      <header className="mb-3 flex items-center justify-between">
        <h2 className={`font-display text-2xl font-semibold uppercase tracking-wide ${text}`}>
          {teamName}
        </h2>
        <span className="font-display text-sm uppercase text-slate-400">{side} side</span>
      </header>
      {isTurn && (
        <p className="mb-2 bg-c9-blue/15 px-2 py-1 font-display text-sm uppercase tracking-wider text-c9-light">
          On the clock
        </p>
      )}
      <div className="space-y-2">
        {Array.from({ length: 5 }).map((_, i) => {
          const pick = picks[i];
          const champ = pick ? champMap[pick.champId] : null;
          return (
            <div
              key={i}
              className="panel-clip-sm flex items-center gap-3 border border-desk-700 bg-desk-850 px-2 py-2"
            >
              {champ ? (
                <>
                  <ChampIcon version={version} champ={champ} size={44} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-display text-lg font-semibold leading-tight">
                      {champ.name}
                    </p>
                    <p className="text-xs uppercase tracking-wide text-slate-400">
                      {champ.damage} / {champ.tags.join(" ")}
                    </p>
                  </div>
                  <select
                    aria-label={`Role for ${champ.name}`}
                    value={pick.role || ""}
                    onChange={(e) => onRoleChange(side, i, e.target.value || null)}
                    className="bg-desk-950 px-1 py-1 text-sm text-c9-pale outline-none"
                  >
                    <option value="">Role</option>
                    {ROLES.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </>
              ) : (
                <>
                  <div className="flex h-11 w-11 items-center justify-center bg-desk-950 font-display text-lg text-slate-600">
                    {i + 1}
                  </div>
                  <p className="font-display text-lg uppercase text-slate-500">Pick {i + 1}</p>
                </>
              )}
            </div>
          );
        })}
      </div>
      <div className="mt-3">
        <p className="mb-1 font-display text-sm uppercase tracking-wider text-slate-400">Bans</p>
        <div className="flex gap-1.5">
          {Array.from({ length: 5 }).map((_, i) => {
            const ban = bans[i];
            const champ = ban ? champMap[ban.champId] : null;
            return (
              <div
                key={i}
                className="flex h-9 w-9 items-center justify-center border border-desk-700 bg-desk-950"
                title={champ ? champ.name : `Ban ${i + 1}`}
              >
                {champ ? <ChampIcon version={version} champ={champ} size={34} dim /> : null}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function CompSummary({ game, champMap }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {["blue", "red"].map((side) => {
        const coverage = roleCoverage(game, side);
        const dmg = damageBalance(game, side, champMap);
        const total = Math.max(1, dmg.AD + dmg.AP + dmg.Mixed + dmg.Unknown);
        return (
          <div key={side} className="panel-clip-sm border border-desk-700 bg-desk-850 p-3">
            <p className={`font-display text-base font-semibold uppercase ${side === "blue" ? "text-side-blue" : "text-side-red"}`}>
              {side} composition
            </p>
            <div className="mt-2 flex flex-wrap gap-1">
              {coverage.map(({ role, filled }) => (
                <span
                  key={role}
                  className={`px-2 py-0.5 text-xs font-semibold uppercase tracking-wide ${
                    filled ? "bg-c9-blue text-desk-950" : "bg-desk-950 text-slate-500"
                  }`}
                >
                  {role}
                </span>
              ))}
            </div>
            <div className="mt-3 flex h-3 w-full overflow-hidden bg-desk-950">
              <div className="bg-amber-400" style={{ width: `${(dmg.AD / total) * 100}%` }} />
              <div className="bg-violet-400" style={{ width: `${(dmg.AP / total) * 100}%` }} />
              <div className="bg-teal-300" style={{ width: `${(dmg.Mixed / total) * 100}%` }} />
            </div>
            <p className="mt-1 text-xs text-slate-400">
              AD {dmg.AD} / AP {dmg.AP} / Mixed {dmg.Mixed}
              {dmg.Unknown ? ` / Unknown ${dmg.Unknown}` : ""}
            </p>
          </div>
        );
      })}
    </div>
  );
}

export default function App() {
  const [series, setSeries] = useState(loadSeries);
  const [gameIndex, setGameIndex] = useState(0);
  const [champions, setChampions] = useState(fallbackChampions);
  const [version, setVersion] = useState(FALLBACK_VERSION);
  const [dataNote, setDataNote] = useState("Loading champion data from Data Dragon...");
  const [search, setSearch] = useState("");
  const [lane, setLane] = useState("All lanes");
  const [tag, setTag] = useState("All classes");
  const [hideUnavailable, setHideUnavailable] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(TURN_SECONDS);
  const [timerOn, setTimerOn] = useState(true);
  const [message, setMessage] = useState("");
  const [showSummary, setShowSummary] = useState(false);
  const fileRef = useRef(null);

  useEffect(() => {
    let alive = true;
    fetchChampions()
      .then(({ version: v, champions: list }) => {
        if (!alive) return;
        setVersion(v);
        setChampions(list);
        setDataNote(`Champion data: Data Dragon patch ${v}, ${list.length} champions.`);
      })
      .catch(() => {
        if (!alive) return;
        setDataNote("Data Dragon unreachable. Showing the built-in champion pool.");
      });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, serializeSeries(series));
    } catch {
      // storage full or blocked; the desk still works for this session
    }
  }, [series]);

  const game = series.games[Math.min(gameIndex, series.games.length - 1)];
  const phase = currentPhase(game);
  const unavailable = useMemo(
    () => fearlessUnavailable(series.games, gameIndex),
    [series, gameIndex]
  );
  const champMap = useMemo(() => {
    const map = {};
    for (const c of champions) map[c.id] = c;
    return map;
  }, [champions]);
  const score = seriesScore(series.games);
  const winner = seriesWinner(series.games, series.bestOf);

  useEffect(() => {
    setSecondsLeft(TURN_SECONDS);
  }, [game.actions.length, gameIndex]);

  useEffect(() => {
    if (!timerOn || !phase) return undefined;
    const t = setInterval(() => setSecondsLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(t);
  }, [timerOn, phase]);

  function updateGame(nextGame) {
    setSeries((prev) => ({
      ...prev,
      games: prev.games.map((g, i) => (i === gameIndex ? nextGame : g)),
    }));
  }

  function handleSelect(champ) {
    const check = canSelect(game, champ.id, unavailable);
    if (!check.ok) {
      setMessage(check.reason);
      return;
    }
    const defaultRole = champ.lanes[0] || null;
    const { game: next, error } = applyAction(game, champ.id, unavailable, defaultRole);
    if (error) {
      setMessage(error);
      return;
    }
    setMessage("");
    updateGame(next);
  }

  function handleRoleChange(side, pickIndex, role) {
    let seen = -1;
    const actions = game.actions.map((a) => {
      if (a.type === "pick" && a.side === side) {
        seen += 1;
        if (seen === pickIndex) return { ...a, role };
      }
      return a;
    });
    updateGame({ ...game, actions });
  }

  function startNewSeries(bestOf) {
    const fresh = createSeries({
      blueTeam: series.blueTeam,
      redTeam: series.redTeam,
      bestOf,
    });
    setSeries(fresh);
    setGameIndex(0);
    setMessage("New series started.");
  }

  function exportJson() {
    const blob = new Blob([serializeSeries(series)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "fearlessdesk-series.json";
    a.click();
    URL.revokeObjectURL(url);
  }

  function importJson(file) {
    file
      .text()
      .then((text) => {
        const parsed = parseSeries(text);
        setSeries(parsed);
        setGameIndex(0);
        setMessage("Series imported.");
      })
      .catch(() => setMessage("That file is not a FearlessDesk series."));
  }

  const visibleChampions = champions.filter((c) => {
    if (search && !c.name.toLowerCase().includes(search.toLowerCase())) return false;
    if (lane !== "All lanes" && !c.lanes.includes(lane)) return false;
    if (tag !== "All classes" && !c.tags.includes(tag)) return false;
    if (hideUnavailable && !canSelect(game, c.id, unavailable).ok) return false;
    return true;
  });

  return (
    <div className="desk-bg min-h-screen bg-desk-950">
      <header className="border-b border-desk-700 bg-desk-900/90">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-3 px-4 py-3">
          <div className="flex items-center gap-3">
            <div className="panel-clip-sm bg-c9-blue px-2 py-1 font-display text-2xl font-bold text-desk-950">
              FD
            </div>
            <div>
              <h1 className="font-display text-3xl font-bold uppercase leading-none tracking-wide">
                Fearless<span className="text-c9-blue">Desk</span>
              </h1>
              <p className="text-xs uppercase tracking-widest text-slate-400">
                Fearless Draft organiser for League of Legends coaches
              </p>
            </div>
          </div>
          <div className="ml-auto flex flex-wrap items-center gap-2">
            <input
              aria-label="Blue team name"
              value={series.blueTeam}
              onChange={(e) => setSeries({ ...series, blueTeam: e.target.value })}
              className="w-32 border border-side-blue/60 bg-desk-950 px-2 py-1.5 text-sm outline-none"
            />
            <span className="font-display text-xl font-bold">
              {score.blue} - {score.red}
            </span>
            <input
              aria-label="Red team name"
              value={series.redTeam}
              onChange={(e) => setSeries({ ...series, redTeam: e.target.value })}
              className="w-32 border border-side-red/60 bg-desk-950 px-2 py-1.5 text-sm outline-none"
            />
            <select
              aria-label="Series length"
              value={series.bestOf}
              onChange={(e) => startNewSeries(Number(e.target.value))}
              className="border border-desk-700 bg-desk-950 px-2 py-1.5 text-sm outline-none"
            >
              <option value={3}>Best of 3</option>
              <option value={5}>Best of 5</option>
            </select>
            <button
              onClick={() => startNewSeries(series.bestOf)}
              className="panel-clip-sm bg-c9-blue px-3 py-1.5 font-display text-base font-semibold uppercase text-desk-950"
            >
              New series
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-4">
        <div className="mb-4 flex flex-wrap items-center gap-2">
          {series.games.map((g, i) => (
            <button
              key={g.gameNumber}
              onClick={() => setGameIndex(i)}
              className={`panel-clip-sm px-3 py-1.5 font-display text-base font-semibold uppercase ${
                i === gameIndex ? "bg-c9-blue text-desk-950" : "bg-desk-800 text-slate-300"
              }`}
            >
              Game {g.gameNumber}
              {g.winner ? ` (${g.winner === "blue" ? series.blueTeam : series.redTeam})` : ""}
            </button>
          ))}
          <button
            onClick={() => {
              const next = nextGame(series);
              setSeries(next);
              setGameIndex(next.games.length - 1);
            }}
            disabled={Boolean(winner) || series.games.length >= series.bestOf}
            className="panel-clip-sm bg-desk-800 px-3 py-1.5 font-display text-base font-semibold uppercase text-c9-pale disabled:opacity-40"
          >
            Next game
          </button>
          <button
            onClick={() => setShowSummary((s) => !s)}
            className="panel-clip-sm bg-desk-800 px-3 py-1.5 font-display text-base font-semibold uppercase text-c9-pale"
          >
            {showSummary ? "Hide summary" : "Series summary"}
          </button>
          <span className="ml-auto text-xs text-slate-400">{dataNote}</span>
        </div>

        {winner && (
          <p className="mb-4 bg-c9-blue px-4 py-2 font-display text-2xl font-bold uppercase text-desk-950">
            Series won by {winner === "blue" ? series.blueTeam : series.redTeam} {score.blue} - {score.red}
          </p>
        )}

        {showSummary ? (
          <section className="panel-clip bg-desk-900 p-4">
            <h2 className="font-display text-3xl font-bold uppercase">Series summary</h2>
            <p className="mt-1 text-slate-300">
              {series.blueTeam} vs {series.redTeam}, best of {series.bestOf}. Score {score.blue} - {score.red}.
            </p>
            <div className="mt-4 space-y-4">
              {series.games.map((g) => (
                <div key={g.gameNumber} className="border border-desk-700 bg-desk-850 p-3">
                  <p className="font-display text-xl font-semibold uppercase">
                    Game {g.gameNumber}
                    {g.winner ? ` - won by ${g.winner === "blue" ? series.blueTeam : series.redTeam}` : " - no winner marked"}
                  </p>
                  <div className="mt-2 grid gap-3 md:grid-cols-2">
                    {["blue", "red"].map((side) => (
                      <div key={side}>
                        <p className={`font-display uppercase ${side === "blue" ? "text-side-blue" : "text-side-red"}`}>
                          {side === "blue" ? series.blueTeam : series.redTeam}
                        </p>
                        <p className="text-sm text-slate-300">
                          Picks: {picksFor(g, side).map((a) => champMap[a.champId]?.name || a.champId).join(", ") || "none"}
                        </p>
                        <p className="text-sm text-slate-400">
                          Bans: {bansFor(g, side).map((a) => champMap[a.champId]?.name || a.champId).join(", ") || "none"}
                        </p>
                      </div>
                    ))}
                  </div>
                  {g.notes && <p className="mt-2 text-sm text-slate-300">Notes: {g.notes}</p>}
                </div>
              ))}
            </div>
            <p className="mt-4 text-sm text-slate-400">
              Fearless pool used so far: {unavailable.size} champions locked out of later games.
            </p>
          </section>
        ) : (
          <>
            <div className="panel-clip mb-4 flex flex-wrap items-center gap-3 bg-desk-900 px-4 py-3">
              {phase ? (
                <>
                  <span className={`font-display text-2xl font-bold uppercase ${phase.side === "blue" ? "text-side-blue" : "text-side-red"}`}>
                    {phase.side === "blue" ? series.blueTeam : series.redTeam}
                  </span>
                  <span className="font-display text-xl uppercase text-slate-200">
                    {phase.type === "ban" ? "Ban" : "Pick"} - {phase.label}
                  </span>
                  <span className="text-sm text-slate-400">
                    Action {game.actions.length + 1} of {PHASES.length}
                  </span>
                </>
              ) : (
                <span className="font-display text-2xl font-bold uppercase text-c9-light">
                  Draft complete
                </span>
              )}
              <div className="ml-auto flex items-center gap-2">
                <span
                  className={`font-display text-4xl font-bold tabular-nums ${
                    secondsLeft <= 5 && phase ? "timer-danger text-side-red" : "text-c9-pale"
                  }`}
                >
                  0:{String(secondsLeft).padStart(2, "0")}
                </span>
                <button
                  onClick={() => setTimerOn((t) => !t)}
                  className="panel-clip-sm bg-desk-800 px-2 py-1 font-display text-sm font-semibold uppercase"
                >
                  {timerOn ? "Pause" : "Resume"}
                </button>
                <button
                  onClick={() => setSecondsLeft(TURN_SECONDS)}
                  className="panel-clip-sm bg-desk-800 px-2 py-1 font-display text-sm font-semibold uppercase"
                >
                  Reset
                </button>
                <button
                  onClick={() => updateGame(undoAction(game))}
                  className="panel-clip-sm bg-desk-800 px-2 py-1 font-display text-sm font-semibold uppercase"
                >
                  Undo
                </button>
              </div>
            </div>

            {message && (
              <p className="mb-3 border border-side-red/60 bg-side-red/10 px-3 py-2 text-sm text-red-200">
                {message}
              </p>
            )}

            <div className="grid gap-4 lg:grid-cols-[300px_1fr_300px]">
              <TeamColumn
                side="blue"
                teamName={series.blueTeam}
                game={game}
                version={version}
                champMap={champMap}
                onRoleChange={handleRoleChange}
                isTurn={phase?.side === "blue"}
              />

              <section className="panel-clip bg-desk-900 p-3">
                <div className="mb-3 flex flex-wrap gap-2">
                  <input
                    aria-label="Search champions"
                    placeholder="Search champions"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="min-w-40 flex-1 border border-desk-700 bg-desk-950 px-2 py-1.5 text-sm outline-none placeholder:text-slate-500"
                  />
                  <select
                    aria-label="Filter by lane"
                    value={lane}
                    onChange={(e) => setLane(e.target.value)}
                    className="border border-desk-700 bg-desk-950 px-2 py-1.5 text-sm outline-none"
                  >
                    {LANE_FILTERS.map((l) => (
                      <option key={l}>{l}</option>
                    ))}
                  </select>
                  <select
                    aria-label="Filter by class"
                    value={tag}
                    onChange={(e) => setTag(e.target.value)}
                    className="border border-desk-700 bg-desk-950 px-2 py-1.5 text-sm outline-none"
                  >
                    {TAG_FILTERS.map((t) => (
                      <option key={t}>{t}</option>
                    ))}
                  </select>
                  <label className="flex items-center gap-1.5 text-sm text-slate-300">
                    <input
                      type="checkbox"
                      checked={hideUnavailable}
                      onChange={(e) => setHideUnavailable(e.target.checked)}
                    />
                    Hide unavailable
                  </label>
                </div>
                <p className="mb-2 text-xs text-slate-400">
                  {unavailable.size} champions locked by Fearless from earlier games. Click a champion
                  to {phase ? phase.type : "draft"} for the team on the clock.
                </p>
                <div className="grid max-h-[560px] grid-cols-4 gap-1.5 overflow-y-auto pr-1 sm:grid-cols-5 md:grid-cols-6 xl:grid-cols-7">
                  {visibleChampions.map((c) => {
                    const check = canSelect(game, c.id, unavailable);
                    const fearlessLocked = unavailable.has(c.id);
                    return (
                      <button
                        key={c.id}
                        onClick={() => handleSelect(c)}
                        title={check.ok ? c.name : `${c.name}: ${check.reason}`}
                        className={`panel-clip-sm flex flex-col items-center gap-1 border px-1 py-1.5 text-center ${
                          check.ok
                            ? "border-desk-700 bg-desk-850 hover:border-c9-blue"
                            : "cursor-not-allowed border-desk-800 bg-desk-950"
                        }`}
                      >
                        <ChampIcon version={version} champ={c} size={40} dim={!check.ok} />
                        <span className={`w-full truncate text-[11px] leading-tight ${check.ok ? "text-slate-200" : "text-slate-500"}`}>
                          {c.name}
                        </span>
                        {fearlessLocked && (
                          <span className="text-[9px] font-bold uppercase tracking-wide text-side-red">
                            Fearless
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </section>

              <TeamColumn
                side="red"
                teamName={series.redTeam}
                game={game}
                version={version}
                champMap={champMap}
                onRoleChange={handleRoleChange}
                isTurn={phase?.side === "red"}
              />
            </div>

            <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_360px]">
              <CompSummary game={game} champMap={champMap} />
              <section className="panel-clip-sm border border-desk-700 bg-desk-850 p-3">
                <p className="font-display text-base font-semibold uppercase">Game {game.gameNumber} result and notes</p>
                <div className="mt-2 flex gap-2">
                  <button
                    onClick={() => updateGame({ ...game, winner: "blue" })}
                    className={`panel-clip-sm flex-1 px-2 py-1.5 font-display text-sm font-semibold uppercase ${
                      game.winner === "blue" ? "bg-side-blue text-white" : "bg-desk-950 text-slate-300"
                    }`}
                  >
                    {series.blueTeam} won
                  </button>
                  <button
                    onClick={() => updateGame({ ...game, winner: "red" })}
                    className={`panel-clip-sm flex-1 px-2 py-1.5 font-display text-sm font-semibold uppercase ${
                      game.winner === "red" ? "bg-side-red text-white" : "bg-desk-950 text-slate-300"
                    }`}
                  >
                    {series.redTeam} won
                  </button>
                </div>
                <textarea
                  aria-label="Coach notes for this game"
                  value={game.notes}
                  onChange={(e) => updateGame({ ...game, notes: e.target.value })}
                  placeholder="Coach notes: lane matchups, win conditions, what to change next game..."
                  rows={4}
                  className="mt-2 w-full border border-desk-700 bg-desk-950 px-2 py-1.5 text-sm outline-none placeholder:text-slate-500"
                />
                <div className="mt-2 flex gap-2">
                  <button
                    onClick={exportJson}
                    className="panel-clip-sm bg-desk-950 px-3 py-1.5 font-display text-sm font-semibold uppercase text-c9-pale"
                  >
                    Export series JSON
                  </button>
                  <button
                    onClick={() => fileRef.current?.click()}
                    className="panel-clip-sm bg-desk-950 px-3 py-1.5 font-display text-sm font-semibold uppercase text-c9-pale"
                  >
                    Import JSON
                  </button>
                  <input
                    ref={fileRef}
                    type="file"
                    accept="application/json"
                    className="hidden"
                    onChange={(e) => e.target.files?.[0] && importJson(e.target.files[0])}
                  />
                </div>
                <p className="mt-2 text-xs text-slate-400">
                  The series saves automatically in this browser.
                </p>
              </section>
            </div>
          </>
        )}

        <footer className="mt-6 border-t border-desk-700 pt-3 text-xs text-slate-500">
          <p>
            Champion names and icons come from Riot Data Dragon, the official free CDN. FearlessDesk
            is a fan made coaching tool and is not affiliated with Riot Games or Cloud9. League of
            Legends is a trademark of Riot Games.
          </p>
        </footer>
      </main>
    </div>
  );
}
