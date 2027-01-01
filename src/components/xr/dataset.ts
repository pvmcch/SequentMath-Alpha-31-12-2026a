import type {
  AppStateSnapshot,
  EdgeRelation,
  NodeStatus,
  ProofEdge,
  ProofNode,
  ReasoningNotebook,
  ReasoningStageId,
  ReasoningStageStatus,
} from '../../types';

export interface ParsedCsvDataset {
  name: string;
  headers: string[];
  numericColumns: string[];
  categoricalColumns: string[];
  rows: Record<string, string | number>[];
  rawRows: Record<string, string>[];
}

export interface NormalizedAxisInfo {
  column: string;
  min: number;
  max: number;
  mid: number;
  span: number;
}

export interface NormalizedPoint {
  index: number;
  x: number; // [-0.46, 0.46] inside 1.0m cube
  y: number;
  z: number;
  label: string;
  raw: Record<string, string>;
  parsed: Record<string, string | number>;
}

export interface NormalizedDatasetResult {
  points: NormalizedPoint[];
  xAxis: NormalizedAxisInfo;
  yAxis: NormalizedAxisInfo;
  zAxis: NormalizedAxisInfo;
}

export const COT_STAGES: Array<{ id: ReasoningStageId; short: string; label: string }> = [
  { id: 'orientation', short: 'S1', label: 'Orientation' },
  { id: 'toy_cases', short: 'S2', label: 'Toy Cases' },
  { id: 'translation', short: 'S3', label: 'Translation' },
  { id: 'literature', short: 'S4', label: 'Literature' },
  { id: 'friction', short: 'S5', label: 'Friction' },
  { id: 'subgoals', short: 'S6', label: 'Subgoals' },
  { id: 'handoff', short: 'S7', label: 'Handoff' },
];

export interface Graph3DNode {
  id: string;
  code: string;
  label: string;
  type: ProofNode['type'];
  status: NodeStatus;
  ownerName: string;
  leanSignature: string;
  notes: string;
  x: number; // [-0.42, 0.42]
  y: number; // lower-mid architectural plane
  z: number; // [-0.42, 0.42]
  notebook?: ReasoningNotebook;
}

export interface Graph3DCotStage {
  id: string;
  parentNodeId: string;
  parentCode: string;
  parentLabel: string;
  stageIndex: number;
  stageId: ReasoningStageId;
  stageShort: string;
  stageLabel: string;
  status: ReasoningStageStatus;
  content: string;
  updatedByName: string;
  notebookTitle?: string;
  lens?: string;
  x: number;
  y: number;
  z: number;
}

export interface Graph3DEdge {
  id: string;
  sourcePos: [number, number, number];
  targetPos: [number, number, number];
  relation: EdgeRelation;
  label: string;
}

export interface MindMapCotGraph3D {
  nodes: Graph3DNode[];
  cotStages: Graph3DCotStage[];
  edges: Graph3DEdge[];
  cotStems: Array<{ from: [number, number, number]; to: [number, number, number]; status: ReasoningStageStatus }>;
}

export const CATEGORY_PALETTE = [
  '#38bdf8', // sky
  '#34d399', // emerald
  '#f59e0b', // amber
  '#a78bfa', // violet
  '#fb7185', // rose
  '#2dd4bf', // teal
  '#f97316', // orange
  '#60a5fa', // blue
  '#e879f9', // fuchsia
  '#a3e635', // lime
];

export const NODE_STATUS_COLOR: Record<NodeStatus, string> = {
  verified: '#34d399',
  conjectured: '#38bdf8',
  blocked: '#f59e0b',
  literature: '#a78bfa',
};

export const COT_STATUS_COLOR: Record<ReasoningStageStatus, string> = {
  reviewed: '#34d399',
  active: '#38bdf8',
  draft: '#fbbf24',
  stalled: '#fb7185',
  empty: '#475569',
};

export const EDGE_RELATION_COLOR: Record<EdgeRelation, string> = {
  depends_on: '#60a5fa',
  supports: '#34d399',
  contradicts: '#fb7185',
  analogy: '#c084fc',
  merged_into: '#fbbf24',
};

// Deterministic Mulberry32 PRNG for reproducible 250-point built-in dataset
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function gaussian(rng: () => number): number {
  const u1 = Math.max(1e-7, rng());
  const u2 = rng();
  return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}

