import { MathAttention } from './MathAttention';
import { useEffect, useState, type FormEvent } from 'react';
import type { AppStateSnapshot } from '../types';

const box = 'rounded-xl border border-slate-200 bg-white p-4 space-y-2';
const field = 'w-full rounded border border-slate-300 px-2 py-1';
const btn = 'rounded border border-slate-300 px-2 py-1';
const SOLO = ['Prestructural: no working grasp', 'Uni-structural: isolated facts', 'Multi-structural: several facts, weakly linked', 'Relational: I can connect and justify them', 'Extended abstract: I can generalise and transfer'];

export function TeamView({ state }: { state: AppStateSnapshot }) {
  const [t, setT] = useState<any>(null);
  const [pass, setPass] = useState('');
  const [rec, setRec] = useState<any>(null);
  const [area, setArea] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [answers, setAnswers] = useState<any[]>([]);
  const [from, setFrom] = useState<number | null>(null);
  const load = async () => setT(await (await fetch('/api/team')).json());
  useEffect(() => { void load(); const i = setInterval(load, 10000); return () => clearInterval(i); }, []);
  // Lock private data whenever the signed-in persona changes.
  useEffect(() => { setRec(null); setPass(''); setArea(''); }, [state.currentMemberId]);

  const call = async (url: string, body: unknown) => {
    setBusy(true); setError('');
    const res = await fetch(`/api/team/${url}`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-assess-key': pass }, body: JSON.stringify(body) });
    const d = await res.json();
    setBusy(false);
    if (!res.ok) return void setError(d.error);
    if (url === 'private') setRec(d);
    await load();
  };
  const submit = (url: string) => (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    void call(url, Object.fromEntries(new FormData(e.currentTarget)));
    e.currentTarget.reset();
  };
  const name = (id: string) => state.members.find((m) => m.id === id)?.shortName ?? id;
  if (!t) return <p>Loading…</p>;
  const a = rec?.areas[area];
  const edit = (patch: any) => setRec({ ...rec, areas: { ...rec.areas, [area]: { ...a, ...patch } } });
  const saveArea = () => call('private', { action: 'save', area, patch: a });

  return (
    <div className="space-y-4 text-sm">
      <MathAttention key={state.currentMemberId}/> 
      {error && <p role="alert" className="text-red-700">{error}</p>}
      <section className={box}>
        <h2 className="font-semibold">Governance and next-stage polls</h2>
        <form className="space-y-1" onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); void call('governance', { mode: f.get('mode'), leads: f.getAll('leads') }); }}>
          <select name="mode" key={t.mode} defaultValue={t.mode} className={field}><option value="egalitarian">Egalitarian team voting</option><option value="leader">Team leader model</option></select>
          <select name="leads" multiple key={t.leads.join()} defaultValue={t.leads} className={field} aria-label="Project leads">{state.members.map((m) => <option key={m.id} value={m.id}>{m.shortName}</option>)}</select>
          <button className={btn}>Apply</button>
        </form>
        {t.polls.map((p: any) => (
          <div key={p.id}>
            <strong>{p.question}</strong>{p.closed && ' (closed)'}
            {p.options.map((o: string, i: number) => (
              <button key={i} disabled={p.closed} className={`${btn} mr-1 ${p.votes[t.me] === i ? 'bg-blue-100' : ''}`} onClick={() => call('polls', { id: p.id, choice: i })}>
                {o}: {Object.values(p.votes).filter((v) => v === i).length}
              </button>
            ))}
            {!p.closed && <button className="underline" onClick={() => call('polls', { id: p.id, close: true })}>Close</button>}
          </div>
        ))}
        <form className="space-y-1" onSubmit={submit('polls')}>
          <input name="question" required placeholder="Next-stage question" className={field} />
          <textarea name="options" required placeholder="One option per line" className={field} />
          <button className={btn}>Post poll</button>
        </form>
      </section>

      <section className={box}>
        <h2 className="font-semibold">Team gaps and candidates</h2>
        <p>Based only on published self-ratings (SOLO 1–5). Areas nobody has published don’t appear.</p>
        {t.gaps.map((g: any) => <p key={g.area}>{g.area}: mean {g.mean.toFixed(1)}, best {g.best}, {g.raters} rating(s)</p>)}
        {t.matches.map((c: any, i: number) => <p key={i}><strong>{c.name}</strong> covers {c.covers.join(', ')}. Evidence: {c.evidence} (checked by {name(c.verifiedBy)})</p>)}
        {!t.matches.length && <p>No matching candidates in the directory.</p>}
        <form className="space-y-1" onSubmit={submit('candidates')}>
          <input name="name" required placeholder="Candidate name" className={field} />
          <input name="strengths" required placeholder="Verified strengths, comma separated" className={field} />
          <input name="evidence" required placeholder="How they were verified" className={field} />
          <button className={btn}>Add to directory</button>
        </form>
      </section>

      <section className={box}>
        <h2 className="font-semibold">Private self-assessment</h2>
        {!rec ? (
          <form onSubmit={(e) => { e.preventDefault(); void call('private', {}); }} className="space-y-1">
            <p>Choose or enter your passphrase. It can’t be recovered.</p>
            <input type="password" minLength={8} required value={pass} onChange={(e) => setPass(e.target.value)} className={field} />
            <button className={btn}>Unlock</button>
          </form>
        ) : (
          <>
            <label className="block"><input type="checkbox" checked={rec.isPublished} onChange={(e) => call('private', { publish: e.target.checked })} /> Publish to Team (SOLO ratings and test scores only)</label>
            {Object.keys(rec.areas).map((k) => <button key={k} className={`${btn} mr-1 ${k === area ? 'bg-blue-100' : ''}`} onClick={() => { setArea(k); setAnswers([]); setFrom(null); }}>{k}</button>)}
            <form className="flex gap-1" onSubmit={(e) => { e.preventDefault(); const v = String(new FormData(e.currentTarget).get('area')).trim().toLowerCase(); setArea(v); void call('private', { action: 'save', area: v }); }}>
              <input name="area" required placeholder="Flag an unfamiliar subfield or method" className={field} /><button className={btn}>Add</button>
            </form>
          </>
        )}
        {a && (
          <div className="space-y-4">
            <div className="space-y-2">
              <h3 className="font-semibold">1. Confidence-weighted test</h3>
              <button className={btn} disabled={busy} onClick={() => { setAnswers([]); void call('private', { action: 'test', area }); }}>{busy ? 'Working…' : 'Generate new test'}</button>
              {a.test?.questions.map((q: any, i: number) => (
                <div key={i}>
                  <p>{i + 1}. {q.statement}</p>
                  {a.test.brier === undefined ? (
                    <p>
                      {[true, false].map((v) => <button key={String(v)} className={`${btn} mr-1 ${answers[i]?.value === v ? 'bg-blue-100' : ''}`} onClick={() => { const n = [...answers]; n[i] = { confidence: n[i]?.confidence, value: v }; setAnswers(n); }}>{v ? 'True' : 'False'}</button>)}
                      <input type="number" min={50} max={100} placeholder="Confidence %" className="w-32 border rounded px-1" value={answers[i]?.confidence ?? ''} onChange={(e) => { const n = [...answers]; n[i] = { ...n[i], confidence: Number(e.target.value) }; setAnswers(n); }} />
                    </p>
                  ) : (
                    <p className={q.given.value === q.answer ? 'text-green-700' : 'text-red-700'}>
                      {q.given.value === q.answer ? 'Correct' : q.given.confidence >= 80 ? 'Confident error' : 'Incorrect'} at {q.given.confidence}%{q.edge ? ', edge case' : ''}. {q.explanation}
                    </p>
                  )}
                </div>
              ))}
              {a.test && (a.test.brier === undefined
                ? <button className={btn} onClick={() => call('private', { action: 'submit', area, answers })}>Submit</button>
                : <p>Brier {a.test.brier.toFixed(3)}, edge-weighted {a.test.edgeWeighted.toFixed(3)}. Lower is better; 0.25 is what answering 50% throughout scores. Questions are AI-written, so check disputed ones.</p>)}
            </div>
            <div>
              <h3 className="font-semibold">2. Blind-spot journal</h3>
              <p>Derive a key result from memory, with no jargon or analogies. Start a line with ?? where you are borrowing intuition and can’t supply the mechanism.</p>
              <textarea rows={8} className={field} value={a.journal} onChange={(e) => edit({ journal: e.target.value })} />
              <p>{a.journal.split('\n').filter((l: string) => l.startsWith('??')).length} step(s) flagged</p>
            </div>
            <div>
              <h3 className="font-semibold">3. SOLO self-audit</h3>
              {SOLO.map((s, i) => <label key={s} className="block"><input type="radio" checked={a.solo === i + 1} onChange={() => edit({ solo: i + 1 })} /> {s}</label>)}
            </div>
            <div>
              <h3 className="font-semibold">4. Concept map from memory</h3>
              <p>Add axioms and theorems. Tap a prerequisite, then what depends on it.</p>
              <form className="flex gap-1" onSubmit={(e) => { e.preventDefault(); const v = String(new FormData(e.currentTarget).get('c')); edit({ concepts: [...a.concepts, v] }); e.currentTarget.reset(); }}>
                <input name="c" required className={field} /><button className={btn}>Add</button>
              </form>
              {a.concepts.map((c: string, i: number) => (
                <button key={i} className={`${btn} m-1 ${from === i ? 'bg-blue-100' : ''}`} onClick={() => { if (from === null) setFrom(i); else { if (from !== i) edit({ links: [...a.links, [from, i]] }); setFrom(null); } }}>{c}</button>
              ))}
              {a.links.map(([x, y]: number[], i: number) => <p key={i}>{a.concepts[x]} → {a.concepts[y]} <button className="underline" onClick={() => edit({ links: a.links.filter((_: unknown, k: number) => k !== i) })}>remove</button></p>)}
            </div>
            <button className={btn} onClick={saveArea}>Save journal, rating and map</button>
          </div>
        )}
      </section>
    </div>
  );
}
