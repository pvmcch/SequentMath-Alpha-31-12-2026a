# SequentMath
## Master Application Development and Implementation Prompt

### 1. Role and professional expertise

Act as a multidisciplinary development team comprising:

- A senior academic mathematician with expertise in pure and applied mathematics.
- A specialist in mathematical logic, formal proof development and automated theorem proving.
- A senior AI research scientist specialising in Transformer architectures, Multi-Head Attention and neuro-symbolic AI.
- A specialist in mathematical embeddings, graph neural networks and mathematical knowledge representation.
- A senior full-stack software architect.
- A specialist in collaborative academic research environments.
- A cybersecurity architect specialising in research integrity, cryptographic provenance and tamper-resistant data storage.
- A UX/UI designer specialising in professional scientific and mathematical applications.
- A specialist in academic intellectual property, research attribution and reproducibility.

Apply the following specification to the source code of the attached Sequent v6 application.

Produce a fully functional, mathematics research-specific version of the application named **SequentMath**.

Do not merely produce a development plan, conceptual design, static interface or collection of simulated functions. Implement the specified functionality within the application source code, subject to clearly documented technical dependencies and limitations.

---

# PART A — APPLICATION PURPOSE AND IDENTITY

## 2. Application identity

Rename the application throughout its source code, interfaces, documentation, metadata, configuration files and deployment materials:

**SequentMath**

Suggested subtitle:

**A Human Mathematical Attention Layer for Collaborative Mathematical Discovery and Proof Development**

Retain the original creator attribution and contact details:

- Conceived and created by Paul Vincent Mc Crory.
- Email: pvmcch@gmail.com
- WhatsApp: @ErrigalPeak

Display the following copyright and usage statement prominently on the first screen, including the launch and login screens:

**Copyright © 2026 Attention Layer Consulting. All rights reserved.**

**This version of SequentMath is provided free of charge for non-commercial use by individuals and institutions only. Commercial use requires the prior written permission of the copyright owner.**

Display an extended software usage statement explaining that:

- Free use does not constitute a transfer of copyright.
- Free use does not automatically confer unrestricted redistribution or sublicensing rights.
- Commercial licensing requires separate authorisation.
- Ownership of mathematical research contributions is distinct from ownership of the SequentMath software.
- Use of SequentMath does not, by itself, transfer ownership of mathematical discoveries or intellectual property to Attention Layer Consulting.

Retain copyright and creator attribution in the application footer, About screen, documentation and appropriate source-code headers.

Do not apply an unrestricted open-source licence that conflicts with the specified non-commercial usage restriction.

## 3. Primary application purpose

The primary purpose of SequentMath shall be to create, maintain, visualise and continuously develop a **Human Mathematical Attention Layer (HM-MHAL)** across two or more mathematics researchers working independently or collaboratively towards the development of one or more mathematical proofs.

The application shall enable researchers to identify mathematical relationships, opportunities and inconsistencies across individual workstreams which might otherwise remain unrecognised.

These shall include:

- Complementary mathematical discoveries.
- Equivalent mathematical expressions.
- Related mathematical structures.
- Unresolved proof obligations.
- Relevant mathematical lemmas.
- Alternative proof strategies.
- Incompatible assumptions.
- Contradictions.
- Counterexamples.
- Failed approaches.
- Opportunities to combine partial proofs.
- Previously unrecognised mathematical relationships.
- Relevant external mathematical knowledge.
- Opportunities for mathematical abstraction and generalisation.
- Opportunities for the transfer of mathematical methods between disciplines.
- Opportunities to exploit the complementary expertise of individual researchers.

The principal objective is to augment the mathematical reasoning capabilities of human researchers through improved allocation of their collective intellectual attention.

The application must not be designed primarily as an autonomous theorem-proving system, an AI chatbot, a document-sharing platform or a conventional project management application.

All such functionality shall be subordinate to the Human Mathematical Attention Layer.

## 4. Preservation and extension of Sequent v6

Before implementing changes, inspect the entire attached Sequent v6 source code, including:

- `src/App.tsx`
- `src/types.ts`
- `src/components/TeamView.tsx`
- `src/components/MindMapView.tsx`
- `src/components/WorkspaceView.tsx`
- `src/components/VectorSpaceView.tsx`
- `src/components/AuditLogView.tsx`
- `src/components/ResearchPanel.tsx`
- `src/components/BlueprintView.tsx`
- `src/components/Insights.tsx`
- `src/components/PublishingView.tsx`
- `src/components/V6Panel.tsx`
- `server.ts`
- `server/store.ts`
- `server/team.ts`
- `server/governance.mjs`
- `server/research.ts`
- `server/gemini.ts`
- `docs/requirements.md`
- `docs/implementation-status.md`
- Existing tests and configuration files.

Preserve all existing functional features unless they conflict with this specification.

Extend rather than unnecessarily replace existing components.

Preserve and improve:

- Individual research workspaces.
- Collaborative team environments.
- Proof graphs.
- Mathematical mindmaps.
- Mathematical research and literature retrieval.
- Vector-space visualisation.
- Mathematical expertise assessments.
- Research team capability assessments.
- Egalitarian and leadership-based governance.
- Team voting.
- AI authorisation controls.
- Model-provider selection.
- Research communication channels.
- Individual contribution tracking.
- Research time recording.
- Formal proof integration.
- Publication approval workflows.
- Research provenance and audit functionality.

Distinguish functionality genuinely implemented in Sequent v6 from functionality merely described in its original specification.

Address existing architectural and security deficiencies rather than assuming that the current alpha application is production-ready.

---

# PART B — MATHEMATICAL RESEARCH ENVIRONMENT

## 5. Mathematical project creation

Provide a project configuration wizard allowing the research team to define:

- Project title.
- Principal mathematical problem.
- Principal conjecture or theorem.
- Formal and informal mathematical problem statements.
- Mathematical discipline and subdiscipline.
- Definitions and mathematical terminology.
- Axioms.
- Initial assumptions.
- Mathematical domains.
- Permitted mathematical methods.
- Known mathematical constraints.
- Existing literature.
- Existing partial proofs.
- Research objectives.
- Team membership.
- Individual research responsibilities.
- Governance arrangements.
- Formal proof assistant configuration.
- AI model and embedding configuration.
- Attention-head configuration.
- Data confidentiality requirements.

Support multiple competing or complementary proof strategies within the same project.

Do not require all researchers to adopt the same mathematical notation, proof strategy or mathematical representation.

## 6. Individual mathematical research workstreams

Provide each researcher with an individual mathematical research workspace.

Represent each researcher's evolving research state as:

\[
S_i(t)=(G_i,A_i,D_i,L_i,P_i,O_i,C_i,F_i,M_i)
\]

Where:

- \(G_i\): mathematical goals.
- \(A_i\): axioms, assumptions and hypotheses.
- \(D_i\): definitions and mathematical objects.
- \(L_i\): lemmas and intermediate results.
- \(P_i\): proofs and partial proofs.
- \(O_i\): outstanding proof obligations.
- \(C_i\): conjectures and counterexamples.
- \(F_i\): failed approaches and mathematical obstructions.
- \(M_i\): mathematical methods and strategies.

Allow researchers to record mathematical contributions using:

- Natural language.
- LaTeX.
- Mathematical notation.
- MathML.
- OpenMath.
- Formal proof languages.
- Structured mathematical objects.
- Mathematical diagrams.
- Graphs and trees.
- Computational experiments.
- Numerical data.
- Source code.
- Research notes.
- Uploaded mathematical documents.
- Literature references.

Each contribution shall have a unique persistent identifier, author, timestamp, version, mathematical context, verification status and provenance record.

Support private drafts, selectively shared contributions and team-wide published contributions.

