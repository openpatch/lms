import {
  commands,
  golfScore,
  golfSpec,
  green,
  holes,
  jumps,
  limit,
  parse,
  repeated,
  solved,
  squares,
  step,
  trace,
  type GolfRound,
  type Kind,
} from "../../shared/games/golf";
import { createStageGame, type StageHandler } from "../framework";

function pick<T>(items: T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

/**
 * The states whose shortest program has exactly `depth` commands. For each,
 * one such program, and `runs`: the fewest blocks of one command repeated —
 * `QL QL QL QL FIRST` is two — that any of its shortest programs gets by with.
 * Few runs mean a goal that needs no thought; that counts all shortest
 * programs, not only the one found.
 */
export function frontier(
  kind: Exclude<Kind, "knight">,
  start: string,
  depth: number,
) {
  interface Node {
    path: string;
    /** Fewest runs to get here, by the last command. */
    runs: Map<string, number>;
  }
  const seen = new Set([start]);
  let layer = new Map<string, Node>([
    [start, { path: "", runs: new Map([["", 0]]) }],
  ]);
  for (let i = 0; i < depth; i++) {
    const next = new Map<string, Node>();
    for (const [state, node] of layer) {
      for (const op of commands[kind]) {
        const dest = step(kind, state, op);
        if (dest === undefined || seen.has(dest)) continue;
        let runs = Infinity;
        for (const [last, n] of node.runs)
          runs = Math.min(runs, n + (last === op ? 0 : 1));
        const found = next.get(dest);
        if (found)
          found.runs.set(op, Math.min(found.runs.get(op) ?? runs, runs));
        else
          next.set(dest, {
            path: node.path ? node.path + " " + op : op,
            runs: new Map([[op, runs]]),
          });
      }
    }
    for (const state of next.keys()) seen.add(state);
    layer = next;
  }
  return [...layer].map(([state, node]) => ({
    state,
    path: node.path,
    runs: Math.min(...node.runs.values()),
  }));
}

/**
 * A green whose hole takes exactly `par` shots. Random walls and bunkers,
 * then every free square is tried as the hole: breadth-first search from the
 * ball says how many shots each one needs.
 */
function putt(par: number): GolfRound {
  for (let attempt = 0; ; attempt++) {
    const cells = Array.from({ length: green * green }, (): string => {
      const r = Math.random();
      return r < 0.13 ? "#" : r < (par >= 4 ? 0.19 : 0.15) ? "s" : ".";
    });
    const free = cells.flatMap((c, i) => (c === "." ? [i] : []));
    if (free.length < 10) continue;
    const ball = pick(free);
    cells[ball] = "O";
    const holesToTry = free
      .filter((i) => i !== ball)
      .sort(() => Math.random() - 0.5);
    for (const hole of holesToTry) {
      const map = [...cells];
      map[hole] = "H";
      const start = map.join("");
      const found = frontier("putt", start, par).find(
        ({ state }) => !state.includes("H"),
      );
      // Only the last layer, so nothing shorter reached the hole.
      if (found)
        return {
          kind: "putt",
          par,
          best: {},
          start,
          goal: "",
          solution: found.path,
        };
    }
    if (attempt > 5000) throw new Error("no green for par " + par);
  }
}

export function generate(kind: Kind, par: number): GolfRound {
  const base = { kind, par, best: {} };
  if (kind === "putt") return putt(par);
  if (kind === "knight") {
    // Place stars along a path with no repeated squares. Visiting every
    // square requires at least one jump per star, even in a different order.
    function walk(path: string[]): string[] | undefined {
      if (path.length === par + 1) return path;
      const options = jumps(path[path.length - 1]).filter(
        (x) => !path.includes(x),
      );
      while (options.length) {
        const square = pick(options);
        options.splice(options.indexOf(square), 1);
        const result = walk([...path, square]);
        if (result) return result;
      }
    }
    const [from, ...route] = walk([pick(squares)])!;
    return {
      ...base,
      start: [from, ...[...route].sort()].join(" "),
      goal: "",
      solution: route.join(" "),
    };
  }
  const pool = [..."ABCDEFG"];
  let start = "";
  while (pool.length) {
    const char = pick(pool);
    pool.splice(pool.indexOf(char), 1);
    start += char;
  }
  if (kind === "number") start = String(1 + Math.floor(Math.random() * 15));
  if (kind === "bits")
    start = (1 + Math.floor(Math.random() * 254)).toString(2).padStart(8, "0");
  // Every parcel takes a stroke into the list, so a short hole gets fewer
  // of them: one stroke at least is left for thinking.
  if (kind === "cargo")
    start = start.slice(0, par <= 4 ? par - 1 : par <= 5 ? 4 : 5) + "///";
  const layer = frontier(kind, start, par);
  // Cargo ends with every parcel in the list, and on the final hole with
  // something put in before the cursor; a cursor still at the start of the
  // list only means a FIRST at the end.
  const shaped = layer.filter(({ state, path }) => {
    if (kind !== "cargo") return true;
    const [q, s, l] = state.split("/");
    return !q && !s && !!l && (par < 7 || path.includes("FIRST"));
  });
  // A goal some shortest program reaches by repeating one command, or on a
  // longer hole by two blocks of them, takes no thought: `+1 +1 +1`,
  // `QL QL QL QL FIRST`.
  const thinking = shaped.filter(({ runs }) => runs >= (par <= 3 ? 2 : 3));
  const { state: goal, path: solution } = pick(
    thinking.length ? thinking : shaped.length ? shaped : layer,
  );
  return { ...base, start, goal, solution };
}

export function handler(id: string, kind: Kind): StageHandler {
  return {
    id,
    createQuestions: () => [],
    forPlayer: (q) => q,
    evaluate: () => ({ correct: false, points: 0 }),
    createExtra: ({ settings }) => ({
      ...generate(kind, Number(settings.par)),
      hidden: settings.showPar === false,
    }),
    extraForPlayer(extra, id, over) {
      const g = extra as unknown as GolfRound;
      const program = g.best[id];
      return {
        ...g,
        solution: over ? g.solution : undefined,
        // Hidden par stays on the server until the end: the length of the
        // shortest program is exactly what the player has to find out.
        par: g.hidden && !over ? undefined : g.par,
        best: program ? { [id]: program } : {},
        unique:
          !!program &&
          Object.values(g.best).filter((x) => x === program).length === 1,
      };
    },
    onAction(data, payload, id) {
      if (
        payload.action !== "golf" ||
        typeof payload.code !== "string" ||
        payload.code.length > 300
      )
        return false;
      const g = data.extra as unknown as GolfRound;
      const ops = parse(payload.code);
      if (
        ops.length > limit ||
        ops.length > (g.best[id]?.split(" ").length ?? limit)
      )
        return false;
      const states = trace(g, ops);
      const end = states[ops.length];
      if (
        end === undefined ||
        !solved(g, end) ||
        repeated(states) ||
        g.best[id] === ops.join(" ")
      )
        return false;
      g.best[id] = ops.join(" ");
      g.record = Math.min(g.record ?? limit, ops.length);
      return true;
    },
    scorePlayer: golfScore,
  };
}
export default createStageGame(
  golfSpec,
  holes.map(([id, kind]) => handler(id, kind)),
);
