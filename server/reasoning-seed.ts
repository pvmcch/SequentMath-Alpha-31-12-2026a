import type { ReasoningNotebook } from '../src/types';

export function buildSeedReasoningNotebooks(): ReasoningNotebook[] {
  const now = '2026-12-27T18:30:00Z';
  return [
    {
      id: 'rn-psl2p-flattening',
      title: 'CONJ-2 · Explicit L²-Flattening Bridge for Cay(PSL(2, p), S)',
      targetNodeId: 'node-flattening',
      lens: 'analyst',
      problemStatement:
        'Prove an explicit, Lean-4-formalizable uniform spectral gap λ₁(Cay(PSL(2, p), S)) ≤ d − ε₀ with ε₀ = 10⁻⁴ for all primes p ≥ 5 and fixed symmetric generating sets S ⊂ SL(2, ℤ) projecting to generating sets of PSL(2, p) with girth ≥ c log p.',
      teamContext:
        'LEM-1 (Frobenius irrep degree ≥ (p−1)/2), LEM-3 (high-girth escape from proper subgroups), and LEM-4 (expander mixing discrepancy bound) are verified. CONJ-2 (Bourgain–Gamburd L²-flattening) and LEM-5 (Helfgott triple product growth) remain open; CONS-6 (non-abelian BSG) is blocked; DEAD-7 (direct elementary Cheeger) is ruled out.',
      stages: {
        orientation: {
          content: [
            'Target check: We want a bound λ₁(A_S) ≤ d − ε₀ where A_S is the unnormalized adjacency operator of degree d = |S| (with S = S⁻¹ ⊂ SL(2, ℤ), 1 ∉ S). Check immediately whether d is fixed and whether ε₀ = 10⁻⁴ scales as d vs. 1 — normalized gap is ε₀/d.',
            '- Degenerate primes: p = 2 gives PSL(2, 2) ≅ S₃ (solvable), p = 3 gives A₄ (solvable). The problem correctly restricts to p ≥ 5 where PSL(2, p) is simple.',
            '- Hidden quantifier trap: [NEEDS CHECK] Does "fixed S ⊂ SL(2, ℤ)" assume ⟨S⟩ is Zariski-dense in SL₂? If ⟨S⟩ is virtually solvable (e.g., upper triangular or dihedral), its reductions mod p fail to generate PSL(2, p) or have logarithmic diameter blow-up.',
            '- Explicit constant check: [CONJECTURE] ε₀ = 10⁻⁴ might be far too optimistic if pulled directly from unoptimized Bourgain–Gamburd constants; naive iterated BSG + Helfgott yields constants around 10⁻¹² unless we track every exponent tightly.',
          ].join('\n'),
          status: 'active',
          updatedById: 'elena',
          updatedAt: now,
        },
        toy_cases: {
          content: [
            '- p = 5: |PSL(2, 5)| = |A₅| = 60, smallest nontrivial irrep dimension is 3 ≥ (5−1)/2 = 2 (matches LEM-1). For S = {±[[1,1],[0,1]], ±[[1,0],[1,1]]} (mod 5, d = 4), the spectrum is computable directly in Python/Lean.',
            '- p = 7: |PSL(2, 7)| = 168, smallest nontrivial irrep dimension is 3 = (7−1)/2. This is the unique prime where the Frobenius bound (p−1)/2 is exact and small enough to check matrix norms numerically.',
            '- Linearized/abelianized sanity check: If we replace PSL(2, p) with ℤ/pℤ and fixed S = {±1}, the spectral gap decays as Θ(p⁻²). What fails? Quasirandomness (LEM-1) drops from (p−1)/2 to 1.',
            '- Invariant that survives: High multiplicity of eigenvalues (≥ (p−1)/2) forces tr(μ^(2ℓ)) − 1/|G| ≥ ((p−1)/2) · (λ₁/d)^(2ℓ), so we only need ‖μ^(ℓ)‖₂ ≤ |G|^(−1/2 + η) for a small explicit η > 0.',
          ].join('\n'),
          status: 'draft',
          updatedById: 'amara',
          updatedAt: now,
        },
        translation: {
          content: [
            'Three competing lines of attack:',
            '- Route A (Bourgain–Gamburd via L²-flattening + Helfgott): Translate spectral gap into L²-norm decay of convolution powers μ_S^(ℓ). Requires: (1) high-girth escape (LEM-3), (2) L²-flattening (CONJ-2), (3) Helfgott growth (LEM-5) + non-abelian BSG (CONS-6). Failure mode: exponent loss across BSG makes ε₀ = 10⁻⁴ unachievable.',
            '- Route B (Automorphic / Selberg 3/16 analog, REF-8): Use arithmeticity of Γ(p) ⊂ SL(2, ℤ) and spectral theory of L²(Γ(p)\\ℍ). Much sharper constant (λ₁ ≥ 3/16 for congruence subgroups), but requires heavy automorphic/Jacquet–Langlands machinery far outside current Mathlib.',
            '- Route C (Elementary Cheeger / direct canonical paths, DEAD-7): Already stalled — known not to yield uniform gap without solving the expansion bottleneck directly.',
            '- Current commitment: Route A, while checking whether Tao–Gowers / Ruzsa triangle inequality lets us trim the BSG constant enough for formalization in Lean 4.',
          ].join('\n'),
          status: 'draft',
          updatedById: 'elena',
          updatedAt: now,
        },
        literature: {
          content: [
            '- Bourgain–Gamburd (2008), Annals of Math. 167(2): establishes uniform spectral gap for SL(2, p) with symmetric Zariski-dense S via L²-flattening. [NEEDS CHECK] Confirm exact hypothesis on girth vs. escape from proper subgroups and whether any effective ε₀ is stated.',
            '- Helfgott (2008), Annals of Math. 167(2): proves triple product growth |A³| ≥ |A|^(1+δ) in SL(2, p) for |A| ≤ p^(3−γ). [NEEDS CHECK] Verify explicit numeric value of δ in Helfgott vs. Kowalski–Pyber–Szabó improvements.',
            '- Tao (2008), Product set estimates for non-commutative groups: clean non-abelian BSG and Ruzsa covering lemma. Best candidate for Lean formalization since it avoids Fourier analysis on G.',
            '- Mathlib coverage (REF-9, commit 8f3e21b4c09a): InnerProductSpace.Spectrum gives finite-dimensional spectral theorem, but non-abelian convolution L²-flattening and projective special linear subgroup classification (Dickson) are NOT yet in Mathlib. [NEEDS CHECK] Confirm whether Subgroup.index / Frobenius trace lemmas exist at this commit.',
            '- Barrier: Selberg 3/16 only covers finite-index congruence subgroups of SL(2, ℤ), not arbitrary Zariski-dense thin subgroups S ⊂ SL(2, ℤ) unless using Bourgain–Gamburd–Sarnak affine sieve extensions.',
          ].join('\n'),
          status: 'active',
          updatedById: 'tomas',
          updatedAt: now,
        },
        friction: {
          content: [
            '- Step 1 (Trace-method bridge): By LEM-1, every nontrivial irrep ρ has dim(ρ) ≥ (p−1)/2. For symmetric probability measure ν = (1/d)∑ δ_s on G = PSL(2, p), ∑_{ρ ≠ 1} dim(ρ) ‖ρ(ν^(ℓ))‖_HS² = ‖ν^(ℓ) − u_G‖₂² · |G|. [UNVERIFIED] Verify normalization factor (|G| vs. 1/|G|) in our Lean statement of Parseval/Plancherel.',
            '- Step 2 (Flattening inequality going wrong): To trigger Helfgott, we need ‖ν * ν‖₂ ≤ |G|^(−κ) ‖ν‖₂ unless ν is nearly uniform on a small approximate subgroup H. Naive application of non-abelian BSG loses a factor K^C with C ≈ 12+, which kills the target bound ε₀ = 10⁻⁴.',
            '- Step 3 (Girth vs. subgroup escape): LEM-3 gives escape from proper subgroups up to step ℓ₀ ≈ c₁ log p. If |H| ≤ p^η with small η, escape keeps ν(H) ≤ p^(−c₂). [NEEDS CHECK] Confirm that the upper bound on K from BSG still respects |H| ≤ |G|^(1−γ) before we exit the high-girth regime.',
            '- Pivot consideration: If CONS-6 keeps losing exponents, test whether we should temporarily weaken the goal THM-0 to an existential ε₀ > 0 for Milestone 2, and treat ε₀ = 10⁻⁴ as a separate tightening milestone.',
          ].join('\n'),
          status: 'stalled',
          updatedById: 'amara',
          updatedAt: now,
        },
        subgoals: {
          content: [
            '- [CONJECTURE] Explicit-Parseval-PSL2p: For finite G and symmetric probability measure μ, (λ₁/d)^(2ℓ) ≤ ((|G| · ‖μ^(ℓ)‖₂² − 1) / m_min), where m_min ≥ (p−1)/2 for G = PSL(2, p). Sanity check: test on S = G (uniform μ), where RHS = 0 and λ₁ = 0.',
            '- [NEEDS CHECK] Non-Abelian-BSG-Constant-Audit: Determine smallest provable exponent C in |H| ≤ K^C |A| and ‖A·A‖₂ ≤ K^(−α) from Tao (2008) vs. Schoen (2015) / Sanders. Sanity check: verify exponent when G is abelian and H is a Bohr set.',
            '- [CONJECTURE] Lean4-Finite-Convolution-Norm: Formalize L² norm of finite group convolution (f * g)(x) = ∑ f(y) g(y⁻¹x) and prove Cauchy–Schwarz/Young inequality ‖f * g‖₂ ≤ ‖f‖₁ ‖g‖₂ in Mathlib using Finset.sum.',
            '- [NEEDS CHECK] Small-Prime-Spectrum-Check: Compute exact λ₁(Cay(PSL(2, p), S)) for p ∈ {5, 7, 11, 13, 17} to confirm the explicit ε₀ = 10⁻⁴ bound is empirically comfortable for the chosen generator set S.',
          ].join('\n'),
          status: 'active',
          updatedById: 'kenji',
          updatedAt: now,
        },
        handoff: {
          content:
            'Milestone 2 hinges on whether we decouple the structural Lean 4 proof of the Bourgain–Gamburd bridge from the aggressive explicit constant ε₀ = 10⁻⁴.',
          status: 'active',
          updatedById: 'elena',
          updatedAt: now,
        },
      },
      handoff: {
        solid:
          'LEM-1 (Frobenius irrep bound ≥ (p−1)/2), LEM-3 (high-girth escape), and LEM-4 (expander mixing discrepancy) are verified. Degenerate primes p = 2, 3 are excluded cleanly; Parseval trace reduction works up to checking the |G| normalization convention.',
        bottleneck:
          'Exponent loss inside non-abelian Balog–Szemerédi–Gowers (CONS-6) when bridging L²-flattening (CONJ-2) to Helfgott triple product growth (LEM-5). Current naive constants appear far smaller than the stated target ε₀ = 10⁻⁴.',
        questions:
          'Amara (Combinatorics): What is the tightest known exponent C in non-abelian BSG (Tao 2008 vs. recent refinements) without Fourier methods? Kenji (Formalization): Can we formalize Young’s inequality for Finset group convolution over finite G independently of CONS-6? Tomas (Audit): Please verify the exact Zariski-density hypothesis in Bourgain–Gamburd (2008) vs. our current THM-0 statement.',
        nextStep:
          'Run a numeric spectral-gap check for p = 5, 7, 11, 13 and decide in #general whether to split THM-0 into existential ε₀ > 0 (formalized first) vs. explicit ε₀ = 10⁻⁴.',
      },
      createdById: 'elena',
      createdAt: now,
      updatedAt: now,
    },
  ];
}
