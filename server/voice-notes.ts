import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { VoiceNoteRecord, VoiceNoteRoutingMode } from '../src/types';

// Strictly private directory outside public/ and dist/ static routes
const ARCHIVE_DIR = path.resolve(process.cwd(), 'server', 'data', 'voice-archive');
const META_PATH = path.resolve(ARCHIVE_DIR, 'notes.json');

const SAFE_ID_RE = /^[a-zA-Z0-9_-]{8,64}$/;

const MIME_TO_EXT: Record<string, string> = {
  'audio/webm': 'webm',
  'audio/webm;codecs=opus': 'webm',
  'audio/ogg': 'ogg',
  'audio/ogg;codecs=opus': 'ogg',
  'audio/mp4': 'm4a',
  'audio/x-m4a': 'm4a',
  'audio/aac': 'aac',
  'audio/mpeg': 'mp3',
  'audio/mp3': 'mp3',
  'audio/wav': 'wav',
  'audio/x-wav': 'wav',
};

export const MAX_AUDIO_BYTES = 8 * 1024 * 1024; // 8 MB raw audio cap

interface StoredVoiceNote extends VoiceNoteRecord {
  // Server-only opaque filename stored ONLY in notes.json, NEVER returned in API responses
  internalAudioFile?: string;
}

function ensureArchiveDir(): void {
  if (!fs.existsSync(ARCHIVE_DIR)) {
    fs.mkdirSync(ARCHIVE_DIR, { recursive: true, mode: 0o700 });
  }
}

function resolveInsideArchive(filename: string): string {
  const base = path.basename(filename);
  const resolved = path.resolve(ARCHIVE_DIR, base);
  if (!resolved.startsWith(ARCHIVE_DIR + path.sep)) {
    throw new Error('Invalid archive file path.');
  }
  return resolved;
}