/**
 * Built-in 250-point spectral & expander graph CSV dataset with columns:
 * x, y, z, category, value, label
 */
export function generateSampleCsv(): string {
  const rng = mulberry32(202601);
  const clusters: Array<{
    name: string;
    prefix: string;
    cx: number;
    cy: number;
    cz: number;
    spread: number;
    baseVal: number;
  }> = [
    { name: 'Spectral Gap', prefix: 'SG', cx: -2.2, cy: 1.8, cz: -1.4, spread: 0.72, baseVal: 82 },
    { name: 'Cayley Graph', prefix: 'CG', cx: 2.0, cy: 0.9, cz: -1.2, spread: 0.78, baseVal: 65 },
    { name: 'Ramanujan Lift', prefix: 'RL', cx: 0.2, cy: 2.6, cz: 1.5, spread: 0.68, baseVal: 91 },
    { name: 'Trace Bound', prefix: 'TB', cx: -1.6, cy: -1.3, cz: 1.8, spread: 0.75, baseVal: 54 },
    { name: 'Zeta Zeros', prefix: 'ZZ', cx: 2.1, cy: -1.4, cz: 1.1, spread: 0.70, baseVal: 73 },
  ];

  const lines = ['x,y,z,category,value,label'];
  for (let i = 0; i < 250; i++) {
    const c = clusters[i % clusters.length];
    const rank = Math.floor(i / clusters.length) + 1;
    const x = c.cx + gaussian(rng) * c.spread;
    const y = c.cy + gaussian(rng) * c.spread * 0.9;
    const z = c.cz + gaussian(rng) * c.spread;
    const dist = Math.hypot(x - c.cx, y - c.cy, z - c.cz);
    const val = Math.max(8, Math.min(100, c.baseVal + (rng() - 0.5) * 28 - dist * 7));
    const label = `${c.prefix}-${String(rank).padStart(2, '0')} (${c.name})`;
    lines.push(
      `${x.toFixed(3)},${y.toFixed(3)},${z.toFixed(3)},${c.name},${val.toFixed(2)},${label}`
    );
  }
  return lines.join('\n');
}

function splitCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      out.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  out.push(cur.trim());
  return out;
}

function parseFiniteNumber(s: string): number | null {
  if (!s) return null;
  const cleaned = s.replace(/[$,\s]/g, '');
  if (!cleaned) return null;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : null;
}

export function parseCsvText(csvText: string, name = 'Uploaded CSV'): ParsedCsvDataset {
  const lines = csvText
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (lines.length === 0) {
    throw new Error('CSV file is empty.');
  }

  const firstCells = splitCsvLine(lines[0]);
  const colCount = firstCells.length;
  if (colCount < 1) {
    throw new Error('CSV file has no detectable columns.');
  }

  // Automatic header detection: if > 65% of cells in row 0 are numeric, treat row 0 as data
  const numericInFirstRow = firstCells.filter((cell) => parseFiniteNumber(cell) !== null).length;
  const hasHeader = numericInFirstRow / colCount <= 0.65;

  const headers = hasHeader
    ? firstCells.map((h, i) => h || `col_${i + 1}`)
    : firstCells.map((_, i) => `col_${i + 1}`);

  const dataLines = hasHeader ? lines.slice(1) : lines;
  if (dataLines.length === 0) {
    throw new Error('CSV file has a header row but no data rows.');
  }

  const rawRows: Record<string, string>[] = [];
  for (const line of dataLines) {
    const cells = splitCsvLine(line);
    if (cells.every((c) => c === '')) continue;
    const raw: Record<string, string> = {};
    for (let i = 0; i < headers.length; i++) {
      raw[headers[i]] = cells[i] ?? '';
    }
    rawRows.push(raw);
  }

  if (rawRows.length === 0) {
    throw new Error('No valid data rows found in CSV.');
  }

  const numericColumns: string[] = [];
  const categoricalColumns: string[] = [];

  for (const h of headers) {
    let nonEmpty = 0;
    let numCount = 0;
    for (const r of rawRows) {
      const val = r[h];
      if (val !== '') {
        nonEmpty++;
        if (parseFiniteNumber(val) !== null) numCount++;
      }
    }
    if (nonEmpty > 0 && numCount / nonEmpty >= 0.8) {
      numericColumns.push(h);
    } else {
      categoricalColumns.push(h);
    }
  }

  const rows: Record<string, string | number>[] = rawRows.map((raw) => {
    const parsed: Record<string, string | number> = {};
    for (const h of headers) {
      if (numericColumns.includes(h)) {
        const n = parseFiniteNumber(raw[h]);
        parsed[h] = n ?? 0;
      } else {
        parsed[h] = raw[h];
      }
    }
    return parsed;
  });

  return {
    name,
    headers,
    numericColumns,
    categoricalColumns,
    rows,
    rawRows,
  };
}

