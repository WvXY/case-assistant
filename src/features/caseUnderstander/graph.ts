import type { CaseEdge, CaseNode } from '@/shared/caseAnalysis';

export type GraphMode = 'flow' | 'topology';
export const CARD_WIDTH = 148;
export const CARD_HEIGHT = 72;
const gapX = 36;
const gapY = 42;
const padding = 16;
interface Point { x: number; y: number }

/** Keep dependencies in successive rows. Break cycles in input order without dropping their edges. */
function flowRows(nodes: CaseNode[], edges: CaseEdge[]) {
  const remaining = new Set(nodes.map(node => node.id));
  const rows: string[][] = [];
  while (remaining.size) {
    const pending = new Set(edges.filter(edge => remaining.has(edge.source)).map(edge => edge.target));
    const ids = [...remaining];
    const ready = ids.filter(id => !pending.has(id));
    const row = ready.length ? ready : [ids[0]];
    for (const id of row) remaining.delete(id);
    for (let i = 0; i < row.length; i += 3) rows.push(row.slice(i, i + 3));
  }
  return rows;
}

export function layoutGraph(nodes: CaseNode[], edges: CaseEdge[], mode: GraphMode) {
  const positions = new Map<string, Point>();
  if (mode === 'topology' && nodes.length > 2) {
    // In card-sized coordinates a chord longer than a card's diagonal prevents overlap.
    const scale = Math.SQRT2 / (2 * Math.sin(Math.PI / nodes.length));
    const rx = (CARD_WIDTH + 12) * scale;
    const ry = (CARD_HEIGHT + 12) * scale;
    const cx = rx + CARD_WIDTH / 2 + padding;
    const cy = ry + CARD_HEIGHT / 2 + padding;
    nodes.forEach(({ id }, i) => {
      const angle = 2 * Math.PI * i / nodes.length;
      positions.set(id, { x: cx + rx * Math.sin(angle), y: cy - ry * Math.cos(angle) });
    });
    return { positions, width: 2 * cx, height: 2 * cy };
  }

  const rows = mode === 'flow' ? flowRows(nodes, edges) : [nodes.map(node => node.id)];
  const columns = Math.max(1, ...rows.map(row => row.length));
  const width = columns * (CARD_WIDTH + gapX) - gapX + 2 * padding;
  const height = rows.length * (CARD_HEIGHT + gapY) - gapY + 2 * padding;
  rows.forEach((row, i) => row.forEach((id, j) => {
    const x = width / 2 + (j - (row.length - 1) / 2) * (CARD_WIDTH + gapX);
    const y = padding + CARD_HEIGHT / 2 + i * (CARD_HEIGHT + gapY);
    positions.set(id, { x, y });
  }));
  return { positions, width, height };
}

/** Stop the arrow just outside the target card instead of hiding its tip under the button. */
export function arrowEnd(from: Point, to: Point): Point {
  const dx = from.x - to.x;
  const dy = from.y - to.y;
  const ratio = Math.min((CARD_WIDTH / 2 + 4) / Math.abs(dx), (CARD_HEIGHT / 2 + 4) / Math.abs(dy));
  return { x: to.x + dx * ratio, y: to.y + dy * ratio };
}
