// Line-art backdrop drawings that fill a whole section. Six different
// original scenes (`variant` 0-5) so neighbouring sections do not repeat:
// 0 towers with spires, 1 houses and low-rise, 2 stepped towers,
// 3 glass towers, 4 buildings under construction with cranes, 5 an arch
// bridge with the city behind it. The parent must be `relative overflow-hidden`.
const W = 1260;
const H = 520;
const BASE = 508;

// Small seeded random so every scene is the same on every render.
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Lay buildings left to right, each with a random width/height inside the range.
function row(seed, minW, maxW, minH, maxH, gap = 8) {
  const r = rng(seed);
  const out = [];
  let x = -10;
  while (x < W) {
    const w = Math.round(minW + r() * (maxW - minW));
    const h = Math.round(minH + r() * (maxH - minH));
    out.push({ x, w, h, k: r() });
    x += w + Math.round(r() * gap);
  }
  return out;
}

const floors = (x, w, h, step, op = 0.4) =>
  Array.from({ length: Math.floor(h / step) }).map((_, i) => <path key={i} d={`M${x} ${BASE - 12 - i * step} H${x + w}`} opacity={op} />);

const cols = (x, w, h, n, op = 0.22) =>
  Array.from({ length: n - 1 }).map((_, i) => <path key={i} d={`M${x + ((i + 1) * w) / n} ${BASE} V${BASE - h}`} opacity={op} />);

function Towers() {
  return row(11, 55, 100, 140, 430).map((b, i) => (
    <g key={i}>
      <path d={`M${b.x} ${BASE} V${BASE - b.h} H${b.x + b.w} V${BASE}`} />
      {b.k > 0.55 && <path d={`M${b.x + 8} ${BASE - b.h} L${b.x + b.w / 2} ${BASE - b.h - 40} L${b.x + b.w - 8} ${BASE - b.h}`} />}
      {floors(b.x, b.w, b.h, 22)}
      {cols(b.x, b.w, b.h, 3)}
    </g>
  ));
}

function Houses() {
  const low = row(23, 70, 120, 70, 150, 14).map((b, i) => (
    <g key={i}>
      <path d={`M${b.x} ${BASE} V${BASE - b.h} H${b.x + b.w} V${BASE}`} />
      <path d={`M${b.x - 6} ${BASE - b.h} L${b.x + b.w / 2} ${BASE - b.h - 42} L${b.x + b.w + 6} ${BASE - b.h}`} />
      {Array.from({ length: Math.max(1, Math.floor(b.w / 34)) }).map((_, c) =>
        Array.from({ length: Math.max(1, Math.floor((b.h - 30) / 44)) }).map((__, r2) => (
          <rect key={`${c}-${r2}`} x={b.x + 12 + c * 34} y={BASE - 40 - r2 * 44} width="16" height="22" opacity=".5" />
        ))
      )}
      <path d={`M${b.x + b.w / 2 - 9} ${BASE} V${BASE - 30} H${b.x + b.w / 2 + 9} V${BASE}`} opacity=".6" />
    </g>
  ));
  const mid = row(31, 90, 130, 220, 330, 60).filter((_, i) => i % 3 === 1).map((b, i) => (
    <g key={`m${i}`} opacity=".7">
      <path d={`M${b.x} ${BASE} V${BASE - b.h} H${b.x + b.w} V${BASE}`} />
      {floors(b.x, b.w, b.h, 26)}
    </g>
  ));
  return <>{mid}{low}</>;
}

function Stepped() {
  return row(47, 90, 150, 200, 440, 12).map((b, i) => {
    const t1 = b.h * 0.6;
    const t2 = b.h * 0.85;
    const i1 = b.w * 0.12;
    const i2 = b.w * 0.26;
    return (
      <g key={i}>
        <path d={`M${b.x} ${BASE} V${BASE - t1} H${b.x + i1} V${BASE - t2} H${b.x + i2} V${BASE - b.h} H${b.x + b.w - i2} V${BASE - t2} H${b.x + b.w - i1} V${BASE - t1} H${b.x + b.w} V${BASE}`} />
        <path d={`M${b.x + b.w / 2} ${BASE - b.h} V${BASE - b.h - 36}`} />
        {floors(b.x, b.w, t1, 24)}
        {cols(b.x, b.w, t1, 4)}
      </g>
    );
  });
}

