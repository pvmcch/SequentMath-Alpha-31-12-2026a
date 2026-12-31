# SEQUENT V6 — UNIFIED MASTER IMPLEMENTATION PROMPT

Apply this single specification to the supplied `sequent-v5.zip` source archive. All requirements are mandatory and form one integrated implementation contract. Deliver the upgraded application as Sequent v6. The human-governance, default-OFF AI, secure provenance and human-controlled publication requirements take precedence over all other requirements.

## 1. Primary instruction
Act as a senior software architect, full-stack software engineer, mathematical research systems specialist, Lean 4 formalisation expert, AI systems engineer, cybersecurity specialist and research integrity specialist.
Using the supplied sequent-v5.zip application source code as the starting point, implement a comprehensive upgrade of Sequent to create Sequent v6: a secure, production-grade, collaborative mathematical research, discovery and formal verification platform.
Implement all the improvements specified below.
Do not merely produce recommendations, architectural descriptions, interface mock-ups, implementation plans or simulated functionality. Implement the actual working application, including frontend components, backend services, databases, APIs, security mechanisms, integrations, governance controls, testing infrastructure and deployment configuration.
Preserve and improve the existing functionality of Sequent v5. Do not unnecessarily rebuild functional components, remove existing capabilities or simplify the application in ways that diminish its mathematical research functionality.
Where existing functionality is simulated, replace it with operational functionality wherever technically possible.
Where external credentials, subscriptions, institutional permissions or infrastructure are required, implement the complete integration mechanism, configuration requirements, error handling and testing facilities. Clearly distinguish configured, unconfigured, unavailable and simulated services.
Never represent simulated functionality as operational functionality.


## 2. Fundamental principles
The following principles shall govern the entire architecture and implementation.
Mathematical research must remain fundamentally human-led.
Human researchers must retain control over research objectives, mathematical assumptions, research strategies, formal proof acceptance and publication decisions.
AI and agentic systems must operate only within explicitly authorised boundaries.
All AI and agentic research assistance must be disabled by default.
No AI research capability may be activated without the required human governance approval.
Every AI, model and agentic contribution must be comprehensively recorded.
AI-generated mathematical material must never be misrepresented as independently human-generated material.
Formal mathematical verification must remain distinct from AI-generated assertions and human assessments of mathematical plausibility.
Research provenance must be secure, durable, independently auditable and suitable for external academic scrutiny.
The system must facilitate transparent disclosure of AI involvement to journals, peer reviewers, research institutions, funding bodies and other authorised parties.
These requirements take precedence over convenience, automation, performance optimisation and other implementation considerations.


## 3. Application creator identification and attribution
### 3.1 Creator information
Identify the creator and originator of the Sequent application using the following information:
Name: Paul Vincent Mc Crory
Email address: pvmcch@gmail.com
WhatsApp username: @ErrigalPeak
Preserve the exact spelling, capitalisation and formatting of the creator's name.
### 3.2 Application attribution
Incorporate the creator's details into appropriate areas of the application, including:
Application landing page.
About Sequent page.
Application information panel.
Application footer.
Technical Blueprint.
User documentation.
Administrator documentation.
Source-code repository README.
Application metadata.
Appropriate application-generated documentation.
Use the following attribution:
Sequent — Conceived and created by Paul Vincent Mc Crory
Provide appropriate contact links, including a functional email link.
Display the supplied WhatsApp username exactly as provided.
Where a functional WhatsApp username link is supported and can be verified, provide the corresponding contact link. Do not invent a telephone number or an unsupported WhatsApp URL.
### 3.3 Distinction between application creation and mathematical authorship
Maintain a clear distinction between:
Creator of the Sequent application.
Software developers.
Research project originators.
Mathematical researchers.
Mathematical authors.
Principal Investigators.
Designated research leaders.
AI and agentic contributors.
The creator's attribution must not automatically imply authorship of mathematical research undertaken using Sequent.
Do not automatically add the application creator as an author of research papers, mathematical discoveries or project publications unless the relevant research group explicitly establishes such authorship.
### 3.4 Contact information controls
Provide an administrative configuration facility controlling the visibility of creator contact details in publicly accessible interfaces and exported documents.
The creator's identity and application attribution should be retained by default.
Do not unnecessarily transmit creator contact information to external AI providers or include it in mathematical model prompts.


## 4. Elimination of remaining demonstration and simulated functionality
### 4.1 Comprehensive demonstration functionality audit
Inspect the complete Sequent application and identify all remaining:
Demonstration features.
Mock services.
Placeholder APIs.
Simulated integrations.
Hard-coded research statistics.
Seeded research results presented as live data.
Simulated model responses.
Simulated publication records.
Simulated GitHub operations.
Simulated verification results.
Artificially generated operational statuses.
Placeholder visualisations.
Non-functional buttons.
Incomplete navigation elements.
Interfaces without operational backend services.
Create a comprehensive register of these items.
### 4.2 Replace demonstrations with operational functionality
Convert every remaining demonstration feature into genuine working functionality wherever technically possible.
In particular, ensure that:
Research statistics are calculated from actual project records.
Research hours are calculated from actual recorded research activity.
Mathematical verification reflects actual Lean execution.
Research progress reflects actual mathematical results.
Vector visualisations reflect actual indexed data.
GitHub operations interact with genuine repositories.
Publication operations interact with genuine external publishing services.
Research governance reflects actual votes and approvals.
AI activity indicators reflect actual authorisation and execution states.
AI contribution records reflect actual model interactions.
Research communications reflect genuine researcher activity.
Researcher presence reflects actual authenticated sessions.
Remove simulated success messages from production workflows.
### 4.3 Demonstration and training environments
Where demonstration functionality is useful for training, onboarding or testing, retain it only within a clearly separated demonstration environment.
The demonstration environment must:
Be explicitly labelled as a demonstration.
Use isolated databases.
Use isolated research records.
Use isolated audit records.
Use isolated AI contribution records.
Prevent accidental external publication.
Prevent contamination of production research records.
Prevent demonstration activity from being counted as genuine research activity.
Do not allow seeded demonstration results to enter a live research project without explicit researcher action and appropriate provenance classification.
### 4.4 Unconfigured external services
Where a feature requires unavailable external credentials, institutional subscriptions, API permissions or infrastructure, implement the genuine integration but display its actual operational state.
Support states including:
Operational.
Configuration required.
Authentication required.
Permission required.
Subscription required.
Temporarily unavailable.
Unsupported by provider.
Integration error.
Never substitute simulated functionality for an unavailable production service.


## 5. Production-grade security and authentication
Replace the existing demonstration authentication system.
Implement:
OpenID Connect authentication.
Support for institutional identity providers.
Multi-factor authentication through supported identity providers.
Secure session management.
Server-enforced session expiration.
Session revocation.
Secure, HttpOnly cookies.
Appropriate SameSite configuration.
CSRF protection.
Origin validation.
API rate limiting.
Secure WebSocket authentication.
Input validation.
Output sanitisation.
Secrets management.
Security event logging.
Dependency vulnerability scanning.
Remove all unauthenticated fallback access to seeded users or Principal Investigator accounts.
Remove unrestricted identity switching.
Implement robust role-based and attribute-based access control.
Bind WebSocket identities to authenticated sessions.
Ensure that users cannot elevate their privileges through client-side state changes or direct API calls.
Separate:
System administration.
Research administration.
Mathematical verification authority.
Research governance authority.
Publication approval authority.
AI activation authority.
Research integrity oversight.
Implement the principle of least privilege.


## 6. Database and persistence architecture
Replace JSON-file persistence with PostgreSQL.
Use appropriate database migrations, transactional operations, constraints and indexing.
Implement pgvector or an equivalent production-grade vector storage solution.
Create robust data models for:
Research projects.
Researchers.
Institutional affiliations.
Roles and permissions.
Workspaces.
Mathematical proof nodes.
Mathematical dependencies.
Research approaches.
Research tasks.
Literature references.
Mathematical theorem records.
Vector embeddings.
Communications.
Governance proposals.
Voting records.
Leadership designations.
AI capability definitions.
AI activation authorisations.
AI sessions.
Model interactions.
Agent execution records.
AI contribution records.
Mathematical artefact versions.
Provenance relationships.
Formal verification records.
Publication records.
Audit events.
Implement:
Transactional integrity.
Concurrency protection.
Optimistic locking where appropriate.
Data validation.
Backup and restoration.
Migration of existing Sequent v5 research data.
Recovery from interrupted operations.
Preserve the existing single-active-project constraint unless explicitly changed through a separately authorised architectural decision.


