import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  Copy,
  GitBranch,
  Plus,
  Save,
  Send,
  ShieldAlert,
  Sparkles,
  X,
} from 'lucide-react';
import type {
  AppStateSnapshot,
  ChatMessage,
  ReasoningLens,
  ReasoningNotebook,
  ReasoningStageId,
  ReasoningStageStatus,
} from '../types';
import { api } from '../lib/api';
import {
  EPISTEMIC_MARKERS,
  REASONING_LENSES,
  REASONING_STAGES,
  auditReasoningNotebook,
  formatNotebookAsMarkdown,
} from '../lib/reasoningProtocol';
import { formatShortTime } from './Avatar';

interface ReasoningViewProps {
  state: AppStateSnapshot;
  onFocusNode: (nodeId: string) => void;
  onNavigate: (tab: string) => void;
  onNotify: (tone: 'info' | 'error' | 'success', msg: string) => void;
  focusNodeId?: string;
  overlay?: boolean;
  onClose?: () => void;
}

const STATUS_STYLE: Record<ReasoningStageStatus, string> = {
  empty: 'text-slate-400 bg-slate-100',
  draft: 'text-slate-700 bg-slate-100',
  active: 'text-blue-700 bg-blue-50',
  stalled: 'text-amber-800 bg-amber-50',
  reviewed: 'text-emerald-700 bg-emerald-50',
};

const MARKER_BADGE: Record<string, string> = {
  '[UNVERIFIED]': 'bg-amber-50 text-amber-800 border-amber-200',
  '[CONJECTURE]': 'bg-blue-50 text-blue-800 border-blue-200',
  '[NEEDS CHECK]': 'bg-rose-50 text-rose-800 border-rose-200',
};

