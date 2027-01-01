import 'dotenv/config';
import { math } from './server/math-routes';
import * as gov from './server/governance.mjs';
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';
import { WebSocket, WebSocketServer } from 'ws';
import { z } from 'zod';
import {
  generateStatusSummaryDraft,
  runCotSummaryDraft,
  runRagSynthesis,
  runReasoningStageDraft,
} from './server/gemini';
import { cosineSimilarity, encodeQueryToVector, store } from './server/store';
import { buildSeedReasoningNotebooks } from './server/reasoning-seed';
import { team } from './server/team';
import { checkLean, semanticScores } from './server/research';
import { renderIntroSharePage } from './server/intro-page';
import { activeClaim, demoteUnsupported, downstream, unmet } from './src/lib/frontier';
import { redactExpletives } from './src/lib/expletiveFilter';
import {
  createVoiceNote,
  deleteVoiceNoteAudio,
  getAuthorizedAudioPath,
  getStoredVoiceNoteById,
  listVoiceNotesForViewer,
  MAX_AUDIO_BYTES,
  normalizeAudioMime,
  toClientDTO,
} from './server/voice-notes';
import {
  appendVoiceBulletToCoTSummary,
  loadCoTSummaries,
  normalizeBullets,
  upsertNodeCoTSummary,
} from './server/cot-summaries';
import type { CoTSection, CoTStatusTag, Member, ProofEdge, ProofNode, PublishJob, ReasoningNotebook, ReasoningStageId } from './src/types';

const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';
const OPEN_TESTING = process.env.SEQUENT_OPEN_TESTING !== 'false';
const SESSION_COOKIE = 'sequent_session';
const SESSION_SECRET =
  process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

if (OPEN_TESTING && !/^[a-f0-9]{64}$/i.test(process.env.SEQUENT_LEDGER_KEY || '')) {
  process.env.SEQUENT_LEDGER_KEY = crypto.randomBytes(32).toString('hex');
  console.warn('Open testing mode: generated ephemeral SEQUENT_LEDGER_KEY for this process.');
}

// In Open Testing demo mode, pre-complete unanimous AI approval for "rag"
// while keeping governance.mjs strictly default-off for production and tests.
function bootstrapOpenTestingDemoAccess(): void {
  if (!OPEN_TESTING) return;
  const members = store.getData().members;
  if (!members.length) return;
  const pi = members[0]; // E. Rostova (Principal Investigator)
  const existing = gov.status(pi.id).approved.some((p: { capability?: string }) => p.capability === 'rag');
  if (existing) return;

  const provider =
    process.env.GEMINI_API_KEY || (!process.env.OPENAI_API_KEY && !process.env.ANTHROPIC_API_KEY)
      ? 'gemini'
      : process.env.OPENAI_API_KEY
        ? 'openai'
        : 'claude';
  const model =
    process.env.SEQUENT_DEMO_MODEL ||
    (provider === 'gemini'
      ? 'gemini-2.5-flash'
      : provider === 'openai'
        ? 'gpt-4o-mini'
        : 'claude-3-5-sonnet-latest');

  try {
    const proposal = gov.propose(
      pi.id,
      members.map((m) => m.id),
      {
        kind: 'ai',
        capability: 'rag',
        provider,
        model,
        purpose: 'Open-testing demo: pre-approved unanimous access for RAG and 7-stage CoT drafts',
      }
    );
    for (const m of members) {
      gov.vote(m.id, proposal.id, 'yes');
    }
    console.log(
      `Open testing demo: pre-approved unanimous "rag" access (${provider}/${model}) for ${members.length}/${members.length} researchers.`
    );
  } catch (err) {
    console.warn('Could not bootstrap open-testing AI approval:', err);
  }
}

function signMemberSession(memberId: string): string {
  const payload = Buffer.from(
    JSON.stringify({ mid: memberId, iat: Date.now() }),
    'utf-8'
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

function verifyMemberSession(token: string | undefined): string | null {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expected = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expBuf)) return null;
  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf-8')) as {
      mid?: string; iat?: number;
    };
    return typeof decoded.mid === 'string' && typeof decoded.iat === 'number' && Date.now()-decoded.iat < 86400000 ? decoded.mid : null;
  } catch {
    return null;
  }
}

function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  const result: Record<string, string> = {};
  if (!cookieHeader) return result;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = decodeURIComponent(part.slice(idx + 1).trim());
    result[key] = val;
  }
  return result;
}

function getMember(memberId: string | null): Member {
  const members = store.getData().members;
  return members.find((m) => m.id === memberId) ?? members[0];
}

function getCurrentMemberFromReq(req: Request): Member {
  const cookies = parseCookies(req.headers.cookie);
  const tokenId = verifyMemberSession(cookies[SESSION_COOKIE]);
  if (tokenId) return getMember(tokenId);
  return store.getData().members[0];
}

function setSessionCookie(res: Response, memberId: string): void {
  const token = signMemberSession(memberId);
  res.setHeader(
    'Set-Cookie',
    `${SESSION_COOKIE}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=86400${IS_PROD ? '; Secure' : ''}`
  );
}

interface AuthedRequest extends Request {
  member: Member;
}

const app = express();
app.set('trust proxy', 1);
app.disable('x-powered-by');
const jsonSmall = express.json({ limit: '1mb' });
const jsonVoice = express.json({ limit: '12mb' });
app.use((req: Request, res: Response, next: NextFunction) => {
  if (req.method === 'POST' && req.path === '/api/voice-notes') {
    return next();
  }
  return jsonSmall(req, res, next);
});

// Track live WebSocket clients and their active member IDs
const wsClients = new Map<WebSocket, { memberId: string }>();

function getPresenceIds(): string[] {
  const ids = new Set<string>();
  for (const info of wsClients.values()) {
    ids.add(info.memberId);
  }
  return Array.from(ids);
}

function broadcast(event: string, payload: unknown): void {
  const msg = JSON.stringify({ event, payload });
  for (const client of wsClients.keys()) {
    if (client.readyState === WebSocket.OPEN) {
      client.send(msg);
    }
  }
}

function sendToMembers(memberIds: Iterable<string>, event: string, payload: unknown): void {
  const allow = new Set(memberIds);
  const msg = JSON.stringify({ event, payload });
  for (const [client, info] of wsClients.entries()) {
    if (allow.has(info.memberId) && client.readyState === WebSocket.OPEN) {
      client.send(msg);
    }
  }
}

app.use((req: Request, res: Response, next: NextFunction) => {
  if (!req.path.toLowerCase().startsWith('/api/')) return next();
  const requestHost = (req.headers['x-forwarded-host'] as string | undefined)?.split(',')[0]?.trim() || req.headers.host;
  if (req.method !== 'GET' && req.headers.origin && new URL(req.headers.origin).host !== requestHost) return void res.status(403).json({error:'Origin rejected'});
  if (req.path.toLowerCase() === '/api/auth/switch') return next();
  let id = verifyMemberSession(parseCookies(req.headers.cookie)[SESSION_COOKIE]);
  if (!id || !store.getData().members.some(m=>m.id===id)) {
    if (OPEN_TESTING) {
      id = store.getData().members[0].id;
      setSessionCookie(res, id);
    } else {
      return void res.status(401).json({error:'Sign in with your configured researcher access key.'});
    }
  }
  (req as AuthedRequest).member = getMember(id);
  gov.context.run(id,next);
});
app.get('/api/v6/status',(req,res)=>res.json(gov.status((req as AuthedRequest).member.id)));
app.post('/api/v6/action',async(req,res)=>{try{
 const actor=(req as AuthedRequest).member.id, members=store.getData().members.map(m=>m.id), b=req.body;
 let result:unknown;
 if(b.action==='propose') {const input={...b}; if(b.kind==='publish'){const d=store.getData();input.content={project:d.activeProject,nodes:d.nodes,edges:d.edges,aiHistory:gov.status(actor).history,disclosure:'AI history may be incomplete; review before external release.'};} result=gov.propose(actor,members,input);}
 else if(b.action==='vote')result=gov.vote(actor,b.id,b.choice,b.rationale);
 else if(b.action==='suspend')gov.suspend(actor);
 else if(b.action==='timer')gov.timer(actor,b.command);
 else throw Error('Unknown action');
 res.json({result,...gov.status(actor)});
}catch(e){res.status(400).json({error:String(e)});}});
app.get('/api/v6/ledger',(req,res)=>{if(!(req as AuthedRequest).member.permissions.approvePublicRelease)return void res.status(403).json({error:'Restricted'});res.type('text/plain').send(gov.exportLedger());});

function propagate(fromId: string, actor: Member): void {
  const data = store.getData();
  for (const n of demoteUnsupported(fromId, data.nodes, data.edges)) {
    broadcast('node:update', n);
    broadcast('audit:append', store.appendAudit({
      actorId: actor.id, actorType: 'human', action: 'PROOF_NODE_STATUS_CHANGED',
      targetType: 'proof_node', targetId: n.id,
      summary: `${n.code} returned to conjectured: a prerequisite is no longer settled.`,
      metadata: { automatic: true },
    }));
  }
}

app.post('/api/graph/nodes/:id/claim', (req: Request, res: Response) => {
  const actor = (req as AuthedRequest).member;
  const node = store.getData().nodes.find((n) => n.id === req.params.id);
  if (!actor.permissions.editProofGraph) return void res.status(403).json({ error: 'Your role cannot claim results.' });
  if (!node) return void res.status(404).json({ error: 'Proof node not found.' });
  if (node.status === 'verified' || node.status === 'literature') return void res.status(409).json({ error: 'This result is already settled.' });
  const owner = activeClaim(node);
  if (owner && owner !== actor.id) return void res.status(409).json({ error: 'A colleague is already working on this.' });
  node.claimedById = owner ? undefined : actor.id;
  node.claimedAt = owner ? undefined : new Date().toISOString();
  broadcast('audit:append', store.appendAudit({
    actorId: actor.id, actorType: 'human', action: owner ? 'CLAIM_RELEASED' : 'NODE_CLAIMED',
    targetType: 'proof_node', targetId: node.id, summary: `${actor.shortName} ${owner ? 'released' : 'claimed'} ${node.code}.`,
  }));
  store.save();
  broadcast('node:update', node);
  res.json({ node });
});