## 7. Mandatory human governance of AI and agentic functionality
### 7.1 Default-off architecture
Every functionality involving AI, large language models, autonomous agents, semi-autonomous agents, model-generated recommendations or model-assisted mathematical research must have an explicit ON/OFF control.
The default state of every such capability must be OFF.
This requirement applies to both existing and newly introduced AI functionality.
It includes, but is not limited to:
Mathematical research assistants.
RAG-based mathematical synthesis.
AI-powered semantic search and embedding generation.
Mathematical literature interpretation.
Automated theorem extraction.
Automated premise extraction.
Mathematical hypothesis generation.
Conjecture generation.
Proof strategy generation.
Alternative proof pathway generation.
Mathematical analogy discovery.
Counterexample generation.
Mathematical gap identification.
Mathematical assumption analysis.
Lean code generation.
Lean tactic suggestions.
Automated proof repair.
Mathematical dependency recommendations.
Research frontier recommendations generated by AI.
AI-assisted research prioritisation.
AI-assisted research task allocation.
AI-generated competency assessments.
AI-generated diagnostic questions.
AI-assisted team capability analysis.
AI-generated research summaries.
AI-assisted publication preparation.
AI-generated peer-review assistance.
Background research agents.
Autonomous literature-monitoring agents.
Multi-agent research systems.
AI-assisted communications and meeting summaries.
External AI services and third-party model integrations.
Any future functionality involving generative AI or agentic research assistance.
Do not permit an AI feature to evade governance requirements merely because it is described as an assistant, recommendation engine, background service, optimisation process, embedded model, external integration or supporting utility.
Conventional deterministic software functionality, including ordinary database searches, mathematical graph algorithms, non-AI numerical calculations and Lean kernel verification, should remain available without AI activation.
Clearly distinguish deterministic computational assistance from AI-generated assistance throughout the application.
### 7.2 Central AI Governance Control Centre
Create a dedicated application module entitled AI Governance and Research Integrity.
This module must provide a comprehensive inventory of all AI and agentic capabilities available within Sequent.
For every capability, display:
Capability name.
Description.
Intended research purpose.
Current activation state.
Available models and providers.
Permitted actions.
Prohibited actions.
Permitted data access.
External data transmission requirements.
Degree of autonomy.
Potential research integrity implications.
Activation approval requirements.
Approved activation period.
Responsible researchers.
Associated governance decision.
Current and historical usage.
Associated audit and provenance records.
Provide individual capability controls and a global AI master control.
The global master control must be OFF by default.
Activating the global control must not automatically activate individual capabilities.
Each individual capability must receive its own appropriate governance authorisation.
### 7.3 Supported governance models
Preserve and extend the existing Sequent governance models.
Support:
A. Collective researcher governance
All eligible researchers must be given the opportunity to participate in a formal vote concerning the activation of an AI or agentic capability.
The voting proposal must clearly specify:
The capability proposed for activation.
The reason for activation.
The mathematical research objective.
The proposed model or models.
The intended degree of autonomy.
The proposed scope of activity.
Permitted data access.
Permitted external services.
Proposed activation duration.
Anticipated benefits.
Potential risks.
Research integrity implications.
Proposed expenditure and resource limits.
Proposed stopping conditions.
Support configurable voting thresholds, including:
Unanimous approval.
Supermajority approval.
Simple majority approval.
Use unanimous approval of eligible researchers as the conservative initial default unless the research group formally adopts another threshold.
Support configurable quorum requirements.
Record affirmative votes, negative votes, abstentions and non-participation separately.
Non-participation must never automatically be interpreted as approval.
Voting rules must themselves be subject to formal governance.
Prevent retrospective alteration of voting rules to legitimise an otherwise unauthorised activation.
B. Designated research leader governance
Where the research group has formally adopted a designated leader governance model, the authorised leader may approve or reject AI capability activation.
The designated leader must provide a recorded rationale for each approval.
Leadership designation must be established through the group's authorised governance procedure.
Administrative or technical privileges must not automatically confer research governance authority.
The Principal Investigator, system administrator and designated research leader may be different individuals.
### 7.4 AI activation workflow
Implement the following mandatory activation sequence:
A researcher submits an AI activation proposal.
The system records the proposal.
The system identifies the applicable governance model.
The proposal enters the voting or leader-approval process.
The required approval is obtained.
The approval is cryptographically linked to the relevant governance records.
An activation authorisation is issued.
The authorised capability becomes available within the approved scope.
All subsequent AI activity is recorded.
The authorisation expires, is revoked or is explicitly terminated.
The capability returns to its OFF state.
No AI or agentic activity may commence while approval is pending.
An unsuccessful vote, rejected proposal, expired approval or invalid authorisation must leave the capability OFF.
### 7.5 Scope-limited authorisation
AI activation must not constitute unrestricted permission to use AI.
Every authorisation must define:
Project identifier.
Research objective.
Authorised capability.
Permitted researchers.
Permitted agents.
Permitted models and model versions.
Permitted tools.
Permitted datasets.
Permitted workspace access.
Permitted mathematical proof nodes.
Permitted external destinations.
Maximum execution duration.
Maximum number of model calls.
Maximum financial expenditure.
Maximum computational resources.
Permitted degree of autonomy.
Expiration date and time.
Stopping conditions.
Any activity exceeding the approved scope must be blocked and recorded.
Material changes to an approved scope must require renewed governance approval.
### 7.6 Levels of agentic autonomy
Introduce explicitly governed autonomy levels.
Level 0 — Disabled
No AI or agentic assistance is permitted.
Level 1 — Advisory assistance
AI may respond to explicit researcher requests but cannot initiate research activities or modify project records.
Level 2 — Supervised analytical assistance
AI may undertake approved analytical tasks and produce recommendations, subject to human review.
Level 3 — Supervised agentic research
Agents may execute approved multi-stage research workflows, use authorised tools and generate candidate research outputs.
All substantive project modifications require human approval.
Level 4 — Bounded autonomous exploration
Agents may independently explore explicitly authorised mathematical research questions within strict limits.
All activity must be comprehensively recorded.
Agents must not independently declare mathematical results accepted, alter governance rules, publish research or expand their own permissions.
Each increase in autonomy requires explicit governance approval.
The default autonomy level must be Level 0.
### 7.7 Deactivation and emergency controls
Provide immediate mechanisms for:
Individual capability deactivation.
Global AI deactivation.
Session termination.
Agent suspension.
Authorisation revocation.
Cancellation of queued AI tasks.
Termination of background agents.
Revocation of external model access.
Any researcher must be able to invoke an emergency suspension of AI activity where a research integrity or security concern arises.
Resumption must require the appropriate governance approval.
Deactivation must prevent new model calls and terminate or safely suspend active agent workflows wherever technically possible.
Preserve all existing provenance records following deactivation.
Do not permit deletion of AI contribution records merely because the associated capability has been disabled.
### 7.8 Server-side enforcement
Implement governance enforcement at the backend service and execution layers.
Frontend toggles alone are insufficient.
Every AI request must pass through a central AI authorisation gateway that verifies:
Authenticated identity.
Project membership.
Current governance state.
Global AI activation state.
Individual capability activation state.
Valid activation authorisation.
Authorised scope.
Authorisation expiry.
Model and tool permissions.
Resource limits.
Availability of secure provenance recording.
All direct and indirect model calls must use this gateway.
Prevent bypass through:
Direct API requests.
WebSocket messages.
Background workers.
Scheduled jobs.
External integrations.
Alternative model providers.
Agent-to-agent communication.
Sub-agents.
Tool execution.
Client-side model calls.
Cached or previously generated AI outputs.
Automated retry mechanisms.
If governance authorisation cannot be verified, deny the request.
If secure provenance recording is unavailable, deny or suspend the AI operation.
The system must fail closed rather than allow unrecorded or unauthorised AI research activity.


## 8. Persistent front-page AI research activity indicator
### 8.1 Fundamental requirement
Introduce a prominent, persistent and immediately understandable indicator on the Sequent front page and main research dashboard showing whether AI is currently authorised to contribute directly to the mathematical research project.
The indicator must also be visible within the main application navigation header so that researchers can establish the current AI research status without navigating to a separate governance module.
The indicator must be driven by authoritative backend governance and execution records.
It must not rely solely on local frontend state.
### 8.2 AI research activity states
Support the following clearly distinguishable states.
State A — Human-only research
Display:
HUMAN-ONLY RESEARCH — AI OFF
This state indicates that no AI or agentic research capabilities are currently authorised to operate.
Use a neutral or green visual treatment.
Confirm that:
Direct AI mathematical research assistance is disabled.
AI research agents are disabled.
AI-generated mathematical recommendations are disabled.
AI-assisted proof development is disabled.
Background AI research activities are disabled.
This must be the default state on initial installation.
State B — AI activation pending
Display:
AI ACTIVATION PENDING — APPROVAL REQUIRED
Use an amber visual treatment.
Indicate that an AI activation proposal has been submitted but the required governance approval has not yet been obtained.
No associated AI research activity may commence during this state.
State C — AI authorised but idle
Display:
AI RESEARCH ASSISTANCE ENABLED — CURRENTLY IDLE
Use a clearly distinguishable visual treatment.
Indicate that one or more AI research capabilities have received governance approval but no associated AI model or agent is currently executing a research task.
State D — AI actively contributing
Display:
AI ACTIVELY CONTRIBUTING TO RESEARCH
Use a prominent visual treatment that cannot easily be overlooked.
Indicate that an AI model or agent is currently undertaking an authorised research activity.
State E — AI suspended
Display:
AI RESEARCH ASSISTANCE SUSPENDED
Indicate that AI activity has been suspended because of:
Emergency intervention.
Governance revocation.
Security concerns.
Research integrity concerns.
Resource limitations.
Authorisation expiry.
Provenance recording failure.
Other operational restrictions.
State F — AI status unavailable
Display:
AI STATUS UNAVAILABLE — EXECUTION BLOCKED
If the authoritative governance or provenance services cannot be contacted, do not display a misleading AI OFF or AI ON status.
Block AI execution until the authoritative state can be established.
### 8.3 Detailed AI activity information
Allow researchers to expand the front-page indicator to inspect:
Currently authorised AI capabilities.
Currently executing AI capabilities.
Active model providers.
Active model versions.
Active research agents.
Associated research objectives.
Current autonomy levels.
Authorising governance decisions.
Relevant voting outcomes.
Designated leader approvals.
Activation timestamps.
Expiration timestamps.
Responsible researchers.
Number of active AI sessions.
Number of completed AI sessions.
Current resource consumption.
Current financial expenditure.
Associated AI Contribution Ledger records.
Provide direct links to the relevant governance and provenance records.
### 8.4 Distinguish direct research assistance from supporting AI activity
Clearly distinguish between:
AI contributing directly to mathematical discovery.
AI assisting mathematical proof development.
AI assisting mathematical formalisation.
AI assisting literature discovery or interpretation.
AI assisting research administration.
AI assisting manuscript preparation.
AI assisting communication or summarisation.
All such AI capabilities remain subject to the previously specified governance requirements.
However, the front-page indicator must make it particularly clear when AI is directly contributing to the mathematical substance of the research.
Where administrative AI is enabled but direct mathematical AI assistance is disabled, display this distinction explicitly.
### 8.5 Historical AI involvement indicator
In addition to the current AI activity indicator, provide a persistent project-level historical AI involvement indicator.
For example:
No recorded AI research involvement.
AI research assistance previously used.
AI research assistance currently authorised.
AI research assistance currently active.
AI involvement history incomplete or externally unverified.
Turning AI OFF must not create the misleading impression that the project has never received AI assistance.
Provide access to the complete historical AI contribution record.
### 8.6 Real-time status updates
Update the front-page indicator in real time using authenticated WebSocket connections or an equivalent secure mechanism.
Ensure consistent status across:
Researcher workspaces.
Browser sessions.
Devices.
Administrative interfaces.
Research leader interfaces.
Record all changes to AI activation and execution states in the audit system.


