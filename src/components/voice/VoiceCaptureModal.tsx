import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Lock,
  Mic,
  Send,
  ShieldCheck,
  Square,
  Trash2,
  Users,
  Volume2,
  X,
} from 'lucide-react';
import type {
  AppStateSnapshot,
  CoTSection,
  CoTStatusTag,
  VoiceNoteClientItem,
  VoiceNoteRoutingMode,
} from '../../types';
import { api } from '../../lib/api';
import { redactExpletives } from '../../lib/expletiveFilter';
import { formatShortTime } from '../Avatar';
import { COT_SECTIONS, COT_TAG_LIST, COT_TAG_META } from '../cot/cotConstants';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}
interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}
interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: SpeechRecognitionResultLike;
  };
}
interface SpeechRecognitionLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((ev: SpeechRecognitionEventLike) => void) | null;
  onerror: ((ev: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}
type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

const MATH_SYMBOLS = ['λ', 'α', 'β', 'γ', '∀', '∃', '∈', '⊆', '⇒', '⊢', '∑', '∞', '≤', '≥', '≠'];

export interface VoiceCaptureContext {
  workstreamId: string;
  workstreamTitle: string;
  view: string;
  nodeId?: string;
  nodeTitle?: string;
}

interface VoiceCaptureModalProps {
  open: boolean;
  initialTab?: 'capture' | 'archive';
  state: AppStateSnapshot;
  context: VoiceCaptureContext;
  voiceNotes: VoiceNoteClientItem[];
  onRefreshNotes: () => Promise<void>;
  onSaved: (note: VoiceNoteClientItem) => void;
  onNotify: (tone: 'info' | 'error' | 'success', msg: string) => void;
  onClose: () => void;
}

function getSpeechCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

function formatDuration(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  return `${m}:${String(s % 60).padStart(2, '0')}`;
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(new Error('Failed to encode audio recording.'));
    reader.readAsDataURL(blob);
  });
}