const ids = z.array(z.string()).max(200);
const ApproachSchema = z.object({ id: z.string(), name: z.string().trim().min(1).max(120), stalledNote: z.string().max(600), nodeIds: ids, description: z.string().max(2000).default(''), goalId: z.string().default('') });
const SourceSchema = z.object({
  title: z.string().trim().min(1).max(300),
  link: z.union([z.literal(''), z.string().url().regex(/^https?:/i)]),
  summary: z.string().trim().min(1).max(2000),
  assumptions: z.string().trim().min(1).max(2000),
  nodeIds: ids,
});

app.get('/api/research', async (_req: Request, res: Response) => {
  const data = store.getData();
  const approaches = data.approaches ?? [];
  const described = approaches.filter((a) => a.description);
  const docs = described.map((a) => ({ ...data.vectorDocs[0], id: a.id, title: a.name, snippet: a.description!, leanOrTex: '' }));
  let textSim: Record<string, number> | null = process.env.GEMINI_API_KEY ? {} : null;
  for (const [i, a] of described.entries()) {
    if (!textSim) break;
    const scores = await semanticScores(`${a.name}\n${a.description}\n`, docs.slice(i + 1), cosineSimilarity);
    if (!scores) textSim = null;
    else for (const [id, s] of scores) textSim[[a.id, id].sort().join('|')] = Math.max(0, s);
  }
  const history = data.auditLog.filter((e) => e.targetType === 'proof_node' || e.targetType === 'approach');
  res.json({ approaches, sources: data.sources ?? [], relations: data.relations ?? [], history, textSim });
});

app.post('/api/relations', (req: Request, res: Response) => {
  const actor = (req as AuthedRequest).member;
  const p = z.object({ a: z.string(), b: z.string(), kind: z.enum(['', 'same', 'duality']) }).safeParse(req.body);
  if (!actor.permissions.editProofGraph || !p.success) return void res.status(403).json({ error: 'Could not record that relation.' });
  const data = store.getData();
  const key = [p.data.a, p.data.b].sort().join('|');
  data.relations = (data.relations ?? []).filter((r) => r.key !== key);
  if (p.data.kind) data.relations.push({ key, kind: p.data.kind });
  store.save();
  res.json({ ok: true });
});

app.post(['/api/approaches', '/api/sources'], (req: Request, res: Response) => {
  const actor = (req as AuthedRequest).member;
  if (!actor.permissions.editProofGraph) return void res.status(403).json({ error: 'Your role cannot edit research records.' });
  const data = store.getData();
  const isApproach = req.path === '/api/approaches';
  const parsed = (isApproach ? ApproachSchema : SourceSchema).safeParse(req.body);
  if (!parsed.success) return void res.status(400).json({ error: 'Check the required fields and use an http(s) link.' });
  if (isApproach) {
    const input = parsed.data as z.infer<typeof ApproachSchema>;
    const list = (data.approaches ??= []);
    const old = list.find((a) => a.id === input.id);
    const id = old?.id ?? `ap-${Date.now()}`;
    const log = (action: string, summary: string) =>
      broadcast('audit:append', store.appendAudit({ actorId: actor.id, actorType: 'human', action, targetType: 'approach', targetId: id, summary }));
    for (const n of input.nodeIds)
      if (!old?.nodeIds.includes(n) && list.some((a) => a.id !== id && a.nodeIds.includes(n)))
        log('LEMMA_BORROWED', `${input.name} borrowed ${data.nodes.find((x) => x.id === n)?.code ?? n}.`);
    if (!old) log('APPROACH_CREATED', `${input.name} started.`);
    else if (!old.stalledNote && input.stalledNote) log('APPROACH_STALLED', `${input.name} stalled: ${input.stalledNote}`);
    else if (old.stalledNote && !input.stalledNote) log('APPROACH_RESTARTED', `${input.name} restarted.`);
    else log('APPROACH_UPDATED', `${input.name} updated.`);
    const authorIds = [...new Set([...(old?.authorIds ?? []), actor.id])];
    if (old) Object.assign(old, input, { id, authorIds });
    else list.push({ ...input, id, authorIds });
  } else {
    const input = parsed.data as z.infer<typeof SourceSchema>;
    (data.sources ??= []).push({ ...input, id: `src-${Date.now()}`, addedById: actor.id });
  }
  store.save();
  res.json({ ok: true });
});

app.post('/api/graph/nodes/:id/lean-check', async (req: Request, res: Response) => {
  const actor = (req as AuthedRequest).member;
  const data = store.getData();
  const node = data.nodes.find((n) => n.id === req.params.id);
  if (!actor.permissions.mergeToMainGoal) return void res.status(403).json({ error: 'Only members with merge rights can run Lean.' });
  if (!node?.leanSignature || typeof req.body?.source !== 'string') return void res.status(400).json({ error: 'A node signature and Lean file are required.' });
  try {
    const result = await checkLean(req.body.source, node.leanSignature);
    const missing = unmet(node.id, data.nodes, data.edges);
    if (result.ok && !missing.length) {
      node.status = 'verified';
      node.updatedAt = new Date().toISOString();
      store.save();
      broadcast('node:update', node);
      broadcast('audit:append', store.appendAudit({
        actorId: actor.id, actorType: 'human', action: 'PROOF_NODE_STATUS_CHANGED',
        targetType: 'proof_node', targetId: node.id, summary: `${node.code} verified by Lean compilation.`, metadata: { status: 'verified' },
      }));
    }
    res.json(result);
  } catch {
    res.status(500).json({ error: 'Lean could not be run.' });
  }
});

app.use('/api/team', team);
app.use('/api/math', math);

// State bootstrap
app.get('/api/state', (req: Request, res: Response) => {
  const member = (req as AuthedRequest).member;
  const data = store.getData();
  res.json({
    ...data,
    presenceIds: getPresenceIds(),
    currentMemberId: member.id,
  });
});

// Switch active authenticated persona (HMAC-signed HttpOnly session cookie)
const SwitchSessionSchema = z.object({
  memberId: z.string().min(1).max(40),
});

app.post('/api/auth/switch', (req: Request, res: Response) => {
  const parsed = SwitchSessionSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid member identifier.' });
    return;
  }
  if (!OPEN_TESTING) {
    const keys = JSON.parse(process.env.SEQUENT_ACCESS_KEYS || '{}');
    const expected = keys[parsed.data.memberId];
    const supplied = req.body?.accessKey;
    if(typeof expected !== 'string' || expected.length < 16 || typeof supplied !== 'string' || !crypto.timingSafeEqual(crypto.createHash('sha256').update(expected).digest(),crypto.createHash('sha256').update(supplied).digest())) return void res.status(401).json({error:'Invalid researcher access key'});
  }
  const target = store.getData().members.find((m) => m.id === parsed.data.memberId);
  if (!target) {
    res.status(404).json({ error: 'Registered mathematician not found.' });
    return;
  }
  setSessionCookie(res, target.id);
  const entry = store.appendAudit({
    actorId: target.id,
    actorType: 'human',
    action: 'SESSION_AUTHENTICATED',
    targetType: 'auth',
    targetId: target.id,
    summary: OPEN_TESTING
      ? `Switched open-testing session to ${target.name} (${target.roleLabel}).`
      : `Authenticated access-key session for ${target.name} (${target.roleLabel}).`,
    metadata: { orcid: target.orcid, role: target.role, openTesting: OPEN_TESTING },
  });
  broadcast('audit:append', entry);
  res.json({ member: target, auditEntry: entry });
});

// Single Active Project Lock enforcement
app.post('/api/projects', (req: Request, res: Response) => {
  const member = (req as AuthedRequest).member;
  const attemptedTitle =
    typeof req.body?.title === 'string' && req.body.title.trim()
      ? req.body.title.trim().slice(0, 120)
      : 'Untitled secondary project';

  const entry = store.appendAudit({
    actorId: member.id,
    actorType: 'human',
    action: 'PROJECT_LOCK_VIOLATION_BLOCKED',
    targetType: 'project_lock',
    targetId: store.getData().activeProject.id,
    summary: `Blocked attempt by ${member.shortName} to create parallel project "${attemptedTitle}" under platform single-project lock.`,
    metadata: { httpStatus: 409, activeProjectId: store.getData().activeProject.id },
  });
  broadcast('audit:append', entry);

  res.status(409).json({
    error: `Single-project lock active: "${store.getData().activeProject.shortTitle}" (${store.getData().activeProject.code}) is the sole permitted active proof project across the platform.`,
    activeProject: store.getData().activeProject,
    auditEntry: entry,
  });
});

// Personal Workspace update
const WorkspaceUpdateSchema = z.object({
  draftNotes: z.string().max(12000).optional(),
  leanCode: z.string().max(24000).optional(),
  tacticBefore: z.string().max(4000).optional(),
  tacticAfter: z.string().max(4000).optional(),
  stagedTitle: z.string().min(1).max(160).optional(),
  stagedStatus: z.enum(['draft', 'staged', 'merged']).optional(),
  focusNodeId: z.string().min(1).max(60).optional(),
  lastSavedSummary: z.string().max(240).optional(),
});