export function normalizeToUnitCube(
  dataset: ParsedCsvDataset,
  xCol: string,
  yCol: string,
  zCol: string
): NormalizedDatasetResult {
  const halfSpan = 0.45; // sits neatly inside the 1.0m x 1.0m x 1.0m bounding cube

  const getAxisInfo = (col: string): NormalizedAxisInfo => {
    if (!col || !dataset.numericColumns.includes(col)) {
      return { column: col || 'index', min: 0, max: Math.max(1, dataset.rows.length - 1), mid: (dataset.rows.length - 1) / 2, span: Math.max(1, dataset.rows.length - 1) };
    }
    let min = Infinity;
    let max = -Infinity;
    for (const r of dataset.rows) {
      const v = Number(r[col]);
      if (Number.isFinite(v)) {
        if (v < min) min = v;
        if (v > max) max = v;
      }
    }
    if (!Number.isFinite(min) || !Number.isFinite(max)) {
      return { column: col, min: 0, max: 1, mid: 0.5, span: 1 };
    }
    const span = max - min || 1;
    return { column: col, min, max, mid: min + span * 0.5, span };
  };

  const xAxis = getAxisInfo(xCol);
  const yAxis = getAxisInfo(yCol);
  const zAxis = getAxisInfo(zCol);

  const labelCol =
    dataset.headers.find((h) => /label|name|title|id/i.test(h)) ??
    dataset.categoricalColumns[0] ??
    dataset.headers[0];

  const norm = (val: number, info: NormalizedAxisInfo) => {
    if (info.max === info.min) return 0;
    return ((val - info.min) / info.span) * (halfSpan * 2) - halfSpan;
  };

  const points: NormalizedPoint[] = dataset.rows.map((parsed, idx) => {
    const raw = dataset.rawRows[idx];
    const xv = dataset.numericColumns.includes(xCol) ? Number(parsed[xCol]) : idx;
    const yv = dataset.numericColumns.includes(yCol) ? Number(parsed[yCol]) : idx;
    const zv = dataset.numericColumns.includes(zCol) ? Number(parsed[zCol]) : idx;
    return {
      index: idx,
      x: norm(xv, xAxis),
      y: norm(yv, yAxis),
      z: norm(zv, zAxis),
      label: String(raw[labelCol] || `Point ${idx + 1}`),
      raw,
      parsed,
    };
  });

  return { points, xAxis, yAxis, zAxis };
}

/**
 * Continuous color ramp (deep cobalt -> cyan -> emerald -> warm amber)
 * for numeric color mappings.
 */
export function continuousColorHex(t: number): string {
  const clamped = Math.max(0, Math.min(1, t));
  const stops: Array<[number, number, number, number]> = [
    [0.0, 56, 114, 248],  // cobalt
    [0.35, 34, 211, 238], // cyan
    [0.68, 52, 211, 153], // emerald
    [1.0, 251, 191, 36],  // amber
  ];
  for (let i = 0; i < stops.length - 1; i++) {
    const [p0, r0, g0, b0] = stops[i];
    const [p1, r1, g1, b1] = stops[i + 1];
    if (clamped >= p0 && clamped <= p1) {
      const f = (clamped - p0) / (p1 - p0);
      const r = Math.round(r0 + (r1 - r0) * f);
      const g = Math.round(g0 + (g1 - g0) * f);
      const b = Math.round(b0 + (b1 - b0) * f);
      return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
    }
  }
  return '#fbbf24';
}

export function formatRawNum(val: number): string {
  if (!Number.isFinite(val)) return '0';
  const abs = Math.abs(val);
  if (abs >= 1000) return val.toFixed(0);
  if (abs >= 10) return val.toFixed(1);
  if (abs >= 1) return val.toFixed(2);
  return val.toFixed(3);
}

/**
 * Builds the 3D multi-tier Mind Map + 7-Stage Chain-of-Thought lattice
 * inside the same 1.0m x 1.0m x 1.0m bounding cube (`[-0.5, 0.5]`).
 */