export function VoiceCaptureModal({
  open,
  initialTab = 'capture',
  state,
  context,
  voiceNotes,
  onRefreshNotes,
  onSaved,
  onNotify,
  onClose,
}: VoiceCaptureModalProps) {
  const [tab, setTab] = useState<'capture' | 'archive'>(initialTab);
  const [isRecording, setIsRecording] = useState(false);
  const [durationSec, setDurationSec] = useState(0);
  const [rawCaptured, setRawCaptured] = useState('');
  const [interimText, setInterimText] = useState('');
  const [editableText, setEditableText] = useState('');
  const [linkedNodeId, setLinkedNodeId] = useState(context.nodeId ?? '');
  const [routingMode, setRoutingMode] = useState<VoiceNoteRoutingMode>('private');
  const [recipientIds, setRecipientIds] = useState<string[]>([]);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [audioPreviewUrl, setAudioPreviewUrl] = useState<string | null>(null);
  const [audioMime, setAudioMime] = useState('audio/webm');
  const [sttError, setSttError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [appendToCoT, setAppendToCoT] = useState(false);
  const [cotSection, setCotSection] = useState<CoTSection>('current_focus');
  const [cotTag, setCotTag] = useState<CoTStatusTag | ''>('NEEDS_CHECK');
  const [appendingId, setAppendingId] = useState<string | null>(null);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const startedAtRef = useRef<number>(0);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const speechActiveRef = useRef(false);
  const finalAccumRef = useRef('');

  const speechSupported = useMemo(() => getSpeechCtor() !== null, []);
  const otherMembers = useMemo(
    () => state.members.filter((m) => m.id !== state.currentMemberId),
    [state.members, state.currentMemberId]
  );

  // Sync tab & default linked node whenever modal opens
  useEffect(() => {
    if (!open) return;
    setTab(initialTab);
    setLinkedNodeId(context.nodeId ?? '');
    void onRefreshNotes();
  }, [open, initialTab, context.nodeId, onRefreshNotes]);

  const stopTracksAndTimers = useCallback(() => {
    speechActiveRef.current = false;
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    try {
      recognitionRef.current?.stop();
    } catch {
      // ignore
    }
    recognitionRef.current = null;
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      try {
        recorderRef.current.stop();
      } catch {
        // ignore
      }
    }
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setIsRecording(false);
  }, []);

  // Clean up mic / blob URL on close or unmount
  useEffect(() => {
    if (!open) {
      stopTracksAndTimers();
    }
  }, [open, stopTracksAndTimers]);

  useEffect(() => {
    return () => {
      stopTracksAndTimers();
      if (audioPreviewUrl) URL.revokeObjectURL(audioPreviewUrl);
    };
  }, [audioPreviewUrl, stopTracksAndTimers]);

  const resetDraft = useCallback(() => {
    stopTracksAndTimers();
    if (audioPreviewUrl) URL.revokeObjectURL(audioPreviewUrl);
    setDurationSec(0);
    setRawCaptured('');
    setInterimText('');
    setEditableText('');
    finalAccumRef.current = '';
    setAudioBlob(null);
    setAudioPreviewUrl(null);
    setRoutingMode('private');
    setRecipientIds([]);
    setAppendToCoT(false);
    setSttError(null);
  }, [audioPreviewUrl, stopTracksAndTimers]);

  const startRecording = async () => {
    setSttError(null);
    chunksRef.current = [];
    if (audioPreviewUrl) {
      URL.revokeObjectURL(audioPreviewUrl);
      setAudioPreviewUrl(null);
    }
    setAudioBlob(null);
    finalAccumRef.current = editableText.trim() ? `${editableText.trim()} ` : '';
    setInterimText('');
    startedAtRef.current = Date.now();
    setDurationSec(0);
    setIsRecording(true);

    timerRef.current = setInterval(() => {
      setDurationSec((Date.now() - startedAtRef.current) / 1000);
    }, 250);

    // 1. Start original unedited audio capture strictly for author-only archive
    try {
      if (navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== 'undefined') {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        streamRef.current = stream;
        const preferredTypes = [
          'audio/webm;codecs=opus',
          'audio/webm',
          'audio/ogg;codecs=opus',
          'audio/mp4',
        ];
        const chosenMime =
          preferredTypes.find((t) => MediaRecorder.isTypeSupported?.(t)) ?? '';
        const recorder = chosenMime
          ? new MediaRecorder(stream, { mimeType: chosenMime })
          : new MediaRecorder(stream);
        setAudioMime(recorder.mimeType || chosenMime || 'audio/webm');
        recorder.ondataavailable = (ev) => {
          if (ev.data && ev.data.size > 0) chunksRef.current.push(ev.data);
        };
        recorder.onstop = () => {
          const blob = new Blob(chunksRef.current, {
            type: recorder.mimeType || chosenMime || 'audio/webm',
          });
          if (blob.size > 0) {
            setAudioBlob(blob);
            setAudioPreviewUrl(URL.createObjectURL(blob));
          }
          recorderRef.current = null;
        };
        recorderRef.current = recorder;
        recorder.start(250);
      }
    } catch {
      setSttError('Microphone access denied or unavailable. You can still type or paste notes below.');
    }

    // 2. Start direct browser Web Speech API (strictly LLM-independent)
    const SpeechCtor = getSpeechCtor();
    if (SpeechCtor) {
      try {
        const rec = new SpeechCtor();
        rec.continuous = true;
        rec.interimResults = true;
        rec.lang = 'en-GB';
        speechActiveRef.current = true;

        rec.onresult = (ev) => {
          let finalChunk = '';
          let interimChunk = '';
          for (let i = ev.resultIndex; i < ev.results.length; i++) {
            const res = ev.results[i];
            const phrase = res[0]?.transcript ?? '';
            if (res.isFinal) {
              finalChunk += phrase;
            } else {
              interimChunk += phrase;
            }
          }
          if (finalChunk) {
            finalAccumRef.current += finalChunk;
            // Immediately redact expletives before displaying anywhere in UI
            const cleanFinal = redactExpletives(finalAccumRef.current).text;
            setRawCaptured(cleanFinal);
            setEditableText(cleanFinal);
          }
          setInterimText(redactExpletives(interimChunk).text);
        };

        rec.onerror = (ev) => {
          if (ev.error && ev.error !== 'no-speech' && ev.error !== 'aborted') {
            setSttError(`Speech recognition notice (${ev.error}). Audio recording continues; edit text manually if needed.`);
          }
        };

        rec.onend = () => {
          if (speechActiveRef.current) {
            try {
              rec.start();
            } catch {
              // ignore restart error
            }
          }
        };

        recognitionRef.current = rec;
        rec.start();
      } catch {
        setSttError('Direct speech recognition could not start. Audio is recording — type your transcript below.');
      }
    } else {
      setSttError('Browser Speech Recognition is unavailable here. Audio records normally; type or paste transcript below.');
    }
  };

  const stopRecording = () => {
    const elapsed = (Date.now() - startedAtRef.current) / 1000;
    setDurationSec(Math.max(durationSec, elapsed));
    setInterimText('');
    stopTracksAndTimers();
  };

  const insertSymbol = (sym: string) => {
    const el = textareaRef.current;
    if (!el) {
      setEditableText((prev) => `${prev}${sym}`);
      return;
    }
    const start = el.selectionStart ?? editableText.length;
    const end = el.selectionEnd ?? editableText.length;
    const next = editableText.slice(0, start) + sym + editableText.slice(end);
    setEditableText(next);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start + sym.length, start + sym.length);
    });
  };

  const liveRedactedCheck = useMemo(() => redactExpletives(editableText), [editableText]);
  const liveRawCheck = useMemo(() => redactExpletives(rawCaptured || editableText), [rawCaptured, editableText]);

  const handleToggleRecipient = (id: string) => {
    setRecipientIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSave = async () => {
    const finalRedacted = redactExpletives(editableText.trim());
    if (!finalRedacted.text) {
      onNotify('error', 'Enter or dictate a thought before saving.');
      return;
    }
    if (routingMode === 'direct' && recipientIds.length === 0) {
      onNotify('error', 'Select at least one team recipient for direct messaging.');
      return;
    }

    setSaving(true);
    try {
      let audioBase64: string | undefined;
      if (audioBlob && audioBlob.size > 0) {
        if (audioBlob.size > 8 * 1024 * 1024) {
          throw new Error('Audio recording exceeds 8 MB limit.');
        }
        audioBase64 = await blobToBase64(audioBlob);
      }

      const selectedNode = linkedNodeId
        ? state.nodes.find((n) => n.id === linkedNodeId)
        : undefined;

      const res = await api.createVoiceNote({
        durationSec,
        workstreamId: context.workstreamId,
        workstreamTitle: context.workstreamTitle,
        context: {
          view: context.view,
          nodeId: selectedNode?.id,
          nodeTitle: selectedNode ? `${selectedNode.code}: ${selectedNode.label}` : undefined,
        },
        rawTranscript: redactExpletives(rawCaptured || editableText).text,
        finalTranscript: finalRedacted.text,
        routingMode,
        recipientIds: routingMode === 'direct' ? recipientIds : [],
        sttEngine: 'web_speech',
        audioBase64,
        audioMimeType: audioBase64 ? audioMime : undefined,
        ...(appendToCoT && selectedNode
          ? {
              appendToCoT: {
                nodeId: selectedNode.id,
                section: cotSection,
                tag: cotTag || undefined,
              },
            }
          : {}),
      });

      onSaved(res.note);
      resetDraft();
      setTab('archive');
      onNotify(
        'success',
        routingMode === 'private'
          ? 'Voice note saved privately to your archive.'
          : routingMode === 'direct'
            ? 'Redacted voice note sent directly to selected teammates (audio stays author-only).'
            : 'Redacted voice note shared with the team channel (audio stays author-only).'
      );
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Unable to save voice note.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteAudio = async (id: string) => {
    setDeletingId(id);
    try {
      await api.deleteVoiceNoteAudio(id);
      await onRefreshNotes();
      onNotify('info', 'Archived original audio permanently deleted.');
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Unable to delete audio.');
    } finally {
      setDeletingId(null);
    }
  };

  const handleAppendArchivedToCoT = async (note: VoiceNoteClientItem) => {
    if (!note.context.nodeId) return;
    setAppendingId(note.id);
    try {
      await api.appendVoiceToCoTSummary(note.context.nodeId, {
        voiceNoteId: note.id,
        section: cotSection,
        tag: cotTag || undefined,
      });
      await onRefreshNotes();
      onNotify(
        'success',
        `Appended redacted transcript to ${note.context.nodeTitle || note.context.nodeId} CoT summary.`
      );
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Unable to append to CoT summary.');
    } finally {
      setAppendingId(null);
    }
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/65 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="voice-capture-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[90vh] flex flex-col bg-white border border-slate-200 rounded-2xl shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <header className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-slate-900 text-white flex items-center justify-center shrink-0">
              <Mic className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 id="voice-capture-title" className="text-base font-semibold text-slate-900">
                  Fast Thought Capture
                </h2>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-emerald-200 bg-emerald-50 text-[11px] font-mono font-semibold text-emerald-800 whitespace-nowrap">
                  <ShieldCheck className="w-3 h-3" />
                  Direct STT · LLM Off
                </span>
              </div>
              <p className="text-xs text-slate-500 truncate">
                Expletives redacted deterministically to <code className="font-mono">____</code> · Original audio is strictly author-only
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close voice capture"
            className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </header>

        {/* Sub-tabs */}
        <div className="px-5 pt-3 border-b border-slate-200 flex items-center gap-4 bg-slate-50/70">
          <button
            type="button"
            onClick={() => setTab('capture')}
            className={`pb-2.5 text-xs font-semibold border-b-2 transition-colors cursor-pointer ${
              tab === 'capture'
                ? 'border-blue-700 text-blue-800'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            Record &amp; Edit
          </button>
          <button
            type="button"
            onClick={() => setTab('archive')}
            className={`pb-2.5 text-xs font-semibold border-b-2 transition-colors cursor-pointer ${
              tab === 'archive'
                ? 'border-blue-700 text-blue-800'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            Voice Archive ({voiceNotes.length})
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {tab === 'capture' ? (
            <>
              {/* Auto-attached Workstream & Context */}
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="space-y-0.5 min-w-0">
                  <div className="text-[11px] font-medium text-slate-500">
                    Auto-attached Workstream Context
                  </div>
                  <div className="font-semibold text-slate-900 truncate">
                    {context.workstreamTitle}
                  </div>
                  <div className="text-[11px] text-slate-600 font-mono">
                    Screen: {context.view} · ID: {context.workstreamId}
                  </div>
                </div>
                <select
                  aria-label="Attach node or theorem"
                  value={linkedNodeId}
                  onChange={(e) => setLinkedNodeId(e.target.value)}
                  className="max-w-[260px] px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-800"
                >
                  <option value="">No specific node linked</option>
                  {state.nodes.map((n) => (
                    <option key={n.id} value={n.id}>
                      {n.code} — {n.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Record / Stop Controls */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-4">
                <div className="flex items-center gap-3">
                  {!isRecording ? (
                    <button
                      type="button"
                      onClick={() => void startRecording()}
                      className="px-4 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold inline-flex items-center gap-2 cursor-pointer transition-colors"
                    >
                      <Mic className="w-4 h-4" />
                      Start Recording
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={stopRecording}
                      className="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold inline-flex items-center gap-2 cursor-pointer transition-colors"
                    >
                      <Square className="w-3.5 h-3.5 fill-current" />
                      Stop Recording
                    </button>
                  )}

                  <div className="text-xs">
                    <div className="font-mono font-semibold text-slate-900 tabular-nums">
                      {formatDuration(durationSec)}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {isRecording
                        ? 'Listening directly in browser (LLM off)…'
                        : speechSupported
                          ? 'Ready for direct speech-to-text'
                          : 'Manual transcript mode (audio supported)'}
                    </div>
                  </div>
                </div>

                {(editableText || audioBlob) && !isRecording && (
                  <button
                    type="button"
                    onClick={resetDraft}
                    className="px-2.5 py-1.5 text-xs text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg cursor-pointer"
                  >
                    Clear Draft
                  </button>
                )}
              </div>

              {sttError && (
                <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                  {sttError}
                </div>
              )}

              {/* Live Interim Redacted Preview */}
              {isRecording && interimText && (
                <div className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-xs text-blue-900">
                  <span className="font-semibold">Live (redacted): </span>
                  {interimText}
                </div>
              )}

              {/* Editable Transcript BEFORE Save/Send */}
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label htmlFor="voice-transcript-editor" className="text-xs font-semibold text-slate-900">
                    Review &amp; Edit Redacted Transcript (before saving)
                  </label>
                  <span className="text-[11px] text-slate-500">
                    {liveRedactedCheck.count > 0 || liveRawCheck.count > 0
                      ? `${Math.max(liveRedactedCheck.count, liveRawCheck.count)} expletive(s) will be blanked to ____`
                      : 'Filter active · replaces expletives with ____'}
                  </span>
                </div>

                <textarea
                  id="voice-transcript-editor"
                  ref={textareaRef}
                  rows={5}
                  value={editableText}
                  onChange={(e) => setEditableText(e.target.value)}
                  placeholder="Speak to transcribe, or type your thought here. Fix any math terms, Greek letters, or notation before saving…"
                  className="w-full px-3.5 py-2.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 leading-relaxed"
                />

                {/* Quick math symbols bar */}
                <div className="flex flex-wrap items-center gap-1">
                  <span className="text-[11px] text-slate-500 mr-1">Symbols:</span>
                  {MATH_SYMBOLS.map((sym) => (
                    <button
                      key={sym}
                      type="button"
                      onClick={() => insertSymbol(sym)}
                      className="px-2 py-0.5 text-xs font-mono bg-slate-100 hover:bg-slate-200 text-slate-800 rounded border border-slate-200 cursor-pointer"
                    >
                      {sym}
                    </button>
                  ))}
                </div>

                {liveRedactedCheck.matched && (
                  <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700">
                    <span className="font-semibold text-slate-900">Saved / Sent Preview: </span>
                    {liveRedactedCheck.text}
                  </div>
                )}
              </div>

              {/* Author-only local audio preview before archiving */}
              {audioPreviewUrl && (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-slate-800 inline-flex items-center gap-1.5">
                      <Lock className="w-3.5 h-3.5 text-slate-600" />
                      Original Audio (Author-Only Archive)
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        URL.revokeObjectURL(audioPreviewUrl);
                        setAudioPreviewUrl(null);
                        setAudioBlob(null);
                      }}
                      className="text-[11px] text-rose-700 hover:underline cursor-pointer"
                    >
                      Discard Audio
                    </button>
                  </div>
                  <audio controls src={audioPreviewUrl} className="w-full h-9" />
                </div>
              )}

              {/* Routing Mode Selector */}
              <div className="space-y-2.5 pt-2 border-t border-slate-200">
                <div className="text-xs font-semibold text-slate-900">Routing &amp; Visibility</div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {(
                    [
                      {
                        id: 'private',
                        title: 'Private Archive',
                        desc: 'Only you can view & play',
                        icon: Lock,
                      },
                      {
                        id: 'direct',
                        title: 'Specific Members',
                        desc: 'Redacted text to selected',
                        icon: Users,
                      },
                      {
                        id: 'all',
                        title: 'All Team Comms',
                        desc: 'Redacted text to channel',
                        icon: Send,
                      },
                    ] as const
                  ).map((opt) => {
                    const Icon = opt.icon;
                    const active = routingMode === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setRoutingMode(opt.id)}
                        className={`text-left p-3 rounded-xl border transition-colors cursor-pointer ${
                          active
                            ? 'bg-blue-50 border-blue-400 text-blue-950'
                            : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex items-center gap-1.5 text-xs font-semibold">
                          <Icon className={`w-3.5 h-3.5 ${active ? 'text-blue-700' : 'text-slate-500'}`} />
                          {opt.title}
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5">{opt.desc}</div>
                      </button>
                    );
                  })}
                </div>

                {routingMode === 'direct' && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {otherMembers.map((m) => {
                      const picked = recipientIds.includes(m.id);
                      return (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => handleToggleRecipient(m.id)}
                          className={`px-3 py-1.5 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer ${
                            picked
                              ? 'bg-slate-900 border-slate-900 text-white'
                              : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          {picked && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />}
                          {m.shortName}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Optional Direct Append to Linked Node CoT Summary */}
              {linkedNodeId && (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2">
                  <label className="flex items-center gap-2 text-xs font-semibold text-slate-900 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={appendToCoT}
                      onChange={(e) => setAppendToCoT(e.target.checked)}
                      className="rounded border-slate-300 accent-blue-700"
                    />
                    Append redacted transcript to linked node’s CoT Summary
                  </label>
                  {appendToCoT && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                      <select
                        aria-label="CoT Summary section"
                        value={cotSection}
                        onChange={(e) => setCotSection(e.target.value as CoTSection)}
                        className="px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-800"
                      >
                        {COT_SECTIONS.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.label}
                          </option>
                        ))}
                      </select>
                      <select
                        aria-label="CoT Summary status tag"
                        value={cotTag}
                        onChange={(e) => setCotTag(e.target.value as CoTStatusTag | '')}
                        className="px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-200 rounded-lg text-slate-800"
                      >
                        <option value="">No status tag</option>
                        {COT_TAG_LIST.map((t) => (
                          <option key={t} value={t}>
                            {COT_TAG_META[t].bracket}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>
              )}
            </>
          ) : (
            /* Voice Archive Tab */
            <div className="space-y-3">
              {voiceNotes.length === 0 ? (
                <div className="text-center py-12 text-xs text-slate-500">
                  No voice notes yet. Capture a quick mathematical thought from any screen using the mic button above.
                </div>
              ) : (
                voiceNotes.map((note) => (
                  <article
                    key={note.id}
                    className="rounded-xl border border-slate-200 bg-white p-4 space-y-2.5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="font-semibold text-slate-900">{note.authorName}</span>
                          <span className="text-slate-400 font-mono tabular-nums">
                            {formatShortTime(note.createdAt)}
                          </span>
                          <span className="px-2 py-0.5 rounded bg-slate-100 border border-slate-200 text-[10px] font-mono uppercase text-slate-700">
                            {note.routing.mode}
                          </span>
                          {note.transcript.wasEdited && (
                            <span className="text-[10px] text-slate-500">Edited</span>
                          )}
                          {note.transcript.expletivesRedactedCount > 0 && (
                            <span className="text-[10px] text-amber-700 font-mono">
                              {note.transcript.expletivesRedactedCount} redacted
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          Workstream: <span className="font-medium text-slate-700">{note.workstreamTitle || note.workstreamId}</span>
                          {note.context.nodeTitle ? ` · ${note.context.nodeTitle}` : ''}
                        </div>
                      </div>
                      <span className="text-[10px] font-mono text-emerald-700 bg-emerald-50 border border-emerald-200 rounded px-1.5 py-0.5">
                        LLM Off
                      </span>
                    </div>

                    <p className="text-sm text-slate-800 leading-relaxed whitespace-pre-wrap">
                      {note.transcript.finalRedacted}
                    </p>

                    {note.context.nodeId && (
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <button
                          type="button"
                          disabled={appendingId === note.id}
                          onClick={() => void handleAppendArchivedToCoT(note)}
                          className="px-2.5 py-1 text-[11px] font-medium text-blue-800 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-lg cursor-pointer disabled:opacity-50"
                        >
                          {appendingId === note.id ? 'Appending…' : 'Add redacted text to CoT Summary'}
                        </button>
                      </div>
                    )}

                    {/* STRICT AUTHOR-ONLY AUDIO PLAYBACK — never rendered for non-authors */}
                    {note.isAuthor && note.canPlayAudio ? (
                      <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center gap-3">
                        <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-700 shrink-0">
                          <Volume2 className="w-3.5 h-3.5 text-blue-700" />
                          Author-only audio
                        </div>
                        <audio
                          controls
                          preload="none"
                          src={`/api/voice-notes/${encodeURIComponent(note.id)}/audio`}
                          className="h-8 flex-1 min-w-[200px]"
                        />
                        <button
                          type="button"
                          disabled={deletingId === note.id}
                          onClick={() => void handleDeleteAudio(note.id)}
                          className="px-2.5 py-1 text-[11px] text-rose-700 hover:bg-rose-50 border border-rose-200 rounded-lg inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                        >
                          <Trash2 className="w-3 h-3" />
                          Delete Audio
                        </button>
                      </div>
                    ) : note.isAuthor && note.audio.deletedAt ? (
                      <div className="pt-1 text-[11px] text-slate-400 inline-flex items-center gap-1">
                        <Lock className="w-3 h-3" />
                        Original audio removed or not recorded.
                      </div>
                    ) : (
                      <div className="pt-1 text-[11px] text-slate-400 inline-flex items-center gap-1">
                        <Lock className="w-3 h-3" />
                        Text only · original audio restricted to author
                      </div>
                    )}
                  </article>
                ))
              )}
            </div>
          )}
        </div>

        {/* Footer for Capture Tab */}
        {tab === 'capture' && (
          <footer className="px-5 py-3.5 border-t border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-3">
            <span className="text-[11px] text-slate-500">
              {routingMode === 'private'
                ? 'Saved strictly to your private archive.'
                : routingMode === 'direct'
                  ? 'Redacted text sent only to selected recipients; audio stays private.'
                  : 'Redacted text posted to team comms; audio stays private.'}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-200 rounded-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={saving || isRecording || !editableText.trim()}
                onClick={() => void handleSave()}
                className="px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                {saving
                  ? 'Saving…'
                  : routingMode === 'private'
                    ? 'Save Voice Note'
                    : 'Save & Send'}
              </button>
            </div>
          </footer>
        )}
      </div>
    </div>
  );
}