app.put('/api/workspaces/:memberId', (req: Request, res: Response) => {
  const actor = (req as AuthedRequest).member;
  const targetMemberId = req.params.memberId;
  const data = store.getData();

  if (!data.workspaces[targetMemberId]) {
    res.status(404).json({ error: 'Workspace not found.' });
    return;
  }
  if (!actor.permissions.editOwnWorkspace) {
    res.status(403).json({
      error: `RBAC denied: ${actor.roleLabel} role has read-only access and cannot edit workspaces.`,
    });
    return;
  }
  if (actor.id !== targetMemberId && actor.role !== 'pi') {
    res.status(403).json({
      error: 'RBAC denied: You may only modify your own personal drafting workspace.',
    });
    return;
  }

  const parsed = WorkspaceUpdateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid workspace payload.' });
    return;
  }

  const prev = data.workspaces[targetMemberId];
  if (parsed.data.stagedStatus === 'merged' && !actor.permissions.mergeToMainGoal) {
    res.status(403).json({
      error: `RBAC denied: ${actor.roleLabel} role cannot merge contributions into the main proof goal.`,
    });
    return;
  }

  const updated = {
    ...prev,
    ...parsed.data,
    lastUpdatedAt: new Date().toISOString(),
  };
  data.workspaces[targetMemberId] = updated;
  store.save();

  const action =
    parsed.data.stagedStatus === 'staged' && prev.stagedStatus !== 'staged'
      ? 'CONTRIBUTION_STAGED'
      : parsed.data.stagedStatus === 'merged' && prev.stagedStatus !== 'merged'
        ? 'CONTRIBUTION_MERGED'
        : 'WORKSPACE_SAVED';

  const entry = store.appendAudit({
    actorId: actor.id,
    actorType: 'human',
    action,
    targetType: 'workspace',
    targetId: updated.activeBranch,
    summary:
      parsed.data.lastSavedSummary ||
      `${actor.shortName} updated ${updated.filePath} (${updated.stagedStatus}).`,
    metadata: { branch: updated.activeBranch, stagedStatus: updated.stagedStatus },
  });

  broadcast('workspace:update', updated);
  broadcast('audit:append', entry);
  res.json({ workspace: updated, auditEntry: entry });
});

// Proof Mind Map CRUD
const CreateNodeSchema = z.object({
  label: z.string().min(2).max(120),
  type: z.enum(['goal', 'lemma', 'conjecture', 'dead_end', 'prior_art', 'construction']),
  status: z.enum(['verified', 'conjectured', 'blocked', 'literature']),
  leanSignature: z.string().max(400).optional().default(''),
  notes: z.string().max(2000).optional().default(''),
  priorArtRefs: z.array(z.string().max(80)).max(8).optional().default([]),
  x: z.number().min(40).max(1060).optional(),
  y: z.number().min(40).max(620).optional(),
  connectToId: z.string().optional(),
  connectRelation: z
    .enum(['depends_on', 'supports', 'contradicts', 'analogy', 'merged_into'])
    .optional(),
});

app.post('/api/graph/nodes', (req: Request, res: Response) => {
  const actor = (req as AuthedRequest).member;
  if (!actor.permissions.editProofGraph) {
    res.status(403).json({
      error: `RBAC denied: ${actor.roleLabel} role cannot add nodes to the shared proof mind map.`,
    });
    return;
  }

  const parsed = CreateNodeSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid proof node fields.' });
    return;
  }

  if (parsed.data.status === 'verified') {
    res.status(403).json({ error: 'RBAC denied: your role cannot create a Verified node.' });
    return;
  }

  const data = store.getData();
  const nextIndex = data.nodes.length + 1;
  const prefixMap = {
    goal: 'THM',
    lemma: 'LEM',
    conjecture: 'CONJ',
    dead_end: 'DEAD',
    prior_art: 'REF',
    construction: 'CONS',
  };
  const newNode: ProofNode = {
    id: `node-${crypto.randomBytes(4).toString('hex')}`,
    code: `${prefixMap[parsed.data.type]}-${nextIndex}`,
    label: parsed.data.label.trim(),
    type: parsed.data.type,
    status: parsed.data.status,
    ownerId: actor.id,
    x: parsed.data.x ?? 260 + ((nextIndex * 110) % 560),
    y: parsed.data.y ?? 160 + ((nextIndex * 70) % 340),
    leanSignature: parsed.data.leanSignature || `-- draft signature for ${parsed.data.label}`,
    notes: parsed.data.notes,
    priorArtRefs: parsed.data.priorArtRefs,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  data.nodes.push(newNode);

  let newEdge: ProofEdge | null = null;
  if (parsed.data.connectToId && data.nodes.some((n) => n.id === parsed.data.connectToId)) {
    newEdge = {
      id: `e-${crypto.randomBytes(4).toString('hex')}`,
      source: newNode.id,
      target: parsed.data.connectToId,
      relation: parsed.data.connectRelation ?? 'supports',
      label: parsed.data.connectRelation?.replace('_', ' ') ?? 'supports',
    };
    data.edges.push(newEdge);
  }
  store.save();

  const entry = store.appendAudit({
    actorId: actor.id,
    actorType: 'human',
    action: newNode.type === 'dead_end' ? 'DEAD_END_RECORDED' : 'PROOF_NODE_CREATED',
    targetType: 'proof_node',
    targetId: newNode.id,
    summary: `${actor.shortName} added ${newNode.code} "${newNode.label}" (${newNode.status}) to the shared mind map.`,
    metadata: { nodeType: newNode.type, status: newNode.status },
  });

  broadcast('node:create', newNode);
  if (newEdge) broadcast('edge:create', newEdge);
  propagate(newNode.id, actor);
  broadcast('audit:append', entry);
  res.status(201).json({ node: newNode, edge: newEdge, auditEntry: entry });
});

const UpdateNodeSchema = z.object({
  label: z.string().min(2).max(120).optional(),
  status: z.enum(['verified', 'conjectured', 'blocked', 'literature']).optional(),
  notes: z.string().max(2000).optional(),
  leanSignature: z.string().max(400).optional(),
  x: z.number().min(20).max(1120).optional(),
  y: z.number().min(20).max(660).optional(),
});

app.patch('/api/graph/nodes/:id', (req: Request, res: Response) => {
  const actor = (req as AuthedRequest).member;
  if (!actor.permissions.editProofGraph) {
    res.status(403).json({
      error: `RBAC denied: ${actor.roleLabel} role cannot modify proof mind map nodes.`,
    });
    return;
  }

  const parsed = UpdateNodeSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid update payload.' });
    return;
  }

  const data = store.getData();
  const node = data.nodes.find((n) => n.id === req.params.id);
  if (!node) {
    res.status(404).json({ error: 'Proof node not found.' });
    return;
  }

  if (parsed.data.status === 'verified' && node.status !== 'verified') {
    res.status(403).json({
      error: 'RBAC denied: Only Principal Investigators or Senior Formalizers can mark a node Verified.',
    });
    return;
  }

  if (parsed.data.status === 'verified') {
    const missing = unmet(node.id, data.nodes, data.edges);
    if (missing.length) {
      res.status(409).json({ error: `Settle prerequisites first: ${missing.map((n) => n.code).join(', ')}.` });
      return;
    }
  }

  const statusChanged = parsed.data.status && parsed.data.status !== node.status;
  Object.assign(node, parsed.data, { updatedAt: new Date().toISOString() });
  store.save();

  broadcast('node:update', node);
  if (statusChanged) propagate(node.id, actor);

  let entry = null;
  // Avoid spamming audit log on pure coordinate drags; log meaningful semantic changes
  if (statusChanged || parsed.data.notes !== undefined || parsed.data.label !== undefined) {
    entry = store.appendAudit({
      actorId: actor.id,
      actorType: 'human',
      action: statusChanged ? 'PROOF_NODE_STATUS_CHANGED' : 'PROOF_NODE_UPDATED',
      targetType: 'proof_node',
      targetId: node.id,
      summary: statusChanged
        ? `${actor.shortName} marked ${node.code} "${node.label}" as ${node.status}.`
        : `${actor.shortName} updated details for ${node.code} "${node.label}".`,
      metadata: { status: node.status },
    });
    broadcast('audit:append', entry);
  }

  res.json({ node, auditEntry: entry });
});

const CreateEdgeSchema = z.object({
  source: z.string().min(1),
  target: z.string().min(1),
  relation: z.enum(['depends_on', 'supports', 'contradicts', 'analogy', 'merged_into']),
  label: z.string().max(60).optional().default(''),
});

app.post('/api/graph/edges', (req: Request, res: Response) => {
  const actor = (req as AuthedRequest).member;
  if (!actor.permissions.editProofGraph) {
    res.status(403).json({
      error: `RBAC denied: ${actor.roleLabel} role cannot link proof nodes.`,
    });
    return;
  }

  const parsed = CreateEdgeSchema.safeParse(req.body);
  if (!parsed.success || parsed.data.source === parsed.data.target) {
    res.status(400).json({ error: 'Select two distinct proof nodes to connect.' });
    return;
  }

  const data = store.getData();
  const src = data.nodes.find((n) => n.id === parsed.data.source);
  const tgt = data.nodes.find((n) => n.id === parsed.data.target);
  if (!src || !tgt) {
    res.status(404).json({ error: 'Source or target node not found.' });
    return;
  }

  const duplicate = data.edges.find(
    (e) =>
      e.source === parsed.data.source &&
      e.target === parsed.data.target &&
      e.relation === parsed.data.relation
  );
  if (duplicate) {
    res.json({ edge: duplicate });
    return;
  }

  if (parsed.data.relation === 'depends_on' && downstream(tgt.id, data.edges).has(src.id)) {
    res.status(409).json({ error: 'That link would create circular reasoning.' });
    return;
  }

  const edge: ProofEdge = {
    id: `e-${crypto.randomBytes(4).toString('hex')}`,
    source: parsed.data.source,
    target: parsed.data.target,
    relation: parsed.data.relation,
    label: parsed.data.label.trim() || parsed.data.relation.replace('_', ' '),
  };
  data.edges.push(edge);
  store.save();

  const entry = store.appendAudit({
    actorId: actor.id,
    actorType: 'human',
    action: parsed.data.relation === 'merged_into' ? 'SUBGOAL_MERGED' : 'PROOF_EDGE_LINKED',
    targetType: 'proof_edge',
    targetId: edge.id,
    summary: `${actor.shortName} linked ${src.code} → ${tgt.code} (${edge.relation.replace('_', ' ')}).`,
  });

  broadcast('edge:create', edge);
  broadcast('audit:append', entry);
  propagate(src.id, actor);
  res.status(201).json({ edge, auditEntry: entry });
});

