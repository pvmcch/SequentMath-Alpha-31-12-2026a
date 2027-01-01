import { Lock, Mic, Volume2 } from 'lucide-react';
import type { VoiceNoteClientItem } from '../../types';
import { formatShortTime } from '../Avatar';

interface VoiceNotesPanelProps {
  notes: VoiceNoteClientItem[];
  onOpenCapture: () => void;
  onJumpToNode: (nodeId: string) => void;
}

/**
 * Shared & personal voice notes list for CommsView.
 * Strictly hides all audio player controls and audio references for non-authors
 * (matching the server-side 403 author-only enforcement).
 */
export function VoiceNotesPanel({ notes, onOpenCapture, onJumpToNode }: VoiceNotesPanelProps) {
  return (
    <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">
            Voice Notes (Redacted Transcripts)
          </h3>
          <p className="text-xs text-slate-500">
            Direct STT · LLM Off. Shared notes deliver text only — original audio is strictly author-only.
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenCapture}
          className="px-3 py-1.5 text-xs font-medium bg-slate-900 text-white hover:bg-slate-800 rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Mic className="w-3.5 h-3.5" />
          New Voice Note
        </button>
      </div>

      {notes.length === 0 ? (
        <p className="text-xs text-slate-500 py-4 text-center border border-dashed border-slate-200 rounded-lg">
          No voice notes yet. Capture a quick thought from any screen using the Voice Note button.
        </p>
      ) : (
        <div className="space-y-3">
          {notes.slice(0, 12).map((note) => (
            <article
              key={note.id}
              className="rounded-lg border border-slate-200 bg-slate-50/60 p-3.5 space-y-2"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-slate-900">{note.authorName}</span>
                  <span className="text-slate-400 font-mono tabular-nums">
                    {formatShortTime(note.createdAt)}
                  </span>
                  <span className="px-1.5 py-0.5 rounded bg-white border border-slate-200 text-[10px] font-mono uppercase text-slate-600">
                    {note.routing.mode}
                  </span>
                  <span className="text-[11px] text-slate-500">
                    {note.workstreamTitle || note.workstreamId}
                  </span>
                </div>
                {note.context.nodeId && (
                  <button
                    type="button"
                    onClick={() => onJumpToNode(note.context.nodeId!)}
                    className="text-[11px] font-mono text-blue-700 hover:underline cursor-pointer"
                  >
                    {note.context.nodeTitle || note.context.nodeId}
                  </button>
                )}
              </div>

              <p className="text-sm text-slate-800 leading-relaxed whitespace-pre-wrap">
                {note.transcript.finalRedacted}
              </p>

              {/* Strictly author-only audio playback */}
              {note.isAuthor && note.canPlayAudio ? (
                <div className="flex flex-wrap items-center gap-2.5 pt-1">
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-blue-800">
                    <Volume2 className="w-3.5 h-3.5" />
                    Author-only audio
                  </span>
                  <audio
                    controls
                    preload="none"
                    src={`/api/voice-notes/${encodeURIComponent(note.id)}/audio`}
                    className="h-8 flex-1 min-w-[180px]"
                  />
                </div>
              ) : (
                <div className="text-[11px] text-slate-400 inline-flex items-center gap-1">
                  <Lock className="w-3 h-3" />
                  {note.isAuthor
                    ? 'No archived audio attached.'
                    : 'Text transcript only · original audio restricted to author'}
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
