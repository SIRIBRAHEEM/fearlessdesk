import { describe, expect, it } from "vitest";
import {
  PHASES,
  applyAction,
  bansFor,
  canSelect,
  createGame,
  createSeries,
  currentPhase,
  damageBalance,
  fearlessUnavailable,
  nextGame,
  parseSeries,
  picksFor,
  roleCoverage,
  serializeSeries,
  seriesWinner,
  undoAction,
  winsNeeded,
} from "../src/lib/draft.js";

const POOL = Array.from({ length: 40 }, (_, i) => `Champ${i}`);

function playFullDraft(game, unavailable = new Set()) {
  let g = game;
  let i = 0;
  while (!g.complete) {
    const { game: next, error } = applyAction(g, POOL[i], unavailable, "Top");
    expect(error).toBeNull();
    g = next;
    i += 1;
  }
  return g;
}

describe("draft phase order", () => {
  it("has exactly 20 actions", () => {
    expect(PHASES).toHaveLength(20);
  });

  it("starts with alternating bans, blue first", () => {
    expect(PHASES.slice(0, 6).map((p) => `${p.side}-${p.type}`)).toEqual([
      "blue-ban",
      "red-ban",
      "blue-ban",
      "red-ban",
      "blue-ban",
      "red-ban",
    ]);
  });

  it("pick phase 1 runs B, R R, B B, R", () => {
    expect(PHASES.slice(6, 12).map((p) => p.side)).toEqual([
      "blue",
      "red",
      "red",
      "blue",
      "blue",
      "red",
    ]);
    expect(PHASES.slice(6, 12).every((p) => p.type === "pick")).toBe(true);
  });

  it("ban phase 2 runs R, B, R, B", () => {
    expect(PHASES.slice(12, 16).map((p) => `${p.side}-${p.type}`)).toEqual([
      "red-ban",
      "blue-ban",
      "red-ban",
      "blue-ban",
    ]);
  });

  it("pick phase 2 runs R, B B, R and ends the draft", () => {
    expect(PHASES.slice(16).map((p) => p.side)).toEqual(["red", "blue", "blue", "red"]);
    expect(PHASES.slice(16).every((p) => p.type === "pick")).toBe(true);
  });

  it("gives each side 5 picks and 5 bans", () => {
    const g = playFullDraft(createGame(1));
    expect(picksFor(g, "blue")).toHaveLength(5);
    expect(picksFor(g, "red")).toHaveLength(5);
    expect(bansFor(g, "blue")).toHaveLength(5);
    expect(bansFor(g, "red")).toHaveLength(5);
    expect(currentPhase(g)).toBeNull();
  });
});

describe("fearless enforcement", () => {
  it("locks champions picked in earlier games", () => {
    const g1 = playFullDraft(createGame(1));
    const locked = fearlessUnavailable([g1, createGame(2)], 1);
    const pickedIds = g1.actions.filter((a) => a.type === "pick").map((a) => a.champId);
    for (const id of pickedIds) expect(locked.has(id)).toBe(true);
    expect(locked.size).toBe(10);
  });

  it("does not lock champions that were only banned", () => {
    const g1 = playFullDraft(createGame(1));
    const locked = fearlessUnavailable([g1, createGame(2)], 1);
    const bannedIds = g1.actions.filter((a) => a.type === "ban").map((a) => a.champId);
    for (const id of bannedIds) expect(locked.has(id)).toBe(false);
  });

  it("blocks selecting a fearless locked champion in game 2", () => {
    const g1 = playFullDraft(createGame(1));
    const locked = fearlessUnavailable([g1, createGame(2)], 1);
    const somePick = g1.actions.find((a) => a.type === "pick").champId;
    const check = canSelect(createGame(2), somePick, locked);
    expect(check.ok).toBe(false);
    expect(check.reason).toContain("Fearless");
  });

  it("accumulates locks across the whole series", () => {
    const g1 = playFullDraft(createGame(1));
    const lockedAfter1 = fearlessUnavailable([g1, createGame(2)], 1);
    let g2 = createGame(2);
    let i = 20;
    while (!g2.complete) {
      const { game: next, error } = applyAction(g2, POOL[i], lockedAfter1, "Mid");
      expect(error).toBeNull();
      g2 = next;
      i += 1;
    }
    const lockedAfter2 = fearlessUnavailable([g1, g2, createGame(3)], 2);
    expect(lockedAfter2.size).toBe(20);
  });

  it("blocks picking or banning the same champion twice in one game", () => {
    let g = createGame(1);
    const first = applyAction(g, "Champ0", new Set());
    g = first.game;
    const again = applyAction(g, "Champ0", new Set());
    expect(again.error).toContain("Already");
  });
});

describe("series flow", () => {
  it("needs 2 wins in a Bo3 and 3 in a Bo5", () => {
    expect(winsNeeded(3)).toBe(2);
    expect(winsNeeded(5)).toBe(3);
  });

  it("detects the series winner", () => {
    const games = [
      { ...createGame(1), winner: "blue" },
      { ...createGame(2), winner: "red" },
      { ...createGame(3), winner: "blue" },
    ];
    expect(seriesWinner(games, 3)).toBe("blue");
    expect(seriesWinner(games, 5)).toBeNull();
  });

  it("does not add games after the series is decided", () => {
    let s = createSeries({ blueTeam: "A", redTeam: "B", bestOf: 3 });
    s = { ...s, games: [{ ...s.games[0], winner: "blue" }] };
    s = nextGame(s);
    s = { ...s, games: s.games.map((g, i) => (i === 1 ? { ...g, winner: "blue" } : g)) };
    const after = nextGame(s);
    expect(after.games).toHaveLength(2);
  });

  it("undo removes the last action and reopens the draft", () => {
    const g = playFullDraft(createGame(1));
    const undone = undoAction(g);
    expect(undone.actions).toHaveLength(19);
    expect(undone.complete).toBe(false);
  });

  it("round trips through JSON export and import", () => {
    const s = createSeries({ blueTeam: "Cloud9", redTeam: "Rivals", bestOf: 5 });
    const parsed = parseSeries(serializeSeries(s));
    expect(parsed.blueTeam).toBe("Cloud9");
    expect(parsed.bestOf).toBe(5);
    expect(parsed.games).toHaveLength(1);
  });

  it("rejects files that are not series", () => {
    expect(() => parseSeries('{"hello":1}')).toThrow();
  });
});

describe("composition summary", () => {
  it("reports filled and missing roles", () => {
    let g = createGame(1);
    // skip bans quickly by playing with pool, then check blue picks roles
    const roles = ["Top", "Jungle", "Mid", "ADC", "Support"];
    const perSide = { blue: 0, red: 0 };
    let i = 0;
    while (!g.complete) {
      const phase = currentPhase(g);
      const role = phase.type === "pick" ? roles[perSide[phase.side]++] : null;
      const { game: next } = applyAction(g, POOL[i], new Set(), role);
      g = next;
      i += 1;
    }
    const coverage = roleCoverage(g, "blue");
    expect(coverage.every((c) => c.filled)).toBe(true);
  });

  it("counts damage types from the champion map", () => {
    const g = playFullDraft(createGame(1));
    const champMap = {};
    for (const a of picksFor(g, "blue")) champMap[a.champId] = { damage: "AP" };
    const balance = damageBalance(g, "blue", champMap);
    expect(balance.AP).toBe(5);
    expect(balance.AD).toBe(0);
  });
});