// Real vector similarity search (no LLM latency)
app.post('/api/vector/search', async (req: Request, res: Response) => {
  const query = typeof req.body?.query === 'string' ? req.body.query.trim() : '';
  const sourceFilter = typeof req.body?.source === 'string' ? req.body.source : 'ALL';
  if (!query) {
    res.status(400).json({ error: 'Query text is required.' });
    return;
  }
  const qVec = encodeQueryToVector(query);
  const docs = store.getData().vectorDocs.filter((d) =>
    sourceFilter === 'ALL' ? true : d.source === sourceFilter
  );
  const real = await semanticScores(query, docs, cosineSimilarity);
  const ranked = docs
    .map((doc) => ({ doc, similarity: Number((real?.get(doc.id) ?? cosineSimilarity(qVec, doc.embedding)).toFixed(4)) }))
    .sort((a, b) => b.similarity - a.similarity);

  const topScore = ranked[0]?.similarity ?? 0;
  const gapWarning =
    !real && topScore < 0.62
      ? `Low semantic overlap (max cosine ${topScore.toFixed(2)}). Possible retrieval gap in indexed Mathlib / literature sources.`
      : null;

  res.json({ query, queryVector: qVec, results: ranked, gapWarning });
});

// RAG Agent query (real vector retrieval + server-side Gemini Interactions API synthesis)
const RagQuerySchema = z.object({
  query: z.string().min(4).max(1500),
  mode: z.enum(['premise_lookup', 'cross_domain_analogy', 'gap_critique']).default('premise_lookup'),
  topK: z.number().int().min(3).max(8).optional().default(5),
});

app.post('/api/rag/query', async (req: Request, res: Response) => {
  const actor = (req as AuthedRequest).member;
  const parsed = RagQuerySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please provide a clear mathematical query (4–1500 chars).' });
    return;
  }

  const data = store.getData();
  const qVec = encodeQueryToVector(parsed.data.query);
  const real = await semanticScores(parsed.data.query, data.vectorDocs, cosineSimilarity);
  const ranked = data.vectorDocs
    .map((doc) => ({ doc, similarity: Number((real?.get(doc.id) ?? cosineSimilarity(qVec, doc.embedding)).toFixed(4)) }))
    .sort((a, b) => b.similarity - a.similarity)
    .slice(0, parsed.data.topK);

  const topScore = ranked[0]?.similarity ?? 0;
  const gapWarning =
    !real && topScore < 0.62
      ? `Retrieval gap detected: highest cosine similarity is ${topScore.toFixed(2)} (< 0.62 threshold). Verify external zbMATH / MathSciNet records manually.`
      : null;

  try {
    const synthesisResult = await runRagSynthesis({
      query: parsed.data.query,
      mode: parsed.data.mode,
      project: data.activeProject,
      retrieved: ranked,
    });

    const entry = store.appendAudit({
      actorId: 'agent-rag',
      actorType: 'agent',
      action: 'RAG_ASSISTED_SYNTHESIS',
      targetType: 'rag_query',
      targetId: ranked[0]?.doc.refId ?? 'corpus',
      summary: `Agent answered ${actor.shortName}'s ${parsed.data.mode.replace('_', ' ')} query (top match ${ranked[0]?.doc.refId ?? 'n/a'}, sim ${topScore.toFixed(2)}).`,
      metadata: {
        requestedBy: actor.id,
        mode: parsed.data.mode,
        topScore,
      },
    });
    broadcast('audit:append', entry);

    res.json({
      query: parsed.data.query,
      mode: parsed.data.mode,
      retrieved: ranked,
      gapWarning,
      ...synthesisResult,
      auditEntry: entry,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Failed to execute RAG synthesis.';
    res.status(502).json({ error: message, retrieved: ranked, gapWarning });
  }
});

// Reasoning Protocol Notebooks (7-stage exploratory reasoning workflow)
const ReasoningStageIdSchema = z.enum([
  'orientation',
  'toy_cases',
  'translation',
  'literature',
  'friction',
  'subgoals',
  'handoff',
]);

const ReasoningLensSchema = z.enum([
  'algebraist',
  'analyst',
  'probabilist',
  'combinatorialist',
  'geometric_topologist',
  'formalist',
]);

const ReasoningStageStatusSchema = z.enum(['empty', 'draft', 'active', 'stalled', 'reviewed']);

const CreateReasoningSchema = z.object({
  title: z.string().min(3).max(160),
  targetNodeId: z.string().max(80).optional(),
  lens: ReasoningLensSchema.default('analyst'),
  problemStatement: z.string().min(10).max(2000),
  teamContext: z.string().max(2000).optional().default(''),
});

const UpdateReasoningSchema = z.object({
  title: z.string().min(3).max(160).optional(),
  targetNodeId: z.string().max(80).optional(),
  lens: ReasoningLensSchema.optional(),
  problemStatement: z.string().min(5).max(2000).optional(),
  teamContext: z.string().max(2000).optional(),
  stageUpdate: z
    .object({
      stageId: ReasoningStageIdSchema,
      content: z.string().max(12000),
      status: ReasoningStageStatusSchema.optional(),
    })
    .optional(),
  handoff: z
    .object({
      solid: z.string().max(3000),
      bottleneck: z.string().max(3000),
      questions: z.string().max(3000),
      nextStep: z.string().max(2000),
    })
    .optional(),
});

function ensureNotebooks(): ReasoningNotebook[] {
  const data = store.getData();
  if (!Array.isArray(data.reasoningNotebooks) || data.reasoningNotebooks.length === 0) {
    data.reasoningNotebooks = buildSeedReasoningNotebooks();
    store.save();
  }
  return data.reasoningNotebooks;
}

app.get('/api/reasoning', (_req: Request, res: Response) => {
  res.json({ notebooks: ensureNotebooks() });
});

app.post('/api/reasoning', (req: Request, res: Response) => {
  const actor = (req as AuthedRequest).member;
  if (!actor.permissions.editOwnWorkspace && !actor.permissions.editProofGraph) {
    res.status(403).json({ error: `RBAC denied: ${actor.roleLabel} cannot create reasoning notebooks.` });
    return;
  }
  const parsed = CreateReasoningSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Provide a clear title and problem statement (at least 10 chars).' });
    return;
  }
  const now = new Date().toISOString();
  const emptyStage = () => ({ content: '', status: 'empty' as const, updatedById: actor.id, updatedAt: now });
  const notebook: ReasoningNotebook = {
    id: `rn-${crypto.randomBytes(4).toString('hex')}`,
    title: parsed.data.title.trim(),
    targetNodeId: parsed.data.targetNodeId || undefined,
    lens: parsed.data.lens,
    problemStatement: parsed.data.problemStatement.trim(),
    teamContext: parsed.data.teamContext.trim(),
    stages: {
      orientation: emptyStage(),
      toy_cases: emptyStage(),
      translation: emptyStage(),
      literature: emptyStage(),
      friction: emptyStage(),
      subgoals: emptyStage(),
      handoff: emptyStage(),
    },
    handoff: { solid: '', bottleneck: '', questions: '', nextStep: '' },
    createdById: actor.id,
    createdAt: now,
    updatedAt: now,
  };
  const notebooks = ensureNotebooks();
  notebooks.unshift(notebook);
  store.save();

  const entry = store.appendAudit({
    actorId: actor.id,
    actorType: 'human',
    action: 'REASONING_NOTEBOOK_CREATED',
    targetType: 'reasoning_notebook',
    targetId: notebook.id,
    summary: `${actor.shortName} opened 7-stage reasoning notebook "${notebook.title}" (${notebook.lens}).`,
    metadata: { lens: notebook.lens, targetNodeId: notebook.targetNodeId ?? '' },
  });
  broadcast('reasoning:update', notebook);
  broadcast('audit:append', entry);
  res.status(201).json({ notebook, auditEntry: entry });
});

app.put('/api/reasoning/:id', (req: Request, res: Response) => {
  const actor = (req as AuthedRequest).member;
  if (!actor.permissions.editOwnWorkspace && !actor.permissions.editProofGraph) {
    res.status(403).json({ error: `RBAC denied: ${actor.roleLabel} cannot edit reasoning notebooks.` });
    return;
  }
  const parsed = UpdateReasoningSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid reasoning notebook update.' });
    return;
  }
  const notebooks = ensureNotebooks();
  const nb = notebooks.find((n) => n.id === req.params.id);
  if (!nb) {
    res.status(404).json({ error: 'Reasoning notebook not found.' });
    return;
  }

  const now = new Date().toISOString();
  if (parsed.data.title !== undefined) nb.title = parsed.data.title.trim();
  if (parsed.data.targetNodeId !== undefined) nb.targetNodeId = parsed.data.targetNodeId || undefined;
  if (parsed.data.lens !== undefined) nb.lens = parsed.data.lens;
  if (parsed.data.problemStatement !== undefined) nb.problemStatement = parsed.data.problemStatement.trim();
  if (parsed.data.teamContext !== undefined) nb.teamContext = parsed.data.teamContext;
  if (parsed.data.handoff) nb.handoff = parsed.data.handoff;

  let summary = `${actor.shortName} updated reasoning notebook "${nb.title}".`;
  if (parsed.data.stageUpdate) {
    const { stageId, content, status } = parsed.data.stageUpdate;
    const prevStatus = nb.stages[stageId]?.status ?? 'empty';
    nb.stages[stageId] = {
      content,
      status: status ?? (content.trim() ? (prevStatus === 'empty' ? 'draft' : prevStatus) : 'empty'),
      updatedById: actor.id,
      updatedAt: now,
    };
    summary = `${actor.shortName} saved stage "${stageId}" in "${nb.title}".`;
  }
  nb.updatedAt = now;
  store.save();

  const entry = store.appendAudit({
    actorId: actor.id,
    actorType: 'human',
    action: 'REASONING_STAGE_SAVED',
    targetType: 'reasoning_notebook',
    targetId: nb.id,
    summary,
    metadata: {
      stageId: parsed.data.stageUpdate?.stageId ?? 'meta',
      lens: nb.lens,
    },
  });
  broadcast('reasoning:update', nb);
  broadcast('audit:append', entry);
  res.json({ notebook: nb, auditEntry: entry });
});