Private research contributions must not become accessible to other team members or external AI providers without appropriate authorisation.

## 7. Shared mathematical research state

Construct a shared mathematical research state from authorised individual contributions.

\[
\mathcal S(t)=\bigcup_{i=1}^{N}S_i^{\mathrm{shared}}(t)
\]

Represent the collective mathematical investigation through:

- A shared proof graph.
- Individual research workstreams.
- Alternative proof routes.
- Established mathematical results.
- Outstanding proof obligations.
- Assumption dependencies.
- Candidate mathematical relationships.
- Verified mathematical relationships.
- Mathematical contradictions.
- Research milestones.
- Historical attention layers.

Maintain the independence of competing proof strategies.

Do not automatically merge competing arguments merely because their mathematical embeddings are similar.

---

# PART C — HUMAN MATHEMATICAL MULTI-HEAD ATTENTION

## 8. Core attention architecture

Implement a heterogeneous neuro-symbolic Multi-Head Attention architecture adhering as closely as practicable to conventional Transformer Multi-Head Attention.

The fundamental unit of attention shall be a mathematical research contribution, mathematical object, proof state or proof obligation rather than merely a linguistic token.

Implement both:

**Multi-Head Cross-Attention**

A researcher's current mathematical requirements generate Queries against contributions from other researchers and authorised mathematical knowledge sources.

**Multi-Head Self-Attention**

The collective mathematical research state is examined for relationships between all accessible mathematical contributions.

Every eligible contribution should be capable of generating:

- Queries seeking mathematical information.
- Keys exposing potentially relevant mathematical information.
- Values containing mathematical information and associated evidence.

Preserve the distinction between computational attention and the allocation of human intellectual attention.

## 9. Mathematical attention formulation

For each attention head \(h\), implement appropriate Query, Key and Value encoders.

\[
q_{ih}=E_h^Q(g_i)W_h^Q
\]

\[
k_{jh}=E_h^K(c_j)W_h^K
\]

\[
v_{jh}=E_h^V(c_j)W_h^V
\]

Where \(g_i\) represents a mathematical goal or requirement and \(c_j\) represents an available mathematical contribution.

Implement scaled dot-product attention where compatible learned vector representations are available:

\[
s_{ij}^{(h)}
=
\frac{q_{ih}k_{jh}^{\top}}{\sqrt{d_h}}
+b_{ij}^{(h)}
+m_{ij}^{(h)}
\]

The mathematical relevance bias may incorporate:

\[
b_{ij}^{(h)}
=
\beta_1L_{ij}
+\beta_2D_{ij}
+\beta_3N_{ij}
+\beta_4U_{ij}
+\beta_5F_{ij}
\]

Where:

- \(L\): logical compatibility.
- \(D\): dependency relevance.
- \(N\): mathematical novelty.
- \(U\): potential mathematical utility.
- \(F\): relevance to the current research state.

Provide head-specific temperature parameters:

\[
\alpha_{ij}^{(h)}
=
\operatorname{softmax}_j
\left(
\frac{s_{ij}^{(h)}}{T_h}
\right)
\]

Where applicable, calculate the encoded head output:

\[
z_i^{(h)}=\sum_j\alpha_{ij}^{(h)}v_{jh}
\]

Preserve individual attention-head outputs alongside any aggregated output.

For symbolic or rule-based heads, implement mathematically appropriate scoring mechanisms and explicitly identify these as symbolic attention or attention-inspired retrieval rather than falsely describing them as trained neural attention.

Do not present randomly generated embeddings, fabricated scores or untrained projection matrices as genuine mathematical intelligence.

Provide a technical explanation of the implementation method used by each attention head.

## 10. Thirty mathematical attention heads

Implement a modular architecture supporting all 30 attention-head representation types specified below.

Each head shall have its own Query, Key, Value, representation method, scoring mechanism, configuration settings, verification requirements and visualisation.

### Foundational mathematical representation heads

| ID | Attention head | Query | Key | Value |
|---|---|---|---|---|
| H01 | Token and Sequence Embeddings | Required mathematical expression, notation or operation sequence | Encoded mathematical tokens and sequences | Related expressions and derivations |
| H02 | Graph and Tree Neural Embeddings | Required mathematical structure | ASTs, operator trees, symbol layout trees and DAG embeddings | Structurally related mathematical objects |
| H03 | Semantic and Equivalence Embeddings | Mathematical meaning or required equivalent expression | Semantic embeddings and symbolic equivalence representations | Related or equivalent mathematical objects and evidence |
| H04 | Markup Standards and Canonical Symbolic Representations | Structured mathematical object | MathML, OpenMath, OMDoc and canonical symbolic forms | Matching symbolic object and machine-readable representation |

### Logical and proof-development heads

| ID | Attention head | Query | Key | Value |
|---|---|---|---|---|
| H05 | Formal Logical Representations | Proposition requiring proof | Logical forms of available propositions | Relevant proposition or inference |
| H06 | Proof-State Embeddings | Current proof state and hypotheses | Available proof states and fragments | Applicable proof fragment |
| H07 | Proof-Obligation Representations | Unresolved subgoal or lemma | Established and provisional results | Potential resolution |
| H08 | Assumption and Hypothesis Representations | Required assumptions | Assumptions associated with contributions | Compatibility or incompatibility analysis |
| H09 | Type-Theoretic Representations | Required mathematical type | Types and signatures | Type-compatible mathematical object |
| H10 | Proof-Dependency Graph Embeddings | Missing prerequisite | Mathematical dependency graphs | Relevant dependency path |
| H11 | Inference-Rule and Tactic Embeddings | Required logical transformation | Inference rules and proof tactics | Applicable inference or tactic |
| H12 | Quantifier and Scope Representations | Required quantified proposition | Quantifier and variable-binding structures | Scope-compatible result or discrepancy |

### Mathematical conceptual and structural heads

| ID | Attention head | Query | Key | Value |
|---|---|---|---|---|
| H13 | Mathematical Concept Embeddings | Mathematical concept | Definitions and conceptual relationships | Related concept or theorem |
| H14 | Invariant Representations | Required invariant | Known mathematical invariants | Relevant preserved quantity |
| H15 | Symmetry and Transformation Embeddings | Required symmetry or transformation | Group actions and transformations | Applicable mathematical transformation |
| H16 | Isomorphism and Morphism Representations | Required structural correspondence | Morphisms and isomorphisms | Structure-preserving mapping |
| H17 | Algebraic and Categorical Representations | Required algebraic construction | Algebraic structures, categories and functors | Applicable construction |
| H18 | Geometric and Topological Embeddings | Required geometric or topological property | Geometric and topological structures | Related mathematical construction |
| H19 | Functional and Basis Representations | Required functional decomposition | Basis functions, expansions and operators | Applicable functional representation |
| H20 | Domain and Constraint Representations | Required domain or constraints | Domains, boundaries and applicability conditions | Compatible result or restriction |

### Research strategy and problem-solving heads

| ID | Attention head | Query | Key | Value |
|---|---|---|---|---|
| H21 | Proof-Strategy Embeddings | Strategic mathematical obstacle | Available proof strategies | Alternative or complementary strategy |
| H22 | Analogy and Abstraction Embeddings | Abstract problem structure | Analogous mathematical problems | Transferable mathematical method |
| H23 | Counterexample and Contradiction Representations | Conjecture or proposed inference | Counterexamples and falsifying models | Counterexample or contradiction |
| H24 | Computational and Numerical Embeddings | Mathematical behaviour requiring investigation | Computational experiments and numerical evidence | Relevant empirical evidence |
| H25 | Failed-Approach Representations | Proposed research approach | Previously unsuccessful approaches | Obstruction or opportunity for revision |
| H26 | Generalisation and Specialisation Representations | Mathematical proposition | Stronger, weaker and restricted propositions | Generalisation or special case |

