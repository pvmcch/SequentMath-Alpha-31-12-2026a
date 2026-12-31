import { createCipheriv, createDecipheriv, randomBytes, randomUUID, scryptSync } from 'node:crypto';
import { existsSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { Router } from 'express';
import { modelCall } from './governance.mjs';

const FILE = 'server/data/team.json';
const db: any = existsSync(FILE) && readFileSync(FILE, 'utf8').trim()
  ? JSON.parse(readFileSync(FILE, 'utf8'))
  : { mode: 'egalitarian', leads: [], polls: [], published: {}, sealed: {}, candidates: [] };
const save = () => { writeFileSync(`${FILE}.tmp`, JSON.stringify(db)); renameSync(`${FILE}.tmp`, FILE); };

// Private records are encrypted at rest under the member's own passphrase.
const key = (pass: string, salt: Buffer) => scryptSync(pass, salt, 32);
function seal(data: unknown, pass: string) {
  const salt = randomBytes(16), iv = randomBytes(12);
  const c = createCipheriv('aes-256-gcm', key(pass, salt), iv);
  const body = Buffer.concat([c.update(JSON.stringify(data)), c.final()]);
  return [salt, iv, c.getAuthTag(), body].map((b) => b.toString('base64')).join('.');
}
function unseal(text: string, pass: string) {
  const [salt, iv, tag, body] = text.split('.').map((s) => Buffer.from(s, 'base64'));
  const d = createDecipheriv('aes-256-gcm', key(pass, salt), iv);
  d.setAuthTag(tag);
  return JSON.parse(Buffer.concat([d.update(body), d.final()]).toString());
}
const hideAnswers = (rec: any) => {
  const copy = structuredClone(rec);
  for (const a of Object.values<any>(copy.areas)) if (a.test && a.test.brier === undefined) a.test.questions = a.test.questions.map((q: any) => ({ statement: q.statement, edge: q.edge }));
  return copy;
};
const norm = (s: string) => s.trim().toLowerCase();

export const team = Router();

team.get('/', (req: any, res) => {
  const rows: Record<string, number[]> = {};
  for (const p of Object.values<any>(db.published))
    for (const [area, a] of Object.entries<any>(p.areas)) (rows[area] ??= []).push(a.solo);
  const gaps = Object.entries(rows)
    .map(([area, v]) => ({ area, mean: v.reduce((x, y) => x + y, 0) / v.length, best: Math.max(...v), raters: v.length }))
    .sort((a, b) => a.mean - b.mean);
  const weakest = gaps.filter((g) => g.mean < 3).map((g) => g.area);
  const matches = db.candidates
    .map((c: any) => ({ ...c, covers: weakest.filter((w) => c.strengths.some((s: string) => norm(s) === w)) }))
    .filter((c: any) => c.covers.length)
    .sort((a: any, b: any) => b.covers.length - a.covers.length);
  res.json({ me: req.member.id, mode: db.mode, leads: db.leads, polls: db.polls, published: db.published, gaps, matches });
});

team.post('/candidates', (req: any, res) => {
  const { name, strengths, evidence } = req.body;
  if (!req.member.permissions.mergeToMainGoal || !name || !strengths || !evidence) return void res.status(400).json({ error: 'Merge rights, name, strengths and verification evidence are required.' });
  db.candidates.push({ name, strengths: String(strengths).split(',').map(norm), evidence, verifiedBy: req.member.id });
  save(); res.json({});
});

team.post('/governance', (req: any, res) => {
  const { mode, leads } = req.body;
  const allowed = req.member.permissions.mergeToMainGoal && (db.mode === 'egalitarian' || db.leads.includes(req.member.id));
  if (!allowed) return void res.status(403).json({ error: 'You cannot change governance.' });
  if (!['egalitarian', 'leader'].includes(mode) || (mode === 'leader' && !leads?.length)) return void res.status(400).json({ error: 'Leader mode needs at least one lead.' });
  db.mode = mode; db.leads = leads ?? [];
  save(); res.json({});
});

team.post('/polls', (req: any, res) => {
  if (db.mode === 'leader' && !db.leads.includes(req.member.id)) return void res.status(403).json({ error: 'Only project leads decide in this mode.' });
  const { id, choice, question, options, close } = req.body;
  if (id) {
    const p = db.polls.find((x: any) => x.id === id);
    if (!p || p.closed) return void res.status(400).json({ error: 'Poll is closed.' });
    if (close) {
      if (p.by !== req.member.id && db.mode !== 'leader') return void res.status(403).json({ error: 'Only the poll author can close it.' });
      p.closed = true;
    } else if (p.options[choice] !== undefined) p.votes[req.member.id] = choice;
  } else {
    const opts = String(options ?? '').split('\n').map((s) => s.trim()).filter(Boolean);
    if (!question || opts.length < 2) return void res.status(400).json({ error: 'Give a question and two or more options.' });
    db.polls.push({ id: randomUUID(), question, options: opts, votes: {}, by: req.member.id, closed: false });
  }
  save(); res.json({});
});

// All private reads and writes: POST with the member's passphrase in a header.
team.post('/private', async (req: any, res) => {
  const me = req.member.id, pass = String(req.headers['x-assess-key'] ?? '');
  if (pass.length < 8) return void res.status(400).json({ error: 'Use a passphrase of at least 8 characters.' });
  let rec: any;
  try { rec = db.sealed[me] ? unseal(db.sealed[me], pass) : { areas: {} }; }
  catch { return void res.status(403).json({ error: 'Wrong passphrase.' }); }
  const { action, area: raw, patch, answers, publish } = req.body;
  const area = norm(String(raw ?? ''));
  if (area && !['__proto__', 'constructor'].includes(area)) {
    const a = (rec.areas[area] ??= { solo: 1, journal: '', concepts: [], links: [] });
    if (action === 'save') {
      for (const k of ['solo', 'journal', 'concepts', 'links']) if (patch?.[k] !== undefined) a[k] = patch[k];
    } else if (action === 'test') {
      try {
        const raw = await modelCall('assessment', `Write 8 true/false diagnostic statements about ${area}. Return JSON array with statement, answer, edge, explanation.`, 'Return JSON only.');
        const questions = JSON.parse(raw.replace(/^```(?:json)?\s*|\s*```$/g,''));
        if (!Array.isArray(questions) || !questions.length) throw new Error('empty');
        a.test = { questions };
      } catch { return void res.status(502).json({ error: 'Test generation failed. Check GEMINI_API_KEY and ASSESS_MODEL.' }); }
    } else if (action === 'submit') {
      const qs = a.test?.questions;
      const valid = qs && a.test.brier === undefined && answers?.length === qs.length &&
        answers.every((x: any) => typeof x.value === 'boolean' && x.confidence >= 50 && x.confidence <= 100);
      if (!valid) return void res.status(400).json({ error: 'Answer every item with a confidence of 50-100%.' });
      let sum = 0, weighted = 0, weight = 0;
      qs.forEach((q: any, i: number) => {
        const err = (answers[i].confidence / 100 - (answers[i].value === q.answer ? 1 : 0)) ** 2;
        const w = q.edge ? 2 : 1;
        sum += err; weighted += w * err; weight += w;
        q.given = answers[i];
      });
      a.test.brier = sum / qs.length;
      a.test.edgeWeighted = weighted / weight;
    }
  }
  if (publish === true || (publish === undefined && db.published[me])) db.published[me] = { areas: Object.fromEntries(Object.entries<any>(rec.areas).map(([k, a]) => [k, { solo: a.solo, brier: a.test?.edgeWeighted }])) };
  if (publish === false) delete db.published[me];
  db.sealed[me] = seal(rec, pass);
  save();
  res.json({ ...hideAnswers(rec), isPublished: Boolean(db.published[me]) });
});