const PromoteReasoningNodeSchema = z.object({
  label: z.string().min(3).max(120),
  type: z.enum(['lemma', 'conjecture', 'dead_end', 'prior_art', 'construction']).default('conjecture'),
  notes: z.string().max(2000).optional().default(''),
  connectRelation: z.enum(['depends_on', 'supports', 'contradicts', 'analogy']).default('depends_on'),
});

app.post('/api/reasoning/:id/promote-node', (req: Request, res: Response) => {
  const actor = (req as AuthedRequest).member;
  if (!actor.permissions.editProofGraph) {
    res.status(403).json({
      error: `RBAC denied: ${actor.roleLabel} role cannot promote claims to the proof mind map.`,
    });
    return;
  }
  const parsed = PromoteReasoningNodeSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Provide a concise claim label (3–120 chars).' });
    return;
  }
  const nb = ensureNotebooks().find((n) => n.id === req.params.id);
  if (!nb) {
    res.status(404).json({ error: 'Reasoning notebook not found.' });
    return;
  }

  const data = store.getData();
  const nextIndex = data.nodes.length + 1;
  const prefixMap = {
    lemma: 'LEM',
    conjecture: 'CONJ',
    dead_end: 'DEAD',
    prior_art: 'REF',
    construction: 'CONS',
  };
  const now = new Date().toISOString();
  const newNode: ProofNode = {
    id: `node-${crypto.randomBytes(4).toString('hex')}`,
    code: `${prefixMap[parsed.data.type]}-${nextIndex}`,
    label: parsed.data.label.trim(),
    type: parsed.data.type,
    status: parsed.data.type === 'dead_end' ? 'blocked' : parsed.data.type === 'prior_art' ? 'literature' : 'conjectured',
    ownerId: actor.id,
    x: 240 + ((nextIndex * 115) % 600),
    y: 170 + ((nextIndex * 75) % 340),
    leanSignature: `-- promoted from reasoning notebook: ${nb.title}\n-- ${parsed.data.label.trim()}`,
    notes: parsed.data.notes || `Promoted from 7-stage reasoning notebook "${nb.title}".`,
    priorArtRefs: [],
    createdAt: now,
    updatedAt: now,
  };
  data.nodes.push(newNode);

  let newEdge: ProofEdge | null = null;
  if (nb.targetNodeId && data.nodes.some((n) => n.id === nb.targetNodeId)) {
    newEdge = {
      id: `e-${crypto.randomBytes(4).toString('hex')}`,
      source: newNode.id,
      target: nb.targetNodeId,
      relation: parsed.data.connectRelation,
      label: parsed.data.connectRelation.replace('_', ' '),
    };
    data.edges.push(newEdge);
  }
  store.save();

  const entry = store.appendAudit({
    actorId: actor.id,
    actorType: 'human',
    action: newNode.type === 'dead_end' ? 'DEAD_END_RECORDED' : 'PROOF_NODE_CREATED',
    targetType: 'proof_node',
    targetId: newNode.id,
    summary: `${actor.shortName} promoted ${newNode.code} "${newNode.label}" from reasoning notebook "${nb.title}".`,
    metadata: { notebookId: nb.id, nodeType: newNode.type },
  });
  broadcast('node:create', newNode);
  if (newEdge) broadcast('edge:create', newEdge);
  propagate(newNode.id, actor);
  broadcast('audit:append', entry);
  res.status(201).json({ node: newNode, edge: newEdge, auditEntry: entry });
});

const ShareHandoffSchema = z.object({
  channel: z.enum(['general', 'formalization', 'literature']).default('general'),
  body: z.string().min(10).max(2000),
});

app.post('/api/reasoning/:id/share-handoff', (req: Request, res: Response) => {
  const actor = (req as AuthedRequest).member;
  if (!actor.permissions.postMessages) {
    res.status(403).json({ error: `RBAC denied: ${actor.roleLabel} cannot post handoff notes.` });
    return;
  }
  const parsed = ShareHandoffSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Handoff brief must be between 10 and 2000 characters.' });
    return;
  }
  const nb = ensureNotebooks().find((n) => n.id === req.params.id);
  if (!nb) {
    res.status(404).json({ error: 'Reasoning notebook not found.' });
    return;
  }

  const data = store.getData();
  const msg = {
    id: `msg-${crypto.randomBytes(4).toString('hex')}`,
    channel: parsed.data.channel,
    authorId: actor.id,
    body: parsed.data.body.trim(),
    linkedNodeId: nb.targetNodeId,
    pinned: false,
    timestamp: new Date().toISOString(),
  };
  data.messages.push(msg);
  store.save();

  const entry = store.appendAudit({
    actorId: actor.id,
    actorType: 'human',
    action: 'HANDOFF_SHARED',
    targetType: 'reasoning_notebook',
    targetId: nb.id,
    summary: `${actor.shortName} posted Stage 7 handoff brief for "${nb.title}" to #${msg.channel}.`,
    metadata: { channel: msg.channel },
  });
  broadcast('chat:new', msg);
  broadcast('audit:append', entry);
  res.status(201).json({ message: msg, auditEntry: entry });
});

const DraftStageSchema = z.object({
  stageId: ReasoningStageIdSchema,
  stageTitle: z.string().min(2).max(120),
  stageSummary: z.string().min(5).max(500),
});

app.post('/api/reasoning/:id/draft-stage', async (req: Request, res: Response) => {
  const actor = (req as AuthedRequest).member;
  const parsed = DraftStageSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid stage drafting request.' });
    return;
  }
  const nb = ensureNotebooks().find((n) => n.id === req.params.id);
  if (!nb) {
    res.status(404).json({ error: 'Reasoning notebook not found.' });
    return;
  }
  const data = store.getData();
  const query = `${parsed.data.stageTitle}: ${nb.problemStatement}`.slice(0, 800);
  const qVec = encodeQueryToVector(query);
  const real = await semanticScores(query, data.vectorDocs, cosineSimilarity);
  const ranked = data.vectorDocs
    .map((doc) => ({ doc, similarity: Number((real?.get(doc.id) ?? cosineSimilarity(qVec, doc.embedding)).toFixed(4)) }))
    .sort((a, b) => b.similarity - a.similarity)
    .slice(0, 4);

  try {
    const draft = await runReasoningStageDraft({
      stageId: parsed.data.stageId,
      stageTitle: parsed.data.stageTitle,
      stageSummary: parsed.data.stageSummary,
      lens: nb.lens,
      problemStatement: nb.problemStatement,
      teamContext: nb.teamContext,
      existingContent: nb.stages[parsed.data.stageId as ReasoningStageId]?.content ?? '',
      project: data.activeProject,
      retrieved: ranked,
    });

    const entry = store.appendAudit({
      actorId: 'agent-rag',
      actorType: 'agent',
      action: 'REASONING_STAGE_AI_DRAFT',
      targetType: 'reasoning_notebook',
      targetId: nb.id,
      summary: `Agent drafted Stage "${parsed.data.stageTitle}" for ${actor.shortName} in "${nb.title}".`,
      metadata: { requestedBy: actor.id, stageId: parsed.data.stageId },
    });
    broadcast('audit:append', entry);
    res.json({ draft, retrieved: ranked, auditEntry: entry });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to draft reasoning stage.';
    const status = message.includes('AI OFF') ? 409 : 502;
    res.status(status).json({ error: message, retrieved: ranked });
  }
});

// Real-time Team Communications
const ChatPostSchema = z.object({
  channel: z.enum(['general', 'formalization', 'literature']).default('general'),
  body: z.string().min(1).max(2000),
  linkedNodeId: z.string().optional(),
});

app.post('/api/messages', (req: Request, res: Response) => {
  const actor = (req as AuthedRequest).member;
  const parsed = ChatPostSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Message cannot be empty.' });
    return;
  }

  const msg = {
    id: `msg-${crypto.randomBytes(4).toString('hex')}`,
    channel: parsed.data.channel,
    authorId: actor.id,
    body: parsed.data.body.trim(),
    linkedNodeId: parsed.data.linkedNodeId,
    pinned: false,
    timestamp: new Date().toISOString(),
  };
  store.getData().messages.push(msg);
  store.save();

  const entry = store.appendAudit({
    actorId: actor.id,
    actorType: 'human',
    action: 'COMMS_NOTE_POSTED',
    targetType: 'comms',
    targetId: msg.channel,
    summary: `${actor.shortName} posted in #${msg.channel}: "${msg.body.slice(0, 80)}${msg.body.length > 80 ? '…' : ''}"`,
  });

  broadcast('chat:new', msg);
  broadcast('audit:append', entry);
  res.status(201).json({ message: msg, auditEntry: entry });
});

app.patch('/api/messages/:id/pin', (req: Request, res: Response) => {
  if (!(req as AuthedRequest).member.permissions.editProofGraph) {
    res.status(403).json({ error: 'Your role cannot pin messages.' });
    return;
  }
  const data = store.getData();
  const msg = data.messages.find((m) => m.id === req.params.id);
  if (!msg) {
    res.status(404).json({ error: 'Message not found.' });
    return;
  }
  msg.pinned = !msg.pinned;
  store.save();
  broadcast('chat:pin', { id: msg.id, pinned: msg.pinned });
  res.json({ message: msg });
});

