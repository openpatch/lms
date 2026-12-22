import { useId } from "react";
import { seededRandom, type SchaetzenQuestion } from "../../../../shared/games/prozent";

const INK = "#1d2433";
const FILL = "var(--game-solid)";
const PALE = "var(--game-100)";

/**
 * The picture a share is estimated from, drawn the way the Schätzspiel of the
 * Reihe draws it: a glass, a battery, a pie, the Hunderterquadrat with a
 * patch (together or scattered), a rectangle in a square, dots — or the
 * Prozentstreifen itself. Scattered pictures are fixed by the question's seed,
 * so the review draws the same one.
 */
export default function Schaetzbild({
  question,
  label,
}: {
  question: SchaetzenQuestion;
  /** What a screen reader hears; never the share itself. */
  label: string;
}) {
  const clip = useId().replace(/:/g, "");
  return (
    <svg
      viewBox="0 0 600 400"
      role="img"
      aria-label={label}
      className="h-auto w-full max-w-lg"
      xmlns="http://www.w3.org/2000/svg"
    >
      {draw(question, clip)}
    </svg>
  );
}

function draw(question: SchaetzenQuestion, clip: string) {
  const p = question.percent;
  switch (question.form) {
    case "glas":
      return <Glas p={p} clip={clip} />;
    case "akku":
      return <Akku p={p} />;
    case "torte":
      return <Torte p={p} />;
    case "quadrat":
      return <Quadrat n={Math.round(p)} seed={question.seed} scattered={false} />;
    case "verstreut":
      return <Quadrat n={Math.round(p)} seed={question.seed} scattered />;
    case "rechteck":
      return <Rechteck width={question.width ?? 50} height={question.height ?? 50} />;
    case "punkte":
      return (
        <Punkte total={question.total ?? 20} marked={question.marked ?? 0} seed={question.seed} />
      );
    default:
      return <StreifenBild p={p} />;
  }
}

function StreifenBild({ p }: { p: number }) {
  return (
    <>
      <rect x={40} y={160} width={(520 * p) / 100} height={80} fill={FILL} />
      <rect x={40} y={160} width={520} height={80} fill="none" stroke={INK} strokeWidth={4} />
    </>
  );
}

/** A glass with straight walls: the filling height is the filled share. */
function Glas({ p, clip }: { p: number; clip: string }) {
  const top = 40;
  const bottom = 360;
  const y = bottom - ((bottom - top) * p) / 100;
  const form = "M 210 40 L 210 340 Q 210 360 230 360 L 370 360 Q 390 360 390 340 L 390 40";
  return (
    <>
      <defs>
        <clipPath id={clip}>
          <path d={form} />
        </clipPath>
      </defs>
      <rect x={150} y={y} width={300} height={bottom - y} fill={FILL} clipPath={`url(#${clip})`} />
      <path d={form} fill="none" stroke={INK} strokeWidth={6} strokeLinejoin="round" />
    </>
  );
}

function Akku({ p }: { p: number }) {
  return (
    <>
      <rect
        x={60}
        y={125}
        width={460}
        height={150}
        rx={22}
        fill="none"
        stroke={INK}
        strokeWidth={8}
      />
      <rect x={524} y={170} width={22} height={60} rx={6} fill={INK} />
      <rect x={70} y={135} width={(440 * p) / 100} height={130} rx={14} fill={FILL} />
    </>
  );
}

/** A pie, the coloured slice starting at twelve o'clock. */
function Torte({ p }: { p: number }) {
  const r = 170;
  const cx = 300;
  const cy = 200;
  const a = (2 * Math.PI * p) / 100;
  const x = cx + r * Math.sin(a);
  const y = cy - r * Math.cos(a);
  return (
    <>
      <circle cx={cx} cy={cy} r={r} fill={PALE} />
      <path
        d={`M ${cx} ${cy} L ${cx} ${cy - r} A ${r} ${r} 0 ${p > 50 ? 1 : 0} 1 ${x} ${y} Z`}
        fill={FILL}
      />
      <circle cx={cx} cy={cy} r={r} fill="none" stroke={INK} strokeWidth={4} />
    </>
  );
}

/** n of the hundred cells: a patch grown around a point, or scattered at random. */
function Quadrat({ n, seed, scattered }: { n: number; seed: number; scattered: boolean }) {
  const random = seededRandom(seed);
  const ci = 2.5 + random() * 5;
  const cj = 2.5 + random() * 5;
  const cells: { i: number; j: number; d: number }[] = [];
  for (let i = 0; i < 10; i++) {
    for (let j = 0; j < 10; j++) {
      const d = scattered ? random() : Math.hypot(i - ci, (j - cj) * 1.2) + random() * 2.4;
      cells.push({ i, j, d });
    }
  }
  cells.sort((a, b) => a.d - b.d);
  const size = 34;
  const x0 = 130;
  const y0 = 30;
  return (
    <>
      {cells.slice(0, n).map(({ i, j }) => (
        <rect
          key={`${i}-${j}`}
          x={x0 + j * size}
          y={y0 + i * size}
          width={size + 0.6}
          height={size + 0.6}
          fill={FILL}
        />
      ))}
      <rect
        x={x0}
        y={y0}
        width={10 * size}
        height={10 * size}
        fill="none"
        stroke={INK}
        strokeWidth={4}
      />
    </>
  );
}

/** A rectangle filled into the bottom-left corner of a square. */
function Rechteck({ width, height }: { width: number; height: number }) {
  const side = 340;
  const x0 = 130;
  const y0 = 30;
  const w = (side * width) / 100;
  const h = (side * height) / 100;
  return (
    <>
      <rect x={x0} y={y0} width={side} height={side} fill={PALE} />
      <rect x={x0} y={y0 + side - h} width={w} height={h} fill={FILL} />
      <rect x={x0} y={y0} width={side} height={side} fill="none" stroke={INK} strokeWidth={4} />
    </>
  );
}

/** Dots on a jittered grid, the coloured ones mixed in at random. */
function Punkte({ total, marked, seed }: { total: number; marked: number; seed: number }) {
  const random = seededRandom(seed);
  const columns = Math.ceil(Math.sqrt(total * 1.6));
  const rows = Math.ceil(total / columns);
  const w = 560 / columns;
  const h = 360 / rows;
  const r = Math.min(w, h) * 0.3;
  const places: [number, number][] = [];
  for (let z = 0; z < rows; z++) for (let s = 0; s < columns; s++) places.push([s, z]);
  for (let i = places.length - 1; i > 0; i--) {
    const k = Math.floor(random() * (i + 1));
    [places[i], places[k]] = [places[k], places[i]];
  }
  return (
    <>
      {places.slice(0, total).map(([s, z], index) => {
        const x = 20 + (s + 0.5) * w + (random() - 0.5) * (w - 2.4 * r);
        const y = 20 + (z + 0.5) * h + (random() - 0.5) * (h - 2.4 * r);
        return (
          <circle
            key={index}
            cx={x.toFixed(1)}
            cy={y.toFixed(1)}
            r={r.toFixed(1)}
            fill={index < marked ? FILL : PALE}
            stroke={index < marked ? "none" : "var(--game-300)"}
            strokeWidth={2}
          />
        );
      })}
    </>
  );
}
