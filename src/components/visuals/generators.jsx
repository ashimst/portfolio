// Code-drawn figures, one family per research subject. Every figure is static,
// deterministic per project slug, and coloured only through theme channels
// (--particle for ink, --ridge for the single alpenglow accent), so it follows
// light and dark without a redraw. Drawn on an 800x500 plate, cropped to fit.

export const W = 800;
export const H = 500;

export const ink = (a) => `rgb(var(--particle) / ${a})`;
export const glow = (a) => `rgb(var(--ridge) / ${a})`;

export function seedFrom(str = '') {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function rng(seed) {
  let a = seed || 1;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const f = (n) => Math.round(n * 10) / 10;
const gauss = (r) => (r() + r() + r() + r() - 2) / 2; // approx N(0, ~0.58)

// Many dots in one path: a zero-length segment with a round cap is a dot.
const dots = (pts) => pts.map(([x, y]) => `M${f(x)} ${f(y)}h0.01`).join('');
const line = (pts) => pts.map(([x, y], i) => `${i ? 'L' : 'M'}${f(x)} ${f(y)}`).join('');

function smooth(pts) {
  // Catmull-Rom through the points, as cubic Beziers.
  let d = `M${f(pts[0][0])} ${f(pts[0][1])}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] || p2;
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += `C${f(c1[0])} ${f(c1[1])} ${f(c2[0])} ${f(c2[1])} ${f(p2[0])} ${f(p2[1])}`;
  }
  return d;
}

function nearest(nodes, i, k) {
  return nodes
    .map((n, j) => [j, (n[0] - nodes[i][0]) ** 2 + (n[1] - nodes[i][1]) ** 2])
    .filter(([j]) => j !== i)
    .sort((a, b) => a[1] - b[1])
    .slice(0, k)
    .map(([j]) => j);
}

function knnEdges(nodes, r, kMin = 2, kMax = 3) {
  const seen = new Set();
  const edges = [];
  nodes.forEach((_, i) => {
    const k = kMin + Math.floor(r() * (kMax - kMin + 1));
    for (const j of nearest(nodes, i, k)) {
      const key = i < j ? `${i}-${j}` : `${j}-${i}`;
      if (!seen.has(key)) {
        seen.add(key);
        edges.push([i, j]);
      }
    }
  });
  return edges;
}

/* ---------- Graph: message passing around one node (GNN, knowledge graphs) ---------- */

export function Network({ r, sparse = false }) {
  const cols = sparse ? 7 : 9;
  const rows = sparse ? 4 : 5;
  const nodes = [];
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      if (r() < (sparse ? 0.28 : 0.18)) continue;
      nodes.push([
        70 + (i / (cols - 1)) * 660 + (r() - 0.5) * 62,
        70 + (j / (rows - 1)) * 360 + (r() - 0.5) * 58,
      ]);
    }
  }
  const edges = knnEdges(nodes, r);
  const adj = nodes.map(() => new Set());
  edges.forEach(([a, b]) => {
    adj[a].add(b);
    adj[b].add(a);
  });
  // Hub: the node nearest a seeded point in the middle band.
  const target = [260 + r() * 280, 170 + r() * 160];
  let hub = 0;
  nodes.forEach((n, i) => {
    const d = (n[0] - target[0]) ** 2 + (n[1] - target[1]) ** 2;
    const best = (nodes[hub][0] - target[0]) ** 2 + (nodes[hub][1] - target[1]) ** 2;
    if (d < best) hub = i;
  });
  const hop1 = [...adj[hub]];
  const hop2 = new Set();
  hop1.forEach((h) => adj[h].forEach((x) => x !== hub && !adj[hub].has(x) && hop2.add(x)));

  const base = edges.filter(([a, b]) => a !== hub && b !== hub && !(hop1.includes(a) && hop2.has(b)) && !(hop1.includes(b) && hop2.has(a)));
  const ring2 = edges.filter(([a, b]) => (hop1.includes(a) && hop2.has(b)) || (hop1.includes(b) && hop2.has(a)));
  const ring1 = edges.filter(([a, b]) => a === hub || b === hub);
  const seg = (list) => list.map(([a, b]) => `M${f(nodes[a][0])} ${f(nodes[a][1])}L${f(nodes[b][0])} ${f(nodes[b][1])}`).join('');
  const quiet = nodes.filter((_, i) => i !== hub && !adj[hub].has(i) && !hop2.has(i));
  const [hx, hy] = nodes[hub];

  return (
    <g fill="none" strokeLinecap="round">
      <path d={seg(base)} style={{ stroke: ink(0.16) }} strokeWidth="1" />
      <path d={seg(ring2)} style={{ stroke: glow(0.35) }} strokeWidth="1.1" />
      <path d={seg(ring1)} style={{ stroke: glow(0.85) }} strokeWidth="1.6" />
      <path d={dots(quiet)} style={{ stroke: ink(0.55) }} strokeWidth="5" />
      <path d={dots([...hop2].map((i) => nodes[i]))} style={{ stroke: glow(0.55) }} strokeWidth="6" />
      {hop1.map((i) => (
        <circle key={i} cx={f(nodes[i][0])} cy={f(nodes[i][1])} r="6" style={{ fill: 'var(--color-surface-alt)', stroke: glow(0.95) }} strokeWidth="1.6" />
      ))}
      <circle cx={f(hx)} cy={f(hy)} r="44" style={{ stroke: glow(0.14) }} strokeDasharray="2 5" />
      <circle cx={f(hx)} cy={f(hy)} r="22" style={{ stroke: glow(0.35) }} />
      <circle cx={f(hx)} cy={f(hy)} r="8" style={{ fill: glow(1) }} />
    </g>
  );
}

/* ---------- Script: a few-shot sheet of headline-bar glyphs (OCR, ancient scripts) ---------- */

function glyph(r, x0, y0, s) {
  const top = y0 + s * 0.26;
  const L = x0 + s * 0.14;
  const R = x0 + s * 0.86;
  let d = `M${f(L)} ${f(top)}H${f(R)}`; // the headline (shirorekha)
  const stemX = R - s * (0.12 + r() * 0.12);
  if (r() < 0.75) d += `M${f(stemX)} ${f(top)}V${f(y0 + s * 0.86)}`;
  const sx = L + s * (0.08 + r() * 0.2);
  const midY = y0 + s * (0.5 + r() * 0.12);
  d += `M${f(sx)} ${f(top)}C${f(sx - s * 0.16)} ${f(top + s * 0.18)} ${f(sx + s * (0.3 + r() * 0.2))} ${f(midY - s * 0.12)} ${f(sx + s * 0.08)} ${f(midY)}`;
  d += `C${f(sx - s * 0.18)} ${f(midY + s * 0.12)} ${f(sx + s * (0.1 + r() * 0.3))} ${f(y0 + s * 0.9)} ${f(stemX - s * 0.04)} ${f(y0 + s * (0.68 + r() * 0.12))}`;
  if (r() < 0.35) d += `M${f(x0 + s * 0.5)} ${f(top)}C${f(x0 + s * 0.52)} ${f(y0 + s * 0.04)} ${f(x0 + s * 0.72)} ${f(y0 + s * 0.02)} ${f(x0 + s * 0.78)} ${f(y0 + s * 0.12)}`;
  return d;
}

export function Glyphs({ r }) {
  const cols = 7;
  const rows = 4;
  const s = 84;
  const gap = 16;
  const gx = (W - (cols * s + (cols - 1) * gap)) / 2;
  const gy = (H - (rows * s + (rows - 1) * gap)) / 2;
  const supportRow = 1 + Math.floor(r() * 2);
  const query = [cols - 1, rows - 1 - Math.floor(r() * 2)];
  let quiet = '';
  let lit = '';
  let frames = '';
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const x = gx + i * (s + gap);
      const y = gy + j * (s + gap);
      const inSupport = j === supportRow && i < 5;
      const g = glyph(r, x, y, s);
      if (inSupport) lit += g;
      else quiet += g;
      frames += `M${f(x)} ${f(y)}h${s}v${s}h${-s}Z`;
    }
  }
  const qx = gx + query[0] * (s + gap);
  const qy = gy + query[1] * (s + gap);
  const sx = gx - 8;
  const sy = gy + supportRow * (s + gap) - 8;
  const sw = 5 * s + 4 * gap + 16;
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={frames} style={{ stroke: ink(0.07) }} strokeWidth="1" />
      <path d={quiet} style={{ stroke: ink(0.5) }} strokeWidth="2.6" />
      <rect x={f(sx)} y={f(sy)} width={f(sw)} height={s + 16} rx="10" style={{ stroke: glow(0.4) }} strokeDasharray="3 5" />
      <path d={lit} style={{ stroke: glow(0.95) }} strokeWidth="2.8" />
      <rect x={f(qx - 8)} y={f(qy - 8)} width={s + 16} height={s + 16} rx="10" style={{ stroke: glow(0.9) }} strokeWidth="1.5" />
      <path d={`M${f(sx + sw)} ${f(sy + (s + 16) / 2)}C${f(qx + s / 2)} ${f(sy + (s + 16) / 2)} ${f(qx + s / 2)} ${f(sy + s)} ${f(qx + s / 2)} ${f(qy - 8)}`} style={{ stroke: glow(0.4) }} strokeDasharray="2 4" />
    </g>
  );
}

/* ---------- Terrain: contour lines from a seeded height field ---------- */

function heightField(r, nx, ny) {
  const bumps = Array.from({ length: 7 }, () => ({
    x: r() * W,
    y: r() * H,
    s: 90 + r() * 170,
    a: (r() < 0.75 ? 1 : -0.6) * (0.5 + r()),
  }));
  const tilt = (r() - 0.5) * 0.8;
  const field = new Float32Array(nx * ny);
  for (let j = 0; j < ny; j++) {
    for (let i = 0; i < nx; i++) {
      const x = (i / (nx - 1)) * W;
      const y = (j / (ny - 1)) * H;
      let v = tilt * (x / W) + 0.4 * (1 - y / H);
      for (const b of bumps) v += b.a * Math.exp(-((x - b.x) ** 2 + (y - b.y) ** 2) / (2 * b.s * b.s));
      field[j * nx + i] = v;
    }
  }
  return field;
}

const CASES = {
  1: [['l', 'b']], 2: [['b', 'r']], 3: [['l', 'r']], 4: [['t', 'r']], 5: [['l', 't'], ['b', 'r']],
  6: [['t', 'b']], 7: [['l', 't']], 8: [['l', 't']], 9: [['t', 'b']], 10: [['t', 'r'], ['l', 'b']],
  11: [['t', 'r']], 12: [['l', 'r']], 13: [['b', 'r']], 14: [['l', 'b']],
};

function contourPaths(field, nx, ny, levels) {
  const dx = W / (nx - 1);
  const dy = H / (ny - 1);
  return levels.map((lv) => {
    let d = '';
    for (let j = 0; j < ny - 1; j++) {
      for (let i = 0; i < nx - 1; i++) {
        const v0 = field[j * nx + i];
        const v1 = field[j * nx + i + 1];
        const v2 = field[(j + 1) * nx + i + 1];
        const v3 = field[(j + 1) * nx + i];
        const idx = (v0 > lv ? 8 : 0) | (v1 > lv ? 4 : 0) | (v2 > lv ? 2 : 0) | (v3 > lv ? 1 : 0);
        const segs = CASES[idx];
        if (!segs) continue;
        const x = i * dx;
        const y = j * dy;
        const t = (a, b) => (lv - a) / (b - a || 1e-6);
        const P = {
          t: [x + t(v0, v1) * dx, y],
          r: [x + dx, y + t(v1, v2) * dy],
          b: [x + t(v3, v2) * dx, y + dy],
          l: [x, y + t(v0, v3) * dy],
        };
        for (const [a, b] of segs) d += `M${f(P[a][0])} ${f(P[a][1])}L${f(P[b][0])} ${f(P[b][1])}`;
      }
    }
    return d;
  });
}

function terrain(r, nx = 64, ny = 40, count = 14) {
  const field = heightField(r, nx, ny);
  let lo = Infinity;
  let hi = -Infinity;
  for (const v of field) {
    lo = Math.min(lo, v);
    hi = Math.max(hi, v);
  }
  const levels = Array.from({ length: count }, (_, k) => lo + ((k + 1) / (count + 1)) * (hi - lo));
  return { field, nx, ny, lo, hi, paths: contourPaths(field, nx, ny, levels) };
}

function ContourLines({ paths, faint = 1 }) {
  return paths.map((d, k) => (
    <path
      key={k}
      d={d}
      fill="none"
      style={{ stroke: ink((k % 4 === 3 ? 0.4 : 0.15) * faint) }}
      strokeWidth={k % 4 === 3 ? 1.2 : 0.8}
    />
  ));
}

export function Contours({ r, overlay = 'graph' }) {
  const t = terrain(r);
  const { field, nx, ny } = t;
  const at = (i, j) => field[j * nx + i];
  const toXY = (i, j) => [(i / (nx - 1)) * W, (j / (ny - 1)) * H];

  if (overlay === 'springs') {
    // Low points on a coarse lattice: where water collects.
    const cand = [];
    for (let j = 3; j < ny - 3; j += 4) for (let i = 3; i < nx - 3; i += 4) cand.push([at(i, j), i, j]);
    cand.sort((a, b) => a[0] - b[0]);
    const springs = [];
    for (const [, i, j] of cand) {
      const [x, y] = toXY(i, j);
      if (springs.every(([sx, sy]) => (sx - x) ** 2 + (sy - y) ** 2 > 110 ** 2)) springs.push([x, y]);
      if (springs.length === 6) break;
    }
    return (
      <g fill="none">
        <ContourLines paths={t.paths} />
        <path d={smooth(springs.slice().sort((a, b) => a[0] - b[0]))} style={{ stroke: glow(0.3) }} strokeDasharray="2 6" strokeLinecap="round" />
        {springs.map(([x, y], k) => (
          <g key={k}>
            <circle cx={f(x)} cy={f(y)} r="26" style={{ stroke: glow(0.14) }} />
            <circle cx={f(x)} cy={f(y)} r="15" style={{ stroke: glow(0.35) }} />
            <circle cx={f(x)} cy={f(y)} r="5" style={{ fill: glow(1) }} />
          </g>
        ))}
      </g>
    );
  }

  // Landslide: graph nodes on the steepest cells, the steepest lit.
  const cells = [];
  for (let j = 2; j < ny - 2; j += 3) {
    for (let i = 2; i < nx - 2; i += 3) {
      const gx = at(i + 1, j) - at(i - 1, j);
      const gy = at(i, j + 1) - at(i, j - 1);
      const [x, y] = toXY(i + (r() - 0.5) * 1.2, j + (r() - 0.5) * 1.2);
      cells.push([Math.hypot(gx, gy), x, y]);
    }
  }
  cells.sort((a, b) => b[0] - a[0]);
  const nodes = cells.slice(0, 34).map(([, x, y]) => [x, y]);
  const edges = knnEdges(nodes, r, 2, 2);
  const seg = edges.map(([a, b]) => `M${f(nodes[a][0])} ${f(nodes[a][1])}L${f(nodes[b][0])} ${f(nodes[b][1])}`).join('');
  const hot = nodes.slice(0, 6);
  return (
    <g fill="none" strokeLinecap="round">
      <ContourLines paths={t.paths} />
      <path d={seg} style={{ stroke: glow(0.4) }} strokeWidth="1" />
      <path d={dots(nodes.slice(6))} style={{ stroke: ink(0.75) }} strokeWidth="5" />
      {hot.map(([x, y], k) => (
        <g key={k}>
          <circle cx={f(x)} cy={f(y)} r="14" style={{ stroke: glow(0.4) }} />
          <circle cx={f(x)} cy={f(y)} r="5.5" style={{ fill: glow(1) }} />
        </g>
      ))}
    </g>
  );
}

/* ---------- Face: a 3/4-view wireframe with landmarks (3D reconstruction) ---------- */

export function FaceMesh({ r }) {
  const yaw = 0.42 + (r() - 0.5) * 0.12;
  const pitch = -0.08 + (r() - 0.5) * 0.06;
  const S = 196;
  const cx = W * 0.5;
  const cy = H * 0.52;
  const cos = Math.cos(yaw);
  const sin = Math.sin(yaw);
  const surf = (u, v) => {
    const w = 0.74 * Math.sqrt(Math.max(0, 1 - (v * 0.94) ** 2)) * (v > 0 ? 1 - 0.32 * v * v : 1);
    const x = u * w;
    let z = 0.55 * Math.sqrt(Math.max(0, 1 - u * u)) * (w / 0.74);
    z += 0.24 * Math.exp(-(u * u / 0.01 + (v - 0.1) ** 2 / 0.05)) * (v > -0.25 ? 1 : 0.3);
    z -= 0.08 * Math.exp(-((Math.abs(u) - 0.42) ** 2 / 0.018 + (v + 0.14) ** 2 / 0.008));
    z += 0.05 * Math.exp(-((v + 0.3) ** 2 / 0.006)) * (1 - u * u);
    z += 0.05 * Math.exp(-(u * u / 0.06 + (v - 0.46) ** 2 / 0.004));
    const X = x * cos + z * sin;
    const Y = v + pitch * z;
    return [cx + X * S, cy + Y * S * 1.04];
  };
  const nu = 19;
  const nv = 23;
  const rowsD = [];
  const colsD = [];
  const verts = [];
  for (let j = 0; j < nv; j++) {
    const v = -0.98 + (j / (nv - 1)) * 1.92;
    const row = [];
    for (let i = 0; i < nu; i++) {
      const u = -0.96 + (i / (nu - 1)) * 1.92;
      const p = surf(u, v);
      row.push(p);
      verts.push(p);
    }
    rowsD.push(line(row));
  }
  for (let i = 0; i < nu; i++) {
    const u = -0.96 + (i / (nu - 1)) * 1.92;
    const col = [];
    for (let j = 0; j < nv; j++) col.push(surf(u, -0.98 + (j / (nv - 1)) * 1.92));
    colsD.push(line(col));
  }
  const lm = [
    [-0.55, -0.15], [-0.28, -0.15], [0.28, -0.15], [0.55, -0.15], // eye corners
    [-0.5, -0.32], [0.5, -0.32], // brows
    [0, 0.12], [-0.16, 0.24], [0.16, 0.24], // nose
    [-0.3, 0.46], [0, 0.42], [0.3, 0.46], [0, 0.52], // mouth
    [0, 0.92], [-0.62, 0.55], [0.62, 0.55], // jaw
  ].map(([u, v]) => surf(u, v));
  const links = [[0, 1], [2, 3], [0, 4], [3, 5], [1, 6], [2, 6], [6, 7], [6, 8], [7, 9], [8, 11], [9, 10], [10, 11], [9, 12], [11, 12], [12, 13], [9, 14], [11, 15], [14, 13], [15, 13], [4, 5]];
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={rowsD.join('')} style={{ stroke: ink(0.26) }} strokeWidth="0.8" />
      <path d={colsD.join('')} style={{ stroke: ink(0.14) }} strokeWidth="0.8" />
      <path d={dots(verts)} style={{ stroke: ink(0.6) }} strokeWidth="2.4" />
      <path d={links.map(([a, b]) => `M${f(lm[a][0])} ${f(lm[a][1])}L${f(lm[b][0])} ${f(lm[b][1])}`).join('')} style={{ stroke: glow(0.55) }} strokeWidth="1.2" />
      <path d={dots(lm)} style={{ stroke: glow(1) }} strokeWidth="7" />
    </g>
  );
}

/* ---------- Loop: a fast inner cycle and a slow deliberative orbit (agents, RL, control) ---------- */

export function Loop({ r, dual = true }) {
  const cx = W * 0.5;
  const cy = H * 0.5;
  const rIn = 84;
  const rx = 300;
  const ry = 176;
  const inner = Array.from({ length: 28 }, (_, k) => {
    const a = (k / 28) * Math.PI * 2;
    return [cx + Math.cos(a) * rIn, cy + Math.sin(a) * rIn];
  });
  const phase = r() * Math.PI * 2;
  const outer = Array.from({ length: 6 }, (_, k) => {
    const a = phase + (k / 6) * Math.PI * 2;
    return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry];
  });
  const ticks = Array.from({ length: 72 }, (_, k) => {
    const a = (k / 72) * Math.PI * 2;
    const l = k % 6 === 0 ? 12 : 5;
    return `M${f(cx + Math.cos(a) * (rIn + 22))} ${f(cy + Math.sin(a) * (rIn + 22))}L${f(cx + Math.cos(a) * (rIn + 22 + l))} ${f(cy + Math.sin(a) * (rIn + 22 + l))}`;
  }).join('');
  // One escalation: the fast loop hands an exception out to the slow orbit and back.
  const ea = phase + 0.35;
  const from = [cx + Math.cos(ea) * rIn, cy + Math.sin(ea) * rIn];
  const to = outer[0];
  const back = outer[1];
  const mid = (a, b, bend) => [(a[0] + b[0]) / 2 + bend * (b[1] - a[1]) * 0.25, (a[1] + b[1]) / 2 - bend * (b[0] - a[0]) * 0.25];
  const m1 = mid(from, to, 1);
  const m2 = mid(back, [cx + Math.cos(ea + 1.2) * rIn, cy + Math.sin(ea + 1.2) * rIn], 1);
  return (
    <g fill="none" strokeLinecap="round">
      <ellipse cx={cx} cy={cy} rx={rx} ry={ry} style={{ stroke: ink(0.2) }} strokeDasharray="3 7" />
      {dual && <ellipse cx={cx} cy={cy} rx={rx - 60} ry={ry - 40} style={{ stroke: ink(0.08) }} />}
      <path d={ticks} style={{ stroke: ink(0.28) }} strokeWidth="1" />
      <circle cx={cx} cy={cy} r={rIn} style={{ stroke: ink(0.45) }} strokeWidth="1.2" />
      <path d={dots(inner)} style={{ stroke: ink(0.85) }} strokeWidth="4.5" />
      <path d={`M${f(from[0])} ${f(from[1])}Q${f(m1[0])} ${f(m1[1])} ${f(to[0])} ${f(to[1])}`} style={{ stroke: glow(0.85) }} strokeWidth="1.6" />
      <path d={`M${f(back[0])} ${f(back[1])}Q${f(m2[0])} ${f(m2[1])} ${f(cx + Math.cos(ea + 1.2) * rIn)} ${f(cy + Math.sin(ea + 1.2) * rIn)}`} style={{ stroke: glow(0.45) }} strokeWidth="1.2" strokeDasharray="3 5" />
      {outer.map(([x, y], k) => (
        <g key={k}>
          {k < 2 && <circle cx={f(x)} cy={f(y)} r="20" style={{ stroke: glow(0.3) }} />}
          <circle cx={f(x)} cy={f(y)} r={k < 2 ? 7 : 5} style={k < 2 ? { fill: glow(1) } : { fill: 'var(--color-surface-alt)', stroke: ink(0.6) }} strokeWidth="1.4" />
        </g>
      ))}
      <circle cx={cx} cy={cy} r="10" style={{ fill: ink(0.9) }} />
      <circle cx={cx} cy={cy} r="30" style={{ stroke: ink(0.16) }} />
    </g>
  );
}

/* ---------- Route: a planned itinerary over terrain, with the branches it rejected ---------- */

export function Route({ r }) {
  const t = terrain(r, 48, 30, 10);
  const stops = [];
  const n = 6;
  for (let k = 0; k < n; k++) {
    stops.push([90 + (k / (n - 1)) * 620 + (r() - 0.5) * 40, 250 + Math.sin(k * 1.3 + r() * 2) * 120 + (r() - 0.5) * 50]);
  }
  const alts = [1, 3].map((k) => {
    const a = stops[k];
    const b = stops[k + 1];
    const off = (r() < 0.5 ? -1 : 1) * (70 + r() * 50);
    return smooth([a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + off], b]);
  });
  const route = smooth(stops);
  return (
    <g fill="none" strokeLinecap="round">
      <ContourLines paths={t.paths} faint={0.7} />
      {alts.map((d, k) => (
        <path key={k} d={d} style={{ stroke: ink(0.35) }} strokeWidth="1.2" strokeDasharray="2 6" />
      ))}
      <path d={route} style={{ stroke: glow(0.18) }} strokeWidth="9" />
      <path d={route} style={{ stroke: glow(0.95) }} strokeWidth="2.2" />
      {stops.map(([x, y], k) => {
        const end = k === 0 || k === n - 1;
        return (
          <g key={k}>
            {end && <circle cx={f(x)} cy={f(y)} r="18" style={{ stroke: glow(0.35) }} />}
            <circle cx={f(x)} cy={f(y)} r={end ? 7 : 5.5} style={end ? { fill: glow(1) } : { fill: 'var(--color-surface-alt)', stroke: glow(0.95) }} strokeWidth="2" />
          </g>
        );
      })}
    </g>
  );
}

/* ---------- Tracks: trajectories across an entry line, in perspective (tracking) ---------- */

export function Tracks({ r }) {
  const vx = W * 0.5;
  const vy = 40;
  const ground = H;
  const proj = (gx, gz) => {
    // gx in [-1,1] across, gz in [0,1] depth (0 near, 1 far)
    const k = 1 / (1 + gz * 5);
    return [vx + gx * 520 * k, vy + (ground - vy) * k];
  };
  let grid = '';
  for (let i = -6; i <= 6; i++) grid += line([proj(i / 4, 0), proj(i / 4, 1.6)]);
  for (let z = 0; z <= 1.6; z += 0.12) grid += line([proj(-1.6, z), proj(1.6, z)]);
  const gate = [proj(-1.6, 0.34), proj(1.6, 0.34)];
  const tracks = Array.from({ length: 7 }, (_, k) => {
    const x0 = -1.1 + (k / 6) * 2.2 + (r() - 0.5) * 0.2;
    const x1 = x0 + (r() - 0.5) * 1.2;
    const bend = (r() - 0.5) * 0.8;
    const steps = 16;
    return Array.from({ length: steps }, (_, s) => {
      const u = s / (steps - 1);
      const gz = 0.02 + u * 0.95;
      const gx = x0 + (x1 - x0) * u + Math.sin(u * Math.PI) * bend;
      return proj(gx, gz);
    });
  });
  const lead = Math.floor(r() * 3) + 2;
  const head = tracks[lead][3];
  return (
    <g fill="none" strokeLinecap="round">
      <path d={grid} style={{ stroke: ink(0.09) }} strokeWidth="1" />
      <path d={line(gate)} style={{ stroke: glow(0.6) }} strokeWidth="1.4" strokeDasharray="6 6" />
      {tracks.map((pts, k) =>
        k === lead ? null : (
          <g key={k}>
            <path d={smooth(pts)} style={{ stroke: ink(0.2) }} strokeWidth="1" />
            <path d={dots(pts)} style={{ stroke: ink(0.55) }} strokeWidth="3.5" />
          </g>
        ),
      )}
      <path d={smooth(tracks[lead])} style={{ stroke: glow(0.9) }} strokeWidth="1.8" />
      <path d={dots(tracks[lead])} style={{ stroke: glow(1) }} strokeWidth="5" />
      <g style={{ stroke: glow(0.95) }} strokeWidth="1.6">
        <path d={`M${f(head[0] - 34)} ${f(head[1] - 70)}h12M${f(head[0] - 34)} ${f(head[1] - 70)}v12M${f(head[0] + 34)} ${f(head[1] - 70)}h-12M${f(head[0] + 34)} ${f(head[1] - 70)}v12M${f(head[0] - 34)} ${f(head[1] + 12)}h12M${f(head[0] - 34)} ${f(head[1] + 12)}v-12M${f(head[0] + 34)} ${f(head[1] + 12)}h-12M${f(head[0] + 34)} ${f(head[1] + 12)}v-12`} />
      </g>
    </g>
  );
}

/* ---------- Embedding: class clusters, with open-set rejects ---------- */

export function Clusters({ r, openSet = false }) {
  const k = 5;
  const centers = [];
  while (centers.length < k) {
    const c = [130 + r() * 540, 100 + r() * 300];
    if (centers.every(([x, y]) => (x - c[0]) ** 2 + (y - c[1]) ** 2 > 150 ** 2)) centers.push(c);
    if (centers.length < k && r() < 0.02) centers.push(c); // guard against a long search
  }
  const lit = Math.floor(r() * k);
  const groups = centers.map(([x, y]) => {
    const sx = 32 + r() * 24;
    const sy = 24 + r() * 22;
    return { x, y, sx, sy, pts: Array.from({ length: 34 }, () => [x + gauss(r) * sx * 1.6, y + gauss(r) * sy * 1.6]) };
  });
  const rejects = openSet
    ? Array.from({ length: 9 }, () => [60 + r() * 680, 50 + r() * 400]).filter(([x, y]) => groups.every((g) => ((x - g.x) / g.sx) ** 2 + ((y - g.y) / g.sy) ** 2 > 9))
    : [];
  const query = openSet ? null : [groups[lit].x + groups[lit].sx * 2.4, groups[lit].y - groups[lit].sy * 2.2];
  return (
    <g fill="none" strokeLinecap="round">
      {groups.map((g, i) => (
        <g key={i}>
          <ellipse cx={f(g.x)} cy={f(g.y)} rx={f(g.sx * 2.2)} ry={f(g.sy * 2.2)} style={{ stroke: i === lit ? glow(0.5) : ink(0.18) }} strokeDasharray={i === lit ? undefined : '3 5'} />
          <path d={dots(g.pts)} style={{ stroke: i === lit ? glow(0.95) : ink(0.55) }} strokeWidth="4" />
          <path d={`M${f(g.x - 6)} ${f(g.y)}h12M${f(g.x)} ${f(g.y - 6)}v12`} style={{ stroke: i === lit ? glow(1) : ink(0.8) }} strokeWidth="1.4" />
        </g>
      ))}
      {rejects.map(([x, y], i) => (
        <path key={i} d={`M${f(x - 5)} ${f(y - 5)}l10 10M${f(x + 5)} ${f(y - 5)}l-10 10`} style={{ stroke: glow(0.9) }} strokeWidth="1.6" />
      ))}
      {query && (
        <g>
          {groups.map((g, i) => (
            <path key={i} d={line([query, [g.x, g.y]])} style={{ stroke: i === lit ? glow(0.7) : ink(0.1) }} strokeDasharray={i === lit ? undefined : '2 5'} />
          ))}
          <circle cx={f(query[0])} cy={f(query[1])} r="14" style={{ stroke: glow(0.4) }} />
          <circle cx={f(query[0])} cy={f(query[1])} r="6" style={{ fill: glow(1) }} />
        </g>
      )}
    </g>
  );
}

/* ---------- DAG: a computational graph with its backward pass (autograd) ---------- */

export function Dag({ r }) {
  const layers = [3, 4, 5, 3, 1];
  const nodes = layers.map((n, li) =>
    Array.from({ length: n }, (_, k) => [110 + (li / (layers.length - 1)) * 580, H / 2 + (k - (n - 1) / 2) * (82 + (li === 4 ? 0 : (r() - 0.5) * 10))]),
  );
  const edges = [];
  for (let li = 0; li < layers.length - 1; li++) {
    nodes[li].forEach((a, i) => {
      nodes[li + 1].forEach((b, j) => {
        if (li === layers.length - 2 || r() < 0.55 || i === j) edges.push([li, i, j]);
      });
    });
  }
  const curve = (a, b) => `M${f(a[0])} ${f(a[1])}C${f(a[0] + 70)} ${f(a[1])} ${f(b[0] - 70)} ${f(b[1])} ${f(b[0])} ${f(b[1])}`;
  // Backward path from the loss to one input.
  const path = [0];
  for (let li = layers.length - 2; li >= 0; li--) path.unshift(Math.floor(r() * layers[li]));
  const back = path.slice(0, -1).map((i, li) => curve(nodes[li][i], nodes[li + 1][path[li + 1]])).join('');
  return (
    <g fill="none" strokeLinecap="round">
      <path d={edges.map(([li, i, j]) => curve(nodes[li][i], nodes[li + 1][j])).join('')} style={{ stroke: ink(0.16) }} strokeWidth="1" />
      <path d={back} style={{ stroke: glow(0.2) }} strokeWidth="8" />
      <path d={back} style={{ stroke: glow(0.95) }} strokeWidth="1.6" strokeDasharray="5 5" />
      {nodes.map((col, li) =>
        col.map(([x, y], i) => {
          const onPath = path[li] === i;
          if (li === layers.length - 1) {
            return <circle key={`${li}-${i}`} cx={f(x)} cy={f(y)} r="12" style={{ fill: glow(1) }} />;
          }
          return li % 2 ? (
            <rect key={`${li}-${i}`} x={f(x - 9)} y={f(y - 9)} width="18" height="18" rx="4" style={{ fill: 'var(--color-surface-alt)', stroke: onPath ? glow(1) : ink(0.55) }} strokeWidth="1.4" />
          ) : (
            <circle key={`${li}-${i}`} cx={f(x)} cy={f(y)} r="7" style={{ fill: 'var(--color-surface-alt)', stroke: onPath ? glow(1) : ink(0.55) }} strokeWidth="1.4" />
          );
        }),
      )}
      <circle cx={f(nodes[4][0][0])} cy={f(nodes[4][0][1])} r="26" style={{ stroke: glow(0.3) }} />
    </g>
  );
}

/* ---------- Choosing a figure from the project's own subject ---------- */

const BY_SLUG = {
  'automated-hydroponics-ai': ['loop', { dual: false }],
  lipinet: ['glyphs'],
  'ancient-script-fsl': ['glyphs'],
  '3dfacearc': ['mesh'],
  'landslide-gnn': ['contours', { overlay: 'graph' }],
  'kavre-springs': ['contours', { overlay: 'springs' }],
  reaco: ['clusters', { openSet: true }],
  parikar: ['clusters'],
  'surveillance-face-recognition': ['tracks'],
  yatra: ['route'],
  'noesis-lab': ['network'],
  'ku-vc': ['network', { sparse: true }],
  reroute: ['loop', { dual: true }],
  scratchgrad: ['dag'],
};

export function pickFigure(project) {
  if (BY_SLUG[project.slug]) return BY_SLUG[project.slug];
  const text = `${project.category} ${(project.tags || []).join(' ')} ${project.title}`.toLowerCase();
  if (/ocr|htr|script|handwrit/.test(text)) return ['glyphs'];
  if (/face|3d/.test(text)) return ['mesh'];
  if (/landslide|terrain/.test(text)) return ['contours', { overlay: 'graph' }];
  if (/gis|water|environment|remote sensing/.test(text)) return ['contours', { overlay: 'springs' }];
  if (/travel|route|transport|navigation/.test(text)) return ['route'];
  if (/track|surveillance/.test(text)) return ['tracks'];
  if (/gnn|graph|knowledge/.test(text)) return ['network'];
  if (/reinforcement|agent|iot|cyber|control/.test(text)) return ['loop', { dual: /dual|system 2/.test(text) }];
  if (/recognition|classif|retrieval/.test(text)) return ['clusters', { openSet: /open set/.test(text) }];
  return ['dag'];
}

export const FIGURES = {
  network: Network,
  glyphs: Glyphs,
  contours: Contours,
  mesh: FaceMesh,
  loop: Loop,
  route: Route,
  tracks: Tracks,
  clusters: Clusters,
  dag: Dag,
};