// ============================================================
// Fast Thought Capture (Voice-to-Text) — Strictly LLM-Independent
// ============================================================
const CreateVoiceNoteSchema = z.object({
  durationSec: z.number().finite().min(0).max(600),
  workstreamId: z.string().trim().min(1).max(120),
  workstreamTitle: z.string().trim().max(180).optional(),
  context: z.object({
    view: z.string().trim().min(1).max(60),
    nodeId: z.string().trim().max(80).optional(),
    nodeTitle: z.string().trim().max(180).optional(),
  }),
  rawTranscript: z.string().max(12000),
  finalTranscript: z.string().trim().min(1).max(12000),
  routingMode: z.enum(['private', 'direct', 'all']),
  recipientIds: z.array(z.string().trim().min(1).max(40)).max(25).optional(),
  sttEngine: z.enum(['web_speech', 'whisper_local', 'stt_api']).default('web_speech'),
  audioBase64: z.string().max(11_500_000).optional(),
  audioMimeType: z.string().trim().max(80).optional(),
  appendToCoT: z
    .object({
      nodeId: z.string().trim().min(1).max(80),
      section: z.enum([
        'current_focus',
        'what_holds',
        'dead_ends',
        'open_bottleneck',
        'needs_from_team',
      ]),
      tag: z.enum(['SOLID', 'DEAD_END', 'NEEDS_CHECK', 'DISPUTED']).optional(),
    })
    .optional(),
});

app.get('/api/voice-notes', (req: Request, res: Response) => {
  const member = (req as AuthedRequest).member;
  const notes = listVoiceNotesForViewer(member.id);
  res.json({ notes });
});

app.post('/api/voice-notes', jsonVoice, (req: Request, res: Response) => {
  const actor = (req as AuthedRequest).member;
  const parsed = CreateVoiceNoteSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid voice note payload.' });
    return;
  }

  const input = parsed.data;
  const data = store.getData();

  // Always re-run deterministic expletive redaction server-side (never call LLM)
  const rawCheck = redactExpletives(input.rawTranscript);
  const finalCheck = redactExpletives(input.finalTranscript);
  if (!finalCheck.text.trim()) {
    res.status(400).json({ error: 'Transcript cannot be empty.' });
    return;
  }

  const wasEdited = rawCheck.text.trim() !== finalCheck.text.trim();
  const totalRedactedCount = Math.max(rawCheck.count, finalCheck.count);

  // Validate recipients against actual project members
  const validMemberIds = new Set(data.members.map((m) => m.id));
  const cleanRecipients =
    input.routingMode === 'direct'
      ? Array.from(new Set((input.recipientIds ?? []).filter((id) => validMemberIds.has(id) && id !== actor.id)))
      : [];
  if (input.routingMode === 'direct' && cleanRecipients.length === 0) {
    res.status(400).json({ error: 'Select at least one team recipient for direct routing.' });
    return;
  }

  // Decode & validate optional original audio (kept strictly unedited & author-only)
  let audioBuffer: Buffer | undefined;
  let audioMimeType: string | undefined;
  if (input.audioBase64 && input.audioBase64.length > 0) {
    const base64Clean = input.audioBase64.includes(',')
      ? input.audioBase64.split(',').pop() || ''
      : input.audioBase64;
    const buf = Buffer.from(base64Clean, 'base64');
    if (buf.length === 0) {
      res.status(400).json({ error: 'Audio payload is empty or invalid.' });
      return;
    }
    if (buf.length > MAX_AUDIO_BYTES) {
      res.status(413).json({ error: 'Audio recording exceeds the 8 MB limit.' });
      return;
    }
    const mime = normalizeAudioMime(input.audioMimeType);
    if (!mime) {
      res.status(400).json({ error: 'Unsupported audio MIME type.' });
      return;
    }
    audioBuffer = buf;
    audioMimeType = mime;
  }

  let stored;
  try {
    stored = createVoiceNote({
      authorId: actor.id,
      authorName: actor.name,
      durationSec: input.durationSec,
      workstreamId: input.workstreamId,
      workstreamTitle: input.workstreamTitle,
      context: {
        view: input.context.view,
        nodeId: input.context.nodeId,
        nodeTitle: input.context.nodeTitle,
      },
      rawRedacted: rawCheck.text.trim(),
      finalRedacted: finalCheck.text.trim(),
      expletivesRedactedCount: totalRedactedCount,
      wasEdited,
      routingMode: input.routingMode,
      recipientIds: cleanRecipients,
      sttEngine: input.sttEngine,
      audioBuffer,
      audioMimeType,
    });
  } catch (err) {
    res.status(400).json({
      error: err instanceof Error ? err.message : 'Unable to save voice note.',
    });
    return;
  }

  const authorDto = toClientDTO(stored, actor.id);

  // If routed to ALL team members, post redacted text-only message to Comms channel
  // (NEVER include audio URLs, filenames, paths, or playback flags!)
  let sharedMessage = null;
  if (input.routingMode === 'all') {
    const channel =
      input.context.view === 'workspace' ? 'formalization' : input.context.view === 'vectors' ? 'literature' : 'general';
    const ctxTag = input.workstreamTitle
      ? `[Voice Note · ${input.workstreamTitle}]`
      : `[Voice Note · ${input.workstreamId}]`;
    sharedMessage = {
      id: `msg-${crypto.randomUUID().slice(0, 8)}`,
      channel: channel as 'general' | 'formalization' | 'literature',
      authorId: actor.id,
      body: `${ctxTag} ${finalCheck.text.trim()}`,
      linkedNodeId: input.context.nodeId && data.nodes.some((n) => n.id === input.context.nodeId)
        ? input.context.nodeId
        : undefined,
      pinned: false,
      timestamp: stored.createdAt,
    };
    data.messages.push(sharedMessage);
    store.save();
    broadcast('chat:new', sharedMessage);
  }

  // Record audit metadata only (never log audio paths or raw unredacted speech)
  const entry = store.appendAudit({
    actorId: actor.id,
    actorType: 'human',
    action: 'VOICE_NOTE_SAVED',
    targetType: 'voice_note',
    targetId: stored.id,
    summary: `${actor.shortName} captured a ${input.routingMode} voice note in ${input.workstreamTitle || input.workstreamId} (${input.sttEngine}, LLM off).`,
    metadata: {
      routingMode: input.routingMode,
      recipientCount: cleanRecipients.length,
      expletivesRedactedCount: totalRedactedCount,
      wasEdited,
      llmUsed: false,
      audioArchived: Boolean(audioBuffer),
    },
  });
  broadcast('audit:append', entry);

  // Notify authorized viewers to refresh over cookie-authenticated HTTP GET /api/voice-notes
  // (never send private/direct transcript content or audio metadata inside WebSocket frames)
  sendToMembers([actor.id], 'voice:updated', { id: stored.id });
  if (input.routingMode === 'direct') {
    sendToMembers(cleanRecipients, 'voice:updated', { id: stored.id });
  } else if (input.routingMode === 'all') {
    const otherIds = data.members.map((m) => m.id).filter((id) => id !== actor.id);
    sendToMembers(otherIds, 'voice:updated', { id: stored.id });
  }

  // Optionally append the post-edit, redacted transcript directly to a node's CoT Summary
  // (Strictly LLM-off; never includes audio URLs or unredacted speech)
  let updatedCoTSummary = null;
  if (input.appendToCoT) {
    const targetNode = data.nodes.find((n) => n.id === input.appendToCoT!.nodeId);
    if (targetNode) {
      const counts = computeNodeActivityCounts(actor.id);
      updatedCoTSummary = appendVoiceBulletToCoTSummary({
        seedNodes: data.nodes,
        nodeId: targetNode.id,
        workstreamId: input.workstreamId || targetNode.code,
        section: input.appendToCoT.section as CoTSection,
        tag: input.appendToCoT.tag as CoTStatusTag | undefined,
        text: finalCheck.text.trim(),
        sourceVoiceNoteId: stored.id,
        actorId: actor.id,
        currentActivityCount: counts[targetNode.id] ?? 0,
      });
      broadcast('cot:update', { nodeId: targetNode.id, summary: updatedCoTSummary });
      const cotEntry = store.appendAudit({
        actorId: actor.id,
        actorType: 'human',
        action: 'COT_SUMMARY_VOICE_APPENDED',
        targetType: 'cot_summary',
        targetId: targetNode.id,
        summary: `${actor.shortName} appended redacted voice note to ${targetNode.code} CoT summary (${input.appendToCoT.section}).`,
        metadata: { sourceVoiceNoteId: stored.id, llmUsed: false },
      });
      broadcast('audit:append', cotEntry);
    }
  }

  res.status(201).json({
    note: authorDto,
    message: sharedMessage,
    cotSummary: updatedCoTSummary,
    auditEntry: entry,
  });
});

// ============================================================
// Structured Chain-of-Thought (CoT) Summaries per Node/Workstream
// ============================================================
function computeNodeActivityCounts(viewerId?: string): Record<string, number> {
  const data = store.getData();
  const counts: Record<string, number> = {};
  const bump = (nodeId: string | undefined) => {
    if (!nodeId) return;
    counts[nodeId] = (counts[nodeId] ?? 0) + 1;
  };

  for (const nb of data.reasoningNotebooks ?? []) {
    if (!nb.targetNodeId) continue;
    for (const st of Object.values(nb.stages)) {
      if (st?.content?.trim()) bump(nb.targetNodeId);
    }
  }
  for (const msg of data.messages) {
    if (msg.linkedNodeId) bump(msg.linkedNodeId);
  }
  // Count linked voice notes visible to the viewer (or shared team-wide notes)
  const visibleVoice = listVoiceNotesForViewer(viewerId ?? '__public__');
  for (const vn of visibleVoice) {
    if (vn.context.nodeId) bump(vn.context.nodeId);
  }
  return counts;
}

const SaveCoTSummarySchema = z.object({
  workstreamId: z.string().trim().min(1).max(120).optional(),
  generatedBy: z.enum(['human', 'llm_confirmed']).default('human'),
  bullets: z
    .array(
      z.object({
        id: z.string().trim().max(80).optional(),
        section: z.enum([
          'current_focus',
          'what_holds',
          'dead_ends',
          'open_bottleneck',
          'needs_from_team',
        ]),
        tag: z.enum(['SOLID', 'DEAD_END', 'NEEDS_CHECK', 'DISPUTED']).optional(),
        text: z.string().trim().min(1).max(1200),
        sourceVoiceNoteId: z.string().trim().max(80).optional(),
      })
    )
    .max(80),
});

