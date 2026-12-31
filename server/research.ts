import { execFile } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { VectorDoc } from '../src/types';

// Deterministic fallback only; external embeddings disabled until governed integration exists.
export async function semanticScores(_query: string, _docs: VectorDoc[], _cos: (a:number[],b:number[])=>number): Promise<Map<string,number>|null> { return null; }

const squash = (s: string) => s.replace(/--.*$/gm, '').replace(/\s+/g, ' ').trim();

/** Compiles a submitted Lean file. Lean can run arbitrary code: enable only in a sandbox. */
export async function checkLean(source: string, signature: string): Promise<{ ok: boolean; output: string }> {
  const project = process.env.SEQUENT_ISOLATED_LEAN_WORKER === '1' ? process.env.LEAN_PROJECT_DIR : undefined;
  if (!project) return { ok: false, output: 'Lean checking is off: set LEAN_PROJECT_DIR on a sandboxed server.' };
  const sig = squash(signature.split(':=')[0]);
  if (!sig || !squash(source).includes(sig)) return { ok: false, output: "The file must contain this node's Lean signature." };
  if (/\b(sorry|admit|axiom|native_decide)\b/.test(source)) return { ok: false, output: 'sorry, admit, axiom and native_decide are not accepted.' };
  const dir = await mkdtemp(path.join(project, '.check-'));
  try {
    const file = path.join(dir, 'Submission.lean');
    await writeFile(file, source);
    return await new Promise((resolve) =>
      execFile('lake', ['env', 'lean', file], { cwd: project, timeout: 120_000, env: { PATH: process.env.PATH, HOME: process.env.HOME } },
        (err, stdout, stderr) => {
          const output = `${stdout}${stderr}${err ? `\n${err.message}` : ''}`.slice(0, 4000);
          resolve({ ok: !err && !/declaration uses .sorry/.test(output), output });
        })
    );
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}