## 9. Comprehensive AI contribution recording and research provenance
### 9.1 Fundamental requirement
Create a dedicated, comprehensive, secure AI Contribution Ledger.
The ledger must make it possible to reconstruct the observable direct and indirect contributions made by AI systems to the mathematical research project.
The purpose is to support:
Research integrity.
Academic transparency.
Mathematical reproducibility.
Authorship and attribution assessments.
Journal disclosure requirements.
Peer review.
Institutional research audits.
Funding body reporting.
Independent investigation of mathematical claims.
Assessment of the extent of human and AI involvement.
The system must record AI contributions regardless of whether they are subsequently accepted, rejected, modified, abandoned or incorporated into the final research.
### 9.2 AI session records
Every authorised AI session must have a unique session identifier.
Record:
Project identifier.
Session identifier.
Associated governance proposal.
Associated approval decision.
Voting outcome or leader approval.
Activation authorisation identifier.
Authorised capability.
Approved autonomy level.
Initiating researcher.
Participating researchers.
Agent identifiers.
Model providers.
Model names.
Available model version identifiers.
Model configuration parameters.
Session start and end times.
Session termination reason.
Approved scope.
Actual scope of activity.
Resource consumption.
Financial expenditure.
Associated mathematical objectives.
Associated workspaces.
Associated proof nodes.
Associated research outputs.
### 9.3 Complete model interaction recording
For every model interaction, record all observable and available information necessary to understand the interaction and its contribution.
Include:
Unique interaction identifier.
Parent session identifier.
Parent agent identifier.
Parent interaction identifier.
Timestamp.
Initiating human or agent.
Model provider and model identifier.
Available model version.
System instructions supplied by Sequent.
Developer instructions supplied by Sequent.
User prompts.
Agent-generated prompts.
Context supplied to the model.
Retrieved literature.
Retrieved mathematical references.
Retrieved Lean and Mathlib material.
Relevant workspace context.
Uploaded or referenced files.
Tool definitions supplied to the model.
Model-generated tool calls.
Tool arguments.
Tool responses.
Complete observable model responses.
Structured outputs.
Generated mathematical statements.
Generated mathematical code.
Generated proof strategies.
Generated recommendations.
Generated counterexamples.
Generated criticisms.
Available provider response metadata.
Error messages.
Retry attempts.
Token consumption.
Execution duration.
Output hashes.
Do not replace original interaction records with summaries.
Summaries may be generated as additional records but must never substitute for the underlying evidence.
Do not claim access to private model reasoning, hidden chain-of-thought or provider-internal processes that are not exposed by the model provider.
Record available reasoning summaries, explanations and other observable outputs where provided, and explicitly identify any unavailable information.
### 9.4 Agentic execution provenance
For multi-stage or autonomous agent workflows, additionally record:
Initial task definition.
Agent configuration.
Agent-generated plans.
Observable planning outputs.
Task decomposition.
Sub-agent creation.
Sub-agent assignments.
Agent-to-agent communications.
Delegated tasks.
Tool selection.
Tool execution.
Intermediate research artefacts.
Mathematical hypotheses considered.
Candidate mathematical strategies.
Failed approaches.
Successful approaches.
Research decisions proposed by agents.
Human interventions.
Human approval checkpoints.
Changes to agent plans.
Resource-limit violations.
Scope violations.
Termination conditions.
Construct a machine-readable provenance graph linking these events.
It must be possible to trace a final AI-assisted mathematical result back through the recorded agent workflow and the relevant model interactions.
### 9.5 Mathematical contribution attribution
Introduce granular provenance tracking for every mathematical research artefact.
This includes:
Theorems.
Lemmas.
Conjectures.
Definitions.
Mathematical constructions.
Proof strategies.
Proof fragments.
Counterexamples.
Mathematical assumptions.
Lean declarations.
Lean tactics.
Literature discoveries.
Research notes.
Dependency relationships.
Research decisions.
Publication text.
Support provenance classifications such as:
Human-generated.
AI-generated.
Human-generated with AI assistance.
AI-generated and subsequently modified by a human.
Human-generated and subsequently modified by AI.
Joint human and AI development.
AI-suggested and independently reconstructed by a human.
AI-generated and formally verified.
External literature-derived.
Deterministically computer-generated.
Mixed or uncertain provenance.
Unknown or externally unverified provenance.
Do not infer human authorship solely from the fact that a human saved or approved an artefact.
Maintain original AI outputs alongside subsequent human modifications.
Provide version histories and differences showing how AI-generated material was incorporated, revised or rejected.
Formal verification must not erase or alter the recorded AI provenance of a mathematical result.
### 9.6 Contribution adoption tracking
For each AI-generated contribution, record whether it was:
Viewed.
Considered.
Accepted without modification.
Accepted with modification.
Partially incorporated.
Independently reconstructed.
Rejected.
Superseded.
Abandoned.
Identified as mathematically incorrect.
Identified as a hallucination.
Identified as unsupported by its cited literature.
Require researchers to record an appropriate adoption decision when incorporating substantive AI-generated material into the project.
Allow researchers to explain the rationale for accepting or rejecting an AI contribution.
Record the identity and timestamp of each such decision.
### 9.7 Provenance propagation
AI provenance must propagate through derived mathematical artefacts.
For example, if an AI-generated lemma contributes to a subsequent human-developed theorem, the provenance system must retain the relationship between the theorem and the AI-assisted lemma.
Do not automatically classify every downstream result as AI-generated.
Instead, distinguish:
Direct AI contribution.
Indirect AI contribution.
AI-assisted prerequisite.
Human modification.
Independent human verification.
Formal mathematical verification.
Provide a visual provenance graph showing these relationships.
### 9.8 AI-generated literature and citation integrity
For every AI-generated citation or literature recommendation:
Record the original model output.
Identify the claimed source.
Verify the source exists where possible.
Record DOI, arXiv identifier or other persistent identifier.
Record the exact source version where available.
Identify relevant theorem or page references.
Distinguish verified references from unverified references.
Identify fabricated or incorrect references.
Record subsequent researcher verification.
Never silently replace a fabricated AI citation with a genuine citation without preserving the original error record.
### 9.9 External AI contributions
Recognise that researchers may use AI systems outside Sequent.
Provide a facility for researchers to declare and import external AI contributions, including:
External model conversations.
Prompt and response records.
AI-generated mathematical code.
AI-generated mathematical arguments.
AI-assisted literature searches.
External agent execution records.
Mark such records as externally supplied.
Distinguish independently verifiable records from researcher declarations.
Do not claim that Sequent can automatically detect or comprehensively record AI use occurring outside its controlled environment.
Provide appropriate research integrity declarations and reporting mechanisms for such external activity.


## 10. Security and immutability of AI contribution records
### 10.1 Dedicated provenance infrastructure
Replace the existing editable JSON-based audit architecture with a robust, transactional and tamper-evident provenance infrastructure.
Use PostgreSQL for structured records and appropriate secure object storage for large interaction records, mathematical artefacts and supporting files.
Implement:
Append-only event recording.
Cryptographic hash chaining.
Digital signatures.
Secure timestamps.
Merkle-tree-based integrity verification where appropriate.
External cryptographic anchoring.
Immutable or write-once archival storage.
Encryption at rest.
Encryption in transit.
Secure key management.
Independent backup systems.
Disaster recovery.
Integrity verification procedures.
Prevent ordinary researchers, administrators, AI agents and application services from silently rewriting historical contribution records.
Corrections must be appended as new records referencing the original records.
### 10.2 Transactional recording
Ensure that AI-generated outputs cannot become available for project use unless the associated provenance records have been securely committed.
Record the intended model invocation before execution.
Record the resulting output, error or termination state after execution.
If the application crashes during an AI interaction, retain the original invocation record and identify the interaction as incomplete until reconciled.
Prevent retries from overwriting earlier interaction records.
### 10.3 Access controls
Implement granular access controls for AI contribution records.
Distinguish between:
Researcher access.
Designated research leader access.
Principal Investigator access.
Research integrity officer access.
System administrator access.
Institutional auditor access.
External peer reviewer access.
Journal editor access.
Technical administration must not automatically confer unrestricted access to confidential research content.
Record all access to sensitive provenance records.
Provide controlled, read-only external review access where authorised.
### 10.4 Confidentiality and retention
Support configurable research data retention policies consistent with institutional, contractual and legal requirements.
Prevent unauthorised disclosure of:
Unpublished mathematical discoveries.
Confidential research communications.
Private researcher assessments.
Intellectual property.
Personal data.
API credentials.
Authentication secrets.
Preserve complete research-relevant provenance while excluding authentication secrets and unrelated sensitive information from model contexts wherever possible.
Where lawful redaction or deletion is necessary, preserve an auditable record of the action and clearly identify any resulting limitations on provenance completeness.
Do not silently delete research provenance.


