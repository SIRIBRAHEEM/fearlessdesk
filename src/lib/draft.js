// Draft logic for FearlessDesk. Pure functions, no React, fully unit tested.

export const ROLES = ["Top", "Jungle", "Mid", "ADC", "Support"];

// Standard professional draft order: 20 actions.
// Ban phase 1: B R B R B R. Pick phase 1: B, R R, B B, R.
// Ban phase 2: R B R B. Pick phase 2: R, B B, R.
export const PHASES = [
  { side: "blue", type: "ban", label: "Ban phase 1" },
  { side: "red", type: "ban", label: "Ban phase 1" },
  { side: "blue", type: "ban", label: "Ban phase 1" },
  { side: "red", type: "ban", label: "Ban phase 1" },
  { side: "blue", type: "ban", label: "Ban phase 1" },
  { side: "red", type: "ban", label: "Ban phase 1" },
  { side: "blue", type: "pick", label: "Pick phase 1" },
  { side: "red", type: "pick", label: "Pick phase 1" },
  { side: "red", type: "pick", label: "Pick phase 1" },
  { side: "blue", type: "pick", label: "Pick phase 1" },
  { side: "blue", type: "pick", label: "Pick phase 1" },
  { side: "red", type: "pick", label: "Pick phase 1" },
  { side: "red", type: "ban", label: "Ban phase 2" },
  { side: "blue", type: "ban", label: "Ban phase 2" },
  { side: "red", type: "ban", label: "Ban phase 2" },
  { side: "blue", type: "ban", label: "Ban phase 2" },
  { side: "red", type: "pick", label: "Pick phase 2" },
  { side: "blue", type: "pick", label: "Pick phase 2" },
  { side: "blue", type: "pick", label: "Pick phase 2" },
  { side: "red", type: "pick", label: "Pick phase 2" },
];

export function createGame(gameNumber) {
  return {
    gameNumber,
    actions: [], // { side, type, champId, role }
    winner: null, // "blue" | "red" | null
    notes: "",
    complete: false,
  };
}

export function currentPhase(game) {
  if (game.complete) return null;
  return PHASES[game.actions.length] || null;
}

// Champions picked in any earlier game of the series are removed from the
// pool for later games. That is the Fearless rule.
export function fearlessUnavailable(games, gameIndex) {
  const used = new Set();
  for (let i = 0; i < gameIndex; i++) {
    for (const a of games[i].actions) {
      if (a.type === "pick") used.add(a.champId);
    }
  }
  return used;
}

export function usedInGame(game) {
  return new Set(game.actions.map((a) => a.champId));
}

export function canSelect(game, champId, unavailable) {
  if (game.complete) return { ok: false, reason: "Draft is complete" };
  if (unavailable && unavailable.has(champId)) {
    return { ok: false, reason: "Picked in an earlier game (Fearless)" };
  }
  if (usedInGame(game).has(champId)) {
    return { ok: false, reason: "Already picked or banned in this game" };
  }
  return { ok: true };
}

export function applyAction(game, champId, unavailable, defaultRole) {
  const check = canSelect(game, champId, unavailable);
  if (!check.ok) return { game, error: check.reason };
  const phase = currentPhase(game);
  if (!phase) return { game, error: "Draft is complete" };
  const action = {
    side: phase.side,
    type: phase.type,
    champId,
    role: phase.type === "pick" ? defaultRole || null : null,
  };
  const actions = [...game.actions, action];
  return {
    game: { ...game, actions, complete: actions.length >= PHASES.length },
    error: null,
  };
}

export function undoAction(game) {
  if (game.actions.length === 0) return game;
  return { ...game, actions: game.actions.slice(0, -1), complete: false };
}

export function picksFor(game, side) {
  return game.actions.filter((a) => a.type === "pick" && a.side === side);
}

export function bansFor(game, side) {
  return game.actions.filter((a) => a.type === "ban" && a.side === side);
}

export function roleCoverage(game, side) {
  const filled = new Set(picksFor(game, side).map((a) => a.role).filter(Boolean));
  return ROLES.map((role) => ({ role, filled: filled.has(role) }));
}

// champMap: id -> { damage: "AD" | "AP" | "Mixed" }
export function damageBalance(game, side, champMap) {
  const counts = { AD: 0, AP: 0, Mixed: 0, Unknown: 0 };
  for (const a of picksFor(game, side)) {
    const c = champMap[a.champId];
    counts[c ? c.damage : "Unknown"] += 1;
  }
  return counts;
}

export function winsNeeded(bestOf) {
  return Math.floor(bestOf / 2) + 1;
}

export function seriesScore(games) {
  let blue = 0;
  let red = 0;
  for (const g of games) {
    if (g.winner === "blue") blue += 1;
    if (g.winner === "red") red += 1;
  }
  return { blue, red };
}

export function seriesWinner(games, bestOf) {
  const need = winsNeeded(bestOf);
  const { blue, red } = seriesScore(games);
  if (blue >= need) return "blue";
  if (red >= need) return "red";
  return null;
}

export function createSeries({ blueTeam, redTeam, bestOf }) {
  return {
    blueTeam: blueTeam || "Blue Team",
    redTeam: redTeam || "Red Team",
    bestOf: bestOf === 5 ? 5 : 3,
    games: [createGame(1)],
    createdAt: new Date().toISOString(),
  };
}

export function nextGame(series) {
  if (seriesWinner(series.games, series.bestOf)) return series;
  if (series.games.length >= series.bestOf) return series;
  return { ...series, games: [...series.games, createGame(series.games.length + 1)] };
}

export function serializeSeries(series) {
  return JSON.stringify(series, null, 2);
}

export function parseSeries(json) {
  const data = JSON.parse(json);
  if (!data || !Array.isArray(data.games) || data.games.length === 0) {
    throw new Error("Not a FearlessDesk series file");
  }
  return data;
}
