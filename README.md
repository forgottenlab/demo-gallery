<h1 align="center">Demo Gallery</h1>

<p align="center">A collection of independent interactive technical concepts, research prototypes, and open-source community contributions.</p>

<p align="center">🌐 <strong>English</strong> · <a href="README.zh-CN.md">简体中文</a></p>

[Open Demo Gallery](https://forgottenlab.github.io/demo-gallery/)

## 🎯 Why this project exists

Demo Gallery makes technical proposals easier to explore through small, interactive examples. It is a long-term home for prototypes across technical domains. The current collection explores two aspects of long-running conversations. The site opens in English by default, with a **中文** switch on every page.

## 🧭 Research topics

| Topic | Research question |
| --- | --- |
| [Human-guided Conversation Management](https://forgottenlab.github.io/demo-gallery/#human-guided-conversation-management) | How can a person guide research, tasks, and side explorations within a long conversation? |
| [Long-running Conversation Continuity](https://forgottenlab.github.io/demo-gallery/#long-running-conversation-continuity) | How can work resume in a linked conversation after a length limit, with a structured handoff and traceable evidence? |

The [Topic Map](https://forgottenlab.github.io/demo-gallery/#topic-map) connects the two topics with one undirected edge based on shared principles of context management, persistent task state, and traceable evidence. Technical dependencies, execution order, integration, and endorsement each require separate evidence. Select a node to filter the catalog and its community references. Select that same node again to clear the filter and show every topic. The map can be collapsed while the catalog remains accessible.

## 🧪 Interactive demos

| Demos by group | Try it |
| --- | --- |
| Context & Exploration · [Dynamic Context Steering](https://forgottenlab.github.io/demo-gallery/demos/context-steering/) | Reorder research priorities while preserving the original timeline and secondary explorations. |
| Context & Exploration · [Conversation Relationships](https://forgottenlab.github.io/demo-gallery/demos/conversation-relationships/) | Annotate conceptual relationships, set a separate research order, and check which adjacent priorities have an explicit connection. |
| Context & Exploration · [Dynamic Intent & Context Management](https://forgottenlab.github.io/demo-gallery/demos/intent-management/) | Replay a search race, decide on evidence and goals separately, or switch to the original startup regression. |
| Task & Direction · [Persistent Task Plan](https://forgottenlab.github.io/demo-gallery/demos/task-plan/) | Edit and reorder tasks, track progress and verification, inspect evidence, and confirm or reject simulated status suggestions. |
| Task & Direction · [Conversation Branching](https://forgottenlab.github.io/demo-gallery/demos/conversation-branching/) | Continue, dismiss, or create a simulated branch. Choose which findings to bring back to the main context. |
| Combined Experience · [Integrated Workspace](https://forgottenlab.github.io/demo-gallery/demos/conversation/) | Use the shared conversation, research, task, and branching examples in one workspace. The intent-management and continuation prototypes have their own pages and state. |
| Reading & Interaction · [Streaming Response Scroll & Follow](./demos/streaming-scroll/) | Compare following a live reply with reading from the start. Try keyboard paging, temporary pause and resume, four response scenarios, and live scroll measurements. |
| Long-running Conversation Continuity · [Linked Conversation Continuation](https://forgottenlab.github.io/demo-gallery/demos/conversation-continuation/) | At a simulated length limit, start a fresh chat or continue in a linked conversation. Review the handoff, inspect the chain, and trace selected entries to source messages. |

**[Figure 6 · Search cache](./docs/intent-management/figure-6.png)** opens by default in the intent demo. Run C by query text. R3 starts at 40 ms and replies at 160 ms, so the speed check uses 120 ms. R1 writes identical content at 240 ms, 200 ms after R3 started. The earlier 80 ms measured a single lookup.

Keep the failed writer check, reject text-only matching and review the goal separately. After approval, retest by latest ID, save the result and open the handoff. Only evidence matching the approved revision, selected case and simulated build can satisfy the revised goal. Freshness remains undecided.

Try saving the first run after approval. Following [gimjungwook’s comparison](https://github.com/openai/codex/discussions/64264#discussioncomment-20872096), the record shows “Ran under Rev 1 · Saved during Rev 2”. The first save survives duplicates. Older records with no save revision show “unknown”. Saving proves neither review nor approval.

[giancolif2030-ui’s scope check](https://github.com/openai/codex/discussions/64264#discussioncomment-20874371) is visible in the handoff. With only C verified on Revision 2 / cache-02, switching to B shows Pending and returning to C restores Pass. The overview lists matching case evidence and the current replay. Leaving an unsaved run can leave no record. The list assigns no tasks.

The **Startup regression** case keeps one approved intent in the page record. A simulated native Goal points at that version instead of storing a second copy of the objective. The pointer is an unverified workflow convention: it is not claimed to be more reliable than a direct Goal, and a task file is not a Codex authorization mechanism. Figure 5 follows that relationship into a choice: a failed assumption stays evidence, a proposed reassessment does not change the approved intent, and a requested, failed, unconfirmed, or unknown pause leaves the runtime marker Active. Only an explicit confirmation shows Paused. The page is a browser simulation, not a live Codex session. It is not observed Codex behavior, and conditional-pause reliability is unverified. Blocked, Complete, and budget-limited are official names the demo does not set; they are not governance labels. While a decision is pending, the approved intent, scope, constraints, acceptance criteria, and execution authorization stay put. Findings, evidence, proposals, and activity can still be appended. A proposal tied to an older version cannot replace a newer confirmed intent. The original transcript, evidence, and earlier intent versions remain. Explore, Balanced, and Execute still change only the optional Intent Guardian’s scripted advice. [Figure 5 · Pointer Goal and the choice that follows](./docs/intent-management/figure-5.png)

The **Linked Conversation Continuation** example offers an original-conversation reference, a structured summary, and a summary with a source index. Index entries point to individual source messages. Deleted and revoked sources have distinct unavailable states. Historical approval is evidence of a past decision. Acting again requires checking the current instruction and actual state.

The **Streaming Response Scroll & Follow** prototype streams local samples at 30, 75, 180, or 360 Unicode code points per second, or at a custom rate from 20 to 500. Choose a plain-text reply, a structured Markdown sample, a scripted preparation summary, or a reply with a chart that grows during generation. The Markdown sample demonstrates headings, paragraphs, lists, tables, and fenced code blocks using predefined content. Focus the transcript to page with Space or Shift + Space. Scrolling away temporarily pauses live follow. Returning to the bottom or selecting **Jump to latest** resumes it while the saved setting is on. [Figure 1 · Follow on and off](./docs/streaming-scroll/figure-1.png) · [Figure 2 · Pause and resume](./docs/streaming-scroll/figure-2.png)

## 💬 Community contributions and design figures

- **ForgottenLab proposals.** The original conversation-management discussion and the persistent task progress issue inform the first topic. [Discussion #64264](https://github.com/openai/codex/discussions/64264) · [Issue #64255](https://github.com/openai/codex/issues/64255)
- **Related community proposals.** The branching demo references tianlrz's scoped-handoff proposal. For continuity, ForgottenLab contributed the source-indexed continuation comment to another author's issue. Related proposals cover recovery after a hard limit and stable IDs for selective context transfer. [Issue #50606](https://github.com/openai/codex/issues/50606) · [Original Issue #36584](https://github.com/openai/codex/issues/36584) · [ForgottenLab's comment](https://github.com/openai/codex/issues/36584#issuecomment-7254808426) · [Issue #41531](https://github.com/openai/codex/issues/41531) · [Discussion #28865](https://github.com/openai/codex/discussions/28865)
- **Intent-management design references.** The optional Guardian draws on theyv's Shape & Execute suggestion. Persistent work records, versioned specifications, and human decisions draw on dijarvrella's WorkLedger explanation. The pointer, reassessment choices, and pause distinction draw on suggestions by SebastiaanBoon. Those comments describe untested conventions. They are not an implementation or an endorsement by the commenter or by OpenAI. Runtime names follow the public Goals guide and the goal-tool source. [Shape & Execute](https://github.com/theyv/shape-and-execute) · [WorkLedger](https://workledger-ai.com/product) · [WorkLedger reply](https://github.com/openai/codex/discussions/64264#discussioncomment-19997685) · [Using Goals in Codex](https://developers.openai.com/cookbook/examples/codex/using_goals_in_codex) · [Pointer convention](https://github.com/openai/codex/discussions/64264#discussioncomment-20019393) · [Pause and continuation](https://github.com/openai/codex/discussions/64264#discussioncomment-20034899)

- **Figure 6 sources.** giancolif2030-ui suggested [separate decisions](https://github.com/openai/codex/discussions/64264#discussioncomment-20516892) and the [identical-content control](https://github.com/openai/codex/discussions/64264#discussioncomment-20555046). hyunki-bridge proposed [separating requirements and attempts](https://github.com/openai/codex/discussions/64264#discussioncomment-20519158). gimjungwook [reported a repeated-query simulation](https://github.com/openai/codex/discussions/64264#discussioncomment-20546497). The [Windows report](https://github.com/apache/maven-surefire/pull/3673#issuecomment-7669707951) and [handoff suggestion](https://github.com/openai/codex/discussions/64264#discussioncomment-20535935) inform the input-path example.
- **Implementation boundary.** AXI [Test 56](https://github.com/gaurshalendra2412/axi-runtime/blob/48e0ce80b06733a769a1f82ca35e80c91804891b/docs/TASK_GOVERNANCE_TEST.md) and [Test 58](https://github.com/gaurshalendra2412/axi-runtime/blob/48e0ce80b06733a769a1f82ca35e80c91804891b/docs/EVIDENCE_REVISION_TEST.md) document host mechanisms implemented and tested by their author. This gallery simulates revision and evidence checks. The Codex CLI supports goal management through [`/goal`](https://developers.openai.com/cookbook/examples/codex/using_goals_in_codex). Native enforcement of approval, automatic acceptance and transfer of permissions across sessions remain unverified here.

| Figure | Design shown | Source |
| --- | --- | --- |
| 1 and 1b | Fixed chronology, editable research priorities, and a user-selected research path | [Original discussion](https://github.com/openai/codex/discussions/64264) |
| 2 | Conceptual workspace for tasks, research priorities, explorations, and message actions | [Original discussion](https://github.com/openai/codex/discussions/64264) |
| 3 | Separation of research priorities and evolving task intent | [SVG](./docs/intent-management/figure-3.svg) · [PNG](./docs/intent-management/figure-3.png) · [Research priority and scope reply](https://github.com/openai/codex/discussions/64264#discussioncomment-19997850) |
| 4 | Human-guided handling of emerging findings | [SVG](./docs/intent-management/figure-4.svg) · [PNG](./docs/intent-management/figure-4.png) · [Design follow-up](https://github.com/openai/codex/discussions/64264#discussioncomment-19997697) |
| 5 | Pointer Goal and the choice that follows | [SVG](./docs/intent-management/figure-5.svg) · [PNG](./docs/intent-management/figure-5.png) · [Pointer convention](https://github.com/openai/codex/discussions/64264#discussioncomment-20019393) · [Pause and continuation](https://github.com/openai/codex/discussions/64264#discussioncomment-20034899) |
| 6 | Identical content, different writers and separate decisions | [SVG](./docs/intent-management/figure-6.svg) · [PNG](./docs/intent-management/figure-6.png) · [Demo](https://forgottenlab.github.io/demo-gallery/demos/intent-management/?case=search) · [Source](./demos/intent-management/search.js) |

## 🚀 Run locally

From the repository root, start a static server with Python 3. Open the local gallery and press **Ctrl+C** in the terminal when finished. [Local gallery](http://127.0.0.1:8000/)

```powershell
python -m http.server 8000 --bind 127.0.0.1
```

Open a local demo after starting the server. [Figure 6](http://127.0.0.1:8000/demos/intent-management/?case=search) · [Streaming](http://127.0.0.1:8000/demos/streaming-scroll/)

The [read-only handoff exercise](http://127.0.0.1:8000/demos/conversation-continuation/?case=search&fixture=bc) uses a fixed synthetic example independent of your saved search. Only this exercise puts B and C in scope and leaves A optional. It prepares a baseline for a [proposed comparison](https://github.com/openai/codex/discussions/64264#discussioncomment-20915158). No cross-model experiment has been run.

## 🧱 Project structure and validation

| Path | Purpose |
| --- | --- |
| `index.html`, `assets/gallery.*`, `assets/topic-map.js` | Homepage, catalog rendering, and topic filter |
| `assets/catalog.js`, `assets/site.*` | Topics, demo metadata, community references, and shared site controls |
| `demos/<slug>/` | Independent demo entry points |
| `docs/intent-management/` | Figures 3–6 in SVG and 2× PNG |
| `tests/intent_governance.mjs`, `tests/intent_management.py` | Intent-state checks and the intent-management browser regression |
| `docs/streaming-scroll/`, `tests/streaming_scroll.py` | Captures from the streaming demo and its browser regression script |

- Register each demo once in its topic in `assets/catalog.js`. Use a unique ID and a stable `demos/<slug>/` path. Topics can use a flat `demos` list or ordered bilingual `groups`. `findDemo` supplies the owning topic for the demo's return link.
- Keep the existing topic anchors, `#topic-map`, and published paths stable. Register specific conceptual links in `topicRelationships` with `source`, `target`, and bilingual `description`. A standalone topic needs no edge.
- Keep topic references in `references`, a demo's primary link in `demo.reference`, and supplementary links in `demo.relatedReferences` when the demo renders them. Reuse the shared header, language control, and relative URLs.
- With Node.js 22 or later, run the catalog check below and run `node --check` for changed JavaScript. Verify both languages on desktop and mobile. Serve the parent folder locally to test `/demo-gallery/`, demo return links, and browser back and forward navigation.

```powershell
node --input-type=module -e "import { validateCatalog } from './assets/catalog.js'; validateCatalog()"
```

The streaming browser regression uses Python Playwright and an installed Chrome or Edge. It starts a temporary local server at `/demo-gallery/`. Add `--figures docs/streaming-scroll` to regenerate the comparison PNGs. The intent checks cover the existing priority, guardian, and revision behavior plus runtime and governance state, pause results, stale proposals, authorization, reset, persistence, both languages, desktop and mobile layout, and keyboard access. Figure 5’s PNG is twice the SVG viewBox, matching Figures 3 and 4.

```powershell
node tests/intent_governance.mjs
python tests/intent_management.py --channel chrome
python tests/streaming_scroll.py --channel chrome
```

## 🛡 Scope, privacy, and contributions

The demos are browser-based simulations with fictional examples and scripted suggestions. They use no accounts, real conversations, live models, telemetry, or external runtime requests. The continuity demo illustrates historical Git instructions without executing Git. Retrieval cost and performance have not been measured.

Language preference is shared across the site. Relationships, task plan, branching, and the integrated workspace share `demo-gallery:conversation:v1`. The intent and continuation demos use `demo-gallery:intent-management:v2` and `demo-gallery:continuation:v1` respectively. Records saved under `demo-gallery:intent-management:v1` are left in place and are not read. Each reset affects its own demo or shared group. Dynamic Context Steering keeps its state in the current page. The topic filter is temporary.

Search and startup reset separately within the same v2 record. The browser remembers replay position. Only kept runs enter the evidence list. The search handoff reads the local intent record. All data and timings are fixed. No network benchmark or cross-model experiment took place.

The streaming demo saves its follow preference under `demo-gallery:streaming-scroll:follow:v1`. Prompts and replies live in the current page. Reset clears the conversation and demo controls while retaining that preference.

For feedback or changes, follow the ForgottenLab contribution guidance. Keep private logs, local records, and screenshots outside public changes. This repository currently has no declared license. [Contribution guidelines](https://github.com/forgottenlab/.github/blob/main/CONTRIBUTING.md)