export function ReasoningView({
  state,
  onFocusNode,
  onNavigate,
  onNotify,
  focusNodeId,
  overlay = false,
  onClose,
}: ReasoningViewProps) {
  const currentUser = state.members.find((m) => m.id === state.currentMemberId) ?? state.members[0];
  const canEdit = currentUser.permissions.editOwnWorkspace || currentUser.permissions.editProofGraph;
  const canEditGraph = currentUser.permissions.editProofGraph;
  const canPost = currentUser.permissions.postMessages;

  const focusedNode = focusNodeId
    ? state.nodes.find((n) => n.id === focusNodeId)
    : undefined;

  const [notebooks, setNotebooks] = useState<ReasoningNotebook[]>(state.reasoningNotebooks ?? []);
  const scopedNotebooks = useMemo(
    () => (focusNodeId ? notebooks.filter((n) => n.targetNodeId === focusNodeId) : notebooks),
    [notebooks, focusNodeId]
  );

  const [selectedId, setSelectedId] = useState<string>(
    (focusNodeId
      ? (state.reasoningNotebooks ?? []).find((n) => n.targetNodeId === focusNodeId)?.id
      : state.reasoningNotebooks?.[0]?.id) ?? ''
  );
  const [activeStageId, setActiveStageId] = useState<ReasoningStageId>('orientation');
  const [saving, setSaving] = useState(false);
  const [drafting, setDrafting] = useState(false);
  const [draftError, setDraftError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  // Sync when WebSocket delivers notebook updates
  useEffect(() => {
    if (Array.isArray(state.reasoningNotebooks) && state.reasoningNotebooks.length > 0) {
      setNotebooks(state.reasoningNotebooks);
    }
  }, [state.reasoningNotebooks]);

  // Keep selected notebook valid whenever focusNodeId or scoped list changes
  useEffect(() => {
    setSelectedId((prev) =>
      prev && scopedNotebooks.some((n) => n.id === prev)
        ? prev
        : scopedNotebooks[0]?.id ?? ''
    );
  }, [focusNodeId, scopedNotebooks]);

  // Also fetch fresh notebooks on mount in case state predated seed
  useEffect(() => {
    api
      .listReasoning()
      .then((res) => {
        if (res.notebooks.length > 0) {
          setNotebooks(res.notebooks);
        }
      })
      .catch(() => {
        // Keep existing state snapshot notebooks
      });
  }, []);

  const selected = scopedNotebooks.find((n) => n.id === selectedId) ?? scopedNotebooks[0] ?? null;
  const activeStageMeta =
    REASONING_STAGES.find((s) => s.id === activeStageId) ?? REASONING_STAGES[0];

  // Editable draft buffers for active notebook
  const [problemStatement, setProblemStatement] = useState('');
  const [teamContext, setTeamContext] = useState('');
  const [lens, setLens] = useState<ReasoningLens>('analyst');
  const [stageContent, setStageContent] = useState('');
  const [stageStatus, setStageStatus] = useState<ReasoningStageStatus>('empty');
  const [handoff, setHandoff] = useState<ReasoningNotebook['handoff']>({
    solid: '',
    bottleneck: '',
    questions: '',
    nextStep: '',
  });
  const [handoffChannel, setHandoffChannel] = useState<ChatMessage['channel']>('general');
  const [sharingHandoff, setSharingHandoff] = useState(false);

  // New notebook modal state
  const [showCreate, setShowCreate] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newNodeId, setNewNodeId] = useState(focusNodeId ?? state.nodes[0]?.id ?? '');
  const [newLens, setNewLens] = useState<ReasoningLens>('analyst');
  const [newProblem, setNewProblem] = useState('');
  const [newContext, setNewContext] = useState('');
  const [creating, setCreating] = useState(false);

  function openCreatePrefilled() {
    if (focusedNode) {
      setNewNodeId(focusedNode.id);
      setNewTitle(`${focusedNode.code} · ${focusedNode.label}`.slice(0, 150));
      setNewProblem(
        `${focusedNode.label}${focusedNode.notes ? ` — ${focusedNode.notes}` : ''}`.slice(0, 1900)
      );
      setNewContext(
        `Proof node ${focusedNode.code} (${focusedNode.type.replace('_', ' ')}, ${focusedNode.status}). Lean anchor: ${focusedNode.leanSignature}`.slice(0, 1900)
      );
    } else {
      setNewNodeId(state.nodes[0]?.id ?? '');
    }
    setShowCreate(true);
  }

  // Promote-to-mind-map inline drawer
  const [promoteDraft, setPromoteDraft] = useState<{
    label: string;
    type: 'lemma' | 'conjecture' | 'dead_end' | 'prior_art' | 'construction';
    connectRelation: 'depends_on' | 'supports' | 'contradicts' | 'analogy';
    notes: string;
  } | null>(null);
  const [promoting, setPromoting] = useState(false);

  const editorRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    if (!selected) return;
    setProblemStatement(selected.problemStatement);
    setTeamContext(selected.teamContext);
    setLens(selected.lens);
    setHandoff(selected.handoff);
    setDraftError(null);
  }, [selected?.id, selected?.updatedAt]);

  useEffect(() => {
    if (!selected) return;
    const entry = selected.stages[activeStageId];
    setStageContent(entry?.content ?? '');
    setStageStatus(entry?.status ?? 'empty');
    setDraftError(null);
  }, [selected?.id, activeStageId, selected?.updatedAt]);

  // Build live preview notebook so epistemic audit updates keystroke-by-keystroke
  const liveNotebook = useMemo<ReasoningNotebook | null>(() => {
    if (!selected) return null;
    return {
      ...selected,
      lens,
      problemStatement,
      teamContext,
      handoff,
      stages: {
        ...selected.stages,
        [activeStageId]: {
          ...selected.stages[activeStageId],
          content: stageContent,
          status: stageStatus,
        },
      },
    };
  }, [selected, lens, problemStatement, teamContext, handoff, activeStageId, stageContent, stageStatus]);

  const audit = useMemo(
    () => (liveNotebook ? auditReasoningNotebook(liveNotebook) : null),
    [liveNotebook]
  );

  const targetNode = selected?.targetNodeId
    ? state.nodes.find((n) => n.id === selected.targetNodeId)
    : undefined;

  function insertMarker(tag: string) {
    if (!canEdit) return;
    const el = editorRef.current;
    if (!el) {
      setStageContent((prev) => `${prev}${prev && !prev.endsWith('\n') ? '\n' : ''}- ${tag} `);
      return;
    }
    const start = el.selectionStart ?? stageContent.length;
    const end = el.selectionEnd ?? start;
    const prefix = start > 0 && stageContent[start - 1] !== '\n' && stageContent[start - 1] !== ' ' ? ' ' : '';
    const insertion = `${prefix}${tag} `;
    const next = stageContent.slice(0, start) + insertion + stageContent.slice(end);
    setStageContent(next);
    requestAnimationFrame(() => {
      el.focus();
      const pos = start + insertion.length;
      el.setSelectionRange(pos, pos);
    });
  }

  async function handleSaveStage(statusOverride?: ReasoningStageStatus) {
    if (!selected || !canEdit) return;
    setSaving(true);
    try {
      const nextStatus =
        statusOverride ??
        (stageContent.trim()
          ? stageStatus === 'empty'
            ? 'draft'
            : stageStatus
          : 'empty');
      const res = await api.updateReasoning(selected.id, {
        lens,
        problemStatement,
        teamContext,
        stageUpdate: {
          stageId: activeStageId,
          content: stageContent,
          status: nextStatus,
        },
        handoff,
      });
      setNotebooks((prev) => prev.map((n) => (n.id === res.notebook.id ? res.notebook : n)));
      setStageStatus(res.notebook.stages[activeStageId].status);
      onNotify('success', `Saved Stage ${activeStageMeta.order} (${activeStageMeta.shortTitle}) and logged to audit trail.`);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Unable to save reasoning stage.');
    } finally {
      setSaving(false);
    }
  }

  async function handleCreateNotebook(e: React.FormEvent) {
    e.preventDefault();
    if (!newTitle.trim() || !newProblem.trim()) return;
    setCreating(true);
    try {
      const res = await api.createReasoning({
        title: newTitle.trim(),
        targetNodeId: newNodeId || undefined,
        lens: newLens,
        problemStatement: newProblem.trim(),
        teamContext: newContext.trim(),
      });
      setNotebooks((prev) => [res.notebook, ...prev]);
      setSelectedId(res.notebook.id);
      setActiveStageId('orientation');
      setShowCreate(false);
      setNewTitle('');
      setNewProblem('');
      setNewContext('');
      onNotify('success', `Opened 7-stage notebook "${res.notebook.title}".`);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Unable to create notebook.');
    } finally {
      setCreating(false);
    }
  }

  async function handleDraftWithAi() {
    if (!selected) return;
    setDrafting(true);
    setDraftError(null);
    try {
      const res = await api.draftReasoningStage(selected.id, {
        stageId: activeStageId,
        stageTitle: activeStageMeta.title,
        stageSummary: activeStageMeta.summary,
      });
      setStageContent((prev) => (prev.trim() ? `${prev.trim()}\n\n${res.draft}` : res.draft));
      onNotify('success', `AI drafted exploratory bullets for Stage ${activeStageMeta.order}. Review and verify every marker before saving.`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to draft stage with AI.';
      setDraftError(
        msg.includes('AI OFF')
          ? 'AI drafting is currently OFF. Request and approve an AI governance proposal for "rag" on the Overview panel to enable AI-assisted reasoning drafts.'
          : msg.includes('Provider configuration required')
            ? 'Unanimous AI approval is active, but the provider API key (e.g., GEMINI_API_KEY) is not configured in the server environment yet.'
            : msg
      );
    } finally {
      setDrafting(false);
    }
  }

  function openPromoteFromMarker(excerpt: string, tag: string) {
    const clean = excerpt
      .replace(/\[(?:UNVERIFIED|CONJECTURE|NEEDS CHECK)\]/g, '')
      .replace(/^[-*•\s]+/, '')
      .trim();
    const label = clean.split(':')[0]?.trim().slice(0, 96) || clean.slice(0, 96);
    setPromoteDraft({
      label,
      type: tag === '[CONJECTURE]' ? 'conjecture' : 'lemma',
      connectRelation: 'depends_on',
      notes: clean.slice(0, 1000),
    });
  }

  async function handlePromoteSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selected || !promoteDraft) return;
    setPromoting(true);
    try {
      const res = await api.promoteReasoningNode(selected.id, promoteDraft);
      setPromoteDraft(null);
      onNotify('success', `Promoted ${res.node.code} "${res.node.label}" to the Proof Mind Map.`);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Unable to promote claim.');
    } finally {
      setPromoting(false);
    }
  }

  async function handleShareHandoff() {
    if (!selected || !canPost) return;
    const summaryLines = [
      `[7-Stage Handoff · ${selected.title}]`,
      `Solid: ${handoff.solid.trim() || 'Pending'}`,
      `Bottleneck: ${handoff.bottleneck.trim() || 'Pending'}`,
      `Questions: ${handoff.questions.trim() || 'None listed'}`,
      `Next step: ${handoff.nextStep.trim() || 'Pending'}`,
    ];
    const body = summaryLines.join('\n').slice(0, 1990);
    setSharingHandoff(true);
    try {
      await api.shareReasoningHandoff(selected.id, { channel: handoffChannel, body });
      onNotify('success', `Posted Stage 7 handoff brief to #${handoffChannel}.`);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Unable to post handoff brief.');
    } finally {
      setSharingHandoff(false);
    }
  }

  async function handleCopyMarkdown() {
    if (!liveNotebook) return;
    const md = formatNotebookAsMarkdown(liveNotebook, state.activeProject.code, targetNode?.code);
    try {
      await navigator.clipboard.writeText(md);
      setCopied(true);
      onNotify('info', 'Copied 7-stage research brief as Markdown.');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      onNotify('error', 'Clipboard unavailable in this browser context.');
    }
  }

  const authorName = (id: string) => state.members.find((m) => m.id === id)?.shortName ?? id;

  return (
    <div className={overlay ? 'space-y-5' : 'space-y-6 max-w-[1320px]'}>
      {/* Header Bar */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-4 border-b border-slate-200">
        <div className="space-y-1.5">
          <div className="text-xs text-slate-500 font-medium">
            {focusedNode
              ? `Node Reasoning Overlay · ${focusedNode.code} (${focusedNode.type.replace('_', ' ')})`
              : 'Structured Exploratory Reasoning · 7-Stage Protocol'}
          </div>
          <h1 className={overlay ? 'text-xl sm:text-2xl font-semibold tracking-tight text-slate-900' : 'text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900'}>
            {focusedNode ? `${focusedNode.code}: ${focusedNode.label}` : 'Research Reasoning Protocol'}
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 max-w-2xl">
            Document honest chain-of-thought from orientation through friction logs and handoffs.
            Every unverified claim is tracked explicitly with <span className="font-mono text-xs">[UNVERIFIED]</span>,{' '}
            <span className="font-mono text-xs">[CONJECTURE]</span>, and{' '}
            <span className="font-mono text-xs">[NEEDS CHECK]</span> markers, and hand-waving phrases are flagged automatically.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => void handleCopyMarkdown()}
            disabled={!liveNotebook}
            className="px-3.5 py-2 text-xs font-medium bg-white border border-slate-300 text-slate-800 hover:bg-slate-50 rounded-lg inline-flex items-center gap-1.5 disabled:opacity-50"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? 'Copied Markdown' : 'Copy Brief'}
          </button>
          <button
            type="button"
            onClick={openCreatePrefilled}
            disabled={!canEdit}
            className="px-3.5 py-2 text-xs font-medium bg-slate-900 text-white hover:bg-slate-800 rounded-lg inline-flex items-center gap-1.5 disabled:opacity-50"
          >
            <Plus className="w-3.5 h-3.5" />
            {focusedNode ? `New for ${focusedNode.code}` : 'New Notebook'}
          </button>
          {overlay && onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close reasoning overlay"
              className="px-3 py-2 text-xs font-medium bg-slate-100 text-slate-800 hover:bg-slate-200 rounded-lg inline-flex items-center gap-1.5"
            >
              <X className="w-3.5 h-3.5" />
              Close
            </button>
          )}
        </div>
      </div>

      {/* Notebook Selector */}
      {scopedNotebooks.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          {scopedNotebooks.map((nb) => {
            const active = nb.id === selected?.id;
            const node = nb.targetNodeId ? state.nodes.find((n) => n.id === nb.targetNodeId) : undefined;
            return (
              <button
                key={nb.id}
                onClick={() => setSelectedId(nb.id)}
                className={`px-3.5 py-2 rounded-lg border text-left text-xs transition-colors ${
                  active
                    ? 'bg-slate-900 border-slate-900 text-white'
                    : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                <div className="font-medium truncate max-w-[300px]">{nb.title}</div>
                <div className={`text-[11px] font-mono mt-0.5 ${active ? 'text-slate-300' : 'text-slate-500'}`}>
                  {node ? `${node.code} · ` : ''}
                  {REASONING_LENSES.find((l) => l.id === nb.lens)?.label ?? nb.lens}
                </div>
              </button>
            );
          })}
        </div>
      )}

      {!selected || !liveNotebook || !audit ? (
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-center space-y-4">
          <div className="space-y-1.5 max-w-md mx-auto">
            <h2 className="text-lg font-semibold text-slate-900">
              {focusedNode
                ? `No reasoning protocol for ${focusedNode.code} yet`
                : 'No reasoning notebooks yet'}
            </h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              {focusedNode
                ? `Launch a dedicated 7-stage exploratory notebook linked to "${focusedNode.label}" to track unverified steps, toy cases, literature checks, and team handoffs right from this node.`
                : 'Create a notebook to start a 7-stage proof exploration.'}
            </p>
          </div>
          {canEdit && (
            <button
              type="button"
              onClick={openCreatePrefilled}
              className="px-4 py-2 text-xs font-medium bg-blue-700 text-white hover:bg-blue-800 rounded-lg inline-flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              {focusedNode ? `Start 7-Stage Protocol for ${focusedNode.code}` : 'Create Notebook'}
            </button>
          )}
        </div>
      ) : (
        <>
          {/* Problem Statement & Lens Context Strip */}
          <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2.5 text-xs text-slate-600">
                {targetNode && (
                  <button
                    type="button"
                    onClick={() => onFocusNode(targetNode.id)}
                    className="inline-flex items-center gap-1.5 font-mono font-medium text-blue-700 bg-blue-50 border border-blue-200 px-2.5 py-1 rounded-md hover:bg-blue-100"
                  >
                    <GitBranch className="w-3.5 h-3.5" />
                    {targetNode.code} · {targetNode.label}
                  </button>
                )}
                <span className="font-mono text-slate-500 tabular-nums">
                  {audit.completedStages}/{audit.totalStages} stages populated
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono text-slate-500 tabular-nums">
                  Updated {formatShortTime(selected.updatedAt)}
                </span>
              </div>

              <label className="flex items-center gap-2 text-xs text-slate-600">
                <span>Primary Lens</span>
                <select
                  value={lens}
                  disabled={!canEdit}
                  onChange={(e) => setLens(e.target.value as ReasoningLens)}
                  className="px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-900"
                >
                  {REASONING_LENSES.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label htmlFor="nb-problem" className="text-[11px] font-medium uppercase tracking-wide text-slate-500">
                  Problem Statement
                </label>
                <textarea
                  id="nb-problem"
                  value={problemStatement}
                  onChange={(e) => setProblemStatement(e.target.value)}
                  disabled={!canEdit}
                  rows={2}
                  className="w-full p-2.5 text-xs leading-relaxed bg-slate-50 border border-slate-200 rounded-lg text-slate-900 disabled:text-slate-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="nb-context" className="text-[11px] font-medium uppercase tracking-wide text-slate-500">
                  Current Team Context / Partial Results
                </label>
                <textarea
                  id="nb-context"
                  value={teamContext}
                  onChange={(e) => setTeamContext(e.target.value)}
                  disabled={!canEdit}
                  rows={2}
                  className="w-full p-2.5 text-xs leading-relaxed bg-slate-50 border border-slate-200 rounded-lg text-slate-900 disabled:text-slate-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                />
              </div>
            </div>
          </section>

          {/* 3-Column Workflow: Stage Stepper (3) | Active Stage Editor (5) | Live Epistemic Audit (4) */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
            {/* Stage Stepper */}
            <nav aria-label="Reasoning stages" className="xl:col-span-3 space-y-1.5">
              {REASONING_STAGES.map((stage) => {
                const entry = liveNotebook.stages[stage.id];
                const isActive = stage.id === activeStageId;
                const stageWarnings = audit.warnings.filter((w) => w.stageId === stage.id).length;
                const stageMarkers = audit.markers.filter((m) => m.stageId === stage.id).length;
                const status = entry?.status ?? 'empty';
                return (
                  <button
                    key={stage.id}
                    type="button"
                    onClick={() => setActiveStageId(stage.id)}
                    className={`w-full text-left p-3 rounded-xl border transition-colors ${
                      isActive
                        ? 'bg-white border-blue-600 ring-1 ring-blue-600/20'
                        : 'bg-white border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[11px] font-semibold text-slate-500">
                        Stage {stage.order}
                      </span>
                      <span className={`px-1.5 py-0.5 rounded text-[10px] font-medium capitalize ${STATUS_STYLE[status]}`}>
                        {status}
                      </span>
                    </div>
                    <div className="text-xs font-semibold text-slate-900 mt-1">
                      {stage.shortTitle}
                    </div>
                    <div className="flex items-center gap-2 mt-1.5 text-[11px] font-mono text-slate-500">
                      <span>{stageMarkers} tag{stageMarkers === 1 ? '' : 's'}</span>
                      {stageWarnings > 0 && (
                        <span className="text-rose-700 inline-flex items-center gap-0.5">
                          <AlertTriangle className="w-3 h-3" />
                          {stageWarnings}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </nav>

            {/* Active Stage Editor */}
            <section className="xl:col-span-5 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-slate-100">
                <div className="space-y-1">
                  <div className="font-mono text-[11px] text-blue-700 font-semibold">
                    STAGE {activeStageMeta.order} OF 7
                  </div>
                  <h2 className="text-lg font-semibold text-slate-900">
                    {activeStageMeta.title}
                  </h2>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {activeStageMeta.summary}
                  </p>
                </div>

                <select
                  aria-label="Stage status"
                  value={stageStatus}
                  disabled={!canEdit}
                  onChange={(e) => setStageStatus(e.target.value as ReasoningStageStatus)}
                  className="px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-800 capitalize"
                >
                  {(['empty', 'draft', 'active', 'stalled', 'reviewed'] as ReasoningStageStatus[]).map(
                    (s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    )
                  )}
                </select>
              </div>

              {/* Checklist Prompts */}
              <div className="bg-slate-50 border border-slate-200/80 rounded-lg p-3 space-y-1.5">
                <div className="text-[11px] font-semibold text-slate-700">Stage Discipline Checks</div>
                <ul className="space-y-1 text-xs text-slate-600 list-disc pl-4">
                  {activeStageMeta.checklist.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </div>

              {/* Epistemic Marker Insert Toolbar */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  {EPISTEMIC_MARKERS.map((m) => (
                    <button
                      key={m.tag}
                      type="button"
                      disabled={!canEdit}
                      onClick={() => insertMarker(m.tag)}
                      title={m.desc}
                      className={`px-2 py-1 rounded border text-[11px] font-mono font-medium transition-opacity hover:opacity-80 disabled:opacity-40 ${MARKER_BADGE[m.tag]}`}
                    >
                      + {m.tag}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => void handleDraftWithAi()}
                  disabled={drafting || !canEdit}
                  className="px-2.5 py-1 text-[11px] font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded-md hover:bg-blue-100 inline-flex items-center gap-1 disabled:opacity-50"
                >
                  <Sparkles className="w-3 h-3" />
                  {drafting ? 'Drafting…' : 'Draft w/ AI'}
                </button>
              </div>

              {draftError && (
                <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900 leading-relaxed flex items-start gap-2">
                  <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
                  <span>{draftError}</span>
                </div>
              )}

              <textarea
                ref={editorRef}
                aria-label={`${activeStageMeta.title} notes`}
                value={stageContent}
                onChange={(e) => setStageContent(e.target.value)}
                disabled={!canEdit}
                rows={activeStageId === 'handoff' ? 4 : 13}
                placeholder={activeStageMeta.placeholder}
                className="w-full p-3.5 text-xs leading-relaxed font-mono bg-white border border-slate-200 rounded-lg text-slate-900 disabled:bg-slate-50 disabled:text-slate-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 resize-y"
              />

              {/* Structured Stage 7 Handoff Brief */}
              {activeStageId === 'handoff' && (
                <div className="space-y-3 pt-2 border-t border-slate-100">
                  <div className="text-xs font-semibold text-slate-900">
                    Structured Collaborative Handoff Brief
                  </div>
                  {(
                    [
                      { key: 'solid', label: 'What appears solid (and why)' },
                      { key: 'bottleneck', label: 'Exact open gap / bottleneck blocking progress' },
                      { key: 'questions', label: 'Questions for teammates (subfield / lit / compute / Lean)' },
                      { key: 'nextStep', label: 'Next concrete step to test' },
                    ] as const
                  ).map((field) => (
                    <div key={field.key} className="space-y-1">
                      <label htmlFor={`handoff-${field.key}`} className="text-[11px] font-medium text-slate-600">
                        {field.label}
                      </label>
                      <textarea
                        id={`handoff-${field.key}`}
                        value={handoff[field.key]}
                        disabled={!canEdit}
                        onChange={(e) =>
                          setHandoff((prev) => ({ ...prev, [field.key]: e.target.value }))
                        }
                        rows={2}
                        className="w-full p-2.5 text-xs leading-relaxed bg-slate-50 border border-slate-200 rounded-lg text-slate-900 disabled:text-slate-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                      />
                    </div>
                  ))}

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <select
                      aria-label="Communications channel"
                      value={handoffChannel}
                      onChange={(e) => setHandoffChannel(e.target.value as ChatMessage['channel'])}
                      className="px-2.5 py-2 text-xs bg-white border border-slate-200 rounded-lg text-slate-800"
                    >
                      <option value="general">#general</option>
                      <option value="formalization">#formalization</option>
                      <option value="literature">#literature</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => void handleShareHandoff()}
                      disabled={!canPost || sharingHandoff}
                      className="px-3.5 py-2 text-xs font-medium bg-blue-700 text-white hover:bg-blue-800 rounded-lg inline-flex items-center gap-1.5 disabled:opacity-50"
                    >
                      <Send className="w-3.5 h-3.5" />
                      {sharingHandoff ? 'Posting…' : 'Post Handoff to Comms'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigate('comms')}
                      className="px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
                    >
                      Open Comms
                    </button>
                  </div>
                </div>
              )}

              {/* Footer Save Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100">
                <div className="text-[11px] text-slate-500">
                  Last edited by {authorName(selected.stages[activeStageId]?.updatedById ?? selected.createdById)}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={!canEdit || saving}
                    onClick={() => void handleSaveStage('reviewed')}
                    className="px-3 py-2 text-xs font-medium bg-white border border-slate-300 text-slate-800 hover:bg-slate-50 rounded-lg disabled:opacity-50"
                  >
                    Mark Reviewed
                  </button>
                  <button
                    type="button"
                    disabled={!canEdit || saving}
                    onClick={() => void handleSaveStage()}
                    className="px-4 py-2 text-xs font-medium bg-slate-900 text-white hover:bg-slate-800 rounded-lg inline-flex items-center gap-1.5 disabled:opacity-50"
                  >
                    <Save className="w-3.5 h-3.5" />
                    {saving ? 'Saving…' : 'Save Stage'}
                  </button>
                </div>
              </div>
            </section>

            {/* Right Rail: Live Epistemic Audit & Marker Ledger */}
            <aside className="xl:col-span-4 space-y-5">
              {/* Summary Card */}
              <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
                <h3 className="text-base font-semibold text-slate-900">
                  Live Epistemic Audit
                </h3>

                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200/80">
                    <div className="text-lg font-semibold font-mono tabular-nums text-amber-900">
                      {audit.counts.unverified}
                    </div>
                    <div className="text-[10px] font-medium text-amber-800">Unverified</div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-blue-50 border border-blue-200/80">
                    <div className="text-lg font-semibold font-mono tabular-nums text-blue-900">
                      {audit.counts.conjecture}
                    </div>
                    <div className="text-[10px] font-medium text-blue-800">Conjectures</div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200/80">
                    <div className="text-lg font-semibold font-mono tabular-nums text-rose-900">
                      {audit.counts.needsCheck}
                    </div>
                    <div className="text-[10px] font-medium text-rose-800">Needs Check</div>
                  </div>
                </div>

                {/* Hand-Waving Warnings */}
                <div className="space-y-2 pt-2 border-t border-slate-100">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-800">Hand-Waving Scan</span>
                    <span
                      className={`font-mono text-[11px] font-medium ${
                        audit.warnings.length > 0 ? 'text-rose-700' : 'text-emerald-700'
                      }`}
                    >
                      {audit.warnings.length === 0 ? 'Clean' : `${audit.warnings.length} flagged`}
                    </span>
                  </div>
                  {audit.warnings.length === 0 ? (
                    <p className="text-xs text-slate-500 leading-relaxed">
                      No hand-waving phrases ("clearly", "obviously", "it follows easily", "trivially") detected across any stage.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {audit.warnings.map((w, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setActiveStageId(w.stageId)}
                          className="w-full text-left p-2.5 rounded-lg bg-rose-50 border border-rose-200 hover:bg-rose-100/70 transition-colors space-y-0.5"
                        >
                          <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-rose-800">
                            <span>"{w.phrase}"</span>
                            <span>Stage {w.stageOrder}</span>
                          </div>
                          <p className="text-[11px] text-rose-900/90 leading-snug line-clamp-2">
                            {w.excerpt}
                          </p>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Extracted Marker Ledger + Promote to Mind Map */}
              <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-semibold text-slate-900">
                    Open Claims Ledger ({audit.markers.length})
                  </h3>
                  <button
                    type="button"
                    disabled={!canEditGraph}
                    onClick={() =>
                      setPromoteDraft({
                        label: '',
                        type: 'conjecture',
                        connectRelation: 'depends_on',
                        notes: `From Stage ${activeStageMeta.order} of "${selected.title}".`,
                      })
                    }
                    className="text-[11px] font-medium text-blue-700 hover:underline disabled:opacity-40"
                  >
                    + Add to Map
                  </button>
                </div>

                {audit.markers.length === 0 ? (
                  <p className="text-xs text-slate-500">
                    Insert <span className="font-mono">[UNVERIFIED]</span>, <span className="font-mono">[CONJECTURE]</span>, or{' '}
                    <span className="font-mono">[NEEDS CHECK]</span> tags to populate the team verification ledger.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100 max-h-[380px] overflow-y-auto pr-1">
                    {audit.markers.map((m, idx) => (
                      <div key={idx} className="py-2.5 space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className={`px-1.5 py-0.5 rounded border text-[10px] font-mono font-medium ${MARKER_BADGE[m.tag]}`}>
                            {m.tag}
                          </span>
                          <button
                            type="button"
                            onClick={() => setActiveStageId(m.stageId)}
                            className="text-[11px] font-mono text-slate-500 hover:text-slate-900"
                          >
                            Stage {m.stageOrder} · {m.stageTitle}
                          </button>
                        </div>
                        <p className="text-xs text-slate-700 leading-snug">
                          {m.excerpt}
                        </p>
                        {canEditGraph && (
                          <button
                            type="button"
                            onClick={() => openPromoteFromMarker(m.excerpt, m.tag)}
                            className="inline-flex items-center gap-1 text-[11px] font-medium text-blue-700 hover:text-blue-900"
                          >
                            Promote to Mind Map
                            <ArrowRight className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {promoteDraft && (
                  <form
                    onSubmit={handlePromoteSubmit}
                    className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 space-y-2.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-900">
                        Promote to Proof Mind Map
                      </span>
                      <button
                        type="button"
                        aria-label="Cancel promote"
                        onClick={() => setPromoteDraft(null)}
                        className="text-slate-500 hover:text-slate-800"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <input
                      required
                      value={promoteDraft.label}
                      onChange={(e) => setPromoteDraft({ ...promoteDraft, label: e.target.value })}
                      placeholder="Concise claim or lemma title"
                      className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-md"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <select
                        value={promoteDraft.type}
                        onChange={(e) =>
                          setPromoteDraft({
                            ...promoteDraft,
                            type: e.target.value as typeof promoteDraft.type,
                          })
                        }
                        className="px-2 py-1.5 text-xs bg-white border border-slate-200 rounded-md"
                      >
                        <option value="conjecture">Conjecture</option>
                        <option value="lemma">Lemma</option>
                        <option value="dead_end">Dead End</option>
                        <option value="construction">Construction</option>
                        <option value="prior_art">Prior Art</option>
                      </select>
                      <select
                        value={promoteDraft.connectRelation}
                        onChange={(e) =>
                          setPromoteDraft({
                            ...promoteDraft,
                            connectRelation: e.target.value as typeof promoteDraft.connectRelation,
                          })
                        }
                        className="px-2 py-1.5 text-xs bg-white border border-slate-200 rounded-md"
                      >
                        <option value="depends_on">depends on</option>
                        <option value="supports">supports</option>
                        <option value="contradicts">contradicts</option>
                        <option value="analogy">analogy</option>
                      </select>
                    </div>
                    <button
                      type="submit"
                      disabled={promoting}
                      className="w-full py-1.5 text-xs font-medium bg-blue-700 text-white hover:bg-blue-800 rounded-md disabled:opacity-50"
                    >
                      {promoting ? 'Creating node…' : `Create node${targetNode ? ` linked to ${targetNode.code}` : ''}`}
                    </button>
                  </form>
                )}
              </div>
            </aside>
          </div>
        </>
      )}

      {/* New Notebook Modal */}
      {showCreate && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/40 p-4">
          <form
            onSubmit={handleCreateNotebook}
            className="w-full max-w-lg bg-white border border-slate-200 rounded-xl p-6 space-y-4 shadow-lg"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-slate-900">
                New 7-Stage Reasoning Notebook
              </h2>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setShowCreate(false)}
                className="p-1 text-slate-500 hover:text-slate-900"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-1">
              <label htmlFor="new-nb-title" className="text-xs font-medium text-slate-700">
                Notebook Title
              </label>
              <input
                id="new-nb-title"
                required
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="e.g., LEM-5 · Explicit Helfgott Triple Product Constant"
                className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label htmlFor="new-nb-node" className="text-xs font-medium text-slate-700">
                  Linked Proof Node
                </label>
                <select
                  id="new-nb-node"
                  value={newNodeId}
                  onChange={(e) => setNewNodeId(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
                >
                  {state.nodes.map((n) => (
                    <option key={n.id} value={n.id}>
                      {n.code} · {n.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label htmlFor="new-nb-lens" className="text-xs font-medium text-slate-700">
                  Primary Mathematical Lens
                </label>
                <select
                  id="new-nb-lens"
                  value={newLens}
                  onChange={(e) => setNewLens(e.target.value as ReasoningLens)}
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
                >
                  {REASONING_LENSES.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="space-y-1">
              <label htmlFor="new-nb-problem" className="text-xs font-medium text-slate-700">
                Problem Statement
              </label>
              <textarea
                id="new-nb-problem"
                required
                rows={3}
                value={newProblem}
                onChange={(e) => setNewProblem(e.target.value)}
                placeholder="Conjecture, theorem to prove, counterexample search, or modeling question..."
                className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="new-nb-context" className="text-xs font-medium text-slate-700">
                Current Team Context / Partial Results (optional)
              </label>
              <textarea
                id="new-nb-context"
                rows={2}
                value={newContext}
                onChange={(e) => setNewContext(e.target.value)}
                placeholder="Known lemmas, prior attempts, or open subgoals..."
                className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={creating}
                className="px-4 py-2 text-xs font-medium bg-slate-900 text-white hover:bg-slate-800 rounded-lg disabled:opacity-50"
              >
                {creating ? 'Creating…' : 'Create Notebook'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