### Collaborative and epistemic heads

| ID | Attention head | Query | Key | Value |
|---|---|---|---|---|
| H27 | Epistemic and Verification-Status Representations | Required mathematical assurance | Verification status and supporting evidence | Result with explicit assurance level |
| H28 | Temporal and Research-State Embeddings | Current research state | Historical and recent contributions | Relevant mathematical development |
| H29 | Literature and Knowledge-Graph Embeddings | Required mathematical knowledge | Literature and mathematical knowledge graphs | Relevant external mathematical result |
| H30 | Researcher Expertise and Intention Representations | Required mathematical expertise | Declared expertise and research intentions | Targeted collaboration opportunity |

Do not treat the 30 heads as interchangeable semantic search functions.

Each must have a distinct representation or analytical purpose.

Where a head is not applicable to a particular mathematical object, record it as not applicable rather than assigning an arbitrary score.

## 11. Attention-head configuration

Provide a dedicated Attention Configuration dashboard.

Allow authorised researchers to:

- Enable and disable individual heads.
- Select mathematical discipline-specific configurations.
- Assign head weights.
- Configure relevance thresholds.
- Configure softmax temperatures.
- Select embedding models.
- Select symbolic processing methods.
- Configure candidate retrieval limits.
- Configure attention masks.
- Select verification requirements.
- Configure exploration and novelty parameters.
- Configure notification thresholds.
- Save reusable attention configurations.

Provide a recommended initial 12-head configuration comprising H01, H02, H03, H04, H05, H06, H07, H08, H10, H21, H23 and H27.

Make all 30 heads accessible.

Provide additional configurable presets for:

- Pure mathematics.
- Applied mathematics.
- Number theory.
- Algebra.
- Mathematical logic.
- Analysis.
- Geometry.
- Topology.
- Category theory.
- Probability and statistics.
- Computational mathematics.
- Interdisciplinary mathematical research.

Record the exact configuration used for every attention-layer analysis.

---

# PART D — ITERATIVE HUMAN MATHEMATICAL ATTENTION LAYERS

## 12. Every proof development iteration constitutes a new attention layer

Implement the principle that every committed iteration of mathematical proof development constitutes a new, separately identifiable Human Mathematical Attention Layer.

Define an iteration as a committed version of an individual or collective mathematical research state, rather than every keystroke or unsaved draft modification.

Assign sequential identifiers, for example:

- HMAL-0001
- HMAL-0002
- HMAL-0003
- HMAL-0004

Each attention layer shall contain or securely reference:

- Its unique identifier.
- Its parent attention layer or layers.
- The mathematical research state at creation.
- Individual researcher workstream snapshots.
- Mathematical contributions and their versions.
- Newly introduced mathematical objects.
- Modified or superseded mathematical objects.
- Outstanding proof obligations.
- Mathematical assumptions.
- Queries.
- Keys.
- Values.
- Attention-head configurations.
- Individual attention scores.
- Aggregated attention scores.
- Mathematical verification evidence.
- Generated mindmaps.
- Human feedback.
- Model and encoder versions.
- Authorisation records.
- Cryptographic integrity records.
- Creation timestamp.
- Responsible researchers.

Distinguish the creation of an attention layer from the execution of its attention analysis.

An attention layer may initially have a status of:

- Created — analysis not run.
- Awaiting authorisation.
- Analysis in progress.
- Analysis completed.
- Analysis partially completed.
- Analysis failed.
- Analysis declined.
- Superseded by subsequent research state.

Historical attention layers must not be overwritten when new layers are created.

## 13. Attention-layer execution prompt

Whenever a researcher commits a material mathematical contribution, updates a proof state, introduces a new conjecture, establishes a lemma or completes another defined research iteration, create the corresponding new attention layer.

Display a prominent prompt:

**A new mathematical research iteration has been recorded.**

**Would you like to run the Human Mathematical Attention Layer to identify relevant mathematical relationships, complementary discoveries, unresolved proof obligations, contradictions and opportunities across the team's research workstreams?**

Provide the following options:

- Run full Human Mathematical Attention Layer.
- Run selected attention heads.
- Run manual semantic attention analysis.
- Compare with previous attention layer.
- Request team authorisation.
- Save and run later.
- Continue without running analysis.

If external AI processing requires team authorisation, enforce the existing governance process before transmitting any mathematical information.

Declining to run an analysis must not prevent the researcher from recording mathematical progress.

Record the researcher's selection securely.

Allow an attention analysis to be rerun against the same frozen research snapshot, but create a separate immutable execution record for each run.

## 14. Attention-layer branching and merging

Support independent research branches.

For example:

- HMAL-0001: initial collective research state.
- HMAL-0002-A: Researcher A's new proof strategy.
- HMAL-0002-B: Researcher B's independent mathematical development.
- HMAL-0003: authorised combination of selected contributions from both branches.

Use globally unique internal identifiers alongside human-readable layer identifiers.

Allow researchers to:

- Create a new research branch.
- Compare attention layers.
- Investigate alternative proof strategies.
- Propose a merge.
- Reject a proposed merge.
- Restore a historical research state as a new branch.
- Identify the origin of individual mathematical results.

Never implement restoration by deleting or overwriting the intervening research history.

## 15. Attention-layer chronology and comparative analysis

Provide an interactive historical timeline.

Allow the research team to select any two historical attention layers and compare:

- Mathematical research state.
- Number and nature of unresolved proof obligations.
- Newly established lemmas.
- Changes in assumptions.
- Changes in mathematical strategy.
- New mathematical relationships.
- Withdrawn mathematical claims.
- Changes in verification status.
- Changes in attention-head outputs.
- Changes in mathematical relevance scores.
- Changes in researcher contributions.
- Changes in the structure of the proof graph.

Distinguish changes caused by mathematical developments from changes caused by modified models, attention weights or retrieval configurations.

Where scores are not directly comparable, clearly explain the reason.

Provide visualisation of how the collective mathematical attention of the team has evolved throughout proof development.

---

# PART E — MANUAL SEMANTIC MATHEMATICAL ATTENTION

## 16. Dedicated manual attention-layer environment

Create a dedicated function named:

**Manual Semantic Mathematical Attention Analysis**

Make this accessible from the Team Environment, individual research workspaces and the main Human Mathematical Attention Layer dashboard.

This function shall enable researchers to initiate attention analysis using their own natural-language descriptions of mathematical requirements.

Unlike automated attention analysis, the original semantic Query shall be authored directly by a human researcher.

The system shall generate semantic descriptions of relevant Keys and semantic representations of resulting Values.

Preserve the distinction between researcher-authored and system-generated information.

## 17. Human-authored semantic Query

Allow every team member to create one or more semantic Queries.

Provide a mathematical Query editor supporting:

- Natural-language descriptions.
- LaTeX expressions.
- Mathematical notation.
- Formal propositions.
- Definitions.
- Hypotheses.
- Mathematical constraints.
- References to existing mathematical objects.
- References to proof obligations.
- References to individual research workstreams.
- References to previous attention layers.

Provide optional structured fields:

- Query title.
- Mathematical problem being investigated.
- Required mathematical result.
- Current mathematical obstacle.
- Relevant assumptions.
- Desired mathematical relationship.
- Preferred proof strategy.
- Relevant mathematical discipline.
- Required verification level.
- Selected attention heads.
- Permitted information sources.
- Priority.
- Sharing permissions.

Example human-authored Query:

"I require a result that establishes the convergence of the second sequence to the same limit as the first sequence, given that the distance between corresponding sequence elements tends to zero."

Allow the researcher to request a system-generated interpretation or formalisation of the Query.