## 11. Academic reporting and AI disclosure
Create a dedicated AI Contribution Reporting module.
This module must enable researchers to generate comprehensive reports concerning AI involvement in the research project.
### 11.1 Project-wide AI contribution report
Include:
All authorised AI capabilities.
Activation and deactivation dates.
Governance decisions.
Voting outcomes.
Designated leader approvals.
AI providers and models used.
Number of AI sessions.
Number of model interactions.
Number of agentic workflows.
Types of mathematical assistance provided.
AI-generated mathematical statements.
AI-generated proof fragments.
AI-generated Lean code.
AI-assisted literature discoveries.
AI-generated counterexamples.
AI-generated research strategies.
AI contributions accepted.
AI contributions rejected.
AI contributions modified by researchers.
AI contributions incorporated into published results.
Relevant human verification procedures.
Relevant Lean verification procedures.
Known limitations of the provenance records.
Declared external AI use.
### 11.2 Theorem-specific contribution report
For any theorem, lemma or mathematical result, generate a report identifying:
Original mathematical statement.
Current mathematical statement.
Human contributors.
Direct AI contributions.
Indirect AI contributions.
Relevant AI sessions.
Relevant model interactions.
Relevant literature.
Mathematical dependencies.
AI-generated proof fragments.
Human modifications.
Formal verification evidence.
Independent review evidence.
Contribution adoption decisions.
### 11.3 Publication-specific contribution report
For every proposed publication, identify all AI involvement associated with:
Mathematical discovery.
Literature retrieval.
Mathematical argument development.
Formal proof development.
Lean code generation.
Mathematical verification assistance.
Research methodology.
Manuscript drafting.
Manuscript editing.
Figure and table generation.
Publication preparation.
Generate configurable AI disclosure statements suitable for adaptation to individual journal requirements.
Do not assume that all journals have identical AI disclosure policies.
Require human approval of all generated disclosure statements.
### 11.4 Reporting formats
Support export in:
PDF.
Markdown.
HTML.
JSON.
CSV.
Machine-readable provenance formats, including W3C PROV-compatible representations where practical.
Provide:
Human-readable executive summaries.
Detailed contribution reports.
Complete underlying evidence packages.
Cryptographic integrity manifests.
Independent verification instructions.
Support restricted external disclosure packages that protect unrelated confidential research information while preserving the evidence necessary for meaningful academic review.
Clearly identify redactions and omitted material.
### 11.5 Quantification of AI contributions
Provide descriptive statistics concerning AI activity and contribution adoption.
Do not present token counts, lines of generated code, interaction counts or numbers of accepted suggestions as definitive measures of intellectual contribution.
Avoid misleading percentage claims about the extent of AI authorship.
Where quantitative indicators are provided, explain their methodology and limitations.
The system must support nuanced assessments of mathematical and intellectual contribution.


## 12. Multi-provider foundation model architecture
### 12.1 Fundamental requirement
Replace the existing dependency on a single AI model provider with a flexible, extensible, multi-provider foundation model architecture.
Enable the research group to select between leading foundation model families and specific model versions.
Initially support:
Google
Gemini model family.
Available advanced reasoning models.
Available multimodal models.
Available embedding models.
OpenAI
Models available through the OpenAI API, including foundation models associated with the ChatGPT product family where API access is supported.
Available advanced reasoning models.
Available multimodal models.
Available embedding models.
Anthropic
Claude model family.
Available advanced reasoning models.
Available multimodal models.
Additional leading foundation model providers
Implement an extensible provider architecture capable of supporting other leading foundation model families, including where appropriate:
xAI Grok.
DeepSeek.
Mistral AI.
Meta Llama.
Alibaba Qwen.
Other emerging high-capability foundation models.
Support both externally hosted models and appropriately configured locally hosted or institutionally hosted models.
Do not assume that every provider supports identical capabilities.
### 12.2 Dynamic foundation model catalogue
Create a centrally managed model catalogue.
For each available model, record:
Provider.
Model family.
Model name.
Exact API model identifier.
Available version identifier.
Release information.
Availability status.
Deprecation status.
Supported capabilities.
Context window.
Input modalities.
Output modalities.
Tool-calling support.
Structured output support.
Reasoning capabilities.
Embedding capabilities.
Applicable usage costs.
Data retention considerations.
Privacy considerations.
Deployment location where known.
Institutional approval status.
Retrieve current model availability from official provider APIs and documentation wherever possible.
Where automated discovery is unavailable, support verified administrative catalogue updates.
Do not invent model names, versions, capabilities or performance characteristics.
### 12.3 Identification of leading foundation models
Provide a facility for identifying additional high-capability foundation models suitable for mathematical research.
Consider:
Advanced mathematical reasoning performance.
Formal mathematical proof performance.
Lean code generation performance.
Scientific reasoning performance.
Long-context capabilities.
Mathematical literature interpretation.
Reliability.
Hallucination rates where credible evidence exists.
Tool-use capabilities.
Reproducibility.
Computational efficiency.
Cost.
Data protection.
Institutional suitability.
Where comparative benchmark information is available, display the source, evaluation date and methodology.
Do not claim that a particular model is universally the most powerful merely because it performs strongly on a particular benchmark.
Permit the model catalogue to evolve as new foundation models become available.
Newly discovered models must not automatically receive permission to participate in research.


## 13. Model selection and version-selection submenus
### 13.1 Model selection interface
Create a dedicated Foundation Model Selection interface.
Provide a hierarchical selection structure:
Model provider.
Model family.
Model version.
Model configuration.
Permitted research capabilities.
Authorisation status.
For example:
Google Gemini
Available Gemini model versions.
Available reasoning configurations.
Available multimodal configurations.
OpenAI / ChatGPT model family
Available OpenAI API model versions.
Available reasoning configurations.
Available multimodal configurations.
Anthropic Claude
Available Claude model versions.
Available reasoning configurations.
Available multimodal configurations.
Additional foundation models
Available providers.
Available model families.
Available model versions.
Populate these menus dynamically from the verified model catalogue rather than relying on permanently hard-coded model lists.
### 13.2 Model information panel
When a researcher selects a model version, display:
Model description.
Available capabilities.
Mathematical research suitability.
Context limitations.
Estimated usage costs.
Data handling considerations.
Available reasoning settings.
Tool-use support.
Model version information.
Governance approval status.
Availability within the current project.
Clearly distinguish:
Available model.
Institutionally permitted model.
Project-approved model.
Currently authorised model.
Currently executing model.
### 13.3 Capability-specific model selection
Allow the research group to select different approved models for different mathematical research functions.
For example:
Mathematical literature interpretation.
Mathematical reasoning.
Proof strategy generation.
Counterexample analysis.
Lean formalisation assistance.
Mathematical criticism.
Research summarisation.
Publication preparation.
Embedding generation.
Do not require the entire application to use a single model provider.
Each selected model must remain subject to the relevant governance authorisation.
### 13.4 Governance of model selection
Selecting a model from a menu must not automatically authorise its use.
The research group must approve the proposed model or model version through its authorised governance procedure.
Where an existing authorisation explicitly permits a defined set of models, researchers may select between those models within the approved scope.
Otherwise, switching to a different provider, model family or model version requires renewed approval.
Record:
Proposed model.
Selected version.
Reason for selection.
Relevant governance decision.
Approval period.
Permitted capabilities.
Applicable resource limits.
### 13.5 Model version pinning
Where providers support version-pinned models, use exact model version identifiers for authorised research sessions.
Record the exact model identifier used for every interaction.
Do not silently upgrade to a newer model version during an approved research session.
Do not silently substitute another model when an approved model becomes unavailable.
If a provider exposes only a rolling model alias, explicitly record this limitation and the available provider metadata.
Where an approved model is discontinued, require an appropriate governance decision before replacing it.
### 13.6 Multi-model mathematical research
Provide optional, separately governed functionality enabling researchers to submit the same mathematical research question to multiple approved foundation models.
Support:
Parallel mathematical analysis.
Comparison of proof strategies.
Comparison of mathematical assumptions.
Independent criticism.
Counterexample comparison.
Lean code comparison.
Identification of disagreements.
Identification of unsupported consensus.
Record every model's contribution independently.
Do not treat agreement between multiple AI models as mathematical proof.
Where one model evaluates or modifies another model's output, record the complete contribution chain.
Multi-model orchestration must remain disabled by default.
### 13.7 Model provider security
Implement provider-specific adapters with:
Secure API credential management.
Request validation.
Response validation.
Rate limiting.
Cost tracking.
Timeout handling.
Error handling.
Model availability monitoring.
Secure provenance recording.
Prevent direct browser-to-provider model calls that bypass the central AI authorisation gateway.
Ensure that all model providers are subject to the same governance and provenance requirements.
Do not assume that a researcher's subscription to ChatGPT, Claude or Gemini automatically includes the API access required by Sequent.
Clearly identify any separate API credentials, billing arrangements or institutional agreements required.