function loadAll(): StoredVoiceNote[] {
  ensureArchiveDir();
  if (!fs.existsSync(META_PATH)) return [];
  try {
    const raw = fs.readFileSync(META_PATH, 'utf-8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as StoredVoiceNote[]) : [];
  } catch {
    return [];
  }
}

function saveAll(notes: StoredVoiceNote[]): void {
  ensureArchiveDir();
  const tmpPath = `${META_PATH}.${process.pid}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(notes, null, 2), { encoding: 'utf-8', mode: 0o600 });
  fs.renameSync(tmpPath, META_PATH);
}

export function normalizeAudioMime(rawMime: string | undefined): string {
  if (!rawMime) return 'audio/webm';
  const cleaned = rawMime.trim().toLowerCase().replace(/\s+/g, '');
  if (cleaned in MIME_TO_EXT) return cleaned;
  const base = cleaned.split(';')[0];
  if (base in MIME_TO_EXT) return base;
  return '';
}

export function extensionForMime(mime: string): string {
  const normalized = normalizeAudioMime(mime);
  return MIME_TO_EXT[normalized] ?? 'webm';
}

export interface VoiceNoteClientDTO extends VoiceNoteRecord {
  isAuthor: boolean;
  canPlayAudio: boolean;
  hasAudio: boolean;
}

/**
 * Converts a stored record to a safe client DTO.
 * Strictly strips internalAudioFile and ensures non-authors never receive
 * audio playback permissions or storage identifiers.
 */
export function toClientDTO(note: StoredVoiceNote, viewerId: string): VoiceNoteClientDTO {
  const isAuthor = note.authorId === viewerId;
  const hasStoredFile = Boolean(note.internalAudioFile && !note.audio.deletedAt);

  return {
    id: note.id,
    authorId: note.authorId,
    authorName: note.authorName,
    createdAt: note.createdAt,
    durationSec: note.durationSec,
    workstreamId: note.workstreamId,
    ...(note.workstreamTitle ? { workstreamTitle: note.workstreamTitle } : {}),
    context: {
      view: note.context.view,
      ...(note.context.nodeId ? { nodeId: note.context.nodeId } : {}),
      ...(note.context.nodeTitle ? { nodeTitle: note.context.nodeTitle } : {}),
    },
    transcript: {
      rawRedacted: note.transcript.rawRedacted,
      finalRedacted: note.transcript.finalRedacted,
      expletivesRedactedCount: note.transcript.expletivesRedactedCount,
      wasEdited: note.transcript.wasEdited,
    },
    routing: {
      mode: note.routing.mode,
      recipientIds: [...note.routing.recipientIds],
    },
    audio: {
      mimeType: isAuthor ? note.audio.mimeType : '',
      accessPolicy: 'author_only',
      ...(note.audio.deletedAt ? { deletedAt: note.audio.deletedAt } : {}),
    },
    stt: {
      engine: note.stt.engine,
      llmUsed: false,
    },
    isAuthor,
    hasAudio: isAuthor ? hasStoredFile : false,
    canPlayAudio: isAuthor && hasStoredFile,
  };
}

export function createVoiceNote(params: {
  authorId: string;
  authorName: string;
  durationSec: number;
  workstreamId: string;
  workstreamTitle?: string;
  context: {
    view: string;
    nodeId?: string;
    nodeTitle?: string;
  };
  rawRedacted: string;
  finalRedacted: string;
  expletivesRedactedCount: number;
  wasEdited: boolean;
  routingMode: VoiceNoteRoutingMode;
  recipientIds: string[];
  sttEngine: 'web_speech' | 'whisper_local' | 'stt_api';
  audioBuffer?: Buffer;
  audioMimeType?: string;
}): StoredVoiceNote {
  ensureArchiveDir();
  const id = `vn_${Date.now().toString(36)}_${crypto.randomBytes(6).toString('hex')}`;
  if (!SAFE_ID_RE.test(id)) {
    throw new Error('Failed to generate safe voice note identifier.');
  }

  let internalAudioFile: string | undefined;
  let storedMime = 'audio/webm';

  if (params.audioBuffer && params.audioBuffer.length > 0) {
    if (params.audioBuffer.length > MAX_AUDIO_BYTES) {
      throw new Error('Audio recording exceeds maximum allowed size (8 MB).');
    }
    const normalizedMime = normalizeAudioMime(params.audioMimeType);
    if (!normalizedMime) {
      throw new Error('Unsupported audio format.');
    }
    storedMime = normalizedMime;
    const ext = extensionForMime(normalizedMime);
    internalAudioFile = `${id}.${ext}`;
    const fullPath = resolveInsideArchive(internalAudioFile);
    fs.writeFileSync(fullPath, params.audioBuffer, { mode: 0o600 });
  }

  const record: StoredVoiceNote = {
    id,
    authorId: params.authorId,
    authorName: params.authorName,
    createdAt: new Date().toISOString(),
    durationSec: Math.max(0, Math.round(params.durationSec * 10) / 10),
    workstreamId: params.workstreamId,
    ...(params.workstreamTitle ? { workstreamTitle: params.workstreamTitle } : {}),
    context: {
      view: params.context.view,
      ...(params.context.nodeId ? { nodeId: params.context.nodeId } : {}),
      ...(params.context.nodeTitle ? { nodeTitle: params.context.nodeTitle } : {}),
    },
    transcript: {
      rawRedacted: params.rawRedacted,
      finalRedacted: params.finalRedacted,
      expletivesRedactedCount: params.expletivesRedactedCount,
      wasEdited: params.wasEdited,
    },
    routing: {
      mode: params.routingMode,
      recipientIds: params.routingMode === 'direct' ? Array.from(new Set(params.recipientIds)) : [],
    },
    audio: {
      mimeType: storedMime,
      accessPolicy: 'author_only',
      ...(internalAudioFile ? {} : { deletedAt: new Date().toISOString() }),
    },
    stt: {
      engine: params.sttEngine,
      llmUsed: false,
    },
    ...(internalAudioFile ? { internalAudioFile } : {}),
  };

  const all = loadAll();
  all.unshift(record);
  saveAll(all);
  return record;
}

export function listVoiceNotesForViewer(viewerId: string): VoiceNoteClientDTO[] {
  const all = loadAll();
  return all
    .filter((note) => {
      if (note.authorId === viewerId) return true;
      if (note.routing.mode === 'all') return true;
      if (note.routing.mode === 'direct' && note.routing.recipientIds.includes(viewerId)) {
        return true;
      }
      return false;
    })
    .map((note) => toClientDTO(note, viewerId));
}

export function getStoredVoiceNoteById(id: string): StoredVoiceNote | null {
  if (!SAFE_ID_RE.test(id)) return null;
  const all = loadAll();
  return all.find((n) => n.id === id) ?? null;
}

export function getAuthorizedAudioPath(
  note: StoredVoiceNote
): { filePath: string; mimeType: string; size: number } | null {
  if (!note.internalAudioFile || note.audio.deletedAt) return null;
  const fullPath = resolveInsideArchive(note.internalAudioFile);
  if (!fs.existsSync(fullPath)) return null;
  const stat = fs.statSync(fullPath);
  return {
    filePath: fullPath,
    mimeType: note.audio.mimeType || 'audio/webm',
    size: stat.size,
  };
}

export function deleteVoiceNoteAudio(id: string, requesterId: string): {
  status: 'ok' | 'not_found' | 'forbidden';
  note?: VoiceNoteClientDTO;
} {
  if (!SAFE_ID_RE.test(id)) return { status: 'not_found' };
  const all = loadAll();
  const idx = all.findIndex((n) => n.id === id);
  if (idx === -1) return { status: 'not_found' };
  const note = all[idx];
  if (note.authorId !== requesterId) {
    return { status: 'forbidden' };
  }
  if (note.internalAudioFile) {
    try {
      const fullPath = resolveInsideArchive(note.internalAudioFile);
      if (fs.existsSync(fullPath)) fs.unlinkSync(fullPath);
    } catch {
      // ignore if already gone
    }
    delete note.internalAudioFile;
  }
  note.audio.deletedAt = new Date().toISOString();
  all[idx] = note;
  saveAll(all);
  return { status: 'ok', note: toClientDTO(note, requesterId) };
}
