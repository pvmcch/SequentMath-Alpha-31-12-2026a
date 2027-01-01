import { useEffect, useRef, useState } from 'react';
import { Download, X, Volume2, VolumeX, Link2, Check } from 'lucide-react';

const PROMO_SCENES = [
  {
    startSec: 0,
    time: '00:00 – 00:24',
    title: 'Mission & Goals',
    text: 'Mathematicians solve the hardest problems together, yet formal verification, literature retrieval, and AI assistance often fragment that collaboration. SequentMath unites research teams around a single, rigorously verified proof project, keeping human judgment firmly in charge at every step.',
  },
  {
    startSec: 24,
    time: '00:24 – 00:52',
    title: 'Core Function: Human Mathematical Attention Layer',
    text: 'At the heart of SequentMath is the Human Mathematical Attention Layer. Thirty ranked attention heads span four tiers — from number one, Proof dependency, down to number thirty, Canonical markup. Each mathematician selects up to five personal heads, inspects matches in an interactive zooming and panning graph, and expands full key-value summaries.',
  },
  {
    startSec: 52,
    time: '00:52 – 01:16',
    title: 'Proof Mind Map & 7-Stage Protocol',
    text: 'Beneath the attention layer sits a live Proof Mind Map. Open the seven-stage Research Mathematician Reasoning Protocol directly inside any node to capture honest exploratory chains of thought, scan for hand-waving, track unverified claims and conjectures, and promote vetted steps into structured handoffs.',
  },
  {
    startSec: 76,
    time: '01:16 – 01:42',
    title: 'Lean 4 Workspace & RAG Partner',
    text: 'When ideas are ready to formalize, researchers move into the split Lean 4 workspace with live tactic-state diffs and collaborator branches. Beside it, the RAG Knowledge Partner searches vector representations across Mathlib, arXiv, zbMATH, and MathSciNet to ground every proof obligation in prior literature.',
  },
  {
    startSec: 102,
    time: '01:42 – 02:06',
    title: 'Governance & Immutable Audit Ledger',
    text: 'SequentMath enforces role-based access control, a platform-wide single-project lock, and a unanimous four-of-four AI approval gate that stays off by default. Every action writes directly to a tamper-evident, SHA-256 hash-chained audit ledger.',
  },
  {
    startSec: 126,
    time: '02:06 – 02:28',
    title: 'Audited Open-Science Publishing',
    text: 'When the proof is ready for the world, SequentMath stages gated, reproducible release snapshots for GitHub, OSF, Zenodo, and Figshare. SequentMath — human-led collaborative mathematical discovery, conceived by Paul Vincent Mc Crory.',
  },
  {
    startSec: 148,
    time: '02:28 – 02:57',
    title: 'Interactive 3D XR Visualizer',
    text: 'And now, step inside the proof with the interactive 3D XR Visualizer. Built with Three.js and WebXR, it brings the mind map, every node’s seven-stage chain of thought, and custom CSV datasets into a navigable one-meter cube — explore from any external angle, fly through the reasoning graph internally, or enter XR directly in a headset.',
  },
] as const;

const NARRATED_SRC = '/v/intro.mp4?v=7';
const MUSIC_ONLY_SRC = '/v/intro-music.mp4?v=7';

function sceneIndexForTime(seconds: number): number {
  let idx = 0;
  for (let i = 0; i < PROMO_SCENES.length; i++) {
    if (seconds >= PROMO_SCENES[i].startSec) idx = i;
  }
  return idx;
}

interface IntroVideoModalProps {
  open: boolean;
  onClose: () => void;
}

