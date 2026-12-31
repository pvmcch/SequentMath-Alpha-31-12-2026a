import { useEffect, useRef, useState } from 'react';

interface HeadMeta {
  rank: number;
  name: string;
  tier: 'essential' | 'high' | 'useful' | 'specialist';
  description: string;
}

interface HeadTier {
  id: 'essential' | 'high' | 'useful' | 'specialist';
  label: string;
  subtitle: string;
  ranks: [number, number];
}

export function MathAttention() {
  const [data, setData] = useState<{
    heads: string[];
    headMetadata: HeadMeta[];
    headTiers: HeadTier[];
    maxSelectedHeads: number;
    selectedHeads: number[];
    events: any[];
  }>({
    heads: [],
    headMetadata: [],
    headTiers: [],
    maxSelectedHeads: 5,
    selectedHeads: [],
    events: [],
  });
  const [selectedHeads, setSelectedHeads] = useState<number[]>([]);
  const [text, setText] = useState('');
  const [query, setQuery] = useState('');
  const [kind, setKind] = useState('');
  const [layer, setLayer] = useState('');
  const [viewHead, setViewHead] = useState(-1);
  const [run, setRun] = useState('');
  const [error, setError] = useState('');
  const [statusMessage, setStatusMessage] = useState('');
  const [running, setRunning] = useState(false);
  const [offer, setOffer] = useState(false);
  const [savingHeads, setSavingHeads] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [panPercent, setPanPercent] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [overflow, setOverflow] = useState<{ x: boolean; y: boolean }>({ x: false, y: false });
  const [drag, setDrag] = useState<{ x: number; y: number; sl: number; st: number } | null>(null);
  const [expandedIndex, setExpandedIndex] = useState<number | null>(null);
  const resultsRef = useRef<HTMLDivElement | null>(null);
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const matchCardRefs = useRef<Record<number, HTMLDivElement | null>>({});

  const load = async () => {
    const r = await fetch('/api/math');
    const d = await r.json();
    if (!r.ok) throw Error(d.error);
    setData({
      heads: d.heads ?? [],
      headMetadata: d.headMetadata ?? [],
      headTiers: d.headTiers ?? [],
      maxSelectedHeads: d.maxSelectedHeads ?? 5,
      selectedHeads: d.selectedHeads ?? [],
      events: d.events ?? [],
    });
    if (Array.isArray(d.selectedHeads)) {
      setSelectedHeads(d.selectedHeads);
    }
    return d;
  };

  useEffect(() => {
    load().catch((e) => setError(String(e)));
  }, []);

  const call = async (body: any) => {
    try {
      setError('');
      setStatusMessage('');
      if (body.action === 'run') {
        if (!selectedHeads.length) {
          setError('Toggle on at least 1 attention head (up to 5) before running.');
          return;
        }
        if (!body.layer) {
          setError('No historical attention layer is available yet. Commit a contribution below first.');
          return;
        }
        setRunning(true);
      }
      const r = await fetch('/api/math', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const d = await r.json();
      if (!r.ok) throw Error(d.error);
      if (body.action === 'select_heads') {
        setSelectedHeads(d.selectedHeads);
        return;
      }
      await load();
      if (body.action === 'commit') {
        setLayer(d.id);
        setText('');
        setOffer(true);
        setStatusMessage(`Committed layer ${d.data?.label ?? ''}.`);
      }
      if (body.action === 'run') {
        setRun(d.id);
        setOffer(false);
        const matchCount = (d.data?.result ?? []).reduce(
          (acc: number, item: any) => acc + (item.matches?.length ?? 0),
          0
        );
        const headCount = d.data?.selectedHeads?.length ?? selectedHeads.length;
        setStatusMessage(
          `Attention run complete: ${matchCount} candidate match${matchCount === 1 ? '' : 'es'} across ${headCount} active head${headCount === 1 ? '' : 's'}.`
        );
        requestAnimationFrame(() => {
          resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
      }
      if (body.action === 'decline') setOffer(false);
    } catch (e) {
      setError(String(e));
    } finally {
      if (body.action === 'run') setRunning(false);
    }
  };

  const maxHeads = data.maxSelectedHeads || 5;
  const atLimit = selectedHeads.length >= maxHeads;

  const toggleHead = async (headIdx: number) => {
    const isOn = selectedHeads.includes(headIdx);
    if (!isOn && selectedHeads.length >= maxHeads) {
      setError(`Maximum of ${maxHeads} attention heads active at once. Turn one off before enabling another.`);
      return;
    }
    const next = isOn
      ? selectedHeads.filter((x) => x !== headIdx)
      : [...selectedHeads, headIdx].sort((a, b) => a - b);
    const prev = selectedHeads;
    setError('');
    setSelectedHeads(next);
    setSavingHeads(true);
    try {
      const r = await fetch('/api/math', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'select_heads', heads: next }),
      });
      const d = await r.json();
      if (!r.ok) {
        setSelectedHeads(prev);
        throw Error(d.error);
      }
      setSelectedHeads(d.selectedHeads);
    } catch (e) {
      setSelectedHeads(prev);
      setError(String(e));
    } finally {
      setSavingHeads(false);
    }
  };

  const layers = data.events.filter((e: any) => e.type === 'layer');
  const current = layers.find((e: any) => e.id === layer) || layers.at(-1);
  const runs = data.events.filter((e: any) => e.type === 'run' && e.data.layer === current?.id);
  const active = runs.find((e: any) => e.id === run) || runs.at(-1);
  const results = (active?.data.result || []).filter((r: any) => viewHead < 0 || r.head === viewHead);
  const matches = results
    .flatMap((r: any) => r.matches.map((m: any) => ({ ...m, head: r.head })))
    .slice(0, 40);

  const svgBaseWidth = 800;
  const svgBaseHeight = Math.max(400, 40 + matches.length * 65);

  const syncScrollState = () => {
    const el = viewportRef.current;
    if (!el) return;
    const maxX = Math.max(0, el.scrollWidth - el.clientWidth);
    const maxY = Math.max(0, el.scrollHeight - el.clientHeight);
    setOverflow({ x: maxX > 1, y: maxY > 1 });
    setPanPercent({
      x: maxX > 0 ? Math.round((el.scrollLeft / maxX) * 100) : 0,
      y: maxY > 0 ? Math.round((el.scrollTop / maxY) * 100) : 0,
    });
  };

  useEffect(() => {
    syncScrollState();
  }, [zoom, matches.length, active?.id]);

  useEffect(() => {
    setExpandedIndex(null);
  }, [active?.id, viewHead]);

  const handlePanSlider = (axis: 'x' | 'y', pct: number) => {
    const el = viewportRef.current;
    if (!el) return;
    if (axis === 'x') {
      const maxX = Math.max(0, el.scrollWidth - el.clientWidth);
      el.scrollLeft = (pct / 100) * maxX;
    } else {
      const maxY = Math.max(0, el.scrollHeight - el.clientHeight);
      el.scrollTop = (pct / 100) * maxY;
    }
    setPanPercent((prev) => ({ ...prev, [axis]: pct }));
  };

  const toggleMatchDetail = (idx: number, scrollToCard = false) => {
    setExpandedIndex((prev) => {
      const next = prev === idx ? null : idx;
      if (next !== null && scrollToCard) {
        requestAnimationFrame(() => {
          matchCardRefs.current[next]?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        });
      }
      return next;
    });
  };

  const getHeadInfo = (headIndex: number) => {
    const meta = data.headMetadata.find((h) => h.rank - 1 === headIndex);
    const tier = meta ? data.headTiers.find((t) => t.id === meta.tier) : undefined;
    return {
      rank: headIndex + 1,
      name: meta?.name ?? data.heads[headIndex] ?? `Head ${headIndex + 1}`,
      description: meta?.description ?? '',
      tierLabel: tier?.label ?? '',
      tierSubtitle: tier?.subtitle ?? '',
    };
  };

  const runHeads = selectedHeads.length > 0 ? selectedHeads : undefined;
  const button =
    'border border-slate-300 rounded-lg px-3 py-1.5 text-xs font-medium bg-slate-100 hover:bg-slate-200 disabled:opacity-50';

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 space-y-5">
      <div className="space-y-1">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-xl font-semibold text-slate-900">Human Mathematical Attention Layer</h2>
          <button
            type="button"
            className="border border-blue-700 rounded-lg px-3.5 py-1.5 text-xs font-medium bg-blue-700 text-white hover:bg-blue-800 disabled:opacity-50 shrink-0 whitespace-nowrap transition-colors"
            disabled={running}
            onClick={() =>
              void call({
                action: 'run',
                layer: current?.id,
                heads: selectedHeads,
                query: query.trim() || undefined,
              })
            }
          >
            {running ? 'Running…' : 'Run Selected Attention Heads'}
          </button>
        </div>
        <p className="text-xs text-slate-600">
          Local research prototype · heuristic retrieval, not trained neural attention or proof verification. Contributions committed here are shared with the team.
        </p>
      </div>

      {statusMessage && (
        <div
          role="status"
          className="text-xs text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2 flex flex-wrap items-center justify-between gap-2"
        >
          <span>{statusMessage}</span>
          <button
            type="button"
            className="underline font-medium text-emerald-800"
            onClick={() => resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
          >
            Jump to results
          </button>
        </div>
      )}

      {error && (
        <p role="alert" className="text-xs text-rose-800 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
          {error}
        </p>
      )}

      {/* Ranked Attention Head Selection (Max 5 per team member) */}
      <div className="space-y-4 border border-slate-200 rounded-xl p-4 bg-slate-50/60">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Attention Head Selection (Ranked 1–30)
            </h3>
            <p className="text-xs text-slate-600">
              Toggle heads on or off for your personal view. Up to{' '}
              <span className="font-mono font-semibold">{maxHeads}</span> heads may be active at any given time.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span
              className={`px-2.5 py-1 rounded-md text-xs font-mono font-semibold border tabular-nums ${
                atLimit
                  ? 'bg-amber-50 border-amber-300 text-amber-900'
                  : 'bg-blue-50 border-blue-200 text-blue-800'
              }`}
            >
              {selectedHeads.length} / {maxHeads} active
            </span>
            {selectedHeads.length > 0 && (
              <button
                type="button"
                className={button}
                disabled={savingHeads}
                onClick={() => void call({ action: 'select_heads', heads: [] })}
              >
                Clear all
              </button>
            )}
          </div>
        </div>

        <div className="space-y-4">
          {data.headTiers.map((tier) => {
            const tierHeads = data.headMetadata.filter((h) => h.tier === tier.id);
            return (
              <div key={tier.id} className="space-y-2">
                <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-200 pb-1">
                  <span className="text-xs font-semibold text-slate-900">{tier.label}</span>
                  <span className="text-[11px] text-slate-500">{tier.subtitle}</span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-separate border-spacing-y-1">
                    <thead>
                      <tr className="text-[11px] text-slate-500">
                        <th className="w-12 px-2 font-medium">Rank</th>
                        <th className="w-52 px-2 font-medium">Head</th>
                        <th className="px-2 font-medium">Link it could reveal</th>
                        <th className="w-24 px-2 font-medium text-right">Toggle</th>
                      </tr>
                    </thead>
                    <tbody>
                      {tierHeads.map((h) => {
                        const idx = h.rank - 1;
                        const isOn = selectedHeads.includes(idx);
                        const disabled = savingHeads || (!isOn && atLimit);
                        return (
                          <tr
                            key={h.rank}
                            className={`rounded-lg transition-colors ${
                              isOn ? 'bg-blue-50/80 text-slate-900' : 'bg-white text-slate-700'
                            }`}
                          >
                            <td className="px-2 py-1.5 font-mono text-[11px] text-slate-500 rounded-l-lg border-y border-l border-slate-200">
                              {h.rank}
                            </td>
                            <td className="px-2 py-1.5 font-medium border-y border-slate-200">
                              {h.name}
                            </td>
                            <td className="px-2 py-1.5 text-slate-600 border-y border-slate-200">
                              {h.description}
                            </td>
                            <td className="px-2 py-1.5 text-right rounded-r-lg border-y border-r border-slate-200">
                              <button
                                type="button"
                                role="switch"
                                aria-checked={isOn}
                                aria-label={`Toggle ${h.name}`}
                                disabled={disabled}
                                onClick={() => void toggleHead(idx)}
                                className={`inline-flex items-center justify-center px-2.5 py-1 rounded-md text-[11px] font-medium border transition-colors ${
                                  isOn
                                    ? 'bg-blue-700 border-blue-700 text-white hover:bg-blue-800'
                                    : 'bg-slate-50 border-slate-300 text-slate-700 hover:bg-slate-100 disabled:opacity-40'
                                }`}
                              >
                                {isOn ? 'On' : 'Off'}
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Commit new mathematical contribution */}
      <div className="space-y-2">
        <textarea
          className="border border-slate-200 rounded-lg w-full p-2.5 text-xs"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="New mathematical contribution / proof iteration"
        />
        <div className="flex flex-wrap items-center gap-2">
          <select
            className="border border-slate-200 rounded-lg p-2 text-xs bg-white"
            value={kind}
            onChange={(e) => setKind(e.target.value)}
          >
            <option value="">Contribution type</option>
            {data.headMetadata.map((h) => (
              <option key={h.rank} value={h.name}>
                {h.rank}. {h.name}
              </option>
            ))}
          </select>
          <button
            className={button}
            disabled={!text.trim()}
            onClick={() => void call({ action: 'commit', text, kind })}
          >
            Commit new attention layer
          </button>
        </div>
      </div>

      {offer && (
        <div className="border border-blue-200 bg-blue-50/50 rounded-lg p-3 flex flex-wrap items-center gap-2 text-xs">
          <strong>
            A new mathematical research iteration has been recorded. Would you like to run the selected attention heads ({selectedHeads.length}/{maxHeads})?
          </strong>
          <button
            className={button}
            disabled={!selectedHeads.length}
            onClick={() => void call({ action: 'run', layer: current?.id, heads: runHeads })}
          >
            Run selected heads
          </button>
          <button className={button} onClick={() => void call({ action: 'decline', layer: current?.id })}>
            Continue without analysis
          </button>
        </div>
      )}

      <div>
        <label className="text-xs font-medium text-slate-700">
          Historical layer{' '}
          <select
            className="border border-slate-200 rounded-lg p-1.5 text-xs bg-white ml-1"
            value={current?.id || ''}
            onChange={(e) => {
              setLayer(e.target.value);
              setRun('');
            }}
          >
            {layers.map((l: any) => (
              <option key={l.id} value={l.id}>
                {l.data.label} · {l.actor}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="grid gap-2">
        {current?.data.corpus.map((c: any) => (
          <div key={c.id} className="border border-slate-200 rounded-lg p-2.5 text-xs">
            <b>{c.author}</b> · {c.kind || 'untyped'}
            <p className="mt-0.5 text-slate-700">{c.text}</p>
          </div>
        ))}
      </div>

      <div className="space-y-2">
        <h3 className="text-sm font-semibold text-slate-900">Manual Semantic Mathematical Attention</h3>
        <textarea
          className="border border-slate-200 rounded-lg w-full p-2.5 text-xs"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Describe your mathematical Query (Q)"
        />
        <div className="flex flex-wrap items-center gap-2">
          <button
            className={button}
            disabled={!current || !query.trim() || !selectedHeads.length}
            onClick={() => void call({ action: 'run', layer: current.id, query, heads: selectedHeads })}
          >
            Generate Keys and Values ({selectedHeads.length}/{maxHeads} heads)
          </button>
        </div>
      </div>

      <div ref={resultsRef} className="flex flex-wrap items-center gap-3 text-xs pt-2 scroll-mt-16">
        <label>
          Filter results{' '}
          <select
            className="border border-slate-200 rounded-lg p-1.5 bg-white ml-1"
            value={viewHead}
            onChange={(e) => setViewHead(Number(e.target.value))}
          >
            <option value={-1}>All heads from run</option>
            {data.headMetadata.map((h) => (
              <option key={h.rank} value={h.rank - 1}>
                #{h.rank} — {h.name}
              </option>
            ))}
          </select>
        </label>
        <select
          className="border border-slate-200 rounded-lg p-1.5 bg-white"
          value={active?.id || ''}
          onChange={(e) => setRun(e.target.value)}
        >
          {runs.map((r: any) => (
            <option key={r.id} value={r.id}>
              {r.at} {r.data.mode}
            </option>
          ))}
        </select>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button className={button} onClick={() => setZoom((z) => Math.min(4, Number((z * 1.2).toFixed(2))))}>
          Zoom +
        </button>
        <button className={button} onClick={() => setZoom((z) => Math.max(0.5, Number((z / 1.2).toFixed(2))))}>
          Zoom −
        </button>
        <span className="text-[11px] font-mono text-slate-500 px-1 tabular-nums">
          {Math.round(zoom * 100)}%
        </span>
        <button
          className={button}
          onClick={() => {
            setZoom(1);
            const el = viewportRef.current;
            if (el) {
              el.scrollLeft = 0;
              el.scrollTop = 0;
            }
            setPanPercent({ x: 0, y: 0 });
          }}
        >
          Reset
        </button>
        <span className="text-[11px] text-slate-500 ml-auto">
          Click any match row to expand its full summary
        </span>
      </div>

      {/* Zoomable SVG Viewport with Horizontal & Vertical Pan Bars */}
      <div className="space-y-2">
        <div className="flex items-stretch gap-2">
          <div
            ref={viewportRef}
            onScroll={syncScrollState}
            onPointerDown={(e) => {
              if ((e.target as Element).closest?.('[data-match-row="true"]')) return;
              const el = viewportRef.current;
              if (!el) return;
              setDrag({ x: e.clientX, y: e.clientY, sl: el.scrollLeft, st: el.scrollTop });
            }}
            onPointerMove={(e) => {
              if (!drag || !viewportRef.current) return;
              viewportRef.current.scrollLeft = drag.sl - (e.clientX - drag.x);
              viewportRef.current.scrollTop = drag.st - (e.clientY - drag.y);
            }}
            onPointerUp={() => setDrag(null)}
            onPointerCancel={() => setDrag(null)}
            onPointerLeave={() => setDrag(null)}
            className="flex-1 min-w-0 max-h-[420px] overflow-auto border border-slate-200 rounded-lg bg-slate-50 cursor-grab active:cursor-grabbing"
          >
            <svg
              viewBox={`0 0 ${svgBaseWidth} ${svgBaseHeight}`}
              style={{
                width: `${Math.round(svgBaseWidth * zoom)}px`,
                height: `${Math.round(svgBaseHeight * zoom)}px`,
                minWidth: zoom >= 1 ? '100%' : undefined,
              }}
              className="block select-none"
            >
              <rect x="15" y="15" width="160" height="40" rx="6" fill="#dbeafe" stroke="#93c5fd" />
              <text x="25" y="40" fontSize="13" fontWeight="600" fill="#1e3a8a">
                Query
              </text>
              {matches.map((m: any, i: number) => {
                const isExpanded = expandedIndex === i;
                const headInfo = getHeadInfo(m.head);
                return (
                  <g
                    key={i}
                    data-match-row="true"
                    role="button"
                    tabIndex={0}
                    aria-expanded={isExpanded}
                    aria-label={`Inspect match from ${m.source.author} under ${headInfo.name}`}
                    className="cursor-pointer outline-none focus:outline-none focus-visible:outline-none"
                    onClick={() => toggleMatchDetail(i, true)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        toggleMatchDetail(i, true);
                      }
                    }}
                  >
                    <title>
                      {`${m.source.author} · #${headInfo.rank} ${headInfo.name} (${m.score.toFixed(3)} relevance) — click to ${isExpanded ? 'collapse' : 'expand'}`}
                    </title>
                    <path
                      d={`M175 35 L250 ${30 + i * 65} H540`}
                      stroke={isExpanded ? '#1d4ed8' : '#94a3b8'}
                      strokeWidth={isExpanded ? 2 : 1.2}
                      fill="none"
                    />
                    <rect
                      x="250"
                      y={10 + i * 65}
                      width="250"
                      height="40"
                      rx="5"
                      fill={isExpanded ? '#99f6e4' : '#ccfbf1'}
                      stroke={isExpanded ? '#0f766e' : '#5eead4'}
                      strokeWidth={isExpanded ? 2 : 1}
                    />
                    <text x="260" y={35 + i * 65} fontSize="12" fill="#0f172a">
                      {m.source.author}: {m.features.join(' ').slice(0, 30)}
                    </text>
                    <rect
                      x="540"
                      y={10 + i * 65}
                      width="245"
                      height="40"
                      rx="5"
                      fill={isExpanded ? '#ddd6fe' : '#ede9fe'}
                      stroke={isExpanded ? '#1d4ed8' : '#c4b5fd'}
                      strokeWidth={isExpanded ? 2 : 1}
                    />
                    <text x="550" y={35 + i * 65} fontSize="12" fill="#1e1b4b">
                      #{headInfo.rank} · {m.score.toFixed(3)} relevance {isExpanded ? '▾' : '▸'}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Dedicated Vertical Pan Bar (visible when zoomed or content overflows vertically) */}
          {(overflow.y || zoom > 1) && (
            <div className="flex flex-col items-center justify-between gap-1 px-1 py-2 border border-slate-200 rounded-lg bg-slate-50 w-7 shrink-0">
              <span className="text-[9px] font-mono text-slate-500 uppercase" title="Vertical pan">
                Y
              </span>
              <input
                type="range"
                aria-label="Vertical pan"
                min={0}
                max={100}
                value={panPercent.y}
                onChange={(e) => handlePanSlider('y', Number(e.target.value))}
                style={{ writingMode: 'vertical-lr' as const }}
                className="flex-1 w-4 accent-blue-700 cursor-pointer"
              />
              <span className="text-[9px] font-mono text-slate-500 tabular-nums">{panPercent.y}%</span>
            </div>
          )}
        </div>

        {/* Dedicated Horizontal Pan Bar (visible when zoomed or content overflows horizontally) */}
        {(overflow.x || zoom > 1) && (
          <div className="flex items-center gap-2 px-3 py-1.5 border border-slate-200 rounded-lg bg-slate-50 text-[11px] text-slate-600">
            <span className="font-mono text-slate-500 whitespace-nowrap">Horizontal pan</span>
            <input
              type="range"
              aria-label="Horizontal pan"
              min={0}
              max={100}
              value={panPercent.x}
              onChange={(e) => handlePanSlider('x', Number(e.target.value))}
              className="flex-1 accent-blue-700 cursor-pointer"
            />
            <span className="font-mono text-slate-500 tabular-nums w-9 text-right">{panPercent.x}%</span>
          </div>
        )}
      </div>

      {active && (
        <div className="space-y-2.5 text-xs">
          <div className="p-2.5 rounded-lg bg-blue-50/60 border border-blue-100">
            <b className="text-blue-900">Q:</b> <span className="text-slate-800">{active.data.query}</span>
          </div>
          {!matches.length && <p className="text-slate-500">No matching features in selected heads.</p>}
          {matches.map((m: any, i: number) => {
            const isExpanded = expandedIndex === i;
            const headInfo = getHeadInfo(m.head);
            return (
              <div
                key={i}
                ref={(el) => {
                  matchCardRefs.current[i] = el;
                }}
                className={`border rounded-lg transition-colors overflow-hidden ${
                  isExpanded ? 'border-blue-600 ring-1 ring-blue-600/20 bg-white' : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <button
                  type="button"
                  aria-expanded={isExpanded}
                  onClick={() => toggleMatchDetail(i)}
                  className="w-full text-left p-3 flex flex-wrap items-center justify-between gap-2 hover:bg-slate-50/80 transition-colors"
                >
                  <div className="flex flex-wrap items-center gap-2 min-w-0">
                    <span className="px-2 py-0.5 rounded bg-violet-50 border border-violet-200 text-violet-900 font-mono text-[11px] font-semibold">
                      #{headInfo.rank} · {headInfo.name}
                    </span>
                    <span className="font-semibold text-slate-900">{m.source.author}</span>
                    {m.source.kind && (
                      <span className="text-[11px] text-slate-500">· {m.source.kind}</span>
                    )}
                  </div>
                  <div className="flex items-center gap-3 font-mono text-[11px] text-slate-600 shrink-0 tabular-nums">
                    <span>{m.score.toFixed(3)} relevance</span>
                    <span>wt {m.weight.toFixed(3)}</span>
                    <span className="text-blue-700 font-sans font-medium">
                      {isExpanded ? 'Hide details ▲' : 'Details ▼'}
                    </span>
                  </div>
                </button>

                {isExpanded && (
                  <div className="border-t border-slate-200 bg-slate-50/70 p-3.5 space-y-3">
                    <div className="grid md:grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                          Attention Head (Full Name)
                        </div>
                        <div className="text-sm font-semibold text-slate-900">
                          Rank #{headInfo.rank} — {headInfo.name}
                        </div>
                        {headInfo.tierLabel && (
                          <div className="text-[11px] text-slate-600">
                            Tier: <span className="font-medium text-slate-800">{headInfo.tierLabel}</span>
                            {headInfo.description ? ` · ${headInfo.description}` : ''}
                          </div>
                        )}
                      </div>
                      <div className="space-y-1">
                        <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                          Relevance Breakdown
                        </div>
                        <div className="font-mono text-xs text-slate-800 tabular-nums">
                          Jaccard overlap: {m.score.toFixed(3)} · Relative weight: {m.weight.toFixed(3)}
                        </div>
                        <div className="flex flex-wrap gap-1 pt-0.5">
                          {(m.overlap ?? []).map((tok: string) => (
                            <span
                              key={tok}
                              className="px-1.5 py-0.5 rounded bg-teal-50 border border-teal-200 text-teal-900 font-mono text-[10.5px]"
                            >
                              {tok}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="grid md:grid-cols-2 gap-3 pt-2 border-t border-slate-200/80">
                      <div className="space-y-1">
                        <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                          Key (K) — Full Contribution by {m.source.author}
                        </div>
                        <p className="text-xs text-slate-800 leading-relaxed bg-white border border-slate-200 rounded-md p-2.5">
                          {m.source.text}
                        </p>
                      </div>
                      <div className="space-y-1">
                        <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                          Value (V) — Candidate Summary
                        </div>
                        <p className="text-xs text-slate-800 leading-relaxed bg-white border border-slate-200 rounded-md p-2.5">
                          {m.value}
                        </p>
                        <div className="text-[11px] text-slate-500">
                          Extracted source features: <span className="font-mono">{(m.features ?? []).join(', ') || 'none'}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <p className="text-[11px] text-slate-500">
        Ledger events: {data.events.length}. Local encrypted hash chain; external anchoring not configured.
      </p>
    </section>
  );
}