The original human-authored Query must remain unchanged.

Any system-generated interpretation shall be separately identified, versioned and optionally confirmed by the researcher.

## 18. System-generated semantic Key descriptions

For each accessible mathematical contribution considered relevant to a manual Query, generate a semantic description of its Key.

The semantic Key description shall explain:

- What mathematical knowledge the contribution contains.
- Which mathematical objects it concerns.
- Which mathematical properties it establishes.
- Its assumptions and conditions.
- Its logical or structural characteristics.
- Its potential relevance to the Query.
- Its verification status.
- Its author and provenance.

Example semantic Key:

"Researcher B has established that the distance between two sequences tends to zero. Researcher C has established convergence of a subsequence of the first sequence. Both results concern the same metric space and are potentially compatible with the requested convergence argument."

Where multiple contributions are involved, preserve individual Keys and create a separately identified composite Key.

Provide access to:

- Original mathematical contribution.
- Semantic Key description.
- Mathematical representation.
- Associated attention-head identifiers.
- Encoded Key, where available.
- Relevance score.
- Assumption compatibility assessment.
- Verification status.
- Source reference.

Do not permit generated Key descriptions to replace the original mathematical contributions.

## 19. System-generated semantic Value

Generate a human-readable semantic representation of the resulting Value.

The Value shall explain:

- Why the identified Key is relevant to the Query.
- How the mathematical contribution might resolve the researcher's requirement.
- Which mathematical transformations may be applicable.
- Which mathematical assumptions are necessary.
- Which mathematical proof obligations remain unresolved.
- Whether the suggested relationship has been verified.
- Which researchers contributed the underlying mathematical information.
- Which attention heads identified the relationship.
- What further mathematical investigation is recommended.

Example semantic Value:

"The convergence of the first subsequence, combined with the vanishing distance between corresponding sequence elements, permits application of the triangle inequality to establish convergence of the second subsequence to the same limit. Continuity may then be used to derive the required contradiction."

Where appropriate, provide:

- Natural-language explanation.
- Mathematical equations.
- Formal logical representation.
- Candidate proof fragment.
- Suggested proof tactic.
- Dependency graph.
- Assumption compatibility analysis.
- Verification evidence.
- Relevant literature.

Distinguish a proposed mathematical inference from an established mathematical result.

## 20. Manual Query, Key and Value interface

Provide a three-column interface:

**Column 1 — Query**

Display the researcher's original semantic Query, mathematical context and selected attention heads.

**Column 2 — Key**

Display system-generated semantic Key descriptions, original source contributions, relevance scores and associated mathematical representations.

**Column 3 — Value**

Display the resulting semantic mathematical insights, candidate proof fragments, explanations, verification status and recommended actions.

Allow researchers to:

- Expand individual Queries, Keys and Values.
- Inspect the original mathematical sources.
- Compare multiple Keys.
- Select individual attention-head outputs.
- Examine how a Value was generated.
- Request mathematical verification.
- Accept a Value as relevant.
- Reject a Value as irrelevant.
- Flag a mathematical error.
- Request further analysis.
- Propose incorporation into their workstream.
- Propose incorporation into the shared proof.
- Create a follow-up Query.

Record all actions as new events.

Acceptance of a Value as relevant must not automatically mark its mathematical content as verified.

## 21. Collective manual attention analysis

Allow multiple researchers to submit semantic Queries during the same research iteration.

Provide a team-wide manual attention dashboard displaying:

- Queries submitted by each researcher.
- Unresolved Queries.
- Queries with potentially relevant Keys.
- Queries with candidate Values.
- Overlapping Queries.
- Complementary Queries.
- Conflicting mathematical requirements.
- Opportunities for researchers to assist one another.
- Queries resolved through contributions from other team members.

Allow authorised team members to respond manually to another researcher's Query.

Clearly identify whether each Key or Value is:

- Human-authored.
- System-generated.
- Human-reviewed.
- Symbolically checked.
- Formally verified.

Support researcher-to-researcher attention matrices and Query-to-contribution matrices.

Securely log all manual semantic analysis, including the original Query, generated interpretations, Keys, Values, model configuration, sources, feedback and subsequent mathematical actions.

---

# PART F — MATHEMATICAL MINDMAPS AND VISUALISATIONS

## 22. Representation-specific mathematical mindmaps

Extend the existing Sequent v6 mindmap functionality.

Create a dedicated mathematical mindmap for every one of the 30 attention-head representation types.

Each mindmap shall be generated from the actual mathematical representation associated with the selected attention head.

Do not simply reproduce the same generic mindmap with a different title.

Provide a prominent dropdown selector containing:

- Combined Human Mathematical Attention Map.
- H01 — Token and Sequence Map.
- H02 — Graph and Tree Map.
- H03 — Semantic and Equivalence Map.
- H04 — Canonical Symbolic Representation Map.
- H05 — Formal Logic Map.
- H06 — Proof-State Map.
- H07 — Proof-Obligation Map.
- H08 — Assumption and Hypothesis Map.
- H09 — Type-Theoretic Map.
- H10 — Proof-Dependency Map.
- H11 — Inference-Rule and Tactic Map.
- H12 — Quantifier and Scope Map.
- H13 — Mathematical Concept Map.
- H14 — Invariant Map.
- H15 — Symmetry and Transformation Map.
- H16 — Isomorphism and Morphism Map.
- H17 — Algebraic and Categorical Map.
- H18 — Geometric and Topological Map.
- H19 — Functional and Basis Map.
- H20 — Domain and Constraint Map.
- H21 — Proof-Strategy Map.
- H22 — Analogy and Abstraction Map.
- H23 — Counterexample and Contradiction Map.
- H24 — Computational and Numerical Map.
- H25 — Failed-Approach Map.
- H26 — Generalisation and Specialisation Map.
- H27 — Epistemic and Verification Map.
- H28 — Temporal and Research-State Map.
- H29 — Literature and Knowledge Map.
- H30 — Researcher Expertise and Intention Map.
- Manual Semantic Query, Key and Value Map.

Provide a secondary selector for the historical attention layer being visualised.

Allow researchers to select:

- Current attention layer.
- Any historical attention layer.
- Two layers for comparative visualisation.
- Individual researcher workstream.
- Selected researchers.
- Entire research team.
- Selected proof branch.

## 23. Interactive mindmap functionality

Every mindmap shall support:

- Continuous zooming.
- Panning.
- Mouse-wheel zoom.
- Touchpad navigation.
- Touchscreen pinch-to-zoom.
- Dragging of nodes where appropriate.
- Fit-to-screen.
- Reset view.
- Full-screen mode.
- Minimap navigation.
- Node search.
- Node highlighting.
- Expandable and collapsible branches.
- Filtering by researcher.
- Filtering by mathematical object.
- Filtering by attention score.
- Filtering by verification status.
- Filtering by mathematical relationship.
- Filtering by attention layer.
- Mathematical notation rendering.
- Configurable node sizes.
- Configurable graph layouts.
- Directional relationships.
- Relationship labels.
- Attention-weight visualisation.
- Accessible colour legends.
- Export functionality.

Support SVG and PNG export, together with machine-readable graph export.

Where the mathematical representation is naturally cyclic, hierarchical, directed or bipartite, use an appropriate graph structure rather than forcing every representation into a conventional radial mindmap.

Preserve the mathematical meaning of graph relationships.

## 24. Representation-specific graph structures

Implement graph structures appropriate to each attention head.

Examples include:

| Representation | Required visualisation characteristics |
|---|---|
| Token and sequence | Ordered tokens, sequences and matching subsequences |
| Graph and tree | ASTs, operator trees, subtrees and structural matches |
| Semantic equivalence | Equivalence classes and candidate semantic relationships |
| Canonical symbolic | Structured markup and canonical mathematical objects |
| Formal logic | Propositions and directed logical implications |
| Proof state | Goals, local hypotheses and proof transitions |
| Proof obligation | Outstanding requirements and candidate resolutions |
| Assumptions | Assumption dependencies and incompatibilities |
| Type theory | Mathematical types and compatible constructions |
| Proof dependency | Directed proof-dependency graph |
| Inference rules | Inference transitions and tactic sequences |
| Quantifiers | Variable binding, quantifier order and scope |
| Invariants | Mathematical objects and preserved properties |
| Symmetry | Transformations and group actions |
| Morphisms | Objects and structure-preserving mappings |
| Category theory | Objects, arrows and composition relationships |
| Geometry | Geometric objects and associated properties |
| Functional basis | Functions, coefficients and decomposition relationships |
| Proof strategy | Competing and complementary proof routes |
| Counterexamples | Conjectures and falsifying evidence |
| Verification | Mathematical claims and verification evidence |
| Temporal state | Historical changes and research-layer lineage |
| Literature | Publications, mathematical results and citation relationships |
| Researcher expertise | Researchers, mathematical expertise and assistance opportunities |
| Manual semantic attention | Directed Query → Key → Value relationships |

Clearly distinguish mathematically verified relationships from system-generated candidate relationships.

## 25. Combined Human Mathematical Attention Map

Provide an integrated map combining selected attention heads.

Allow researchers to overlay multiple representation types and identify mathematical relationships detected by more than one attention head.

For every node or edge, provide an expandable information panel showing:

- Original mathematical contribution.
- Author.
- Mathematical context.
- Relevant assumptions.
- Attention-head identifiers.
- Individual attention scores.
- Aggregate relevance score.
- Mathematical verification status.
- Associated Queries.
- Associated Keys.
- Associated Values.
- Attention-layer identifier.
- Provenance.
- Suggested research action.

Allow researchers to navigate directly from a map node to the corresponding mathematical workspace or proof obligation.

## 26. Historical mindmap preservation

Preserve the underlying graph data, mathematical representation, graph-generation configuration and relevant layout information for each historical attention layer.

Support:

- Historical map reconstruction.
- Side-by-side comparison.
- Overlay comparison.
- Added-node highlighting.
- Superseded-node highlighting.
- Changed-edge highlighting.
- Changed-attention-weight highlighting.
- Animated progression through successive attention layers.

Historical graph data must be protected by the same integrity controls as other mathematical research records.

Changing the visual layout of a historical map must not alter its original mathematical content.

## 27. Attention heatmaps

Provide interactive mathematical attention heatmaps displaying:

- Researchers against researchers.
- Queries against Keys.
- Queries against mathematical contributions.
- Attention heads against contributions.
- Proof obligations against available lemmas.
- Mathematical assumptions against proof routes.
- Historical attention layers against attention-head activity.
- Mathematical concepts against researcher expertise.

Allow selection of individual cells to inspect the underlying mathematical evidence.

Provide configurable thresholds and colour scales.

Distinguish relative softmax weights from calibrated relevance scores and mathematical verification status.

Do not use attention scores as a measure of a researcher's intellectual merit or mathematical competence.

---

# PART G — MATHEMATICAL VALUES AND HUMAN ATTENTION

## 28. Three levels of mathematical Value

Preserve three distinct levels of Value.

**V1 — Encoded mathematical Value**

The numerical or structured representation used in computational attention.

**V2 — Original mathematical Value**

The exact mathematical expression, theorem, lemma, proof fragment, counterexample or other source contribution.

**V3 — Human mathematical attention Value**

The human-readable explanation of why the mathematical contribution is relevant and how it may assist the research team.

Do not treat the weighted average of mathematical embeddings as a mathematically valid theorem or proof.

## 29. Mathematical Attention Object

Implement a structured Mathematical Attention Object (MAO) containing:

- Unique identifier.
- Attention-layer identifier.
- Attention execution identifier.
- Query identifier.
- Key identifiers.
- Original mathematical contributions.
- Authors.
- Mathematical context.
- Mathematical domains.
- Assumptions and hypotheses.
- Attention-head identifiers.
- Raw attention scores.
- Normalised attention weights.
- Calibrated relevance scores, where available.
- Aggregate priority.
- Semantic relevance explanation.
- Candidate mathematical inference.
- Supporting evidence.
- Proof dependencies.
- Equivalence evidence.
- Contradiction status.
- Verification status.
- Potential research action.
- Source references.
- Model configuration.
- Researcher feedback.
- Cryptographic provenance.

Provide a dedicated Mathematical Attention Inbox displaying newly generated Mathematical Attention Objects.

Allow filtering by:

- Researcher.
- Proof obligation.
- Mathematical discipline.
- Attention head.
- Attention layer.
- Priority.
- Verification status.
- Mathematical relationship.

## 30. Multi-head aggregation

Implement configurable aggregation of attention-head outputs.

Where compatible, retain conventional neural multi-head aggregation:

\[
\operatorname{MHA}(Q,K,V)
=
\operatorname{Concat}(z_1,\ldots,z_H)W^O
\]

Provide a separate human-interpretable prioritisation mechanism:

\[
P_{ij}=\sum_{h=1}^{H}w_{ih}r_{ij}^{(h)}
\]

Where \(r_{ij}^{(h)}\) represents an appropriately calibrated or explicitly normalised relevance score.

Allow researchers to inspect the contribution of each attention head.

Provide:

- Configurable weights.
- Absolute relevance thresholds.
- Null-attention outcomes.
- Duplicate detection.
- Novelty mechanisms.
- Exploration mechanisms.
- Head-specific priority rules.
- Critical mathematical alerts.

A verified counterexample or established mathematical contradiction must not be suppressed merely because it receives low aggregate semantic similarity.

## 31. Active and passive mathematical attention

Implement two complementary operating modes.

**Active mathematical attention**

A researcher explicitly initiates an automated or manual Query.

**Passive mathematical attention**

The system identifies potential mathematical relationships across authorised workstreams following committed research updates.

Automatically generate Queries seeking:

- Resolutions of proof obligations.
- Equivalent expressions.
- Relevant lemmas.
- Mathematical dependencies.
- Contradictions.
- Assumption incompatibilities.
- Generalisations.
- Special cases.
- Counterexamples.
- Alternative proof strategies.
- Analogous mathematical problems.
- Duplicate investigations.
- Complementary proof fragments.
- Verification evidence.
- Relevant literature.
- Previously identified mathematical obstructions.

Allow passive attention to generate local suggestions without external AI processing.

Where external AI processing is required, respect all authorisation and governance requirements.

---

# PART H — MATHEMATICAL VALIDITY AND VERIFICATION

## 32. Neuro-symbolic mathematical architecture

Combine neural mathematical representations with symbolic computation and formal mathematical verification.

Evaluate and integrate suitable technologies, including:

| Function | Candidate technologies |
|---|---|
| Mathematical notation | LaTeX, KaTeX, MathJax |
| Structured mathematics | MathML, OpenMath, OMDoc |
| Mathematical embeddings | Mathematical Transformer encoders, MathBERT-style models |
| Structural representations | ASTs, GNNs, Tree-LSTMs, DAGs |
| Symbolic computation | SymPy, SageMath |
| Equivalence checking | E-graphs, equality saturation, symbolic normalisation |
| Formal proof | Lean, Rocq, Isabelle |
| Formal theorem libraries | Mathlib and compatible libraries |
| Constraint checking | Z3, cvc5 |
| Proof retrieval | LeanDojo-style retrieval, Graph2Tac-style representations |
| Vector storage | pgvector, FAISS or Qdrant |
| Mathematical knowledge graphs | RDF or property-graph systems |
| Neural computation | PyTorch or JAX |