## 14. Mathematical literature and knowledge intelligence
Implement a comprehensive mathematical literature ingestion and retrieval infrastructure.
Integrate, subject to available access rights and API terms:
arXiv.
OpenAlex.
Crossref.
zbMATH Open.
MathSciNet.
Lean Mathlib.
Relevant institutional repositories.
Researcher-supplied publications.
Support:
Scheduled metadata synchronisation.
Incremental indexing.
DOI resolution.
Citation deduplication.
Author identification.
ORCID integration.
Mathematical subject classification.
Publication version tracking.
Retraction and correction tracking.
Full-text ingestion where permitted.
Mathematical notation preservation.
LaTeX extraction.
Mathematical theorem indexing.
Lean declaration indexing.
Distinguish ordinary deterministic literature retrieval from AI-powered literature interpretation.
Deterministic literature ingestion and search may operate without AI activation.
AI-powered embedding generation, theorem extraction, summarisation and interpretation must comply with all AI governance and provenance requirements.
### 14.1 Structured mathematical knowledge extraction
Implement facilities to represent:
Theorem statements.
Definitions.
Hypotheses.
Mathematical assumptions.
Conclusions.
Proof strategies.
Supporting lemmas.
Dependencies.
Counterexamples.
Applicability conditions.
Corresponding Lean declarations.
Maintain source-level traceability.
AI-extracted mathematical knowledge must remain explicitly identified as AI-extracted until appropriately reviewed.
### 14.2 Advanced retrieval-augmented generation
Upgrade the existing RAG system to support:
Hybrid lexical and semantic retrieval.
Mathematical notation-aware retrieval.
Theorem statement matching.
Hypothesis matching.
Citation graph traversal.
Dependency-aware retrieval.
Query decomposition.
Retrieval reranking.
Source quality assessment.
Retrieval confidence indicators.
Context relevance assessment.
Identification of conflicting mathematical results.
Require source-grounded responses.
Explicitly distinguish established mathematical results, speculative suggestions, unverified interpretations and AI-generated conjectures.
Do not allow the RAG system to present unsupported mathematical assertions as established facts.


## 15. Advanced mathematical research assistance
Implement optional, individually governed AI research capabilities for:
### 15.1 Mathematical premise analysis
Identify:
Required hypotheses.
Missing assumptions.
Implicit assumptions.
Boundary conditions.
Domain restrictions.
Potentially incompatible assumptions.
### 15.2 Mathematical strategy exploration
Generate alternative research strategies and proof pathways.
For each proposed approach, identify:
Relevant mathematical disciplines.
Supporting literature.
Required lemmas.
Necessary assumptions.
Known obstacles.
Potential counterexamples.
Formalisation requirements.
Reasons the approach may fail.
### 15.3 Cross-domain mathematical analogy
Identify potentially useful structural relationships across mathematical disciplines.
Distinguish rigorous mathematical correspondences from heuristic analogies.
Require human evaluation before incorporating proposed analogies into accepted mathematical arguments.
### 15.4 Counterexample analysis
Implement tools for identifying:
Incorrect generalisations.
Missing hypotheses.
Degenerate cases.
Boundary cases.
Contradictory assumptions.
Potential counterexamples.
Where possible, support deterministic computational checking of candidate counterexamples.
### 15.5 Mathematical criticism
Provide AI-assisted critical review that actively challenges proposed arguments.
Identify:
Unsupported inferential steps.
Circular reasoning.
Invalid assumptions.
Misapplied theorems.
Unresolved proof obligations.
Potential hallucinations.
Mathematical inconsistencies.
### 15.6 Multi-agent mathematical research
Implement an optional, tightly governed multi-agent architecture supporting specialist roles such as:
Literature researcher.
Mathematical premise analyst.
Proof strategy explorer.
Counterexample investigator.
Lean formalisation assistant.
Mathematical critic.
Dependency analyst.
Research synthesis assistant.
Each agent must have an explicit role, limited permissions, bounded execution scope and individually traceable activity.
Sub-agents must inherit applicable restrictions from their parent authorisations.
Agents must not independently expand their authority.
All agentic capabilities must remain OFF by default and subject to the governance requirements in Section 7.


## 16. Lean 4 formal verification
Make Lean 4 formal verification central to Sequent's mathematical reliability architecture.
### 16.1 Authoritative verification workflow
Prevent users from directly assigning formally verified status to mathematical nodes through ordinary node-editing APIs.
Introduce distinct mathematical states, including:
Proposed.
Conjectured.
Under investigation.
Informally argued.
Formalisation in progress.
Formal verification pending.
Formally verified.
Independently reviewed.
Accepted by the research group.
Blocked.
Invalidated.
Abandoned.
Literature-established.
Keep formal verification, human mathematical acceptance and research provenance as separate dimensions.
A formally verified AI-generated result must retain its AI provenance classification.
### 16.2 Lean execution infrastructure
Implement isolated, resource-limited Lean execution environments.
Use pinned Lean and Mathlib versions.
Provide:
Sandboxed execution.
Restricted filesystem access.
Restricted network access.
CPU limits.
Memory limits.
Execution timeouts.
Process isolation.
Controlled dependency installation.
Reproducible build environments.
Prevent arbitrary Lean submissions from compromising the application server.
### 16.3 Verification integrity
Implement robust verification of:
Intended theorem statements.
Actual compiled theorem declarations.
Proof completeness.
Imported dependencies.
Trusted axioms.
Unapproved axioms.
Placeholder proofs.
Unsafe or disallowed constructs.
Environmental consistency.
Do not rely solely on keyword or regular-expression scanning.
Use appropriate Lean environment inspection and axiom dependency analysis.
Distinguish legitimate trusted foundational axioms from unauthorised assumptions introduced to bypass proof obligations.
Record:
Exact Lean source.
Source hash.
Lean version.
Mathlib version and commit.
Dependency information.
Compilation output.
Verification timestamp.
Verification environment.
Verification result.
### 16.4 Researcher workspace improvements
Provide:
Integrated Lean editor.
Syntax highlighting.
Compiler diagnostics.
Proof state inspection.
Goal inspection.
Interactive tactic development.
Mathlib declaration lookup.
Source version comparison.
Proof regression testing.
AI-generated Lean code, tactic suggestions and proof repair must be individually governed AI capabilities.
Deterministic Lean compiler and language-server functionality must remain available without AI activation.
### 16.5 Independent mathematical review
Introduce formal peer-review workflows.
Allow authorised researchers to assess whether a formally verified Lean statement accurately represents the intended mathematical proposition.
Recognise that successful Lean compilation does not independently establish that the correct mathematical question has been formalised.
Record all review decisions.


## 17. Mathematical dependency graph and proof intelligence
Upgrade the existing Mind Map into a comprehensive mathematical research dependency system.
Preserve:
Existing node types.
Existing relationship types.
Node editing.
Graph filtering.
Graph navigation.
Researcher attribution.
Dependency-cycle protection.
Status propagation.
Research frontier identification.
Research task claiming.
Add:
Automatic formal dependency extraction from Lean.
Dependency versioning.
Alternative proof pathways.
AND/OR dependency structures.
Critical-path analysis.
Research bottleneck identification.
Downstream impact analysis.
Dependency invalidation.
Proof regression propagation.
Mathematical assumption tracking.
Contradiction tracking.
Research approach comparison.
Dead-end documentation.
Research effort estimation.
Research task prioritisation.
Provide visual distinctions between:
Human-generated nodes.
AI-generated nodes.
AI-assisted nodes.
Literature-derived nodes.
Formally verified nodes.
Informally established nodes.
Unresolved mathematical nodes.
Provide a separate provenance overlay showing AI contribution relationships.
Deterministic graph algorithms may operate without AI activation.
AI-generated graph recommendations, mathematical relationship suggestions and research prioritisation must remain subject to explicit governance approval.


## 18. Vector space and mathematical visualisation
Upgrade the existing Vector Space module.
Implement:
Production-grade vector indexing.
Embedding model version tracking.
Batch embedding generation.
Embedding caching.
Incremental vector updates.
Similarity search.
Hybrid search.
Genuine UMAP projection.
Genuine t-SNE projection.
Reproducible projection parameters.
Mathematical subject clustering.
Dynamic query projection.
Similarity heatmaps.
Citation relationship visualisation.
Mathematical concept relationship visualisation.
Retrieval gap identification.
Clearly distinguish calculated visualisations from illustrative or seeded coordinates.
Identify the embedding model and data version used to produce each visualisation.
AI-powered embedding operations must require appropriate AI governance approval.
Existing AI-derived embeddings must retain their provenance.
Provide a non-AI lexical search alternative when AI-powered retrieval is disabled.


