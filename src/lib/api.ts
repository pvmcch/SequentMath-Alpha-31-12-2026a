import type {
  AppStateSnapshot,
  AuditEntry,
  AuditVerifyResponse,
  ChatMessage,
  Member,
  ProofEdge,
  ProofNode,
  PublishJob,
  RagQueryResponse,
  ReasoningLens,
  ReasoningNotebook,
  ReasoningStageId,
  ReasoningStageStatus,
  VectorDoc,
  WorkspaceSnapshot,
} from '../types';

async function apiRequest<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    credentials: 'same-origin',
    headers: {
      'Content-Type': 'application/json',
      ...(options?.headers ?? {}),
    },
    ...options,
  });

  const payload = (await res.json().catch(() => ({}))) as { error?: string } & T;
  if (!res.ok) {
    throw new Error(payload.error || `Request failed (${res.status})`);
  }
  return payload;
}

export const api = {
  getState: () => apiRequest<AppStateSnapshot>('/api/state'),

  switchMember: (memberId: string) =>
    apiRequest<{ member: Member; auditEntry: AuditEntry }>('/api/auth/switch', {
      method: 'POST',
      body: JSON.stringify({ memberId }),
    }),

  attemptCreateProject: (title: string) =>
    apiRequest<{ error: string; auditEntry: AuditEntry }>('/api/projects', {
      method: 'POST',
      body: JSON.stringify({ title }),
    }),

  saveWorkspace: (memberId: string, patch: Partial<WorkspaceSnapshot>) =>
    apiRequest<{ workspace: WorkspaceSnapshot; auditEntry: AuditEntry }>(
      `/api/workspaces/${memberId}`,
      {
        method: 'PUT',
        body: JSON.stringify(patch),
      }
    ),

  createNode: (body: {
    label: string;
    type: ProofNode['type'];
    status: ProofNode['status'];
    leanSignature?: string;
    notes?: string;
    priorArtRefs?: string[];
    connectToId?: string;
    connectRelation?: ProofEdge['relation'];
  }) =>
    apiRequest<{ node: ProofNode; edge: ProofEdge | null; auditEntry: AuditEntry }>(
      '/api/graph/nodes',
      {
        method: 'POST',
        body: JSON.stringify(body),
      }
    ),

  updateNode: (
    id: string,
    patch: Partial<Pick<ProofNode, 'label' | 'status' | 'notes' | 'leanSignature' | 'x' | 'y'>>
  ) =>
    apiRequest<{ node: ProofNode; auditEntry: AuditEntry | null }>(
      `/api/graph/nodes/${id}`,
      {
        method: 'PATCH',
        body: JSON.stringify(patch),
      }
    ),

  createEdge: (body: {
    source: string;
    target: string;
    relation: ProofEdge['relation'];
    label?: string;
  }) =>
    apiRequest<{ edge: ProofEdge; auditEntry?: AuditEntry }>('/api/graph/edges', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  searchVectors: (query: string, source = 'ALL') =>
    apiRequest<{
      query: string;
      queryVector: number[];
      results: Array<{ doc: VectorDoc; similarity: number }>;
      gapWarning: string | null;
    }>('/api/vector/search', {
      method: 'POST',
      body: JSON.stringify({ query, source }),
    }),

  queryRag: (
    query: string,
    mode: 'premise_lookup' | 'cross_domain_analogy' | 'gap_critique',
    topK = 5
  ) =>
    apiRequest<RagQueryResponse>('/api/rag/query', {
      method: 'POST',
      body: JSON.stringify({ query, mode, topK }),
    }),

  sendMessage: (channel: ChatMessage['channel'], body: string, linkedNodeId?: string) =>
    apiRequest<{ message: ChatMessage; auditEntry: AuditEntry }>('/api/messages', {
      method: 'POST',
      body: JSON.stringify({ channel, body, linkedNodeId }),
    }),

  togglePinMessage: (id: string) =>
    apiRequest<{ message: ChatMessage }>(`/api/messages/${id}/pin`, {
      method: 'PATCH',
    }),

  verifyAudit: () => apiRequest<AuditVerifyResponse>('/api/audit/verify'),

  triggerSnapshot: () =>
    apiRequest<{ job: PublishJob; auditEntry: AuditEntry }>('/api/publish/snapshot', {
      method: 'POST',
    }),

  draftSummary: (
    targetPlatform: 'GitHub Release' | 'OSF Preprint' | 'Zenodo Deposit' | 'Figshare Staging',
    tag: string
  ) =>
    apiRequest<{ job: PublishJob; auditEntry: AuditEntry }>('/api/publish/summary', {
      method: 'POST',
      body: JSON.stringify({ targetPlatform, tag }),
    }),

  approvePublish: (id: string, note: string) =>
    apiRequest<{ job: PublishJob; auditEntry: AuditEntry }>(`/api/publish/${id}/approve`, {
      method: 'POST',
      body: JSON.stringify({ note }),
    }),

  rejectPublish: (id: string, note: string) =>
    apiRequest<{ job: PublishJob; auditEntry: AuditEntry }>(`/api/publish/${id}/reject`, {
      method: 'POST',
      body: JSON.stringify({ note }),
    }),

  retryPublish: (id: string) =>
    apiRequest<{ job: PublishJob; auditEntry: AuditEntry }>(`/api/publish/${id}/retry`, {
      method: 'POST',
    }),

  listReasoning: () =>
    apiRequest<{ notebooks: ReasoningNotebook[] }>('/api/reasoning'),

  createReasoning: (body: {
    title: string;
    targetNodeId?: string;
    lens: ReasoningLens;
    problemStatement: string;
    teamContext?: string;
  }) =>
    apiRequest<{ notebook: ReasoningNotebook; auditEntry: AuditEntry }>('/api/reasoning', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  updateReasoning: (
    id: string,
    patch: {
      title?: string;
      targetNodeId?: string;
      lens?: ReasoningLens;
      problemStatement?: string;
      teamContext?: string;
      stageUpdate?: {
        stageId: ReasoningStageId;
        content: string;
        status?: ReasoningStageStatus;
      };
      handoff?: ReasoningNotebook['handoff'];
    }
  ) =>
    apiRequest<{ notebook: ReasoningNotebook; auditEntry: AuditEntry }>(`/api/reasoning/${id}`, {
      method: 'PUT',
      body: JSON.stringify(patch),
    }),

  promoteReasoningNode: (
    id: string,
    body: {
      label: string;
      type: 'lemma' | 'conjecture' | 'dead_end' | 'prior_art' | 'construction';
      notes?: string;
      connectRelation?: 'depends_on' | 'supports' | 'contradicts' | 'analogy';
    }
  ) =>
    apiRequest<{ node: ProofNode; edge: ProofEdge | null; auditEntry: AuditEntry }>(
      `/api/reasoning/${id}/promote-node`,
      {
        method: 'POST',
        body: JSON.stringify(body),
      }
    ),

  shareReasoningHandoff: (
    id: string,
    body: { channel: ChatMessage['channel']; body: string }
  ) =>
    apiRequest<{ message: ChatMessage; auditEntry: AuditEntry }>(
      `/api/reasoning/${id}/share-handoff`,
      {
        method: 'POST',
        body: JSON.stringify(body),
      }
    ),

  draftReasoningStage: (
    id: string,
    body: { stageId: ReasoningStageId; stageTitle: string; stageSummary: string }
  ) =>
    apiRequest<{
      draft: string;
      retrieved: Array<{ doc: VectorDoc; similarity: number }>;
      auditEntry: AuditEntry;
    }>(`/api/reasoning/${id}/draft-stage`, {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  listVoiceNotes: () =>
    apiRequest<{ notes: import('../types').VoiceNoteClientItem[] }>('/api/voice-notes'),

  createVoiceNote: (body: {
    durationSec: number;
    workstreamId: string;
    workstreamTitle?: string;
    context: {
      view: string;
      nodeId?: string;
      nodeTitle?: string;
    };
    rawTranscript: string;
    finalTranscript: string;
    routingMode: import('../types').VoiceNoteRoutingMode;
    recipientIds?: string[];
    sttEngine: 'web_speech' | 'whisper_local' | 'stt_api';
    audioBase64?: string;
    audioMimeType?: string;
    appendToCoT?: {
      nodeId: string;
      section: import('../types').CoTSection;
      tag?: import('../types').CoTStatusTag;
    };
  }) =>
    apiRequest<{
      note: import('../types').VoiceNoteClientItem;
      message: ChatMessage | null;
      cotSummary: import('../types').NodeCoTSummary | null;
      auditEntry: AuditEntry;
    }>('/api/voice-notes', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  deleteVoiceNoteAudio: (id: string) =>
    apiRequest<{
      note: import('../types').VoiceNoteClientItem;
      auditEntry: AuditEntry;
    }>(`/api/voice-notes/${id}/audio`, {
      method: 'DELETE',
    }),

  listCoTSummaries: () =>
    apiRequest<{
      summaries: Record<string, import('../types').NodeCoTSummary>;
      activityCounts: Record<string, number>;
    }>('/api/cot-summaries'),

  saveCoTSummary: (
    nodeId: string,
    body: {
      workstreamId?: string;
      generatedBy: 'human' | 'llm_confirmed';
      bullets: Array<{
        id?: string;
        section: import('../types').CoTSection;
        tag?: import('../types').CoTStatusTag;
        text: string;
        sourceVoiceNoteId?: string;
      }>;
    }
  ) =>
    apiRequest<{
      summary: import('../types').NodeCoTSummary;
      activityCount: number;
      auditEntry: AuditEntry;
    }>(`/api/cot-summaries/${encodeURIComponent(nodeId)}`, {
      method: 'PUT',
      body: JSON.stringify(body),
    }),

  appendVoiceToCoTSummary: (
    nodeId: string,
    body: {
      voiceNoteId: string;
      section: import('../types').CoTSection;
      tag?: import('../types').CoTStatusTag;
    }
  ) =>
    apiRequest<{
      summary: import('../types').NodeCoTSummary;
      activityCount: number;
      auditEntry: AuditEntry;
    }>(`/api/cot-summaries/${encodeURIComponent(nodeId)}/append-voice`, {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  draftCoTSummaryWithAI: (nodeId: string) =>
    apiRequest<{
      draftBullets: import('../types').CoTBullet[];
      auditEntry: AuditEntry;
    }>(`/api/cot-summaries/${encodeURIComponent(nodeId)}/draft-ai`, {
      method: 'POST',
    }),
};