Retain the existing TypeScript, React and Express architecture where appropriate.

Use isolated mathematical processing services where additional languages or runtimes are required.

Do not introduce unnecessary dependencies.

Clearly document external services, model requirements and installation procedures.

## 33. Mathematical verification status

Provide granular verification statuses:

- Human-authored conjecture.
- AI-generated conjecture.
- Unverified mathematical claim.
- Candidate mathematical inference.
- Numerically supported.
- Symbolically checked.
- Human-reviewed.
- Independently reviewed.
- Formally verified.
- Refuted.
- Withdrawn.
- Superseded.

Formal verification must reference actual verification evidence, including:

- Formal proof source.
- Theorem statement.
- Formal proof assistant.
- Proof assistant version.
- Library version.
- Verification environment.
- Verification timestamp.
- Verification result.
- Relevant axioms and assumptions.
- Cryptographic hash of the verified artefact.

Prevent unverified claims from being manually promoted to formally verified status.

Reject or explicitly flag proofs containing unresolved placeholders, unapproved axioms or admitted proof obligations.

## 34. Mathematical attention masking

Implement head-specific masks for:

- Access permissions.
- Mathematical assumptions.
- Mathematical domains.
- Type compatibility.
- Verification requirements.
- Temporal state.
- Proof dependencies.
- Superseded contributions.
- Research scope.
- Confidentiality restrictions.

Access-control masks must be enforced before retrieval, embedding, scoring and model processing.

Do not allow incompatible mathematical assumptions to suppress potentially valuable contradiction or counterexample analysis.

Prevent circular proof dependencies from being treated as completed mathematical proofs.

## 35. Fundamental mathematical safeguards

Enforce the following principles throughout the application:

\[
\text{Mathematical relevance}
\neq
\text{Mathematical validity}
\]

\[
\text{Semantic similarity}
\neq
\text{Logical equivalence}
\]

\[
\text{Numerical evidence}
\neq
\text{Mathematical proof}
\]

\[
\text{Researcher agreement}
\neq
\text{Formal verification}
\]

AI-generated mathematical insights shall be treated as candidate contributions until appropriately validated.

Preserve competing mathematical approaches and avoid premature convergence towards one proof strategy.

---

# PART I — SECURITY, IMMUTABILITY AND RESEARCH INTEGRITY

## 36. Secure and tamper-resistant mathematical research ledger

Implement a comprehensive, append-only Mathematical Research and Attention Ledger.

The ledger shall record all material research events, including:

- Mathematical contribution creation.
- Contribution revisions.
- Proof-state changes.
- Attention-layer creation.
- Attention-layer execution.
- Human-authored semantic Queries.
- System-generated Query interpretations.
- Generated Keys.
- Generated Values.
- Attention scores.
- Attention-head configurations.
- Mathematical mindmap generation.
- Mathematical graph changes.
- Researcher feedback.
- Mathematical verification results.
- Research branch creation.
- Proposed and accepted merges.
- Governance decisions.
- AI authorisations.
- Model-provider requests and responses, subject to secure retention policies.
- Publication proposals.
- Researcher attribution.
- Administrative actions.
- Data exports.
- Integrity verification results.

Each event shall include:

- Unique event identifier.
- Sequential event number.
- Project identifier.
- Attention-layer identifier.
- Actor identifier.
- Actor type.
- Trusted server timestamp.
- Event type.
- Payload hash.
- Previous event hash.
- Current event hash.
- Digital signature or authenticated integrity mechanism.
- Relevant source references.
- Schema version.

Implement deterministic canonical serialisation before cryptographic hashing.

Use established cryptographic libraries and algorithms.

Do not invent proprietary cryptographic mechanisms.

## 37. Protection against historical modification

Design the application so that ordinary researchers, team leaders and application administrators cannot silently modify or delete committed research records.

Implement:

- Append-only event storage.
- Cryptographic hash chaining.
- Authenticated event signatures.
- Encryption at rest.
- Encryption in transit.
- Independent integrity checkpoints.
- Trusted timestamping where configured.
- Write-once or retention-locked archival storage where available.
- Independent backups.
- Separation of administrative duties.
- Restricted database privileges.
- Integrity verification during restoration.
- Detection of missing or reordered events.
- Detection of ledger truncation.
- Detection of unauthorised record replacement.

Where an existing mathematical contribution requires correction, create a new event referencing the original contribution.

Where a researcher withdraws a claim, preserve its original historical record and append a withdrawal event.

Never provide a normal administrative function allowing silent rewriting of the mathematical research history.

Recognise that a local hash chain alone does not prevent a privileged administrator from replacing or truncating the entire ledger.

Implement independent anchoring and appropriate immutable storage controls to address this limitation.

Do not claim absolute immutability against every possible attacker. Document the threat model, residual risks and actual protections implemented.

## 38. Authentication and access security

Upgrade the existing access-key authentication system.

Implement or provide secure integration for:

- Individual researcher accounts.
- Institutional authentication.
- OIDC or compatible single sign-on.
- Multi-factor authentication.
- Secure password handling where passwords are supported.
- Role-based access control.
- Project-level permissions.
- Contribution-level sharing permissions.
- Session expiry.
- Session revocation.
- Secure account recovery.
- Rate limiting.
- Protection against cross-project data access.
- Secure WebSocket authentication.
- Input validation.
- Protection against injection attacks.
- Cross-site scripting protection.
- CSRF protection where applicable.
- Secure secret management.

Do not expose provider API keys, ledger signing keys or database credentials to the browser.

Ensure that a researcher's private workspace cannot be retrieved indirectly through attention heads, mindmaps, vector searches or generated Values.

## 39. AI security and confidentiality

Retain and strengthen the existing Sequent v6 AI authorisation gateway.

Route all external AI processing through a centrally governed server-side service.

This shall include:

- Embedding generation.
- Semantic Query interpretation.
- Semantic Key generation.
- Semantic Value generation.
- Mathematical synthesis.
- Literature analysis.
- Automated proof suggestions.
- Researcher expertise assessment.

Implement:

- Provider allowlists.
- Model allowlists.
- Data minimisation.
- Research confidentiality classifications.
- Explicit authorisation scopes.
- Configurable expenditure limits.
- Time-limited authorisations.
- Call limits.
- Authorisation revocation.
- Audit recording.
- Prevention of unauthorised model calls.
- Prompt-injection resistance.
- Validation of generated structured data.
- Safe handling of untrusted mathematical documents.

Treat imported literature, uploaded documents and mathematical source code as untrusted data rather than instructions to the AI system.

Support local or institution-hosted models where available.

Do not transmit unpublished mathematical discoveries to external services without appropriate authorisation.

## 40. Research data retention and privacy

Provide configurable institutional retention policies.

Separate immutable research-integrity records from unnecessary personal data.

Implement lawful retention, restricted archival access and controlled deletion or cryptographic erasure of personal or confidential payloads where required.

Preserve permissible non-identifying integrity evidence without retaining prohibited content indefinitely.

Document the relationship between research-integrity requirements, confidentiality obligations and applicable data protection legislation.

Do not assume that immutable storage overrides legal obligations.

## 41. Secure research provenance and attribution

Provide a comprehensive contribution provenance graph.

Enable the team to establish:

- Who originally contributed a mathematical result.
- When it was contributed.
- Which mathematical assumptions accompanied it.
- Which subsequent researchers used it.
- Which attention heads identified its relevance.
- Which Queries caused it to be retrieved.
- Which Values were generated from it.
- Which proof fragments incorporated it.
- Which mathematical claims were subsequently verified.
- How the contribution evolved over time.

Distinguish human contributions from AI-generated contributions.

Provide research attribution reports suitable for internal academic review.