## 19. Team governance and competency assessment
Preserve and improve the existing Team and Self-Assessment module.
Implement:
Formal leadership designation.
Configurable governance procedures.
Research proposals.
Voting.
Quorum enforcement.
Decision registers.
Conflict-of-interest declarations.
Governance history.
Research responsibility assignment.
Preserve:
Confidence-weighted assessments.
Brier score calculations.
Edge-case calibration.
Blind-spot journals.
SOLO competency assessment.
Personal concept maps.
Team capability gap analysis.
Improve mathematical diagnostic quality through expert-reviewed question banks.
AI-generated assessments and AI-assisted competency analysis must be separately governed capabilities.
Protect private researcher assessments from unauthorised access.
Do not expose private assessment content to AI models without explicit researcher consent and appropriate project governance approval.
Ensure competency scores are not represented as definitive measures of mathematical ability.


## 20. Collaboration and research management
Improve the existing Communications and Workspace modules.
Implement:
Real-time communication.
Threaded discussions.
Direct messages.
Mathematical notation rendering.
File attachments.
Research-linked discussions.
Notification management.
Research task assignment.
Milestone tracking.
Individual contribution histories.
Version comparison.
Research decision registers.
Peer-review workflows.
Research conflict identification.
Dependency change notifications.
Provide actual Git-based collaborative development.
Implement:
Individual research branches.
Staged contributions.
Pull requests.
Merge requests.
Code review.
Merge conflict handling.
Commit history.
Branch protection.
Verification checks.
Researcher attribution.
Do not represent a database status change as a successful Git merge.
Preserve AI provenance when mathematical material is transferred between workspaces, branches, commits and merged contributions.


## 21. Comprehensive research time accounting
### 21.1 Total project research hours counter
Introduce a prominent counter on the main project Overview page displaying the cumulative number of human researcher-hours contributed to the mathematical research project.
Display:
TOTAL HUMAN RESEARCH HOURS
The counter must represent the combined research time contributed by all participating researchers.
For example, if five researchers each contribute ten hours, the total project research time is fifty researcher-hours.
Do not confuse cumulative researcher-hours with elapsed calendar time.
### 21.2 Separate time accounting categories
Maintain separate counters for:
Total human researcher-hours.
Individual researcher-hours.
Total elapsed project duration.
Collaborative meeting hours.
Mathematical investigation hours.
Literature research hours.
Formal proof development hours.
Lean formalisation hours.
Mathematical review hours.
Research administration hours.
Publication preparation hours.
AI-assisted human research hours.
Human-only research hours.
AI model execution time.
Agentic workflow execution time.
Deterministic computational execution time.
Do not add AI execution time to human researcher-hours.
Provide clear explanations of each measurement.
### 21.3 Research session timer
Provide each researcher with a research session timer.
Support:
Start session.
Pause session.
Resume session.
End session.
Select research activity category.
Associate session with mathematical objectives.
Associate session with proof nodes.
Associate session with research tasks.
Add session notes.
Display the current session duration within the researcher workspace.
Allow researchers to record research undertaken outside the application, including:
Mathematical work on paper.
Offline literature reading.
Research meetings.
External formalisation work.
Independent mathematical investigation.
Mark manually entered records appropriately.
### 21.4 Automatic time recording
Where appropriate, support automatic recording of active application-based research sessions.
Implement configurable inactivity detection.
Do not count an unattended browser tab as continuous human research activity.
Do not infer that all computer interaction represents productive mathematical research.
Avoid intrusive monitoring mechanisms such as:
Continuous screenshots.
Keystroke recording.
Webcam monitoring.
Unnecessary personal surveillance.
Give researchers appropriate visibility and control over their recorded time.
### 21.5 Concurrent activity handling
Prevent double counting where an individual researcher:
Opens multiple browser tabs.
Uses multiple devices.
Participates in overlapping research sessions.
Works on multiple mathematical tasks simultaneously.
Permit simultaneous contributions by different researchers to count independently toward total researcher-hours.
Clearly distinguish meeting duration from aggregate participant-hours.
### 21.6 Time record integrity
For each research time record, store:
Researcher identifier.
Project identifier.
Session identifier.
Start time.
End time.
Paused duration.
Recorded research duration.
Activity category.
Associated mathematical objectives.
Associated proof nodes.
Recording method.
AI activation state during the session.
Actual AI assistance received during the session.
Relevant AI session references.
Researcher notes.
Subsequent corrections.
Distinguish AI being available from AI actually contributing to a research session.
Corrections must be auditable.
### 21.7 Research time visualisation
Provide dashboards displaying:
Cumulative research hours over time.
Weekly research hours.
Monthly research hours.
Individual researcher contributions.
Research hours by mathematical discipline.
Research hours by proof node.
Research hours by research approach.
Research hours by activity category.
Human-only research hours.
AI-assisted human research hours.
AI execution time.
Allow filtering by researcher, date range, mathematical objective and research activity.
Provide export facilities for institutional reporting and research management.
Do not represent time spent as a definitive measure of intellectual contribution or mathematical authorship.


## 22. Research audit and integrity infrastructure
Extend the existing Audit Log into a comprehensive research audit system.
Record:
Authentication events.
Permission changes.
Governance changes.
Research proposals.
Voting events.
Leadership decisions.
Mathematical node changes.
Dependency changes.
Workspace changes.
Research communications.
Formal verification events.
Research review decisions.
AI activation proposals.
AI activation decisions.
AI deactivation events.
AI session references.
Agent execution references.
AI scope violations.
Publication decisions.
External integration events.
Audit record access.
Security incidents.
Integrate the general research audit log with the dedicated AI Contribution Ledger.
Implement:
Advanced filtering.
Full-text search.
Chronological reconstruction.
Cryptographic verification.
Export facilities.
Independent integrity checking.
External anchoring.
Tamper detection.
Administrative alerts.
Avoid duplicating sensitive interaction contents unnecessarily across multiple audit systems.
Use cryptographically verifiable references to the authoritative contribution records.


## 23. External publishing and reproducibility
Replace dry-run publishing adapters with genuine integrations, where credentials and permissions are available, for:
GitHub.
OSF.
Zenodo.
Figshare.
Implement:
Real branch creation.
Real pull request creation.
Research milestone releases.
Preprint staging.
Research data deposits.
Archival deposits.
DOI registration or reservation where supported.
Publication status tracking.
Error handling.
Retry mechanisms.
Idempotent publication operations.
Require explicit human publication approval.
AI agents must never independently publish research externally.
Every publication package should support inclusion of:
Mathematical research summary.
Verified mathematical results.
Lean source files.
Lean version information.
Mathlib version information.
Researcher attribution.
ORCID identifiers.
Supporting literature.
Research methodology.
Mathematical dependencies.
Reproducibility instructions.
Research provenance.
AI contribution disclosure.
Relevant AI Contribution Ledger evidence.
Cryptographic integrity manifests.
Provide a reproducibility package that allows authorised external researchers to reconstruct the formal verification environment.
Do not permit publication of a package whose AI disclosure records are known to be incomplete without an explicit, recorded human decision acknowledging the limitation.


