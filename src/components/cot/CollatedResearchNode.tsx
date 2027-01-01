import { useMemo, useRef, useState } from 'react';
import { AlertCircle, GripHorizontal, Layers, Minimize2, Maximize2, Mic } from 'lucide-react';
import type { CoTSection, CoTStatusTag, NodeCoTSummary, ProofNode } from '../../types';
import { COT_SECTIONS, COT_TAG_LIST, COT_TAG_META } from './cotConstants';

interface CollatedResearchNodeProps {
  nodes: ProofNode[];
  summaries: Record<string, NodeCoTSummary>;
  activityCounts: Record<string, number>;
  onJumpToNode: (nodeId: string) => void;
}

/**
 * Free-floating, draggable Collated Research node that live-aggregates
 * structured bulleted CoT Summaries across every research workstream/node.
 */
export function CollatedResearchNode({
  nodes,
  summaries,
  activityCounts,
  onJumpToNode,
}: CollatedResearchNodeProps) {
  const [expanded, setExpanded] = useState(false);
  const [tagFilter, setTagFilter] = useState<'ALL' | CoTStatusTag>('ALL');
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);
  const dragRef = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(
    null
  );
  const cardRef = useRef<HTMLDivElement | null>(null);

  const nodeById = useMemo(() => new Map(nodes.map((n) => [n.id, n])), [nodes]);

  const collated = useMemo(() => {
    const items: Array<{
      bulletId: string;
      nodeId: string;
      nodeCode: string;
      nodeLabel: string;
      workstreamId: string;
      section: CoTSection;
      tag?: CoTStatusTag;
      text: string;
      sourceVoiceNoteId?: string;
      staleDelta: number;
    }> = [];

    const tagCounts: Record<CoTStatusTag, number> = {
      SOLID: 0,
      DEAD_END: 0,
      NEEDS_CHECK: 0,
      DISPUTED: 0,
    };
    let staleNodes = 0;
    let summarizedNodes = 0;

    for (const summary of Object.values(summaries)) {
      const node = nodeById.get(summary.nodeId);
      if (!node || summary.bullets.length === 0) continue;
      summarizedNodes += 1;
      const staleDelta = Math.max(
        0,
        (activityCounts[summary.nodeId] ?? 0) - (summary.activityCountAtLastUpdate ?? 0)
      );
      if (staleDelta > 0) staleNodes += 1;

      for (const b of summary.bullets) {
        if (b.tag) tagCounts[b.tag] += 1;
        items.push({
          bulletId: b.id,
          nodeId: node.id,
          nodeCode: node.code,
          nodeLabel: node.label,
          workstreamId: summary.workstreamId,
          section: b.section,
          tag: b.tag,
          text: b.text,
          sourceVoiceNoteId: b.sourceVoiceNoteId,
          staleDelta,
        });
      }
    }

    return { items, tagCounts, staleNodes, summarizedNodes };
  }, [summaries, nodeById, activityCounts]);

  const filteredItems = useMemo(() => {
    if (tagFilter === 'ALL') return collated.items;
    return collated.items.filter((it) => it.tag === tagFilter);
  }, [collated.items, tagFilter]);

  function onPointerDownHeader(e: React.PointerEvent) {
    if ((e.target as HTMLElement).closest('button')) return;
    const rect = cardRef.current?.getBoundingClientRect();
    if (!rect) return;
    const origX = pos?.x ?? rect.left;
    const origY = pos?.y ?? rect.top;
    dragRef.current = { startX: e.clientX, startY: e.clientY, origX, origY };
    (e.currentTarget as Element).setPointerCapture?.(e.pointerId);
  }

  function onPointerMoveHeader(e: React.PointerEvent) {
    if (!dragRef.current) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    const nextX = Math.max(8, Math.min(window.innerWidth - 280, dragRef.current.origX + dx));
    const nextY = Math.max(60, Math.min(window.innerHeight - 80, dragRef.current.origY + dy));
    setPos({ x: nextX, y: nextY });
  }

  function onPointerUpHeader() {
    dragRef.current = null;
  }

  const positionStyle = pos
    ? { left: `${pos.x}px`, top: `${pos.y}px`, right: 'auto', bottom: 'auto' }
    : undefined;

  if (!expanded) {
    return (
      <div
        ref={cardRef}
        style={positionStyle}
        className={`fixed z-30 ${pos ? '' : 'bottom-5 left-5 lg:left-[268px]'}`}
      >
        <button
          type="button"
          onClick={() => setExpanded(true)}
          className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-slate-900 text-white border border-slate-700 shadow-xl hover:bg-slate-800 transition-colors cursor-pointer"
        >
          <Layers className="w-4 h-4 text-sky-400 shrink-0" />
          <div className="text-left leading-tight">
            <div className="text-xs font-semibold">Collated Research</div>
            <div className="text-[10px] text-slate-300 font-mono">
              {collated.summarizedNodes} nodes · {collated.items.length} bullets
              {collated.staleNodes > 0 ? ` · ${collated.staleNodes} stale` : ''}
            </div>
          </div>
          <Maximize2 className="w-3.5 h-3.5 text-slate-400 ml-1" />
        </button>
      </div>
    );
  }

  return (
    <div
      ref={cardRef}
      style={positionStyle}
      className={`fixed z-40 w-[440px] max-w-[calc(100vw-2rem)] max-h-[72vh] flex flex-col bg-white border border-slate-300 rounded-2xl shadow-2xl overflow-hidden ${
        pos ? '' : 'bottom-5 left-5 lg:left-[268px]'
      }`}
    >
      {/* Draggable Floating Header */}
      <header
        onPointerDown={onPointerDownHeader}
        onPointerMove={onPointerMoveHeader}
        onPointerUp={onPointerUpHeader}
        className="px-4 py-3 bg-slate-900 text-white flex items-center justify-between gap-2 cursor-move select-none"
      >
        <div className="flex items-center gap-2 min-w-0">
          <GripHorizontal className="w-4 h-4 text-slate-400 shrink-0" />
          <Layers className="w-4 h-4 text-sky-400 shrink-0" />
          <div className="min-w-0">
            <div className="text-xs font-semibold truncate">
              Collated Research Node
            </div>
            <div className="text-[10px] text-slate-300 font-mono">
              {collated.summarizedNodes} workstreams · {collated.items.length} bullets
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setExpanded(false)}
          aria-label="Minimize Collated Research node"
          className="p-1 text-slate-300 hover:text-white hover:bg-slate-800 rounded cursor-pointer"
        >
          <Minimize2 className="w-3.5 h-3.5" />
        </button>
      </header>

      {/* Filter Pills */}
      <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => setTagFilter('ALL')}
          className={`px-2 py-0.5 rounded border text-[10px] font-mono font-semibold cursor-pointer ${
            tagFilter === 'ALL'
              ? 'bg-slate-900 text-white border-slate-900'
              : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
          }`}
        >
          ALL ({collated.items.length})
        </button>
        {COT_TAG_LIST.map((tag) => (
          <button
            key={tag}
            type="button"
            onClick={() => setTagFilter(tag)}
            className={`px-2 py-0.5 rounded border text-[10px] font-mono font-semibold cursor-pointer ${
              tagFilter === tag
                ? 'bg-slate-900 text-white border-slate-900'
                : COT_TAG_META[tag].pillClass
            }`}
          >
            {COT_TAG_META[tag].bracket} {collated.tagCounts[tag]}
          </button>
        ))}
        {collated.staleNodes > 0 && (
          <span className="ml-auto inline-flex items-center gap-1 text-[10px] font-medium text-amber-800 bg-amber-50 border border-amber-200 rounded px-1.5 py-0.5">
            <AlertCircle className="w-2.5 h-2.5" />
            {collated.staleNodes} stale
          </span>
        )}
      </div>

      {/* Aggregated Bullets Grouped by Canonical CoT Section */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {filteredItems.length === 0 ? (
          <p className="text-xs text-slate-500 text-center py-8">
            No CoT summary bullets match this filter yet.
          </p>
        ) : (
          COT_SECTIONS.map((sec) => {
            const secItems = filteredItems.filter((it) => it.section === sec.id);
            if (secItems.length === 0) return null;
            return (
              <div key={sec.id} className="space-y-1.5">
                <h4 className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  {sec.label} ({secItems.length})
                </h4>
                <ul className="space-y-2">
                  {secItems.map((it) => (
                    <li
                      key={it.bulletId}
                      className="rounded-lg border border-slate-200 bg-slate-50/70 p-2.5 text-xs space-y-1"
                    >
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onJumpToNode(it.nodeId)}
                          className="font-mono font-semibold text-blue-700 hover:underline cursor-pointer"
                          title={it.nodeLabel}
                        >
                          {it.nodeCode}
                        </button>
                        {it.tag && (
                          <span
                            className={`px-1.5 py-0.2 rounded border text-[10px] font-mono font-semibold ${COT_TAG_META[it.tag].pillClass}`}
                          >
                            {COT_TAG_META[it.tag].bracket}
                          </span>
                        )}
                        {it.sourceVoiceNoteId && (
                          <span className="inline-flex items-center gap-0.5 text-[10px] font-mono text-slate-500">
                            <Mic className="w-2.5 h-2.5" />
                            voice
                          </span>
                        )}
                        {it.staleDelta > 0 && (
                          <span className="ml-auto text-[10px] text-amber-700 font-mono">
                            +{it.staleDelta} new
                          </span>
                        )}
                      </div>
                      <p className="text-slate-800 leading-relaxed whitespace-pre-wrap">
                        {it.text}
                      </p>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