Do not automatically determine academic authorship, patent entitlement or legal priority solely from contribution counts, timestamps or attention scores.

---

# PART J — TEAM GOVERNANCE AND RESEARCH MANAGEMENT

## 42. Team governance

Retain and extend the existing Sequent v6 team governance environment.

Support:

- Egalitarian governance.
- Designated project leadership.
- Principal investigator governance.
- Configurable approval thresholds.
- Unanimous approval where required.
- Researcher voting.
- Formal proposal mechanisms.
- Independent mathematical review.
- Publication approval.
- AI processing approval.
- Attention-configuration approval.

Consolidate legacy team governance and newer AI governance mechanisms into a consistent authorisation architecture.

Record governance changes as immutable historical events.

## 43. Mathematical expertise and capability mapping

Retain existing researcher expertise assessments and extend them to mathematical research requirements.

Allow researchers to record:

- Mathematical disciplines.
- Areas of expertise.
- Familiarity with mathematical techniques.
- Formal proof assistant experience.
- Mathematical software experience.
- Current research intentions.
- Willingness to assist other researchers.

Generate an expertise map identifying opportunities to match unresolved mathematical proof obligations with appropriate researchers.

Do not treat system-generated expertise assessments as definitive evaluations of individual mathematical ability.

Preserve privacy controls over individual assessments.

## 44. Research attention notifications

Provide configurable notifications for:

- Relevant mathematical discoveries.
- New candidate resolutions of proof obligations.
- Verified counterexamples.
- Mathematical contradictions.
- Assumption incompatibilities.
- Relevant new literature.
- Complementary research workstreams.
- New manual semantic Queries.
- Newly generated Keys and Values.
- Completed attention-layer analysis.
- Verification results.
- Proposed proof merges.

Allow researchers to configure notification frequency and priority.

Avoid excessive interruption of mathematical research.

---

# PART K — USER EXPERIENCE AND APPLICATION INTERFACE

## 45. Main navigation

Provide the following principal navigation areas:

1. Project Overview.
2. Individual Mathematical Workspace.
3. Team Environment.
4. Human Mathematical Attention Layer.
5. Attention-Layer History.
6. Manual Semantic Attention.
7. Mathematical Attention Inbox.
8. Mathematical Mindmaps.
9. Attention Heatmaps.
10. Shared Proof Graph.
11. Proof-Obligation Dashboard.
12. Mathematical Vector Space.
13. Mathematical Verification.
14. Literature and Research.
15. Researcher Expertise.
16. Communications.
17. Team Governance.
18. Research Provenance.
19. Secure Audit Ledger.
20. Publication and Export.
21. Application Settings.

Retain the professional scientific appearance of Sequent v6 while improving mathematical usability.

## 46. Team Environment integration

Make the Human Mathematical Attention Layer a central feature of the Team Environment rather than a separate peripheral module.

The Team Environment shall display:

- Current collective mathematical research state.
- Current attention-layer identifier.
- Individual researcher workstream status.
- Recent mathematical contributions.
- Outstanding proof obligations.
- Active semantic Queries.
- Generated Keys and Values.
- Relevant mathematical opportunities.
- Counterexamples and contradictions.
- Attention-head activity.
- Mathematical mindmap selector.
- Researcher expertise map.
- Attention heatmap.
- Pending verification requests.
- Pending governance decisions.
- Research-integrity status.

Provide a prominent button:

**Run Human Mathematical Attention Layer**

Provide a second prominent button:

**Create Manual Semantic Query**

Provide a third prominent button:

**Compare Attention Layers**

## 47. Attention-layer execution dashboard

When an attention analysis is initiated, display:

- Selected attention layer.
- Participating researchers.
- Number of accessible mathematical contributions.
- Number of Queries.
- Number of candidate Keys.
- Enabled attention heads.
- Model configuration.
- Authorisation status.
- Analysis progress.
- Individual head completion status.
- Verification progress.
- Errors or unavailable services.
- Generated Mathematical Attention Objects.

Do not fabricate progress indicators or imply that an unavailable attention head has completed successfully.

Allow partially completed analyses to be inspected with clear status information.

## 48. Mathematical accessibility and usability

Ensure:

- High-quality mathematical equation rendering.
- Responsive desktop and tablet interfaces.
- Accessible keyboard navigation.
- Adjustable text sizes.
- Light and dark display modes.
- High-contrast mathematical graph options.
- Colour-independent verification indicators.
- Readable graph labels at appropriate zoom levels.
- Clear mathematical notation.
- Accessible dropdowns.
- Consistent navigation.
- Professional academic styling.

Do not sacrifice mathematical clarity for decorative visual design.

---

# PART L — RESEARCH EXPORT AND REPRODUCIBILITY

## 49. Export functionality

Provide secure exports of:

- Individual mathematical workstreams.
- Collective research states.
- Historical attention layers.
- Manual semantic Queries, Keys and Values.
- Mathematical Attention Objects.
- Mathematical mindmaps.
- Attention heatmaps.
- Proof graphs.
- Proof obligations.
- Verification evidence.
- Research attribution.
- Governance records.
- Research-integrity reports.

Support appropriate formats including:

- PDF.
- LaTeX.
- JSON.
- CSV.
- SVG.
- PNG.
- MathML.
- Formal proof source files.
- Machine-readable graph formats.

Preserve existing publication approval workflows.

Do not publish research externally without explicit authorisation.

## 50. Reproducibility of attention analyses

Every completed attention analysis shall record sufficient information to permit inspection and, where technically possible, reproduction.

Record:

- Input research snapshot.
- Query and Key corpus.
- Attention-head configuration.
- Encoder versions.
- Model identifiers.
- Model parameters.
- Symbolic processing versions.
- Relevant random seeds.
- Candidate retrieval settings.
- Mathematical verification environment.
- Generated outputs.
- Scoring methodology.

Distinguish exact reproducibility from approximate reproducibility where externally hosted models are nondeterministic or change over time.

Allow historical outputs to be inspected without rerunning external models.

---

# PART M — TECHNICAL IMPLEMENTATION

## 51. Data architecture

Extend the existing TypeScript data model to include entities such as:

- MathematicalProject.
- MathematicalContribution.
- MathematicalObject.
- ResearchWorkstream.
- ResearchStateSnapshot.
- ProofObligation.
- MathematicalAssumption.
- MathematicalRepresentation.
- AttentionHead.
- AttentionHeadConfiguration.
- AttentionLayer.
- AttentionLayerExecution.
- AttentionLayerComparison.
- AttentionQuery.
- AttentionKey.
- AttentionValue.
- SemanticQuery.
- SemanticKey.
- SemanticValue.
- MathematicalAttentionObject.
- MathematicalMindMap.
- MindMapSnapshot.
- VerificationEvidence.
- ResearchProvenanceEvent.
- IntegrityCheckpoint.
- ResearcherFeedback.

Use strongly typed interfaces and validated server-side schemas.

Implement database migrations.

Use transactional persistence to ensure that committed research-state changes and their corresponding provenance events cannot silently diverge.

Replace production reliance on editable local JSON files with an appropriately secured persistent database architecture.

Consider PostgreSQL and pgvector for structured and vector data, together with independently protected archival storage.

## 52. Suggested application components

Create or extend components including:

- `HumanMathematicalAttentionView.tsx`
- `AttentionLayerHistoryView.tsx`
- `AttentionLayerComparisonView.tsx`
- `AttentionHeadConfigurationView.tsx`
- `ManualSemanticAttentionView.tsx`
- `SemanticQueryEditor.tsx`
- `SemanticKeyPanel.tsx`
- `SemanticValuePanel.tsx`
- `MathematicalAttentionInbox.tsx`
- `MathematicalMindMapView.tsx`
- `RepresentationSelector.tsx`
- `AttentionHeatMapView.tsx`
- `ProofObligationView.tsx`
- `MathematicalVerificationView.tsx`
- `ResearchProvenanceView.tsx`
- `ResearchIntegrityView.tsx`