## 24. Quick Publish and mathematical research priority recording
### 24.1 Fundamental objective
Introduce a prominent QUICK PUBLISH — ESTABLISH RESEARCH PRIORITY facility.
Its purpose is to enable the research group to rapidly establish a durable, independently timestamped and appropriately accessible record of its latest mathematical research findings.
The facility should support the establishment of evidence of:
Mathematical discovery.
Mathematical research priority.
Original mathematical conjectures.
Newly identified mathematical relationships.
Mathematical proof strategies.
Intermediate mathematical results.
Formally verified mathematical results.
Research methodologies.
Original mathematical constructions.
Research progress at a particular date.
The objective is to enable other researchers to identify and cite the group's earlier research contributions and, where applicable, allow those contributions to constitute relevant prior art.
Do not guarantee that a timestamped record automatically establishes legal priority, patent prior art or universally recognised academic priority.
These matters depend on the nature, accessibility, substance and circumstances of the disclosure.
### 24.2 Quick Publish interface
Provide a clearly visible Quick Publish button on:
The main project Overview page.
The mathematical Mind Map.
Individual mathematical proof nodes.
Research milestone pages.
The Publishing module.
Allow researchers to select:
The entire current research milestone.
A specific theorem.
A specific lemma.
A specific conjecture.
A mathematical construction.
A mathematical research strategy.
A selected group of related mathematical results.
A formalisation milestone.
A research progress report.
The interface should provide a streamlined workflow without bypassing research governance.
### 24.3 Publication package preparation
Automatically assemble a proposed publication package from existing research records.
Include, where applicable:
Research project title.
Publication title.
Research authors.
Researcher affiliations.
ORCID identifiers.
Research objective.
Mathematical statements.
Relevant mathematical assumptions.
Current mathematical status.
Supporting mathematical arguments.
Relevant proof dependencies.
Relevant literature references.
Associated Lean source files.
Formal verification evidence.
Research version identifier.
Git commit reference.
Research creation timestamps.
Publication preparation timestamp.
Research provenance.
Relevant AI contribution disclosure.
Cryptographic content hashes.
Use deterministic compilation of existing records wherever possible.
If AI is used to draft, summarise or otherwise prepare publication content, that AI capability must be separately authorised and comprehensively recorded.
Quick Publish must remain functional when all AI capabilities are disabled.
### 24.4 Mathematical status labelling
Every published mathematical result must be accurately classified.
Clearly distinguish:
Original conjecture.
Research hypothesis.
Preliminary observation.
Proposed mathematical argument.
Informal proof.
Incomplete formalisation.
Formally verified theorem.
Independently reviewed theorem.
Literature-derived result.
Unresolved mathematical question.
Do not present an unverified conjecture as an established theorem merely because it has been published.
Do not permit Quick Publish to bypass mathematical verification status controls.
### 24.5 Publication governance
The Quick Publish facility must be controlled by the existing authorised research governance model.
Collective researcher governance
Where collective governance applies:
A researcher prepares a Quick Publish proposal.
The exact proposed publication package is frozen.
Eligible researchers are notified.
Researchers review the proposed disclosure.
Researchers vote.
The required approval threshold and quorum are evaluated.
Publication proceeds only after valid approval.
Designated leader governance
Where designated leader governance applies:
A researcher prepares a Quick Publish proposal.
The exact proposed publication package is frozen.
The designated leader reviews the proposed disclosure.
The leader approves or rejects publication.
The leader's decision and rationale are recorded.
Publication proceeds only after valid approval.
The Quick Publish button must not allow an ordinary researcher to bypass these procedures.
System administrators and AI agents must not acquire publication authority merely through technical access.
### 24.6 Rapid approval workflow
Implement an expedited publication approval procedure.
Provide:
Immediate researcher notifications.
Rapid review facilities.
Clearly presented publication summaries.
Access to the complete proposed publication package.
Recorded approval decisions.
Configurable voting deadlines.
Real-time voting progress.
Immediate publication following valid approval.
The expedited workflow must not silently lower voting thresholds or remove governance requirements.
A deadline expiring without sufficient approval must not result in automatic publication.
### 24.7 Exact-content approval
Cryptographically hash the proposed publication package before approval.
Bind governance approval to the exact approved content hash.
If the mathematical statements, authorship, AI disclosure, attachments or other substantive content change after approval, require renewed approval.
Prevent publication of materially different content under an earlier authorisation.
### 24.8 Publication destination selection
Support appropriate publication and archival destinations, including:
Zenodo.
OSF.
GitHub Releases.
Figshare.
Institutional repositories.
Appropriate mathematical preprint repositories.
arXiv, where supported by its submission procedures and applicable eligibility requirements.
Allow researchers to select one or more destinations.
For each destination, display:
Public accessibility.
Publication or deposit requirements.
Expected processing conditions.
DOI availability.
Versioning support.
Embargo options.
Licensing requirements.
Permanence considerations.
Research priority considerations.
Do not imply that every destination provides immediate public availability.
Do not bypass repository moderation, endorsement, submission or review requirements.
### 24.9 Public and private timestamping
Support distinct research recording options.
Private timestamped research record
Create a securely timestamped and cryptographically verifiable record without publicly disclosing the mathematical findings.
This provides evidence that particular research material existed at a particular time.
Clearly explain that a private timestamp alone does not ordinarily constitute public disclosure.
Public research disclosure
Publish an appropriately accessible record containing the approved mathematical findings.
Where possible, obtain a persistent public identifier such as a DOI or repository accession number.
Embargoed research deposit
Deposit research material subject to an authorised embargo.
Clearly distinguish the deposit timestamp from the date on which the material becomes publicly accessible.
Do not represent embargoed research as publicly available before its actual release.
### 24.10 Independent timestamp verification
Implement robust evidence of publication and research record creation.
Record:
Original research creation timestamp.
Research package preparation timestamp.
Governance approval timestamp.
Submission timestamp.
Repository acceptance timestamp.
Actual public availability timestamp where verifiable.
Persistent publication identifier.
Published content hash.
Repository receipt.
External timestamp evidence.
Publication version.
Where appropriate, support trusted timestamping mechanisms, such as RFC 3161-compatible timestamping services.
Preserve independently verifiable evidence packages.
Do not rely solely on application-generated timestamps.
### 24.11 Research priority register
Create a dedicated Research Priority Register.
For each published or timestamped research record, display:
Mathematical result.
Research authors.
Original creation date.
Mathematical status.
Approval date.
Publication date.
Public accessibility status.
Publication destination.
DOI or other persistent identifier.
Associated mathematical proof nodes.
Associated AI contribution disclosure.
Cryptographic integrity status.
Subsequent versions.
Corrections.
Retractions.
Related later publications.
Provide searchable and exportable research priority histories.
Allow mathematical proof nodes to link directly to their earliest recorded public disclosure.
### 24.12 Protection against premature disclosure
Before publication, provide explicit warnings concerning:
Disclosure of unpublished mathematical discoveries.
Potential intellectual property implications.
Confidentiality obligations.
Institutional publication policies.
Research collaboration agreements.
Patent-related considerations where relevant.
Journal submission policies.
Researcher attribution.
Unresolved mathematical errors.
Incomplete AI disclosure.
Accidental disclosure of private communications.
Accidental disclosure of API credentials or personal data.
Require the approving research group or designated leader to acknowledge applicable warnings.
Do not publish private researcher assessments, confidential communications or unrelated AI interaction records by default.
Provide an appropriate public AI disclosure statement and controlled access to supporting provenance evidence.
### 24.13 Publication confirmation
Following successful publication, display a confirmation containing:
Publication title.
Publication destination.
Publication status.
Publication timestamp.
Actual public availability status.
DOI or persistent identifier.
Public URL.
Publication version.
Content hash.
Governance approval reference.
AI contribution disclosure reference.
Only display successful publication after receiving and verifying an appropriate response from the external publishing service.
Distinguish:
Package prepared.
Approval pending.
Approved.
Submitted.
Under repository review.
Deposited.
Embargoed.
Publicly available.
Publication failed.
A failed submission must never be represented as established public prior art.
### 24.14 Versioning and correction
Allow subsequent publication of:
Updated mathematical findings.
Improved proofs.
Formalisation improvements.
Corrections.
Counterexamples.
Retractions.
Expanded research reports.
Preserve the historical publication record.
Link subsequent versions to earlier versions.
Do not silently overwrite earlier publicly disclosed mathematical findings.


## 25. User interface and experience
Preserve the coherent Sequent research interface while improving usability and accessibility.
Maintain and enhance the existing navigation modules:
Overview.
Workspace.
Team and Self-Assessment.
Mind Map.
Vector Space.
Communications.
Audit Log.
Publishing.
Blueprint.
Add:
AI Governance and Research Integrity.
AI Contribution Ledger.
AI Contribution Reporting.
Display a persistent and unambiguous indication of the project's current AI activation state.
Where AI is active, display:
Active capabilities.
Current autonomy level.
Authorised session.
Approval reference.
Expiration time.
Active agents.
Current resource consumption.
Clearly label all AI-generated outputs.
Provide direct navigation from an AI-generated mathematical artefact to its underlying provenance records.
Provide a visible emergency AI suspension control.
Do not rely on colour alone to communicate AI status or provenance.
Ensure accessibility, responsive layouts and keyboard navigation.
The application must remain fully useful as a human-only mathematical research environment when every AI capability is disabled.


## 26. Enhanced front-page research dashboard
Upgrade the main Sequent front page to provide a comprehensive overview of the research project.
The dashboard must include:
Application identity
Sequent application name.
Application version.
Creator attribution.
Access to creator contact information.
Research project information
Current research project.
Mathematical research objective.
Current milestone.
Research start date.
Elapsed project duration.
Number of participating researchers.
Mathematical progress
Total mathematical proof nodes.
Formally verified results.
Independently reviewed results.
Unresolved conjectures.
Blocked mathematical results.
Active research approaches.
Critical research bottlenecks.
AI research status
Current AI activation state.
Current AI execution state.
Historical AI involvement.
Active foundation models.
Active model versions.
Active research agents.
Current autonomy level.
Relevant governance authorisation.
Emergency AI suspension control.
Research time accounting
Total human researcher-hours.
Human-only research hours.
AI-assisted human research hours.
AI execution time.
Current active researcher sessions.
Research publication
Quick Publish button.
Pending publication approvals.
Most recent public disclosure.
Latest DOI or persistent publication identifier.
Access to the Research Priority Register.
Research integrity
Audit integrity status.
AI provenance recording status.
Formal verification infrastructure status.
External publishing service status.
Relevant security or operational warnings.
All dashboard information must be derived from genuine operational records.
Do not use fabricated or demonstration statistics.


## 27. Deployment and operational infrastructure
Provide a production-ready deployment architecture.
Include:
Containerised services.
Docker configuration.
Docker Compose development environment.
Production deployment documentation.
PostgreSQL configuration.
Vector database configuration.
Secure object storage configuration.
Lean worker configuration.
Background job infrastructure.
Central AI authorisation gateway.
Provenance storage infrastructure.
Monitoring.
Health checks.
Structured logging.
Error reporting.
Backup procedures.
Disaster recovery procedures.
Secure environment variable management.
Support configurable deployment to institutional infrastructure or appropriate cloud environments.
Do not hard-code API credentials or secrets.
Provide a complete example environment configuration without real credentials.
Implement operational monitoring for:
Database health.
Application health.
Lean worker health.
AI gateway health.
Provenance recording health.
External integration health.
Security events.
Resource consumption.
Agent execution limits.