app.get('/api/cot-summaries', (req: Request, res: Response) => {
  const viewer = (req as AuthedRequest).member;
  const data = store.getData();
  const summaries = loadCoTSummaries(data.nodes);
  const activityCounts = computeNodeActivityCounts(viewer.id);
  res.json({ summaries, activityCounts });
});

app.put('/api/cot-summaries/:nodeId', (req: Request, res: Response) => {
  const actor = (req as AuthedRequest).member;
  const data = store.getData();
  const node = data.nodes.find((n) => n.id === req.params.nodeId);
  if (!node) {
    res.status(404).json({ error: 'Proof node not found.' });
    return;
  }

  const parsed = SaveCoTSummarySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid CoT summary payload.' });
    return;
  }

  const cleanBullets = normalizeBullets(parsed.data.bullets, actor.id);
  const activityCounts = computeNodeActivityCounts(actor.id);
  const saved = upsertNodeCoTSummary({
    seedNodes: data.nodes,
    nodeId: node.id,
    workstreamId: parsed.data.workstreamId || node.code,
    bullets: cleanBullets,
    actorId: actor.id,
    activityCountAtLastUpdate: activityCounts[node.id] ?? 0,
    generatedBy: parsed.data.generatedBy,
  });

  const entry = store.appendAudit({
    actorId: actor.id,
    actorType: 'human',
    action:
      parsed.data.generatedBy === 'llm_confirmed'
        ? 'COT_SUMMARY_AI_CONFIRMED'
        : 'COT_SUMMARY_SAVED',
    targetType: 'cot_summary',
    targetId: node.id,
    summary: `${actor.shortName} saved ${cleanBullets.length} CoT summary bullet(s) on ${node.code} (${parsed.data.generatedBy}).`,
    metadata: {
      bulletCount: cleanBullets.length,
      generatedBy: parsed.data.generatedBy,
      activityCountAtLastUpdate: saved.activityCountAtLastUpdate,
    },
  });

  broadcast('cot:update', { nodeId: node.id, summary: saved });
  broadcast('audit:append', entry);
  res.json({ summary: saved, activityCount: activityCounts[node.id] ?? 0, auditEntry: entry });
});

const AppendVoiceToCoTSchema = z.object({
  voiceNoteId: z.string().trim().min(6).max(80),
  section: z.enum([
    'current_focus',
    'what_holds',
    'dead_ends',
    'open_bottleneck',
    'needs_from_team',
  ]),
  tag: z.enum(['SOLID', 'DEAD_END', 'NEEDS_CHECK', 'DISPUTED']).optional(),
});

app.post('/api/cot-summaries/:nodeId/append-voice', (req: Request, res: Response) => {
  const actor = (req as AuthedRequest).member;
  const data = store.getData();
  const node = data.nodes.find((n) => n.id === req.params.nodeId);
  if (!node) {
    res.status(404).json({ error: 'Proof node not found.' });
    return;
  }
  const parsed = AppendVoiceToCoTSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid append-voice payload.' });
    return;
  }

  // Strictly verify caller can access this voice note (never leaks private notes)
  const note = getStoredVoiceNoteById(parsed.data.voiceNoteId);
  if (!note) {
    res.status(404).json({ error: 'Voice note not found.' });
    return;
  }
  const canRead =
    note.authorId === actor.id ||
    note.routing.mode === 'all' ||
    (note.routing.mode === 'direct' && note.routing.recipientIds.includes(actor.id));
  if (!canRead) {
    res.status(403).json({ error: 'Forbidden: you do not have access to this voice note.' });
    return;
  }

  const activityCounts = computeNodeActivityCounts(actor.id);
  const updated = appendVoiceBulletToCoTSummary({
    seedNodes: data.nodes,
    nodeId: node.id,
    workstreamId: note.workstreamId || node.code,
    section: parsed.data.section,
    tag: parsed.data.tag,
    text: note.transcript.finalRedacted,
    sourceVoiceNoteId: note.id,
    actorId: actor.id,
    currentActivityCount: activityCounts[node.id] ?? 0,
  });

  const entry = store.appendAudit({
    actorId: actor.id,
    actorType: 'human',
    action: 'COT_SUMMARY_VOICE_APPENDED',
    targetType: 'cot_summary',
    targetId: node.id,
    summary: `${actor.shortName} appended redacted voice note to ${node.code} CoT summary (${parsed.data.section}).`,
    metadata: { sourceVoiceNoteId: note.id, llmUsed: false },
  });

  broadcast('cot:update', { nodeId: node.id, summary: updated });
  broadcast('audit:append', entry);
  res.json({ summary: updated, activityCount: activityCounts[node.id] ?? 0, auditEntry: entry });
});

// Optional LLM-gated draft endpoint (never overwrites saved bullets; requires explicit human confirmation)
app.post('/api/cot-summaries/:nodeId/draft-ai', async (req: Request, res: Response) => {
  const actor = (req as AuthedRequest).member;
  const data = store.getData();
  const node = data.nodes.find((n) => n.id === req.params.nodeId);
  if (!node) {
    res.status(404).json({ error: 'Proof node not found.' });
    return;
  }

  const reasoningSnippets: string[] = [];
  for (const nb of data.reasoningNotebooks ?? []) {
    if (nb.targetNodeId !== node.id) continue;
    for (const [k, st] of Object.entries(nb.stages)) {
      if (st?.content?.trim()) {
        reasoningSnippets.push(`[${k} · ${st.status}] ${st.content.trim().slice(0, 320)}`);
      }
    }
  }
  const linkedMessages = data.messages
    .filter((m) => m.linkedNodeId === node.id)
    .map((m) => m.body.slice(0, 280));
  // Only include shared (routing.mode === 'all') redacted voice transcripts — never private/direct audio or text
  const sharedVoiceNotes = listVoiceNotesForViewer('__shared_only__')
    .filter((vn) => vn.routing.mode === 'all' && vn.context.nodeId === node.id)
    .map((vn) => vn.transcript.finalRedacted.slice(0, 280));

  try {
    const rawDraft = await runCotSummaryDraft({
      nodeCode: node.code,
      nodeLabel: node.label,
      nodeStatus: node.status,
      nodeNotes: node.notes,
      leanSignature: node.leanSignature,
      reasoningSnippets,
      linkedMessages,
      sharedVoiceNotes,
    });
    const draftBullets = normalizeBullets(rawDraft, actor.id);
    const entry = store.appendAudit({
      actorId: actor.id,
      actorType: 'agent',
      action: 'COT_SUMMARY_AI_DRAFTED',
      targetType: 'cot_summary',
      targetId: node.id,
      summary: `Drafted ${draftBullets.length} candidate CoT bullet(s) for ${node.code} awaiting human confirmation.`,
    });
    broadcast('audit:append', entry);
    res.json({ draftBullets, auditEntry: entry });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'AI summary draft unavailable.';
    const status = /approval|authori|off|suspend|unanimous/i.test(msg) ? 403 : 500;
    res.status(status).json({ error: msg });
  }
});

// Strictly author-only audio playback (403 Forbidden for ALL non-authors, including admins and recipients)
app.get('/api/voice-notes/:id/audio', (req: Request, res: Response) => {
  const viewer = (req as AuthedRequest).member;
  const note = getStoredVoiceNoteById(req.params.id);
  if (!note) {
    res.status(404).json({ error: 'Voice note not found.' });
    return;
  }
  if (note.authorId !== viewer.id) {
    res.status(403).json({ error: 'Forbidden: original voice note audio is strictly author-only.' });
    return;
  }
  const file = getAuthorizedAudioPath(note);
  if (!file) {
    res.status(404).json({ error: 'Archived audio is unavailable or has been deleted.' });
    return;
  }

  res.setHeader('Cache-Control', 'private, no-store, no-cache, must-revalidate');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
  res.setHeader('Content-Disposition', 'inline');
  res.setHeader('Accept-Ranges', 'bytes');
  res.setHeader('Content-Type', file.mimeType);

  const range = req.headers.range;
  if (range) {
    const match = /bytes=(\d+)-(\d*)/.exec(range);
    if (!match) {
      res.status(416).setHeader('Content-Range', `bytes */${file.size}`).end();
      return;
    }
    const start = Number(match[1]);
    const end = match[2] ? Math.min(file.size - 1, Number(match[2])) : file.size - 1;
    if (start >= file.size || start > end) {
      res.status(416).setHeader('Content-Range', `bytes */${file.size}`).end();
      return;
    }
    res.status(206);
    res.setHeader('Content-Range', `bytes ${start}-${end}/${file.size}`);
    res.setHeader('Content-Length', String(end - start + 1));
    fs.createReadStream(file.filePath, { start, end }).pipe(res);
    return;
  }

  res.setHeader('Content-Length', String(file.size));
  fs.createReadStream(file.filePath).pipe(res);
});

app.delete('/api/voice-notes/:id/audio', (req: Request, res: Response) => {
  const viewer = (req as AuthedRequest).member;
  const result = deleteVoiceNoteAudio(req.params.id, viewer.id);
  if (result.status === 'not_found') {
    res.status(404).json({ error: 'Voice note not found.' });
    return;
  }
  if (result.status === 'forbidden') {
    res.status(403).json({ error: 'Forbidden: only the author may delete archived audio.' });
    return;
  }
  const entry = store.appendAudit({
    actorId: viewer.id,
    actorType: 'human',
    action: 'VOICE_NOTE_AUDIO_DELETED',
    targetType: 'voice_note',
    targetId: req.params.id,
    summary: `${viewer.shortName} permanently deleted archived audio for voice note ${req.params.id}.`,
  });
  broadcast('audit:append', entry);
  res.json({ note: result.note, auditEntry: entry });
});

// Audit log verification (recomputes SHA-256 chain from genesis)
app.get('/api/audit/verify', (_req: Request, res: Response) => {
  res.json(store.verifyAuditChain());
});