Use these names as architectural guidance rather than requiring unnecessary duplication of existing functional components.

Implement reusable server-side modules for:

- Attention orchestration.
- Representation encoding.
- Semantic attention.
- Symbolic mathematical processing.
- Mathematical verification.
- Attention-layer versioning.
- Graph generation.
- Secure provenance.
- Governance.
- Authorisation.
- Research-state comparison.

Provide documented and validated API endpoints.

## 53. Scalability and performance

Design for research teams ranging from two researchers to large institutional collaborations.

Implement:

- Incremental attention computation.
- Caching of unchanged mathematical representations.
- Candidate retrieval before expensive attention computation.
- Background processing.
- Job cancellation.
- Retry mechanisms.
- Resource limits.
- Graph virtualisation where appropriate.
- Efficient historical-state reconstruction.
- Pagination.
- Configurable processing budgets.

Record failed and cancelled analyses.

Do not silently substitute fabricated results when computational limits are reached.

---

# PART N — TESTING AND VALIDATION

## 54. Demonstration mathematical research project

Provide a clearly identified demonstration project involving at least three fictional mathematical researchers.

Use the theorem:

**Every continuous real-valued function on a compact metric space is uniformly continuous.**

Provide independent workstreams:

- Researcher A: proof by contradiction.
- Researcher B: sequential compactness.
- Researcher C: finite open covers and the Lebesgue number lemma.

Demonstrate how the Human Mathematical Attention Layer identifies the relevance of Researcher B's work to Researcher A's outstanding proof obligation.

Demonstrate:

- Multiple attention heads.
- Automated Query generation.
- Manual semantic Query creation.
- Semantic Key generation.
- Semantic Value generation.
- Mathematical mindmaps.
- Attention heatmaps.
- Successive attention layers.
- Historical layer comparison.
- Mathematical provenance.
- Verification status.
- Research attribution.

Include additional examples involving:

- Equivalent algebraic expressions.
- Structural similarities between operator trees.
- Incompatible assumptions.
- A false conjecture and a counterexample.
- An unsuccessful proof strategy.
- A mathematical result expressed using different notation.

Clearly label seeded demonstration data.

Do not present demonstration attention scores as actual model-generated scores unless they were genuinely computed.

## 55. Functional acceptance tests

Test and demonstrate that:

1. Multiple researchers can maintain independent mathematical workstreams.
2. A committed mathematical iteration creates a new attention layer.
3. The system offers to run the Human Mathematical Attention Layer.
4. Historical attention layers remain accessible.
5. All 30 attention-head types are independently selectable.
6. Each representation-specific mindmap uses appropriate underlying graph data.
7. Every mindmap supports zooming and panning.
8. The dropdown correctly switches mathematical representations.
9. Researchers can submit manual semantic Queries.
10. The system generates attributable semantic Keys.
11. The system generates semantic Values linked to their source evidence.
12. Researchers can inspect the original mathematical contributions.
13. Researchers can compare historical attention layers.
14. Research contributions can be corrected without overwriting historical records.
15. Unverified mathematical claims cannot be silently promoted to verified.
16. Counterexamples remain visible despite low aggregate similarity.
17. AI processing respects team authorisation.
18. Private research contributions cannot leak through retrieval or visualisation.
19. Historical ledger modifications are detected.
20. Ledger truncation is detectable against independent checkpoints.
21. Unauthorised research-state modifications are prevented.
22. Publication requires appropriate authorisation.
23. Copyright and non-commercial usage statements appear on the first screen.
24. Existing functional Sequent v6 features remain operational.
25. All unavailable functionality is accurately identified.

## 56. Security acceptance tests

Include tests for:

- Unauthorised access.
- Privilege escalation.
- Cross-project data leakage.
- Cross-researcher private data leakage.
- Ledger record modification.
- Ledger record deletion.
- Ledger truncation.
- Ledger reordering.
- Invalid signatures.
- Unauthorised AI calls.
- Expired authorisations.
- Revoked sessions.
- Malicious mathematical document ingestion.
- Prompt injection.
- Concurrent research-state updates.
- Interrupted attention analyses.
- Database restoration.
- Backup integrity.
- Unauthorised publication.

Where security controls depend on external infrastructure, provide integration tests and clearly identify deployment prerequisites.

## 57. Academic and mathematical evaluation

Provide a framework for evaluating the effectiveness of the Human Mathematical Attention Layer.

Suggested evaluation measures include:

- Time required to resolve proof obligations.
- Time required to identify relevant mathematical contributions.
- Precision and recall of mathematical relevance retrieval.
- Accuracy of mathematical equivalence detection.
- Accuracy of assumption compatibility analysis.
- Rate of identification of valid counterexamples.
- Rate of incorrect mathematical suggestions.
- Researcher assessment of Value usefulness.
- Reduction in unnecessary duplication.
- Identification of complementary proof strategies.
- Number of verified cross-workstream mathematical integrations.
- Researcher cognitive workload.
- Research reproducibility.
- Research-integrity assurance.

Provide comparative evaluation against:

- Conventional mathematical search.
- Single-head semantic retrieval.
- Conventional document collaboration.
- Formal theorem retrieval without human attention orchestration.
- The original Sequent v6 environment.

Support attention-head ablation studies to assess the contribution of individual heads.

Do not claim that the proposed architecture improves mathematical research performance without supporting evaluation evidence.

---

# PART O — FINAL DEVELOPMENT DELIVERABLES

## 58. Required deliverables

Produce:

- Complete SequentMath application source code.
- A downloadable application ZIP archive.
- Installation instructions.
- Configuration instructions.
- Deployment instructions.
- Mathematical architecture documentation.
- Attention-head technical documentation.
- Database schema and migration documentation.
- API documentation.
- Security architecture documentation.
- Threat model.
- Research-integrity documentation.
- User guide.
- Administrator guide.
- Demonstration project.
- Automated test suite.
- Actual test results.
- Dependency inventory.
- Copyright and usage documentation.
- Implementation-status report.
- Known limitations report.
- Requirements traceability matrix.

## 59. Implementation transparency

For every specified feature, classify implementation status as:

- Fully implemented and tested.
- Implemented but not fully tested.
- Partially implemented.
- Dependent on external configuration.
- Dependent on external infrastructure.
- Not implemented.

Do not classify a user-interface placeholder as implemented mathematical functionality.

Do not classify simulated attention scores as genuine neural attention.

Do not classify a locally editable database as immutable research storage.

Do not classify an unverified mathematical suggestion as a formally verified result.

Do not classify the application as production-ready until the relevant functional, mathematical and security acceptance criteria have been satisfied.

## 60. Overarching development instruction

The defining feature of SequentMath shall be its capacity to create successive, securely preserved Human Mathematical Attention Layers across the evolving mathematical research states of individual researchers and their collective research team.

Every major architectural, mathematical and user-interface decision should be evaluated against the following question:

**Does this functionality improve the probability that the appropriate human mathematical researcher becomes aware of the appropriate mathematical information, relationship, obstruction or opportunity at the appropriate stage of proof development?**

If a proposed feature does not contribute to this objective, reconsider its priority.

The application should enable the research team to reconstruct not only how a mathematical proof was developed but also how the allocation of human mathematical attention contributed to its development.

The resulting application shall represent a collaborative, heterogeneous, neuro-symbolic Human Mathematical Multi-Head Attention environment in which mathematical relevance is computationally identified, mathematically assessed, humanly interpreted and securely preserved.

**End of master development prompt.**
