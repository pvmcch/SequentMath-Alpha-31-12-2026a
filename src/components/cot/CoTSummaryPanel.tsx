import { useEffect, useState } from 'react';
import {
  AlertCircle,
  Check,
  Mic,
  Pencil,
  Plus,
  Save,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import type {
  CoTBullet,
  CoTSection,
  CoTStatusTag,
  Member,
  NodeCoTSummary,
  ProofNode,
} from '../../types';
import { api } from '../../lib/api';
import { redactExpletives } from '../../lib/expletiveFilter';
import { formatShortTime } from '../Avatar';
import { COT_SECTIONS, COT_TAG_LIST, COT_TAG_META } from './cotConstants';

interface CoTSummaryPanelProps {
  node: ProofNode;
  members: Member[];
  summary?: NodeCoTSummary;
  activityCount: number;
  onUpdated: (summary: NodeCoTSummary, activityCount: number) => void;
  onNotify: (tone: 'info' | 'error' | 'success', msg: string) => void;
}

export function CoTSummaryPanel({
  node,
  members,
  summary,
  activityCount,
  onUpdated,
  onNotify,
}: CoTSummaryPanelProps) {
  const [editing, setEditing] = useState(false);
  const [draftBullets, setDraftBullets] = useState<CoTBullet[]>([]);
  const [newSection, setNewSection] = useState<CoTSection>('current_focus');
  const [newTag, setNewTag] = useState<CoTStatusTag | ''>('NEEDS_CHECK');
  const [newText, setNewText] = useState('');
  const [saving, setSaving] = useState(false);

  // Optional gated AI draft state (strictly off by default; requires confirmation)
  const [aiApproved, setAiApproved] = useState(false);
  const [draftingAi, setDraftingAi] = useState(false);
  const [pendingAiDraft, setPendingAiDraft] = useState<CoTBullet[] | null>(null);

  useEffect(() => {
    setEditing(false);
    setPendingAiDraft(null);
    setDraftBullets(summary?.bullets ?? []);
  }, [node.id, summary]);

  useEffect(() => {
    let active = true;
    fetch('/api/v6/status')
      .then((r) => (r.ok ? r.json() : null))
      .then((st: { approved?: Array<{ capability?: string }> } | null) => {
        if (!active || !st) return;
        const ok = Boolean(
          st.approved?.some((p) => p.capability === 'summary')
        );
        setAiApproved(ok);
      })
      .catch(() => {
        if (active) setAiApproved(false);
      });
    return () => {
      active = false;
    };
  }, [node.id]);

  const savedBullets = summary?.bullets ?? [];
  const lastCount = summary?.activityCountAtLastUpdate ?? 0;
  const staleDelta = Math.max(0, activityCount - lastCount);

  const memberName = (id: string) =>
    members.find((m) => m.id === id)?.shortName ?? id;

  function beginEdit() {
    setDraftBullets(savedBullets.map((b) => ({ ...b })));
    setEditing(true);
  }

  function addDraftBullet() {
    const clean = redactExpletives(newText.trim()).text;
    if (!clean) return;
    const item: CoTBullet = {
      id: `local_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      section: newSection,
      ...(newTag ? { tag: newTag } : {}),
      text: clean,
      updatedBy: '',
      updatedAt: new Date().toISOString(),
    };
    setDraftBullets((prev) => [...prev, item]);
    setNewText('');
  }

  function updateDraftBullet(id: string, patch: Partial<CoTBullet>) {
    setDraftBullets((prev) =>
      prev.map((b) => (b.id === id ? { ...b, ...patch } : b))
    );
  }

  function removeDraftBullet(id: string) {
    setDraftBullets((prev) => prev.filter((b) => b.id !== id));
  }

  async function saveHumanBullets(bulletsToSave: CoTBullet[], generatedBy: 'human' | 'llm_confirmed') {
    setSaving(true);
    try {
      const res = await api.saveCoTSummary(node.id, {
        workstreamId: node.code,
        generatedBy,
        bullets: bulletsToSave.map((b) => ({
          id: b.id,
          section: b.section,
          tag: b.tag,
          text: redactExpletives(b.text).text,
          sourceVoiceNoteId: b.sourceVoiceNoteId,
        })),
      });
      onUpdated(res.summary, res.activityCount);
      setEditing(false);
      setPendingAiDraft(null);
      onNotify(
        'success',
        generatedBy === 'llm_confirmed'
          ? `Confirmed and saved AI-drafted CoT summary for ${node.code}.`
          : `Saved CoT summary for ${node.code}.`
      );
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Unable to save CoT summary.');
    } finally {
      setSaving(false);
    }
  }

  async function handleRequestAiDraft() {
    setDraftingAi(true);
    try {
      const res = await api.draftCoTSummaryWithAI(node.id);
      setPendingAiDraft(res.draftBullets);
    } catch (err) {
      onNotify(
        'error',
        err instanceof Error
          ? err.message
          : 'AI summary draft requires unanimous approval for the summary capability.'
      );
    } finally {
      setDraftingAi(false);
    }
  }

  const bulletsToDisplay = editing ? draftBullets : savedBullets;

  return (
    <section className="space-y-3 pt-4 border-t border-slate-200">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-800">
              CoT Summary
            </h3>
            <span className="px-1.5 py-0.5 rounded border border-slate-200 bg-slate-50 text-[10px] font-mono text-slate-600">
              {summary?.generatedBy === 'llm_confirmed' ? 'AI-draft · Human confirmed' : 'Human-authored'}
            </span>
          </div>

          {staleDelta > 0 && (
            <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-amber-200 bg-amber-50 text-[11px] font-medium text-amber-800">
              <AlertCircle className="w-3 h-3 shrink-0" />
              {staleDelta} new note{staleDelta === 1 ? '' : 's'} since last summary
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {!editing ? (
            <>
              <button
                type="button"
                onClick={beginEdit}
                className="px-2.5 py-1 text-[11px] font-medium rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 inline-flex items-center gap-1 cursor-pointer"
              >
                <Pencil className="w-3 h-3" />
                Edit
              </button>
              <button
                type="button"
                disabled={!aiApproved || draftingAi}
                onClick={() => void handleRequestAiDraft()}
                title={
                  aiApproved
                    ? 'Draft candidate bullets with AI (requires your explicit confirmation before overwriting)'
                    : 'AI summary drafting is OFF — requires unanimous team approval for "summary" capability'
                }
                className={`px-2.5 py-1 text-[11px] font-medium rounded-lg border inline-flex items-center gap-1 ${
                  aiApproved
                    ? 'border-blue-200 bg-blue-50 text-blue-800 hover:bg-blue-100 cursor-pointer'
                    : 'border-slate-200 bg-slate-50 text-slate-400 cursor-not-allowed'
                }`}
              >
                <Sparkles className="w-3 h-3" />
                {draftingAi
                  ? 'Drafting…'
                  : aiApproved
                    ? 'Draft / Refresh with AI'
                    : 'AI Off'}
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => {
                  setEditing(false);
                  setDraftBullets(savedBullets);
                }}
                className="px-2.5 py-1 text-[11px] font-medium rounded-lg text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => void saveHumanBullets(draftBullets, 'human')}
                className="px-2.5 py-1 text-[11px] font-semibold rounded-lg bg-blue-700 hover:bg-blue-800 text-white inline-flex items-center gap-1 disabled:opacity-50 cursor-pointer"
              >
                <Save className="w-3 h-3" />
                {saving ? 'Saving…' : 'Save'}
              </button>
            </>
          )}
        </div>
      </div>

      {/* Explicit Human Confirmation Panel for Optional AI Draft */}
      {pendingAiDraft && (
        <div className="rounded-xl border border-blue-300 bg-blue-50 p-3 space-y-2.5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="text-xs font-semibold text-blue-950">
                Review AI-Drafted Candidate Bullets (Not Saved Yet)
              </div>
              <p className="text-[11px] text-blue-800">
                Confirm explicitly to overwrite saved bullets, or cancel to keep your current summary unchanged.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setPendingAiDraft(null)}
              className="text-blue-700 hover:text-blue-950 cursor-pointer"
              aria-label="Dismiss AI draft"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <ul className="space-y-1.5 max-h-48 overflow-y-auto">
            {pendingAiDraft.map((b) => (
              <li
                key={b.id}
                className="bg-white border border-blue-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 space-y-0.5"
              >
                <div className="flex items-center gap-1.5 text-[10px] font-mono">
                  <span className="uppercase text-slate-500">{b.section.replace('_', ' ')}</span>
                  {b.tag && (
                    <span className={`px-1 py-0.2 rounded border ${COT_TAG_META[b.tag].pillClass}`}>
                      {COT_TAG_META[b.tag].bracket}
                    </span>
                  )}
                </div>
                <p>{b.text}</p>
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap justify-end gap-2">
            <button
              type="button"
              onClick={() => setPendingAiDraft(null)}
              className="px-2.5 py-1 text-[11px] font-medium text-slate-700 bg-white border border-slate-200 rounded-lg cursor-pointer"
            >
              Keep Current
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => void saveHumanBullets(pendingAiDraft, 'llm_confirmed')}
              className="px-3 py-1 text-[11px] font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
            >
              <Check className="w-3 h-3" />
              Confirm &amp; Overwrite
            </button>
          </div>
        </div>
      )}

      {/* Structured 5-Section Bullets */}
      {!editing && bulletsToDisplay.length === 0 ? (
        <p className="text-xs text-slate-500 bg-slate-50 border border-dashed border-slate-200 rounded-lg p-3">
          No CoT summary bullets yet. Click <strong>Edit</strong> to record structured status bullets manually, or append a redacted voice note.
        </p>
      ) : (
        <div className="space-y-3">
          {COT_SECTIONS.map((sec) => {
            const items = bulletsToDisplay.filter((b) => b.section === sec.id);
            if (!editing && items.length === 0) return null;
            if (editing && items.length === 0) return null;

            return (
              <div key={sec.id} className="space-y-1.5">
                <div className="text-[11px] font-semibold text-slate-600">{sec.label}</div>
                <ul className="space-y-1.5">
                  {items.map((b) => (
                    <li
                      key={b.id}
                      className="rounded-lg border border-slate-200 bg-slate-50/70 px-2.5 py-2 text-xs space-y-1.5"
                    >
                      {editing ? (
                        <div className="space-y-1.5">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <select
                              value={b.section}
                              onChange={(e) =>
                                updateDraftBullet(b.id, {
                                  section: e.target.value as CoTSection,
                                })
                              }
                              className="px-1.5 py-0.5 text-[10px] bg-white border border-slate-200 rounded"
                            >
                              {COT_SECTIONS.map((opt) => (
                                <option key={opt.id} value={opt.id}>
                                  {opt.label}
                                </option>
                              ))}
                            </select>
                            <select
                              value={b.tag ?? ''}
                              onChange={(e) =>
                                updateDraftBullet(b.id, {
                                  tag: (e.target.value || undefined) as CoTStatusTag | undefined,
                                })
                              }
                              className="px-1.5 py-0.5 text-[10px] font-mono bg-white border border-slate-200 rounded"
                            >
                              <option value="">No tag</option>
                              {COT_TAG_LIST.map((t) => (
                                <option key={t} value={t}>
                                  {COT_TAG_META[t].bracket}
                                </option>
                              ))}
                            </select>
                            <button
                              type="button"
                              onClick={() => removeDraftBullet(b.id)}
                              className="ml-auto text-rose-600 hover:text-rose-800 cursor-pointer"
                              aria-label="Remove bullet"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <textarea
                            rows={2}
                            value={b.text}
                            onChange={(e) => updateDraftBullet(b.id, { text: e.target.value })}
                            className="w-full px-2 py-1 text-xs bg-white border border-slate-200 rounded focus:outline-none focus:ring-1 focus:ring-blue-600"
                          />
                        </div>
                      ) : (
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            {b.tag && (
                              <span
                                className={`px-1.5 py-0.5 rounded border text-[10px] font-mono font-semibold ${COT_TAG_META[b.tag].pillClass}`}
                              >
                                {COT_TAG_META[b.tag].bracket}
                              </span>
                            )}
                            {b.sourceVoiceNoteId && (
                              <span className="inline-flex items-center gap-0.5 text-[10px] font-mono text-slate-500">
                                <Mic className="w-2.5 h-2.5" />
                                voice note
                              </span>
                            )}
                          </div>
                          <p className="text-slate-800 leading-relaxed whitespace-pre-wrap">
                            {b.text}
                          </p>
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      )}

      {/* Add Bullet Row in Edit Mode */}
      {editing && (
        <div className="rounded-lg border border-dashed border-slate-300 bg-white p-2.5 space-y-2">
          <div className="grid grid-cols-2 gap-1.5">
            <select
              aria-label="Bullet section"
              value={newSection}
              onChange={(e) => setNewSection(e.target.value as CoTSection)}
              className="px-2 py-1 text-[11px] bg-slate-50 border border-slate-200 rounded"
            >
              {COT_SECTIONS.map((sec) => (
                <option key={sec.id} value={sec.id}>
                  {sec.label}
                </option>
              ))}
            </select>
            <select
              aria-label="Bullet status tag"
              value={newTag}
              onChange={(e) => setNewTag(e.target.value as CoTStatusTag | '')}
              className="px-2 py-1 text-[11px] font-mono bg-slate-50 border border-slate-200 rounded"
            >
              <option value="">No tag</option>
              {COT_TAG_LIST.map((t) => (
                <option key={t} value={t}>
                  {COT_TAG_META[t].bracket}
                </option>
              ))}
            </select>
          </div>
          <div className="flex gap-1.5">
            <input
              type="text"
              value={newText}
              onChange={(e) => setNewText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addDraftBullet();
                }
              }}
              placeholder={
                COT_SECTIONS.find((s) => s.id === newSection)?.placeholder ?? 'Add bullet…'
              }
              className="flex-1 px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded"
            />
            <button
              type="button"
              onClick={addDraftBullet}
              disabled={!newText.trim()}
              className="px-2.5 py-1.5 text-xs font-medium bg-slate-900 text-white rounded disabled:opacity-40 inline-flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add
            </button>
          </div>
        </div>
      )}

      {/* Footer Timestamp */}
      {summary && (
        <div className="text-[11px] text-slate-400 flex items-center justify-between pt-1">
          <span>
            Updated by {memberName(summary.updatedBy)} · {formatShortTime(summary.updatedAt)}
          </span>
          <span className="font-mono tabular-nums">{savedBullets.length} bullets</span>
        </div>
      )}
    </section>
  );
}