function Glass() {
  return row(59, 60, 110, 180, 460, 4).map((b, i) => (
    <g key={i}>
      <path d={`M${b.x} ${BASE} V${BASE - b.h} H${b.x + b.w} V${BASE}`} />
      {floors(b.x, b.w, b.h, 12, 0.28)}
      {cols(b.x, b.w, b.h, Math.max(3, Math.round(b.w / 14)), 0.28)}
    </g>
  ));
}

function Crane({ x, h = 360, flip = false }) {
  const s = flip ? -1 : 1;
  const top = BASE - h;
  return (
    <g>
      <path d={`M${x} ${BASE} V${top} M${x + 14} ${BASE} V${top}`} />
      {Array.from({ length: Math.floor(h / 28) }).map((_, i) => (
        <path key={i} d={`M${x} ${BASE - i * 28} L${x + 14} ${BASE - (i + 1) * 28} M${x + 14} ${BASE - i * 28} L${x} ${BASE - (i + 1) * 28}`} opacity=".55" />
      ))}
      <path d={`M${x - 20 * s} ${top} H${x + 190 * s} V${top + 8} H${x - 20 * s} Z`} />
      <path d={`M${x + 7} ${top - 40} L${x - 20 * s} ${top} M${x + 7} ${top - 40} L${x + 190 * s} ${top}`} />
      <path d={`M${x + 150 * s} ${top + 8} V${top + 90}`} opacity=".7" />
      <rect x={x + 142 * s - (flip ? 16 : 0)} y={top + 90} width="16" height="12" />
    </g>
  );
}

function Construction() {
  const done = row(71, 70, 120, 120, 260, 24).filter((_, i) => i % 2 === 0).map((b, i) => (
    <g key={i}>
      <path d={`M${b.x} ${BASE} V${BASE - b.h} H${b.x + b.w} V${BASE}`} />
      {floors(b.x, b.w, b.h, 22)}
    </g>
  ));
  // Frames still being built: columns and slabs only, no walls.
  const frames = [120, 520, 900].map((x, i) => {
    const w = 130;
    const h = 200 + i * 50;
    return (
      <g key={`f${i}`} opacity=".85">
        {Array.from({ length: 4 }).map((_, c) => <path key={c} d={`M${x + (c * w) / 3} ${BASE} V${BASE - h}`} />)}
        {Array.from({ length: Math.floor(h / 40) + 1 }).map((_, s) => <path key={s} d={`M${x} ${BASE - s * 40} H${x + w}`} />)}
      </g>
    );
  });
  return (
    <>
      {done}
      {frames}
      <Crane x={300} h={400} />
      <Crane x={760} h={340} flip />
      <Crane x={1100} h={380} />
    </>
  );
}

function Bridge() {
  const back = row(83, 50, 90, 90, 260, 10).map((b, i) => (
    <g key={i} opacity=".55">
      <path d={`M${b.x} ${BASE - 60} V${BASE - b.h} H${b.x + b.w} V${BASE - 60}`} />
      {floors(b.x, b.w, b.h - 60, 24, 0.35).map((p) => p)}
    </g>
  ));
  const deckY = BASE - 60;
  const arches = [0, 1, 2].map((i) => {
    const cx = 210 + i * 420;
    return <path key={i} d={`M${cx - 190} ${deckY} Q${cx} ${deckY - 230} ${cx + 190} ${deckY}`} />;
  });
  const hangers = [0, 1, 2].flatMap((i) => {
    const cx = 210 + i * 420;
    return Array.from({ length: 11 }).map((_, k) => {
      const x = cx - 150 + k * 30;
      const t = (x - (cx - 190)) / 380;
      const y = deckY - 4 * 230 * 0.5 * t * (1 - t) * 1.0;
      return <path key={`${i}-${k}`} d={`M${x} ${deckY} V${y}`} opacity=".45" />;
    });
  });
  return (
    <>
      {back}
      <path d={`M0 ${deckY} H${W}`} />
      <path d={`M0 ${deckY + 12} H${W}`} />
      {arches}
      {hangers}
      {[0, 420, 840, 1260].map((x) => <path key={x} d={`M${x} ${deckY + 12} V${BASE}`} opacity=".6" />)}
    </>
  );
}

const scenes = [Towers, Houses, Stepped, Glass, Construction, Bridge];

export default function Skyline({ className = "", variant = 0, height }) {
  const Scene = scenes[variant % scenes.length];
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="xMidYMax slice"
      className={`pointer-events-none absolute inset-0 h-full w-full ${className}`}
      style={height ? { height } : undefined}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.2"
      aria-hidden="true"
    >
      <Scene />
      <path d={`M0 ${BASE} H${W}`} />
    </svg>
  );
}