## 28. Implementation methodology
Before making changes:
Inspect the complete Sequent v5 source code.
Identify every existing application component.
Identify every API endpoint.
Identify every existing AI or model invocation.
Identify every background or scheduled process.
Identify existing security weaknesses.
Identify simulated functionality.
Identify existing data structures.
Identify existing mathematical verification mechanisms.
Establish a requirements traceability matrix linking this specification to implementation tasks and acceptance tests.
Implement the upgrade in the following order:
Phase 1 — Governance, provenance and security foundations
Implement:
Authentication.
Authorisation.
PostgreSQL migration.
AI governance controls.
Central AI authorisation gateway.
Secure AI Contribution Ledger.
Audit integrity infrastructure.
Do not introduce new operational AI capabilities before these foundations are implemented and tested.
Phase 2 — Mathematical research infrastructure
Implement:
Literature ingestion.
Structured mathematical knowledge.
Improved retrieval.
Vector indexing.
Mathematical visualisation.
Deterministic mathematical research tools.
Phase 3 — Formal verification and proof intelligence
Implement:
Secure Lean execution.
Authoritative formal verification.
Dependency extraction.
Proof regression.
Mathematical dependency analysis.
Independent review.
Phase 4 — Governed AI and agentic assistance
Implement:
Mathematical premise analysis.
Mathematical strategy exploration.
Counterexample analysis.
Mathematical criticism.
Advanced RAG.
Lean assistance.
Multi-agent research workflows.
All such functionality must use the previously implemented governance and provenance infrastructure.
Phase 5 — Collaboration and publication
Implement:
Advanced collaboration.
Git integration.
Research decision management.
Publication integrations.
AI contribution reporting.
Reproducibility packages.
Phase 6 — Validation and production readiness
Complete:
Automated testing.
Security review.
Governance verification.
Provenance integrity verification.
Performance testing.
Deployment documentation.
Operational readiness assessment.


## 29. Testing and quality assurance
Implement comprehensive automated testing.
Include:
Unit tests.
Integration tests.
API tests.
Database tests.
WebSocket tests.
End-to-end tests.
Security tests.
Authentication tests.
Authorisation tests.
Governance tests.
Formal verification tests.
Provenance integrity tests.
External integration tests.
Performance tests.
Backup and recovery tests.
### 29.1 Mandatory AI governance tests
Demonstrate that:
All AI capabilities are OFF on initial installation.
Unauthorised researchers cannot activate AI.
AI cannot activate while a vote is pending.
Rejected votes leave AI disabled.
Invalid leader approvals leave AI disabled.
Approved capabilities operate only within their authorised scope.
Expired authorisations prevent further execution.
Revoked authorisations prevent further execution.
Global AI deactivation prevents new model calls.
Background workers cannot bypass governance.
Sub-agents cannot bypass governance.
External AI integrations cannot bypass governance.
Direct API requests cannot bypass governance.
AI activity is blocked when provenance recording is unavailable.
AI-generated outputs cannot enter the project without committed provenance.
All observable model interactions are recorded.
Human modification does not erase AI provenance.
Formal verification does not erase AI provenance.
Publication reports correctly identify direct and indirect AI contributions.
Historical AI records remain accessible after AI deactivation.
Tampering with contribution records is detectable.
Unauthorised access to contribution records is prevented.
Deterministic mathematical research functionality remains available with AI disabled.
Restarts and deployment upgrades do not silently reactivate AI.
New AI capabilities introduced in future versions default to OFF.
Treat these tests as mandatory release acceptance criteria.
### 29.2 Mandatory mathematical verification tests
Demonstrate that:
Ordinary node-editing APIs cannot assign formally verified status.
Failed Lean proofs cannot be marked formally verified.
Incomplete proofs cannot be accepted as complete.
Unapproved axioms cannot bypass verification.
Changes to mathematical dependencies trigger appropriate revalidation.
Verification environments are reproducible.
AI-generated proofs retain AI provenance following verification.
Lean execution cannot access unauthorised application resources.


### Additional mandatory acceptance tests
Also demonstrate that:
The creator's name is displayed exactly as Paul Vincent Mc Crory.
The supplied email address and WhatsApp username are correctly represented.
Creator attribution does not automatically confer mathematical authorship.
The front page accurately displays whether direct AI research assistance is enabled.
The front page distinguishes authorised but idle AI from actively executing AI.
AI deactivation does not erase historical AI involvement.
AI status changes propagate across connected researcher sessions.
AI execution is blocked when its authoritative status cannot be established.
Production features do not silently use demonstration adapters.
Production research statistics are calculated from actual records.
Model selection supports Gemini, OpenAI and Claude.
Additional foundation model providers can be integrated without redesigning the application.
Model version menus reflect verified available model versions.
Model selection cannot bypass governance.
Model version changes cannot bypass governance.
Every model interaction records the actual model identifier.
Unavailable models are not silently replaced.
Research time counters correctly aggregate multiple researchers' contributions.
Overlapping sessions do not double-count individual researcher-hours.
AI execution time is not counted as human research time.
Research time corrections remain auditable.
Quick Publish cannot bypass collective voting or designated leader approval.
Publication approval is bound to the exact approved content.
Material publication changes invalidate earlier approvals.
Quick Publish remains functional with all AI capabilities disabled.
Failed publication attempts are not represented as successful publications.
Private timestamped records are not represented as public disclosures.
Public availability is independently checked where possible.
Publication records include accurate mathematical verification status.
Publication packages include relevant AI contribution disclosure.
Research priority records remain available after subsequent corrections or updates.
Public publication packages do not expose confidential material without authorisation.
Treat these tests as mandatory release acceptance criteria.


## 30. Required final deliverables
Deliver the following:
Complete upgraded Sequent v6 source code.
Fully implemented frontend and backend.
Database schemas and migration scripts.
Sequent v5 data migration utilities.
AI Governance and Research Integrity module.
Central AI authorisation gateway.
Secure AI Contribution Ledger.
Mathematical artefact provenance system.
AI contribution reporting module.
Lean formal verification infrastructure.
Mathematical literature ingestion infrastructure.
Mathematical dependency and proof intelligence system.
Governed AI and agentic research capabilities.
Genuine external integration adapters.
Comprehensive automated test suite.
Deployment configuration.
Installation instructions.
Researcher user guide.
Research leader user guide.
Research integrity and auditing guide.
System administration guide.
API documentation.
Database documentation.
Updated architectural Blueprint.
Requirements traceability matrix.
Security threat model.
Research integrity threat model.
Known limitations register.
External configuration requirements.
Detailed change log from Sequent v5 to Sequent v6.
Test execution results.
Example journal-facing AI disclosure report.
Example theorem-specific AI provenance report.
Example independently verifiable AI contribution evidence package.
A complete ZIP archive of the upgraded application.


### Additional required deliverables
The final deliverables must also include:
Creator attribution implementation.
Front-page AI research activity indicator.
Historical AI involvement indicator.
Complete demonstration functionality audit.
Register of converted production features.
Multi-provider foundation model architecture.
Verified foundation model catalogue.
Model selection interface.
Model version-selection submenus.
Model-specific governance controls.
Research time accounting infrastructure.
Research session timers.
Research hours dashboard.
Quick Publish functionality.
Expedited publication governance workflow.
Research Priority Register.
Independent timestamping infrastructure.
Publication content integrity verification.
Example public mathematical research disclosure package.
Example private timestamped research evidence package.
Additional automated acceptance tests.
Updated user documentation.
Updated technical Blueprint.
Updated requirements traceability matrix.
Updated complete Sequent v6 application ZIP archive.


## 31. Final acceptance conditions
The implementation shall not be considered complete merely because the interface contains the requested features.
Completion requires operational backend functionality, secure persistence, appropriate access controls, successful tests and documented limitations.
Do not claim that an integration is operational unless it has been implemented and its available functionality has been appropriately tested.
Do not fabricate test results.
Do not fabricate external publication records.
Do not fabricate mathematical verification results.
Do not fabricate AI provenance records.
Do not conceal incomplete implementation.
Where a requirement cannot be completed, identify:
The exact requirement.
The reason it remains incomplete.
The implementation work already completed.
The outstanding work.
Any external dependency.
Any resulting security or research integrity implications.
Above all, the upgraded application must satisfy the following non-negotiable requirements:
Sequent must remain a human-led mathematical research environment.
All AI and agentic research capabilities must be disabled by default.
AI and agentic research capabilities may only be activated following explicit approval through the research group's authorised collective voting procedure or designated leader governance procedure.
Every observable AI, model and agentic contribution made through Sequent must be comprehensively, securely and durably recorded.
The direct and indirect contribution of AI to any mathematical result must remain traceable throughout the research lifecycle.
No AI-generated contribution may lose its provenance through human editing, formal verification, workspace transfer, Git merging or publication.
The research group must be able to provide journals, peer reviewers, institutions and other authorised reviewers with a comprehensive and independently verifiable account of AI involvement in the research.
These are fundamental architectural invariants, not optional user preferences.


### Final supplementary instruction
Implement all requirements in this unified specification as integral components of the upgraded Sequent application.
Do not treat them as optional enhancements or future development suggestions.
Preserve all requirements established throughout this unified specification.
In particular:
The application must clearly identify Paul Vincent Mc Crory as its creator.
Researchers must always be able to determine whether AI is currently contributing directly to the research.
All AI capabilities must remain disabled by default.
All AI activation must be subject to the authorised research governance procedure.
All AI and agentic contributions must remain comprehensively and securely recorded.
Researchers must be able to select approved foundation models and specific model versions.
Production functionality must not rely on undisclosed simulations.
Human research time must be accurately and transparently recorded.
The research group must be able to rapidly publish approved mathematical findings to establish a durable record of its research contributions.
Publication must never bypass human governance.
Mathematical research priority records must remain independently verifiable wherever possible.
The resulting application should provide a comprehensive environment for human-led mathematical discovery, formal verification, collaborative research, governed multi-model AI assistance, transparent research provenance and rapid establishment of publicly accessible mathematical research records.


Proceed with the actual implementation of Sequent v6 using the supplied Sequent v5 source code.