export function IntroVideoModal({ open, onClose }: IntroVideoModalProps) {
  // Baked-in soft British English narration defaults ON
  const [narrationEnabled, setNarrationEnabled] = useState(true);
  const [activeSceneIdx, setActiveSceneIdx] = useState<number>(0);
  const [shareCopied, setShareCopied] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const copiedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingResumeRef = useRef<{ time: number; shouldPlay: boolean } | null>(null);

  const shareUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/v/intro.mp4`
      : '/v/intro.mp4';

  useEffect(() => {
    if (!open) return;
    setNarrationEnabled(true);
    setActiveSceneIdx(0);
    pendingResumeRef.current = null;
    const vid = videoRef.current;
    if (vid) {
      vid.currentTime = 0;
      void vid.play().catch(() => {});
    }
  }, [open]);

  useEffect(() => {
    return () => {
      if (copiedTimerRef.current) clearTimeout(copiedTimerRef.current);
    };
  }, []);

  if (!open) return null;

  function handleToggleNarration() {
    const vid = videoRef.current;
    if (vid) {
      pendingResumeRef.current = {
        time: vid.currentTime,
        shouldPlay: !vid.paused && !vid.ended,
      };
    }
    setNarrationEnabled((prev) => !prev);
  }

  function handleLoadedMetadata() {
    const pending = pendingResumeRef.current;
    const vid = videoRef.current;
    if (!pending || !vid) return;
    pendingResumeRef.current = null;
    vid.currentTime = pending.time;
    if (pending.shouldPlay) {
      void vid.play().catch(() => {});
    }
  }

  function handleTimeUpdate() {
    const vid = videoRef.current;
    if (!vid) return;
    const idx = sceneIndexForTime(vid.currentTime);
    setActiveSceneIdx((prev) => (prev === idx ? prev : idx));
  }

  async function handleCopyShareUrl() {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
      } else {
        throw new Error('Clipboard API unavailable');
      }
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = shareUrl;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    setShareCopied(true);
    if (copiedTimerRef.current) clearTimeout(copiedTimerRef.current);
    copiedTimerRef.current = setTimeout(() => setShareCopied(false), 2500);
  }

  const videoSrc = narrationEnabled ? NARRATED_SRC : MUSIC_ONLY_SRC;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/75 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="intro-video-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[90vh] overflow-y-auto bg-white border border-slate-200 rounded-2xl shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-b border-slate-200">
          <div className="min-w-0">
            <h2
              id="intro-video-title"
              className="text-lg font-semibold text-slate-900"
            >
              SequentMath Intro Video
            </h2>
            <p className="text-xs text-slate-500">
              2:57 · 1280×720 HD · Soft British English narration &amp; ambient stereo score built in
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleToggleNarration}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer border ${
                narrationEnabled
                  ? 'text-blue-800 bg-blue-50 hover:bg-blue-100 border-blue-200'
                  : 'text-slate-700 bg-slate-100 hover:bg-slate-200 border-slate-200'
              }`}
            >
              {narrationEnabled ? (
                <>
                  <Volume2 className="w-3.5 h-3.5 text-blue-700" />
                  Narration: On
                </>
              ) : (
                <>
                  <VolumeX className="w-3.5 h-3.5 text-slate-500" />
                  Narration: Off
                </>
              )}
            </button>
            <a
              href="/v/intro.mp4?download=1&v=7"
              download="sequentmath-intro.mp4"
              className="px-3 py-1.5 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              Download MP4
            </a>
            <button
              type="button"
              onClick={() => void handleCopyShareUrl()}
              title={shareUrl}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer border ${
                shareCopied
                  ? 'text-emerald-800 bg-emerald-50 border-emerald-200'
                  : 'text-slate-800 bg-slate-100 hover:bg-slate-200 border-slate-200'
              }`}
            >
              {shareCopied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-700" />
                  Link Copied
                </>
              ) : (
                <>
                  <Link2 className="w-3.5 h-3.5 text-slate-600" />
                  Copy Share URL
                </>
              )}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close intro video"
              className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-6 space-y-6">
          <div className="rounded-xl overflow-hidden bg-slate-950 border border-slate-200 shadow-sm">
            <video
              ref={videoRef}
              src={videoSrc}
              controls
              preload="metadata"
              playsInline
              onLoadedMetadata={handleLoadedMetadata}
              onTimeUpdate={handleTimeUpdate}
              className="w-full aspect-video block bg-slate-950"
            />
          </div>

          <div className="space-y-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="text-sm font-semibold text-slate-900">
                Timed Narration Script
              </h3>
              <span className="text-xs text-slate-500">
                Narration is embedded directly in the MP4 — ready for Google Photos, Google Drive, Android, iOS, and Windows.
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {PROMO_SCENES.map((scene, idx) => {
                const isActive = activeSceneIdx === idx;
                return (
                  <button
                    key={scene.time}
                    type="button"
                    onClick={() => {
                      setActiveSceneIdx(idx);
                      if (videoRef.current) {
                        videoRef.current.currentTime = scene.startSec;
                        void videoRef.current.play().catch(() => {});
                      }
                    }}
                    className={`text-left p-3.5 rounded-xl border space-y-1 transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-blue-50 border-blue-300 ring-1 ring-blue-200'
                        : 'bg-slate-50 border-slate-200/80 hover:bg-slate-100/70'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-900">
                        {scene.title}
                      </span>
                      <span className="text-[11px] font-mono text-blue-700 whitespace-nowrap shrink-0">
                        {scene.time}
                      </span>
                    </div>
                    <p className="text-xs leading-relaxed text-slate-600">
                      {scene.text}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