export function buildMindMapCotGraph(state: AppStateSnapshot): MindMapCotGraph3D {
  const memberById = new Map(state.members.map((m) => [m.id, m]));
  const notebookByNode = new Map<string, ReasoningNotebook>();
  for (const nb of state.reasoningNotebooks ?? []) {
    if (nb.targetNodeId && !notebookByNode.has(nb.targetNodeId)) {
      notebookByNode.set(nb.targetNodeId, nb);
    }
  }

  const rawNodes = state.nodes;
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const n of rawNodes) {
    if (n.x < minX) minX = n.x;
    if (n.x > maxX) maxX = n.x;
    if (n.y < minY) minY = n.y;
    if (n.y > maxY) maxY = n.y;
  }
  if (!Number.isFinite(minX)) {
    minX = 0; maxX = 1; minY = 0; maxY = 1;
  }
  const spanX = maxX - minX || 1;
  const spanY = maxY - minY || 1;

  const nodes: Graph3DNode[] = [];
  const cotStages: Graph3DCotStage[] = [];
  const cotStems: MindMapCotGraph3D['cotStems'] = [];
  const posById = new Map<string, [number, number, number]>();

  // Arrange mind map nodes cleanly on the base architectural plane (y ~ -0.32 to -0.18)
  // while vertical 7-stage Chains of Thought ascend cleanly to y = +0.44
  for (const n of rawNodes) {
    const nx = ((n.x - minX) / spanX) * 0.8 - 0.4;
    const nz = ((n.y - minY) / spanY) * 0.8 - 0.4;
    const ny =
      n.type === 'goal'
        ? -0.22
        : n.type === 'lemma' || n.type === 'construction'
          ? -0.3
          : -0.36;

    const owner = memberById.get(n.ownerId);
    const nb = notebookByNode.get(n.id);

    nodes.push({
      id: n.id,
      code: n.code,
      label: n.label,
      type: n.type,
      status: n.status,
      ownerName: owner?.name ?? n.ownerId,
      leanSignature: n.leanSignature,
      notes: n.notes,
      x: nx,
      y: ny,
      z: nz,
      notebook: nb,
    });
    posById.set(n.id, [nx, ny, nz]);

    // Build 7-stage vertical Chain-of-Thought column above each node
    let prevPos: [number, number, number] = [nx, ny, nz];
    const baseStageY = ny + 0.14;
    const stageStepY = 0.085;

    COT_STAGES.forEach((st, sIdx) => {
      const entry = nb?.stages?.[st.id];
      const status: ReasoningStageStatus = entry?.status ?? 'empty';
      const content = entry?.content?.trim() || (nb ? 'No notes recorded for this stage yet.' : 'No linked reasoning notebook for this node yet.');
      const updatedBy = entry ? memberById.get(entry.updatedById)?.shortName ?? entry.updatedById : '—';

      // Slight helical spiral keeps vertical columns visually rich and navigable during fly-through
      const angle = sIdx * 0.78 + (nx + nz) * 2.5;
      const radius = 0.014;
      const sx = nx + Math.cos(angle) * radius;
      const sy = Math.min(0.45, baseStageY + sIdx * stageStepY);
      const sz = nz + Math.sin(angle) * radius;

      cotStages.push({
        id: `${n.id}::${st.id}`,
        parentNodeId: n.id,
        parentCode: n.code,
        parentLabel: n.label,
        stageIndex: sIdx,
        stageId: st.id,
        stageShort: st.short,
        stageLabel: st.label,
        status,
        content,
        updatedByName: updatedBy,
        notebookTitle: nb?.title,
        lens: nb?.lens,
        x: sx,
        y: sy,
        z: sz,
      });

      const curPos: [number, number, number] = [sx, sy, sz];
      cotStems.push({ from: prevPos, to: curPos, status });
      prevPos = curPos;
    });
  }

  const edges: Graph3DEdge[] = [];
  for (const e of state.edges as ProofEdge[]) {
    const s = posById.get(e.source);
    const t = posById.get(e.target);
    if (!s || !t) continue;
    edges.push({
      id: e.id,
      sourcePos: s,
      targetPos: t,
      relation: e.relation,
      label: e.label,
    });
  }

  return { nodes, cotStages, edges, cotStems };
}