// Publishing Pipeline 1: Automated Work Session Snapshot -> GitHub Branch/PR
app.post('/api/publish/snapshot', (req: Request, res: Response) => {
  const actor = (req as AuthedRequest).member;
  if (!actor.permissions.triggerSessionSnapshot) {
    res.status(403).json({
      error: `RBAC denied: ${actor.roleLabel} role cannot push session snapshots to GitHub.`,
    });
    return;
  }

  const data = store.getData();
  const ws = data.workspaces[actor.id];
  const dateStamp = new Date().toISOString().slice(0, 10);
  const branch = `formal/session/${actor.id}-${dateStamp}-${crypto.randomBytes(2).toString('hex')}`;
  const prNum = 49 + data.publishJobs.filter((j) => j.pipeline === 'session_snapshot').length;

  const job: PublishJob = {
    id: `pub-${String(data.publishJobs.length + 1).padStart(3, '0')}`,
    pipeline: 'session_snapshot',
    title: `Session Snapshot · ${ws?.stagedTitle || actor.shortName + ' working draft'}`,
    targetPlatform: 'GitHub Branch/PR',
    branchOrTag: branch,
    requestedById: actor.id,
    status: 'simulated',
    requiresApproval: false,
    diffStats: {
      filesChanged: 3,
      additions: Math.max(12, (ws?.leanCode.split('\n').length ?? 18) * 2),
      deletions: 7,
    },
    payloadPreview: `commit ${crypto.randomBytes(4).toString('hex')} · author: ${actor.name} <${actor.orcid}>
branch: ${branch} -> PR #${prNum}
files:
  M ${ws?.filePath || 'Sequent/Draft.lean'}
  A Audit/snapshots/${new Date().toISOString().replace(/[:.]/g, '-')}.json
  M lakefile.lean
audit_head_sha256: ${data.auditLog[data.auditLog.length - 1]?.entryHash.slice(0, 24)}…`,
    rateLimitNote: 'Simulation only: nothing was sent to GitHub.',
    retryCount: 0,
    externalRef: 'Not published (simulated)',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  data.publishJobs.unshift(job);
  store.save();

  const entry = store.appendAudit({
    actorId: actor.id,
    actorType: 'human',
    action: 'SESSION_SNAPSHOT_SIMULATED',
    targetType: 'publish_job',
    targetId: job.id,
    summary: `Prepared simulated snapshot for ${branch}; nothing was pushed.`,
    metadata: { pipeline: 'session_snapshot', branch },
  });

  broadcast('publish:update', job);
  broadcast('audit:append', entry);
  res.status(201).json({ job, auditEntry: entry });
});

// Publishing Pipeline 2: Latest Status Summary -> GitHub Release / OSF / Zenodo / Figshare (Human Approval Gate)
const SummaryPublishSchema = z.object({
  targetPlatform: z.enum(['GitHub Release', 'OSF Preprint', 'Zenodo Deposit', 'Figshare Staging']),
  tag: z.string().min(2).max(60).optional().default('v0.4.1-draft'),
});

app.post('/api/publish/summary', async (req: Request, res: Response) => {
  const actor = (req as AuthedRequest).member;
  if (!actor.permissions.triggerSessionSnapshot) {
    res.status(403).json({
      error: `RBAC denied: ${actor.roleLabel} role cannot generate external release summaries.`,
    });
    return;
  }
  const parsed = SummaryPublishSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid target platform or tag.' });
    return;
  }

  const data = store.getData();
  try {
    const markdown = await generateStatusSummaryDraft({
      project: data.activeProject,
      nodes: data.nodes,
      recentAuditSummaries: data.auditLog.slice(-6).map((a) => a.summary),
    });

    const job: PublishJob = {
      id: `pub-${String(data.publishJobs.length + 1).padStart(3, '0')}`,
      pipeline: 'status_summary',
      title: `Status Summary · ${data.activeProject.milestoneLabel} (${parsed.data.targetPlatform})`,
      targetPlatform: parsed.data.targetPlatform,
      branchOrTag: parsed.data.tag,
      requestedById: actor.id,
      status: 'pending_approval',
      requiresApproval: true,
      diffStats: { filesChanged: 5, additions: markdown.split('\n').length * 3, deletions: 12 },
      payloadPreview: markdown,
      rateLimitNote: `Draft only: publication to ${parsed.data.targetPlatform} is not implemented.`,
      retryCount: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    data.publishJobs.unshift(job);
    store.save();

    const entry = store.appendAudit({
      actorId: 'agent-rag',
      actorType: 'agent',
      action: 'STATUS_SUMMARY_DRAFTED',
      targetType: 'publish_job',
      targetId: job.id,
      summary: `Generated ${parsed.data.targetPlatform} status summary (${parsed.data.tag}) queued for PI approval.`,
      metadata: { requestedBy: actor.id, platform: parsed.data.targetPlatform },
    });

    broadcast('publish:update', job);
    broadcast('audit:append', entry);
    res.status(201).json({ job, auditEntry: entry });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Failed to generate release summary.';
    res.status(502).json({ error: msg });
  }
});

app.post('/api/publish/:id/approve', (_req: Request, res: Response) => {
  res.status(503).json({ error: 'External publication integration not implemented; no publication occurred.' });
});

app.post('/api/publish/:id/reject', (req: Request, res: Response) => {
  const actor = (req as AuthedRequest).member;
  if (!actor.permissions.approvePublicRelease) {
    res.status(403).json({
      error: `RBAC denied: Only Principal Investigators can reject release gates (current role: ${actor.roleLabel}).`,
    });
    return;
  }

  const data = store.getData();
  const job = data.publishJobs.find((j) => j.id === req.params.id);
  if (!job) {
    res.status(404).json({ error: 'Publish job not found.' });
    return;
  }
  const note =
    typeof req.body?.note === 'string' && req.body.note.trim()
      ? req.body.note.trim().slice(0, 300)
      : 'Held for additional Lean verification and citation audit.';

  job.status = 'rejected';
  job.approverId = actor.id;
  job.approvalNote = note;
  job.updatedAt = new Date().toISOString();
  store.save();

  const entry = store.appendAudit({
    actorId: actor.id,
    actorType: 'human',
    action: 'RELEASE_GATE_REJECTED',
    targetType: 'publish_job',
    targetId: job.id,
    summary: `PI ${actor.shortName} held back ${job.targetPlatform} (${job.branchOrTag}): ${note}`,
  });

  broadcast('publish:update', job);
  broadcast('audit:append', entry);
  res.json({ job, auditEntry: entry });
});

app.post('/api/publish/:id/retry', (_req: Request, res: Response) => {
  res.status(503).json({ error: 'External publication integration not implemented; no publication occurred.' });
});

// Serve static assets / Vite middleware
async function start() {
  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', (ws, req) => {
    const cookies = parseCookies(req.headers.cookie);
    let memberId = verifyMemberSession(cookies[SESSION_COOKIE]);
    if (!memberId || !store.getData().members.some(m=>m.id===memberId)) {
      if (OPEN_TESTING) {
        memberId = store.getData().members[0].id;
      } else {
        ws.close(1008);
        return;
      }
    }
    wsClients.set(ws, { memberId });
    broadcast('presence:update', getPresenceIds());

    ws.on('message', (raw) => {
      try {
        const parsed = JSON.parse(raw.toString()) as { type?: string; memberId?: string };
        if (
          parsed.type === 'presence:identify' &&
          typeof parsed.memberId === 'string' &&
          (OPEN_TESTING || parsed.memberId === memberId) &&
          store.getData().members.some((m) => m.id === parsed.memberId)
        ) {
          memberId = parsed.memberId;
          wsClients.set(ws, { memberId: parsed.memberId });
          broadcast('presence:update', getPresenceIds());
        }
      } catch {
        // Ignore malformed client frames
      }
    });

    ws.on('close', () => {
      wsClients.delete(ws);
      broadcast('presence:update', getPresenceIds());
    });
  });

  // Short shareable player page with on-by-default / toggleable narration (public, no auth/cookies)
  app.get('/v/intro', (_req: Request, res: Response) => {
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.send(renderIntroSharePage());
  });

  function serveIntroFile(req: Request, res: Response, fileName: string, downloadName: string) {
    const prodFile = path.resolve(process.cwd(), 'dist', fileName);
    const devFile = path.resolve(process.cwd(), 'public', fileName);
    const filePath = IS_PROD && fs.existsSync(prodFile) ? prodFile : devFile;
    if (!fs.existsSync(filePath)) {
      res.status(404).type('text/plain').send('Intro video not found.');
      return;
    }
    const asDownload = req.query.download === '1';
    res.setHeader('Content-Type', 'video/mp4');
    res.setHeader('Accept-Ranges', 'bytes');
    res.setHeader(
      'Content-Disposition',
      `${asDownload ? 'attachment' : 'inline'}; filename="${downloadName}"`
    );
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.sendFile(filePath);
  }

  // Direct universal MP4 stream WITH baked-in British English narration + ducked music
  app.get('/v/intro.mp4', (req: Request, res: Response) => {
    serveIntroFile(req, res, 'sequentmath-promo.mp4', 'sequentmath-intro.mp4');
  });

  // Companion music-only MP4 used when Narration is toggled Off
  app.get('/v/intro-music.mp4', (req: Request, res: Response) => {
    serveIntroFile(req, res, 'sequentmath-intro-music.mp4', 'sequentmath-intro-music.mp4');
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const envHost = process.env.HOST?.trim();
  const host =
    !envHost || envHost === '127.0.0.1' || envHost === 'localhost' || envHost === '::1'
      ? '0.0.0.0'
      : envHost;
  bootstrapOpenTestingDemoAccess();
  server.listen(PORT, host, () => {
    console.log(`Sequent server running on http://${host}:${PORT}`);
  });
}

for (const sig of ['SIGINT', 'SIGTERM'] as const)
  process.once(sig, () => {
    store.flush();
    process.exit(0);
  });

start().catch((err) => {
  console.error('Failed to start Sequent server:', err);
  process.exit(1);
});
