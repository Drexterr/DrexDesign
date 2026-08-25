# PRD — "Atelier": An AI Creative Team That Can Actually Design

**Author:** Principal PM / AI Product Architect (drafted on request)
**Date:** 2026-08-18
**Status:** Draft v1.0 — ready for engineering breakdown
**Audience:** Founders, engineering leads, design leads

---

## 0. How to read this document

This PRD is organized so an engineering team can lift Sections 6–19 almost directly into epics. Sections 1–5 are the "why" and the mental model. Sections 20–27 are the "how do we actually ship this without boiling the ocean" — read those first if you only have 15 minutes.

Every place where there's a real technology tradeoff (canvas engine, image models, orchestration framework, agent count), I give a **table + a specific recommendation**, not a menu. Where something is genuine unsolved R&D rather than integration work, I say so explicitly.

---

## 1. Product Vision

### 1.1 The problem

Marketing and design teams don't have a "generate one pretty picture" problem. They have a **production problem**: a brand needs 40 variants of a campaign across 8 formats, on a deadline, on-brand, editable by three different people, revised six times, and shipped by Friday. Today that pipeline looks like:

```
Brief → Human designer opens Figma → manually builds layout →
generates or sources images (maybe via Midjourney/Firefly, pasted in) →
manual typography, spacing, brand application →
internal review → revisions → resize for 8 platforms (mostly manual) →
export
```

AI image generators (Midjourney, Ideogram, Reve, GPT Image, Nano Banana) have gotten extremely good at the "generate a pretty picture" step, and are creeping into "generate a pretty picture with legible text on it." But they have not touched the other 80% of the pipeline: layout logic, brand system application, structured editability, multi-format re-derivation, and revision cycles. A generated PNG with a nice headline baked into the pixels is not a deliverable a marketing team can use — someone still has to rebuild it as a real, editable asset, which frequently costs more time than not using AI at all.

### 1.2 Why current AI image generators are insufficient for professional design work

| Limitation | Why it matters |
|---|---|
| **Output is a flat raster.** No layers, no text object, no editable shapes. | Any post-generation change ("make the headline shorter," "swap the CTA color") requires a full regeneration and a re-roll of the dice on everything else in the image. |
| **No structural understanding of "design."** The model predicts pixels, not a frame → sections → components hierarchy. | It cannot reason about grid systems, safe margins per platform, or auto-layout reflow — it can only imitate the *visual appearance* of good layout from training data, which breaks under real constraints (localized copy, longer CTAs, brand-mandated logo clear space). |
| **Text rendering is a generation artifact, not a typographic decision.** Even the best models (Ideogram, GPT Image) render legible glyphs, but font, tracking, leading, and hierarchy are not controllable design parameters — they're prompt-engineering guesses. | Professional typography (a type system, not "text that looks okay") is not achievable from a diffusion/autoregressive image model alone. |
| **No brand system enforcement.** Prompting "use hex #1A2B3C" is unreliable; there is no mechanism that *guarantees* a locked color palette, logo placement rules, or approved font family across generations. | Brand consistency across dozens of assets is the single most important requirement for any commercial design tool, and it is structurally unenforceable in pixel-space generation. |
| **No multi-format derivation.** A 1:1 Instagram post cannot become a 9:16 Story by "resizing" — it needs different composition. Image generators treat every aspect ratio as an independent prompt roll. | Campaigns require format families that are visually consistent but *compositionally distinct*. Generators have no concept of "the same design, re-laid-out." |
| **No iteration loop.** Every "regenerate" is a fresh sample from the model, not a targeted edit against the previous result. | Real design work is 90% iteration ("nudge this," "try three headline options," "keep the layout, change the photo"), not first-draft generation. |

### 1.3 What is fundamentally different about an "AI designer" vs an "AI image generator"

An image generator answers the question **"what should this look like?"** and stops.

An AI designer must answer a strictly larger set of questions, and — critically — must produce an artifact that *encodes the answers*, not just their visual result:

```
Image generator:              AI designer:
prompt → pixels               brief → strategy → structured design → rendered preview
                               (frame, text objects, image objects, auto-layout,
                                variables, components — all inspectable and editable)
```

The distinguishing property is **the output is a document, not an image**. A document has nodes, properties, and relationships that can be individually addressed, re-rendered, versioned, and handed to a human to keep editing. This is the same distinction as "a PDF of a spreadsheet" vs. "an actual spreadsheet" — one merely shows you the answer, the other lets you keep working.

### 1.4 Who the initial target users should be

Not consumers, not hobbyists, not "anyone who needs a poster." The initial wedge:

- **In-house marketing/growth teams at product companies** (Series A–D SaaS, D2C, fintech, consumer apps) who ship paid social + app store + landing page creative on a weekly cadence and currently either (a) bottleneck on 1–2 designers or (b) hire agencies for volume work.
- **Performance marketing teams running ad creative at scale** (dozens of variants per week for testing), where the current process is Figma templates + manual swap-outs by a junior designer or a contractor.
- Explicitly **not**: hobbyist social media users, print/packaging designers, illustrators, UI/product designers building app screens. Those are Canva's and Figma's territory respectively, and fighting there is a losing, undifferentiated war.

### 1.5 What the long-term product could become

A persistent **AI creative department** for a brand: it holds the brand's memory (kit, voice, past-approved and past-rejected work), can be briefed like a creative team ("we're launching X, here's the angle"), produces first-pass campaigns across every format a brand needs, and hands editable files to humans for final polish — with the loop closing as the system learns which of its drafts get shipped unedited vs. heavily reworked. The long-run moat is not the image model (that's a commodity, see §8) — it's the **accumulated brand + preference memory** and the **quality of the design-reasoning agent**, both of which compound with usage.

### 1.6 Core competitive advantage

**We are the only product whose output is simultaneously (a) produced autonomously by an AI reasoning about a creative brief end-to-end, and (b) a fully structured, professionally editable design document — not a flattened image.** Reve, Midjourney, Ideogram, GPT Image win on (a) alone, producing pixels. Canva AI and Figma AI win on (b) alone (structured editing), with thin, template-bound "AI" bolted onto a human-driven tool. Nobody currently owns the intersection. That intersection is defensible because it requires three hard things at once: a design-native scene graph, a multi-step agentic reasoning system that operates on that scene graph via tools (not pixels), and a closed-loop visual self-critique system — each of which is its own multi-quarter R&D investment (see §26).

### Mental model (as given, adopted as the product's north star)

```
User Brief
    ↓
AI Design Director
    ↓
Creative Strategy
    ↓
Design Plan
    ↓
Specialized AI Agents / Skills
    ├── Art Director
    ├── Layout Designer
    ├── Typography Designer
    ├── Brand Designer
    ├── Copywriter
    ├── Image Director
    └── Design Critic
    ↓
Design Canvas (structured document, not pixels)
    ↓
Visual Evaluation (render → screenshot → VLM critique)
    ↓
Iteration
    ↓
Editable Final Design
```

---

## 2. Product Definition

**Working name: Atelier** (an artist/designer's studio and workshop — deliberately not "canvas," "studio," or "AI" in the name; we're not competing on the noun "canvas," we're competing on the verb "design").

- **One-line description:** Atelier is an AI creative team, not a generator — brief it like a designer, and it plans, designs, and iterates a fully editable marketing design, not a flattened image.
- **Product category:** Agentic design automation / AI creative production platform (adjacent to, not inside, "generative image tools" or "graphic design tools").
- **Core value proposition:** Turn a one-paragraph creative brief into a professionally laid-out, on-brand, editable marketing design — autonomously, with the AI evaluating and revising its own work before a human ever opens it — cutting first-draft creative production from days to minutes without giving up editability.
- **Primary use cases:**
  1. Paid social ad creative (Instagram/Meta/LinkedIn/X feed + story formats) from a text brief.
  2. Campaign variant generation (same creative concept, N copy/image/CTA variants for A/B testing).
  3. Multi-format derivation of one approved creative (feed post → story → LinkedIn → display ad → app store screenshot).
  4. Brand-consistent asset production against a pre-loaded brand kit (marketing team self-serve, no designer bottleneck for routine assets).
- **Secondary use cases:**
  5. Rapid concepting / mood exploration for a human designer to take over and finish in a downstream tool.
  6. Localizing an approved creative into other languages/markets (copy changes, layout must reflow, not just re-render).
  7. Design QA / brand-compliance checking of existing assets (the Critic agent used standalone).
- **What Atelier explicitly does NOT try to solve in V1:**
  - Full UI/product design (screens, prototypes, design systems for software) — that's Figma's job.
  - General-purpose "anything canvas" editing (posters, print, packaging, illustration, video) — that's Canva's job.
  - Long-form document design (decks, PDFs, brochures with many pages of body text).
  - Logo design / brand identity creation from scratch (we *apply* brand identity, we don't invent one).
  - Video and motion design.
  - Fully autonomous "no human review" publishing — a human always reviews before anything ships externally.

**Positioning statement:** *Atelier is an AI creative team that can actually design — not another way to generate a picture.*

---

## 3. Core User Experience

### Walkthrough: "Create a premium Instagram launch campaign for my mental-health app targeted at young Indian professionals. The visual style should feel trustworthy, modern, calm and premium."

**Step 1 — Understand the brief.**
The Design Director agent parses the brief into a structured `CreativeBrief` object: objective (launch), platform hint (Instagram — but format unspecified), audience (young Indian professionals), tone descriptors (trustworthy, modern, calm, premium), product category (mental-health app), and notably *missing* fields: specific format (post vs. story vs. carousel), CTA, specific headline/offer, whether a brand kit exists for this product.

**Step 2 — Ask only necessary questions.**
The system checks the workspace's Brand Kit (§9). If none exists, it asks *one* consolidated question, not five separate ones:

> "I don't have a brand kit for this app yet — do you have a logo, brand colors, or a font to use? If not, I'll propose a direction based on 'trustworthy, calm, premium' and you can adjust it. Also: is this a single feed post, a Story, or a small set of both?"

The rule the Director follows: **ask only when a missing field would materially change the creative direction or cannot be safely defaulted.** Format defaults to "1:1 feed post + 9:16 Story pair" if unanswered after a nudge. Never ask more than 1–2 questions per turn; never ask about anything recoverable through iteration (e.g., exact headline wording — that gets drafted and shown, not interrogated up front).

**Step 3 — Analyze brand context.**
If a brand kit exists, the Brand Agent retrieves it (colors, type, logo, prior approved designs, do/don't rules) from Design Memory (§10). If not, the Director synthesizes a *provisional* brand direction from the tone words + product category, flagged in the UI as "provisional — no brand kit loaded," and offers to save it as a starting kit once the user approves a design.

**Step 4 — Develop creative direction.**
The Art Director agent produces a short **Creative Strategy** artifact (shown to the user, not just used internally):
- Visual metaphor: soft gradients, generous negative space, a single calm human moment (not stock-photo-generic), muted sage/blue palette, no harsh contrast.
- Reference language: "Headspace meets a premium fintech app — calm, not clinical; aspirational, not sterile."
- Explicit avoid-list: no crisis/clinical imagery, no red/alarm colors, no cluttered UI screenshots.

**Step 5 — Decide the appropriate format.** Defaults to 4:5 feed post (highest-engagement Instagram ad format) + 9:16 Story as a paired set, per platform-format knowledge (§13).

**Step 6 — Create a design plan.** The Director emits a `DesignPlan`: sections (hero image zone, headline zone, subhead, logo lockup, CTA badge), a hierarchy order, and which specialist agents/tools are needed (Image Director: yes, needs one hero image; Copywriter: yes; Typography: yes; Layout: yes).

**Step 7 — Generate/select imagery.** Image Director decides: no user-supplied photography exists → generate. Chooses a model suited to calm, editorial, photoreal portraiture (see §8) and a prompt derived from the Creative Strategy, not the raw user brief. Generates 2–3 candidates, auto-scores them against the brief (composition, subject match, palette fit) using a VLM pass, keeps the best.

**Step 8 — Create the canvas.** Layout Designer instantiates a `Frame` (1080×1350) with an Auto Layout section stack via canvas tools (§7) — not by drawing pixels.

**Step 9 — Add typography.** Typography Agent selects a font pairing (e.g., a calm humanist sans for display + a slightly warmer serif or rounded sans for body) consistent with "trustworthy, modern, calm," sets a type scale and rhythm.

**Step 10 — Create layout.** Layout Designer places elements into the Auto Layout frame with grid/margin rules, computes hierarchy (headline > subhead > CTA > logo), sets alignment and spacing tokens.

**Step 11 — Apply brand system.** Brand Agent overlays locked brand tokens (or the provisional palette) — color roles, logo placement + clear space, approved font substitution if the chosen pairing conflicts with brand fonts.

**Step 12 — Evaluate its own design.** Design Critic renders the frame to an image, runs the evaluation rubric (§11): hierarchy, alignment, spacing, contrast, typography, brand consistency, CTA prominence, platform fit. Produces a numeric score + a list of specific defects (e.g., "CTA button contrast ratio 2.1:1 — fails legibility," "headline sits 6px off the vertical rhythm grid").

**Step 13 — Identify weaknesses.** Concrete, tool-actionable findings — not vague praise/criticism. Each finding maps to a candidate fix expressed as canvas tool calls.

**Step 14 — Iterate.** Director dispatches fixes (adjust CTA background color token, nudge headline position, increase line-height) as structured tool calls against the *existing* document — not a regeneration. Re-renders, re-critiques. Loop bounded to **max 3 auto-iterations** in V1 (cost/latency control) before presenting to the user.

**Step 15 — Present the result.** User sees the rendered design in the canvas, plus a short "what I did and why" summary (strategy, key decisions, critique score) — this transparency is a first-class UX element, not a debug log.

**Step 16 — User feedback.** User types: *"Make it feel a bit more premium, and use a different photo."*

**Step 17 — Modify the actual editable design.** The Director translates this into structured operations: (a) re-invoke Image Director with "generate 2 alternate hero image candidates, more premium/editorial lighting," present as a picker; (b) invoke a "make more premium" style-transform skill (increases whitespace ratio, reduces saturation, upgrades type weight contrast, tightens color palette to 2 tones) executed as canvas tool calls on the *live document*. The frame updates in place; version history records the diff (§15). Nothing is regenerated from scratch — the layout skeleton, brand system, and everything not implicated by the feedback stays untouched, which is the entire point of structured editing.

This loop (steps 16–17) is the crux of the product: the user is talking to a designer who edits the actual file, not re-rolling a prompt.

---

## 4. The AI Designer Architecture: Computer-Use vs. Structured Tooling

### 4.1 The two architectures

**A. Computer-use agent** — the AI takes screenshots of a design app (Figma desktop/web, Photoshop, etc.) and drives it via simulated mouse/keyboard, the same interface a human uses.

**B. Structured design-tool agent** — the AI calls typed functions/APIs against a design data model (create a text node, set its font, set its position via auto-layout constraints, etc.) — the design tool's *engine*, not its *skin*.

### 4.2 Comparison

| Dimension | Computer-use agent | Structured design-tool agent |
|---|---|---|
| **Reliability** | Fragile — misclicks, popup/modal interference, DOM/pixel drift breaks flows, no atomic transactions. | Deterministic — a `set_font(node_id, "Inter", 600)` call either succeeds or returns a typed error. |
| **Speed** | Slow — every action is a render round-trip + visual confirmation (seconds per action). | Fast — API calls are milliseconds; batchable. |
| **Precision** | Pixel-approximate at best (e.g., "click near x,y"); cannot guarantee exact alignment/spacing values. | Exact (set spacing to precisely 24px, or bind to a design token/variable). |
| **State introspection** | Must re-screenshot + re-parse UI to know current state; no ground truth beyond pixels. | Full programmatic read of the actual document tree at any time (`inspect_design()`). |
| **Undo/versioning/branching** | Whatever the host app exposes via its own UI, driven blindly. | First-class — the agent's own operations are the version history. |
| **Multi-tenancy / server-side execution** | Requires a live GUI session per user (VM/container running a full desktop + app) — expensive, hard to scale, licensing issues if driving a third-party app like Figma desktop. | Runs headless, horizontally scalable, no per-user GUI session. |
| **What it's good for** | Operating tools that have *no* API — legacy software, visual QA against real rendering engines, exploratory testing "does this actually look right in a real browser." | Anything with a real object model: text, shapes, layout, components, variables. |
| **Novelty ceiling** | Can technically do *anything a human can do in the UI*, including features with no API. | Bounded by what's been exposed as a tool — but that's a controllable, growable surface. |

### 4.3 Decision

**Use the structured design-tool agent as the primary and near-exclusive architecture.** This is not a close call for a production, multi-tenant, cost-sensitive product: computer-use against a design app is orders of magnitude slower, non-deterministic, and cannot run headless at scale. Every core capability we need (create/position/style text, images, shapes, auto-layout, components, variables) maps cleanly onto a typed API against **our own scene graph** (see §6 for why we build this rather than drive Figma's UI).

**Where computer-use retains real value (narrow, opt-in, non-core):**
1. **Visual QA / rendering ground-truth** — occasionally rendering the final design inside an actual browser or the actual target surface (e.g., "does this look right inside the real Instagram ad preview frame") where our own renderer might diverge from the target platform's rendering. This is closer to a screenshot tool than an "agent driving an app."
2. **Designer handoff to Figma** — if/when a user wants the design synced *into their own Figma file* (their canvas, their org, their plugins), and no clean API path exists for a specific edge operation, a bounded computer-use fallback inside a plugin-hosted sandbox could complete it. This is explicitly Phase 3+, not core.
3. **Competitive/reference research** — an internal tool for the team (not exposed to the agent at runtime) to browse and analyze reference designs.

We do **not** build a general computer-use loop into the product's critical path. It's a fallback capability, not the architecture.

### 4.4 Hybrid architecture diagram

```
                         ┌─────────────────────────┐
                         │   Design Director (LLM)  │
                         └────────────┬─────────────┘
                                      │  tool calls (MCP)
              ┌───────────────────────┼───────────────────────────┐
              ▼                       ▼                           ▼
   ┌─────────────────────┐  ┌──────────────────────┐   ┌──────────────────────┐
   │ Structured Canvas    │  │ Image Generation      │   │ Rendering / Critique  │
   │ Tool Server          │  │ Tool Server            │   │ Tool Server           │
   │ (our scene graph API)│  │ (Flux/Ideogram/Gemini/│   │ (headless renderer →  │
   │ create/move/style/   │  │  GPT-Image/Recraft)    │   │  screenshot → VLM)    │
   │ auto-layout/variables│  └──────────────────────┘   └───────────┬──────────┘
   └──────────────────────┘                                          │
                                                                       ▼
                                                       ┌───────────────────────────┐
                                                       │ (rare, opt-in) Computer-use │
                                                       │  fallback: Figma handoff,   │
                                                       │  real-browser QA render     │
                                                       └───────────────────────────┘
```

---

## 5. Agent Architecture

### 5.1 Should these be separate agents, or skills inside one orchestrator?

**Don't blindly multi-agent this.** Multi-agent systems buy you (a) context isolation — each agent only sees what it needs, avoiding prompt bloat and cross-talk; (b) specialization — a model/prompt tuned narrowly for one job outperforms a generalist prompt trying to do seven jobs; (c) parallelism — independent sub-tasks (e.g., generating 3 image candidates while drafting copy) can run concurrently. They cost you (a) orchestration complexity and failure surface (handoffs, shared state, partial failures); (b) latency — each agent hop is a model round trip; (c) harder debugging — a bad output could originate in any of N agents; (d) token/inference cost multiplied by agent count.

**The right question per role is: does this need its own context window, its own model, and its own turn-taking — or is it just a distinct *prompt template + tool subset* invoked by one orchestrator in a single reasoning trajectory?**

| Candidate role | Separate agent? | Reasoning |
|---|---|---|
| **Design Director** | **Yes — the orchestrator itself.** | Owns the whole trajectory: brief → plan → delegate → evaluate → iterate. This is the one true "agent" with a persistent loop. |
| **Art Director** | **No — a skill/prompt-mode of the Director**, invoked as a planning step, not a separate agent. | Its output (creative strategy, mood, composition brief) is a structured artifact the Director consumes immediately in the same reasoning chain; no independent tool-calling loop of its own is needed. Splitting it out just adds a hop for no isolation benefit. |
| **Layout Designer** | **No — a tool-calling skill of the Director**, using the canvas tool suite directly. | Layout decisions must be tightly coupled to typography and brand decisions happening in the same pass; separating it forces awkward round-trips for what is fundamentally one "build the composition" step. |
| **Typography Agent** | **No — folded into Layout as one "Composer" skill.** | Font pairing and layout are not actually independent decisions (type scale drives spacing/grid) — treating them as separate agents creates artificial coordination overhead. |
| **Brand Agent** | **No in V1 — a deterministic *tool + retrieval step*, not an LLM agent at all.** | Applying a locked brand kit is mostly deterministic lookup/substitution (token application), better implemented as tools (`apply_brand_style()`) than free-form reasoning. Where judgment is needed (provisional brand direction when no kit exists), that's the Art Director skill above. |
| **Copywriter** | **Yes — a separate agent/call, but lightweight.** | Genuinely distinct skill (marketing copywriting) with distinct evaluation criteria (message, tone, length constraints) — worth an isolated prompt so it isn't diluted by layout/visual reasoning, and its output (headline/subhead/CTA options) is cleanly serializable and independently useful (e.g., "give me 3 headline variants" as a standalone user request). |
| **Image Director** | **Yes — separate agent.** | Genuinely different tool surface (multiple image-gen providers, prompt engineering per model, image evaluation), different latency profile (seconds-to-tens-of-seconds per generation), and benefits from running **in parallel** with copy/layout planning. Isolation here has real payoff. |
| **Design Critic** | **Yes — separate agent, and the most important one.** | Must be adversarial/independent of the agent that produced the design — an agent grading its own homework in the same context tends toward confirmation bias. A structurally separate call (different framing, ideally could even be a different model) with only the *rendered image* + rubric as input, no access to the generation rationale, produces materially more honest critique. This is the one place isolation is non-negotiable. |

### 5.2 Recommended architecture: **4 agents, not 7**

```
                     ┌───────────────────────────────┐
                     │      Design Director            │
                     │ (orchestrator + Art Direction +  │
                     │  Layout/Typography/Brand skills, │
                     │  all as tool-calling steps in    │
                     │  one reasoning loop)             │
                     └───────────┬───────────┬─────────┘
                    parallel     │           │      parallel
                 ┌───────────────┘           └────────────────┐
                 ▼                                             ▼
      ┌────────────────────┐                        ┌────────────────────┐
      │   Copywriter agent  │                        │  Image Director agent│
      │  (headline/subhead/ │                        │ (model selection,    │
      │   CTA, tone-matched)│                        │  prompt build, gen,  │
      └──────────┬──────────┘                        │  candidate scoring)  │
                 │                                    └──────────┬──────────┘
                 └───────────────────┬────────────────────────────┘
                                      ▼
                          ┌────────────────────────┐
                          │   Design Director builds │
                          │   the canvas via tools    │
                          └────────────┬─────────────┘
                                       ▼
                          ┌────────────────────────┐
                          │      Design Critic        │
                          │ (isolated context, vision  │
                          │  rubric, adversarial)      │
                          └────────────┬─────────────┘
                                       ▼
                          iterate (bounded) → present
```

This gives real isolation exactly where isolation earns its cost (independent creative subtask = Copywriter, expensive/parallel external calls = Image Director, adversarial evaluation = Critic), and keeps everything else — strategy, layout, typography, brand — as a single coherent planning+building trajectory inside the Director, which is both cheaper and *more* consistent (one agent holding the whole composition in context produces more coherent layouts than five agents negotiating over a shared document).

---

## 6. Design Canvas — Internal Representation

### 6.1 The document model

The design is never "an image." It is a tree, conceptually identical to Figma's own scene graph:

```
Design
 ├── id, name, format (platform + size), version
 ├── Frame (root container: width, height, background)
 │    ├── Section (Auto Layout group: direction, gap, padding, alignment)
 │    │    ├── Text (content, font, size, weight, color, lineHeight, letterSpacing, alignment, node-level constraints)
 │    │    ├── Image (source ref, crop, fit, filters, alt/generation-metadata)
 │    │    ├── Shape (rect/ellipse/path, fill, stroke, radius)
 │    │    ├── SVG (vector node, e.g., logo)
 │    │    ├── Component instance (ref to a reusable component + overrides, e.g., "CTA Button")
 │    │    └── Group (non-auto-layout free grouping)
 │    └── Section ...
 ├── Variables (brand tokens: colors, type scale, spacing scale — referenced, not hardcoded, by nodes)
 ├── Constraints (per-node: pin-left/right/top/bottom/center, scale behavior on resize)
 └── Effects (shadow, blur, gradient overlay — as structured properties, not baked pixels)
```

Every node has a stable `id`, a `type`, geometry (`x,y,w,h` — but *derived* from Auto Layout rules where applicable, not hand-set), style properties (many of which are **references to Variables**, not literal values — this is how brand-consistency and "change the palette everywhere" become one operation), and `metadata` (which agent/tool created or last touched it, and why — this powers the "what changed and why" feature in §15).

This is deliberately Figma-shaped, because Figma's data model is the closest thing the industry has to a proven, sufficient abstraction for structured professional design — no need to reinvent it, just implement our own engine against a compatible mental model (see §6.3 on why we don't depend on Figma itself as the runtime).

### 6.2 Canvas technology comparison

| Option | What it is | Verdict |
|---|---|---|
| **Use Figma directly** (REST API + Plugin API) | Model the design as an actual Figma file, manipulate it via Figma's APIs. | **Rejected as the core engine.** Figma's REST API is largely **read**-oriented (fetch file/nodes/images); the *write* surface (creating/mutating nodes) lives almost entirely in the **Plugin API**, which only runs inside a live Figma editor session (desktop or web tab) — there's no headless server-side "open a file and mutate it" execution model. That means every AI-driven edit would require a running, per-tenant Figma editor session (browser automation / computer-use territory again), Figma's rate limits and ToS constraints apply to our product's core loop, and we'd be structurally dependent on a third party for our primary product surface. Good as an **export/handoff/sync target** later (see §17), bad as the system of record. |
| **Fabric.js** | Canvas-based 2D object model for the browser (rect/text/image objects, selection, transforms). | Solid for building an *editor UI*, but it's a browser-rendering library, not a document model — no native Auto Layout/constraints/variables concept; we'd build all of that ourselves on top anyway. Reasonable **rendering layer** choice, not a full answer. |
| **Konva** | Similar to Fabric.js — a 2D canvas scene graph for JS, better performance for complex scenes, React bindings (`react-konva`). | Same category as Fabric — good rendering/interaction layer, not a document-model answer by itself. Slightly better performance and React ergonomics than Fabric for our use case. |
| **tldraw** | A full whiteboard/canvas *framework* (React) with its own document model, sync engine, and shape system, open-source and extensible. | Closer to a complete answer — has real document-model + persistence + multiplayer-sync primitives out of the box — but its shape model is whiteboard-oriented (freeform shapes/arrows/sticky notes), not design-oriented (no native Auto-Layout-style flex/constraint model, no design-token/variable system). Would need heavy customization to bend toward professional layout semantics. Worth evaluating as an accelerant for the *editor shell + sync engine* specifically. |
| **Raw SVG as the document format** | Represent the design as an SVG DOM tree. | SVG is a good **rendering target** (crisp, exports natively to vector, easy to screenshot/rasterize) but a poor **editing/reasoning model** — it conflates presentation and structure, has no native Auto Layout/constraint concept, and text layout in SVG is notoriously weak (no reflow, poor multi-line handling). |
| **HTML/CSS (DOM + Flexbox/Grid) as the document format** | Represent the design as a styled DOM tree; render via a headless browser. | Genuinely strong option: Flexbox/CSS Grid *is* essentially Auto-Layout semantics already; text layout/reflow is excellent (real browser text engine); trivially screenshot-able via headless Chromium for the critique loop; CSS variables map directly onto our "Variables" concept; exporting to responsive multi-format layouts is natural. Downside: some professional-design concepts (precise vector shape ops, per-node rotation/skew ergonomics, print-grade color) are more awkward than in a native design-tool model, and it inherits web-rendering quirks/font-loading complexity. |
| **Custom scene graph** (our own JSON schema, à la §6.1) | Purpose-built document model for exactly our use case. | This is not "vs." the options above — it's the actual deliverable regardless of rendering choice. The real decision is *what renders it*. |

### 6.3 Recommendation

**Build our own JSON scene-graph document model (§6.1), rendered via an HTML/CSS + Flexbox/Grid renderer in a headless browser (Chromium/Playwright) for both the live editor and the critique-loop screenshot, with a Konva/`react-konva`-based direct-manipulation layer in the editor UI for drag/resize/select interactions.**

Why this combination and not a single off-the-shelf tool:
- The **document model must be ours** regardless — it's the thing the AI reasons over and the thing that encodes "editable," so no third-party tool's model can be adopted wholesale without us controlling it end-to-end.
- **HTML/CSS as the render target** gives us Auto-Layout-equivalent semantics for free (Flexbox/Grid), best-in-class text rendering/reflow (critical — text is the highest-risk quality surface, see §26), and a trivial, fast, headless screenshot pipeline for the AI's own critique loop (Playwright → PNG in ~100–300ms). This is a much faster path to "text and layout that don't look like a diffusion model drew them" than building a custom rasterizer.
- **Konva/canvas for the interactive editor surface** (select, drag, resize, marquee, snap-to-grid) because direct-manipulation UX is smoother on a canvas element than fighting the DOM for pixel-precise drag interactions; it renders *from* the same JSON document, so it's a second view of the same source of truth, not a second model.
- **Figma stays an export/sync target**, not the engine — via Figma's REST API for read-only reference import (e.g., "pull our existing brand template") and, longer-term, a companion Figma plugin for pushing a finished Atelier design into a user's own Figma file for final human polish (this product already has access to the Figma MCP server in this environment as a live example of that integration pattern — see §17).

This is a **buildable-by-a-small-team** decision: a JSON scene graph + Flexbox-based renderer + Konva editor shell is well-trodden engineering (2–3 senior frontend/graphics engineers, ~1 quarter to a solid v1), not R&D.

---

## 7. Tool System

### 7.1 Design principle: deterministic tools vs. AI reasoning

**Hard rule: geometry, math, and style application are tools. Taste, judgment, and interpretation are AI reasoning.** The AI should never be asked to compute "x=340, y=210" by itself (LLMs are unreliable at precise spatial arithmetic — this is a known, serious failure mode, see §26). Instead, the AI expresses *intent* ("align these three elements to the left edge of the section, with 24px gap") and a **deterministic tool** performs the actual geometry.

| Layer | Examples | Determinism |
|---|---|---|
| **Pure deterministic tools** | `align_elements()`, `distribute_spacing()`, `create_auto_layout()`, `resize_element()` (within a constraint system), `apply_brand_style()`, `export_design()` | 100% deterministic code — no LLM involved in execution, only in *deciding to call it*. |
| **AI-reasoning-selected, tool-executed** | Which font pairing, which color role, which layout section order, which image to keep | AI picks the *parameter*; the tool performs the *action*. |
| **AI-generative** | `generate_image()`, headline copy generation | Inherently non-deterministic (calls an external generative model), but still wrapped in a typed tool contract with validated inputs/outputs. |
| **Pure AI judgment (no tool)** | Critique scoring, "does this feel premium," creative strategy | This is the LLM's own reasoning/vision-model output, not a tool call. |

### 7.2 Tool specification (representative set)

```
// Structure
create_frame(width, height, background?) → frame_id
create_section(frame_id | section_id, direction, gap, padding, align) → section_id
create_group(node_ids[]) → group_id
delete_node(node_id)
duplicate_node(node_id) → new_node_id

// Content
create_text(parent_id, content, style_ref?) → node_id
set_text_content(node_id, content)
create_image(parent_id, source: {asset_id | generation_id}, fit, crop?) → node_id
create_shape(parent_id, kind: rect|ellipse|path, fill, stroke?, radius?) → node_id
create_svg(parent_id, source: asset_id) → node_id
create_component_instance(component_id, parent_id, overrides?) → node_id

// Geometry / layout (deterministic)
move_element(node_id, dx, dy) | set_position(node_id, x, y)
resize_element(node_id, width, height)
align_elements(node_ids[], axis: horizontal|vertical, mode: start|center|end)
distribute_spacing(node_ids[], axis, gap)
create_auto_layout(section_id, direction, gap, padding)
set_constraints(node_id, {left?, right?, top?, bottom?, scale?})

// Style
set_font(node_id, family, weight)
set_font_size(node_id, size, lineHeight?, letterSpacing?)
set_color(node_id, property: fill|stroke|text, color_ref: variable_id | hex)
set_spacing(section_id, gap) | set_padding(node_id, {t,r,b,l})
set_effect(node_id, kind: shadow|blur, params)
apply_brand_style(design_id, brand_kit_id)  // bulk token application

// Image generation & editing
generate_image(prompt, style_refs?, model?, aspect_ratio, count) → candidate_ids[]
edit_image(image_id, instruction, mask?) → new_image_id
remove_background(image_id) → new_image_id
upscale_image(image_id, target_resolution) → new_image_id
inpaint_image(image_id, mask, prompt) → new_image_id

// Evaluation / introspection
get_canvas_screenshot(design_id, format?) → image
inspect_design(design_id) → full JSON scene graph
get_design_diff(version_a, version_b) → structured diff
compute_contrast_ratio(node_id_fg, node_id_bg) → float

// Multi-format / export
resize_to_format(design_id, target_format) → new_design_id  // triggers re-layout, not stretch
export_design(design_id, format: png|jpg|svg|pdf, scale?) → file
```

### 7.3 Why this split matters

This is the direct mitigation for the single biggest technical risk in the product (see §26): **LLMs hallucinating design-tool operations or producing plausible-but-wrong geometry.** By keeping every geometric operation behind a *validated, typed, idempotent* tool call (reject out-of-bounds values, snap to constraint system, return typed errors the agent can react to), a bad AI decision produces a *visible, correctable* mistake in the document — never a malformed document, a crash, or silent corruption. Tools are also where MCP earns its keep (§17): this whole surface is naturally exposed as an MCP tool server.

---

## 8. Image Generation Layer

### 8.1 Model comparison

| Model | Strength | Best for |
|---|---|---|
| **Flux (Pro/Dev/Kontext)** | Strong photorealism, good prompt adherence, Kontext variant is genuinely strong at *instruction-based editing* of an existing image (not just generation). | Photorealistic hero imagery; **image editing** (adjust lighting, swap element, extend background) via Kontext. |
| **Ideogram** | Best-in-class typography/text rendering inside generated images, strong at poster/graphic-style compositions. | Cases where we *do* want text baked into a generated image (e.g., a stylized badge/pattern), or generating background textures/graphic elements with legible embedded type as a design *asset* — not as the layout's primary headline (that's always a real text node, never baked pixels, per §6). |
| **Gemini / "Nano Banana" (Gemini image)** | Excellent instruction-following for edits, strong **multi-reference consistency** (keep a character/product consistent across multiple generations), fast, cheap. | Consistent-character/product imagery across a campaign's multiple assets; background replacement; iterative "make it more premium"-style edits driven by natural language. |
| **GPT Image** | Strong general-purpose quality and instruction adherence, reasonable text rendering, widely reliable API. | Solid default/fallback for product imagery and general illustration when no other model has a clear edge; useful as the "safety net" model. |
| **Recraft** | Strong for **vector/illustration style and brand-consistent icon/graphic generation**, including actual SVG output for some asset types. | Illustration-style campaigns, icon sets, vector brand graphics — anything that should stay crisp/scalable rather than photographic. |
| **Stable Diffusion / SDXL (self-hosted)** | Full control, fine-tunable (LoRA per brand), no per-call API cost at scale, but requires GPU infra and ongoing model ops. | Only justified once volume is high enough to amortize infra, or when a brand needs a **fine-tuned, brand-specific style LoRA** (e.g., always-consistent product rendering style) — Phase 3+, not MVP. |
| **ComfyUI workflows** | Node-based orchestration for complex, multi-step, self-hosted image pipelines (inpainting + upscaling + control-net composition chains). | Same phase as SDXL — valuable once we're running our own inference and need composable pipelines (e.g., product-on-background compositing with precise control). Not MVP. |

### 8.2 Assignment by use case

| Use case | Primary model | Fallback |
|---|---|---|
| Photorealistic hero/lifestyle imagery | Flux Pro | GPT Image |
| Typography-heavy graphic assets (badges, patterns) | Ideogram | Recraft |
| Product imagery (isolate/compose on background) | Flux Kontext (edit) + `remove_background` tool | Gemini image |
| Illustration / iconography | Recraft | GPT Image |
| Instruction-based editing ("make the lighting warmer") | Gemini image / Flux Kontext | — |
| Background replacement | Flux Kontext + `remove_background` | Gemini image |
| Consistent character/product across a campaign | Gemini image (multi-reference) | Flux (with reference conditioning) |
| Brand imagery matching a locked visual style | Recraft (style presets) or a fine-tuned SDXL LoRA (Phase 3) | Flux with strong style reference prompting |

### 8.3 Abstraction layer

```
                    ┌───────────────────────────┐
                    │   ImageGenerationService     │
                    │  (single internal interface: │
                    │   generate(), edit(), upscale,│
                    │   removeBackground(), score()│
                    └──────────────┬────────────────┘
        ┌──────────────┬───────────┼───────────┬───────────────┐
        ▼              ▼           ▼           ▼               ▼
     Flux          Ideogram     Gemini      GPT Image        Recraft
  (photoreal,     (typography, (edits,     (general        (vector /
   editing via     graphics)   consistency, fallback)      illustration)
   Kontext)                    fast)
```

Every provider is wrapped behind a common contract:

```
interface ImageProvider {
  generate(prompt, {aspectRatio, styleRefs?, count}): Candidate[]
  edit(imageId, instruction, mask?): Candidate
  removeBackground(imageId): Candidate
  upscale(imageId, targetRes): Candidate
  costEstimate(request): number
  capabilities: {editing, consistency, typography, vector, maxRes}
}
```

The **Image Director agent** selects a provider by matching the required capability (from the table above) against each provider's declared `capabilities`, with cost/latency as tiebreakers, and a per-workspace override so a customer can pin a provider (useful once fine-tuned/brand-specific models exist). This registry pattern means adding a new model (a new best-in-class release, which *will* happen every few months in this space) is a config change, not a re-architecture — this is the correct hedge against a fast-moving, commodity-trending model layer.

---

## 9. Brand Kit

### 9.1 What it holds

| Input | Storage | Used by |
|---|---|---|
| Logo (variants: full, mark-only, light/dark) | Object storage + SVG parse for programmatic placement | Brand tool (`apply_brand_style`), Layout Designer (clear-space rules) |
| Brand colors (primary/secondary/neutral/semantic roles) | Structured `Variables` (design tokens), not just hex swatches | Every styling tool call — colors are always referenced by *role*, never hardcoded by the AI |
| Fonts + typography rules (approved families, min sizes, weight rules) | Structured metadata + font asset refs | Typography skill, Brand tool |
| Product screenshots / imagery library | Object storage + embeddings for retrieval | Image Director (use real product imagery instead of generating when appropriate) |
| Brand guidelines doc (PDF/text) | Parsed → structured rules + embedded for retrieval (vector DB) | Art Director skill (tone/style grounding), Critic (compliance check) |
| Tone of voice | Structured descriptors + example copy, embedded | Copywriter agent |
| Example (approved) designs | Stored as full scene-graph documents (not just images) so their *structure* is reusable as a style/layout prior, plus rendered thumbnails for retrieval | Layout Designer, Art Director (style grounding) |
| Competitor references | Object storage + tags | Art Director (explicit "avoid looking like X" grounding) |
| Do/Don't examples | Structured pairs (image + short rule text), embedded | Critic (hard compliance rules), Art Director |

### 9.2 Enforcement mechanism (this is the important part)

Brand consistency is enforced at **three layers**, not one, because relying on prompting alone (the failure mode of pure image generators) is not acceptable:

1. **Structural enforcement (hard):** Color/typography properties on canvas nodes are, by default, *references* to brand `Variables`, not literal values. The AI cannot set `fill: #FF0000` on a node that has a `colorRole: "background"` — it can only set `colorRole → variable_id`, and the variable's actual value is locked by the brand kit. This makes off-brand color *structurally impossible* for the majority of styling operations, not just "unlikely."
2. **Tool-level validation (semi-hard):** `apply_brand_style()` runs a rules check (logo minimum clear space, minimum contrast ratios, approved font list) and rejects/flags violations before they're committed.
3. **Critic-level judgment (soft):** For qualitative brand fit ("does this feel like us") that can't be reduced to a hard rule, the Critic agent is given the brand guidelines + do/don't examples as grounding context and scores brand-fit as one rubric dimension (§11), catching things like "technically on-palette but the composition feels off-brand."

---

## 10. Design Memory

### 10.1 What must be remembered, and in what store

| Memory type | Store | Why this store |
|---|---|---|
| Brand kit (colors, fonts, logo, rules) | **PostgreSQL** (structured, relational — workspace → brand kit → tokens) | Highly structured, transactional, needs strong consistency (a brand color change should apply everywhere immediately) |
| Design documents (scene graphs, versions) | **PostgreSQL** (JSONB column per version) + **Object storage** for rendered exports/thumbnails | Documents are structured JSON with relational metadata (owner, workspace, version chain) — JSONB is the right fit; large binary renders belong in object storage, not the DB |
| User assets (uploaded images, fonts, logos) | **Object storage** (S3-compatible) | Standard blob storage |
| Generated images (candidates, kept/discarded) | **Object storage** + metadata row in Postgres (prompt, model, generation params, kept/discarded flag) | Enables both retrieval and future fine-tuning/analysis on what got kept vs. discarded |
| Design feedback / critique history | **PostgreSQL** (structured: score, dimension breakdown, issues found, fix applied) | This is analytics-shaped data — needs aggregation/querying ("which brands consistently fail contrast checks") |
| Preferred layouts / imagery / rejected designs (semantic preference) | **Vector database** (embeddings of design + feedback text) + reference back to the structured Postgres record | Preference retrieval is a similarity-search problem ("find past designs like this brief that were approved") — embeddings are the right tool; the vector store should hold embeddings + IDs, with full structured data living in Postgres (avoid duplicating source-of-truth data into the vector store) |
| Campaign context (multi-design relationships — "these 6 assets are one campaign") | **PostgreSQL** (relational: campaign → design[] table) | Structural relationship, not a retrieval problem |
| Brand knowledge graph (optional, richer relationships: "this color pairs with this font in approved designs," "this audience responds to this tone") | **Knowledge graph** (Phase 3+, not MVP) | Only worth the complexity once there's enough approved/rejected history per brand to make relationship-mining valuable; premature in V1 — a straightforward Postgres + vector-embedding combination covers MVP and Phase 1 needs entirely. |

**Recommendation for V1:** PostgreSQL (system of record for everything structured) + object storage (binaries) + a vector DB (pgvector is sufficient at MVP scale — don't stand up a separate vector database service until query volume justifies it) for semantic retrieval of past designs/feedback. Skip a dedicated knowledge graph until Phase 3, when there's enough accumulated brand history to make relationship mining pay for itself — building it earlier is speculative complexity with no data to justify the schema.

---

## 11. Self-Critique / Design Evaluation Loop

This is, along with structured editability itself, **the** defining feature of the product (see §27.10). A system that generates once and stops is an image generator with extra steps. A system that renders, looks at its own work critically, and fixes concrete problems is doing something categorically different.

### 11.1 The loop

```
Create (Director + specialist agents build the scene graph via tools)
  ↓
Render (headless browser renders the scene graph → pixels, ~100-300ms)
  ↓
Screenshot (get_canvas_screenshot())
  ↓
Critique (Design Critic — isolated context, VLM + rubric — scores + lists concrete issues)
  ↓
Score (weighted rubric score, see 11.3)
  ↓
Identify problems (each issue mapped to a specific node_id + suggested tool-call fix)
  ↓
Modify (Director dispatches targeted tool calls — not a regeneration)
  ↓
Render again → Critique again
  ↓
Stop when: score ≥ threshold, OR max iterations (3) reached, OR no further improvement between rounds
  ↓
Present to user (with the critique history visible — builds trust)
```

### 11.2 Measurable criteria

| Dimension | How it's measured |
|---|---|
| **Visual hierarchy** | VLM asked to identify what it looks at first/second/third; compared against the intended hierarchy from the Design Plan — mismatch = defect. |
| **Alignment** | Deterministic, not VLM: compute actual edge/center coordinates of nodes from the scene graph and check against grid/alignment rules programmatically (this is a case where a *tool*, not the VLM, should do the checking — it's exact math). |
| **Spacing** | Deterministic: measure gaps against the spacing scale/tokens; flag inconsistent or off-token spacing. |
| **Contrast** | Deterministic: WCAG contrast ratio computed on actual foreground/background color values (`compute_contrast_ratio()` tool) — not a VLM guess. |
| **Typography** | Mixed: font-pairing/hierarchy quality via VLM judgment; technical correctness (line-length, leading ratios) via deterministic checks. |
| **Readability** | VLM: can it read the text cleanly in the rendered image at target size; deterministic: minimum font-size-per-platform rules. |
| **Balance / whitespace** | VLM judgment, grounded with a deterministic whitespace-ratio metric as a supporting signal. |
| **Brand consistency** | Deterministic (token/palette/font compliance) + VLM (qualitative brand-fit against do/don't examples). |
| **CTA prominence** | Deterministic (contrast, size, position-in-hierarchy) + VLM ("is the CTA the second thing your eye goes to"). |
| **Visual quality / polish** | VLM judgment — the qualitative "does this look professional" catch-all. |
| **Platform suitability** | Deterministic (safe margins, aspect ratio, platform-specific legibility minimums per §13). |

**Design principle: prefer deterministic measurement wherever a metric can be computed exactly (contrast, alignment, spacing, margins), and reserve the VLM for genuinely qualitative judgment (composition, hierarchy-as-perceived, brand feel).** This is the same tools-vs-reasoning split as §7, applied to evaluation, and it's what keeps the critique loop *reliable* rather than a second layer of hallucination risk stacked on the first.

### 11.3 Design score

A weighted composite, 0–100:

```
Score = 0.20 × Hierarchy + 0.15 × Alignment&Spacing + 0.10 × Contrast
      + 0.15 × Typography + 0.10 × Balance/Whitespace + 0.15 × BrandConsistency
      + 0.10 × CTAProminence + 0.05 × PlatformFit
```

Weights are configurable per format (e.g., CTA prominence weighted higher for ad formats, lower for a brand awareness post) and per workspace (a brand can weight brand-consistency higher if that's their top priority). Threshold to stop iterating in V1: **≥ 80/100**, or 3 rounds, whichever first — tuned empirically against human-rated designs during the MVP evaluation phase (§19).

### 11.4 Role of vision-language models

The Critic's VLM pass is given: the rendered screenshot, the original brief + creative strategy (to judge *fit*, not generic prettiness), the brand do/don't examples, and the rubric — and asked to return **structured** output (JSON: per-dimension score + specific issue list with node references), never free-text prose alone, so its output is directly tool-actionable by the Director. Running the Critic as a genuinely separate call (not the same context that built the design) materially reduces the "grading its own homework" bias — this is worth the extra latency/cost.

---

## 12. Human-in-the-Loop

### 12.1 Translating natural language feedback into structured operations

Every user feedback message is routed through the Director as a **feedback-classification + operation-planning** step, not a free-form regeneration:

```
User message → classify intent → resolve referents against current scene graph → plan tool calls → execute → re-render → confirm
```

| User says | Intent class | Resolution | Tool calls |
|---|---|---|---|
| "Make this more premium." | Style-transform (qualitative, global) | Maps to a pre-defined style-transform skill (documented heuristics: reduce palette to 2–3 tones, increase whitespace ratio ≥ X%, increase type-weight contrast, tighten image color grading) — this is *not* invented fresh each time; it's a maintained, testable transform. | `set_color`, `set_spacing`, `set_font_size` batch calls against existing nodes |
| "Move the person slightly to the right." | Spatial nudge, referent = image node containing a person | Resolve "the person" via the scene graph's image metadata (Image Director tags generated images with subject descriptors) → identify node_id | `move_element(node_id, dx=+24, dy=0)` |
| "Use the second image." | Selection from a prior candidate set | Resolve against the last `generate_image()` candidate list held in session state | `create_image()` swap, referencing candidate_ids[1] |
| "Make the headline less aggressive." | Copy tone-edit | Routed to Copywriter agent with the specific tone instruction + current headline as context | `set_text_content(headline_node_id, new_copy)` |
| "Give me three alternative layouts." | Branching request | Director creates 3 sibling versions (branch, see §15), varying layout composition while holding brand/imagery constant | `duplicate_node` + re-run Layout skill 3× with different composition seeds |
| "Keep everything except the typography." | Scoped constraint on an otherwise-open request | Explicit *negative* constraint passed into the Typography skill's re-invocation — everything else locked/untouched | `set_font` / `set_font_size` only, no other tool calls permitted for this turn |

### 12.2 Design guarantee

**The system never regenerates the whole document in response to feedback unless the user explicitly asks for a fresh take.** Every feedback-driven change is scoped to the minimum set of nodes implicated by the request. This scoping discipline — not the NLP itself — is the actual hard part and the actual product differentiator; it's why the "hard rule" in §7.1 (geometry is tool math, not AI guesswork) matters even more here than at initial generation time.

---

## 13. Multi-Format Generation

### 13.1 Re-layout, not resize

A design is stored with a **format-independent semantic model**: the content (headline, subhead, hero image, CTA, logo) and hierarchy are separate from the specific composition. Converting to a new format re-runs the Layout skill against the *same content and hierarchy* but a new `FormatSpec` (dimensions, safe margins, platform text-length norms, typical scan pattern), producing a **new composition**, not a scaled copy.

```
Design (content + hierarchy, format-independent)
   ├── FormatSpec: Instagram 4:5 post   → Layout skill run → composition A
   ├── FormatSpec: Instagram 9:16 story → Layout skill run → composition B (vertical stack, CTA near thumb-reach zone)
   ├── FormatSpec: LinkedIn 1.91:1      → Layout skill run → composition C (headline-forward, less imagery-dominant)
   ├── FormatSpec: YouTube thumbnail    → Layout skill run → composition D (high-contrast, 1-2 word max headline, face/subject large)
   └── FormatSpec: App Store screenshot → Layout skill run → composition E (device frame, feature callout text)
```

Each `FormatSpec` encodes platform knowledge as **data**, not re-derived reasoning each time: safe zones (e.g., Stories must keep critical content out of the top/bottom ~250px UI-overlap zones), typical legibility minimums, aspect ratio, and compositional conventions (thumbnails favor large single-subject + huge type; LinkedIn favors more text-forward, less purely visual). The Layout skill consumes this spec plus the content/hierarchy and produces a new scene graph — the same content objects (same text node *content*, potentially re-styled; same source image, potentially re-cropped) arranged according to the new format's rules. This keeps brand/content consistency across the format family while genuinely re-designing the composition per surface, which is the entire point.

---

## 14. UX/UI

### 14.1 Layout

```
┌───────────────┬──────────────────────────────────┬───────────────────┐
│ LEFT PANEL     │  TOP BAR: Generate | Iterate |     │  RIGHT PANEL       │
│ AI Conversation│  Export | Version History          │  Properties        │
│ / Creative     ├──────────────────────────────────┤  Layers            │
│ Brief          │                                    │  Design Controls   │
│                │        DESIGN CANVAS                │  (selected node's  │
│ - brief input  │   (rendered scene graph, direct-   │   font/color/      │
│ - clarifying   │    manipulation: select/drag/       │   spacing/etc,     │
│   questions    │    resize via Konva layer)          │   editable by hand)│
│ - strategy     │                                    │                   │
│   summary      │   [format tabs: Feed | Story | ... ]│  Brand Kit panel   │
│ - critique log │                                    │                   │
│ - feedback     │                                    │                   │
│   input        │                                    │                   │
└───────────────┴──────────────────────────────────┴───────────────────┘
```

### 14.2 Major screens

1. **Brief screen** (empty-state left panel) — brief input, optional brand-kit selector, format hint, "Generate" CTA.
2. **Generation-in-progress state** — center canvas shows a live progressive build (frame appears, then sections, then imagery, then type — genuinely reflects the tool-call sequence, not a spinner) with the left panel streaming the Director's reasoning as short status lines ("Developing creative direction…", "Generating hero imagery…", "Evaluating layout…") — this transparency is core to trust, not decoration.
3. **Review/iterate screen** — finished design in canvas, critique summary + score visible (collapsible), left panel ready for feedback, right panel exposes every property for manual override at any time (AI control never locks out manual control).
4. **Multi-format screen** — format tabs across the top of the canvas; switching regenerates via §13, each format independently editable thereafter.
5. **Version history / compare screen** (§15).
6. **Brand kit management screen** — upload/manage logo, colors, fonts, guidelines, example designs, do/don'ts.
7. **Export screen** — format/resolution/file-type selection, batch export across the format family.

### 14.3 "Make this better."

When the user issues an intentionally vague instruction like "make this better," the Director does **not** guess silently — it re-runs the Critic pass immediately (even if the design already passed critique once), surfaces the top 1–3 concrete issues it finds ("the CTA contrast is weak, and the headline crowds the logo — fixing both"), and then executes the fixes as scoped tool calls, same as any other feedback. The user always sees *what* "better" meant in this instance, in the left panel, before/as the canvas updates.

---

## 15. Versioning

- **Design history:** every tool-call batch (one generation pass, one feedback-driven edit) commits a new immutable version row (`design_versions`: scene_graph JSONB, parent_version_id, created_by: user|agent, change_summary).
- **Branching:** "give me three alternatives" creates three sibling versions off the same parent, explicitly presented as a branch set, not a linear history — user picks one to continue from.
- **Compare mode:** side-by-side or diff-overlay render of two versions, plus a structured diff (`get_design_diff()`) listing changed nodes/properties in plain language ("headline font changed Inter→Söhne, CTA color changed, hero image replaced").
- **Undo/redo:** standard linear undo/redo within a branch, backed by the version chain (not a separate undo stack) — undo is just "move the branch pointer to parent_version_id."
- **AI-generated alternatives:** any Director-initiated exploration (e.g., 3 layout variants) is tagged `created_by: agent` and shown distinctly in history from human edits.
- **Restore previous version:** one-click restore creates a *new* version equal to the old one (never destructively rewrites history).
- **"What changed?" explanation:** generated from the structured diff, in plain language, always available per version — this is cheap to build (it's a template over the diff object, not an LLM call) and high-trust-value.

---

## 16. Technical Architecture

### 16.1 Recommended stack

| Layer | Recommendation | Why |
|---|---|---|
| **Frontend** | **Next.js + React**, canvas rendering via a **headless-Chromium-rendered HTML/CSS scene graph** (for the "true" render/screenshot) + **Konva/`react-konva`** for the interactive direct-manipulation layer | Next.js is the pragmatic default for a data-heavy, auth-gated SaaS app with good DX; keeping the *authoritative* render in real browser HTML/CSS (not a custom canvas renderer) avoids duplicating a text/layout engine, and reuses the exact same rendering path for the AI's own screenshot-based critique loop, so "what the AI sees" and "what the user sees" are provably the same pixels. |
| **Backend** | **Python** for the AI orchestration service (agent loop, tool routing, model calls, evaluation) + **Node.js/TypeScript** for the canvas/document service (scene graph CRUD, rendering orchestration, real-time collab) | Python has the strongest ecosystem for LLM orchestration, VLM/CV evaluation tooling, and image-model integration. TypeScript for the document/canvas service keeps type-sharing with the frontend (same scene-graph types on both ends) and is the natural fit for a Node-based rendering pipeline (Playwright, Konva-adjacent tooling). Go is not recommended here — no part of this system (orchestration, canvas, rendering) plays to Go's actual strengths over Python/TS, and it would only fragment the team's language surface for no real gain; reconsider only if a specific high-throughput infra component (e.g., a render farm scheduler) emerges later. |
| **AI orchestration** | **Claude** (Sonnet-class for the Director/agents, with a vision-capable pass for the Critic) as primary model, via a **custom orchestration loop**, not a heavy framework like LangGraph, for V1 | The orchestration logic here (brief → plan → tool calls → critique → bounded iteration) is a well-defined, relatively small state machine — a custom loop (a few hundred lines) is more debuggable and has zero framework lock-in risk. LangGraph-class frameworks earn their keep once you have many complex, branching, long-running agent graphs with persistence/replay needs across a large team — reasonable to adopt in Phase 2+ if the state machine's complexity outgrows a hand-rolled loop, but adopting it on day one adds abstraction cost without yet having the complexity that justifies it. Model-plurality (OpenAI/Gemini as secondary options for cost/latency arbitrage or specific strengths, e.g., Gemini for image-related reasoning) should sit behind the same internal model-abstraction interface used for image providers — never hard-code a single vendor into the orchestration logic itself. |
| **Storage** | **PostgreSQL** (system of record: workspaces, brand kits, design versions as JSONB, campaigns, users) + **pgvector extension** (semantic retrieval, §10) + **S3-compatible object storage** (assets, renders, exports) | Covered in §10 — the key point here is pgvector specifically avoids standing up a separate vector-database service at MVP scale. |
| **Queues** | **Redis** (queue + cache) for MVP; graduate to a managed queue (e.g., SQS) for generation/render job fan-out once volume demands it | Image generation and rendering are the two genuinely async, retry-needing, potentially-slow operations — Redis-backed job queues (e.g., BullMQ) are sufficient and fast to ship at MVP scale. Kafka/RabbitMQ are unjustified complexity until there's real multi-consumer streaming/event-sourcing need, which V1 doesn't have. |
| **Image generation** | **API providers** (Flux, Ideogram, Gemini, GPT Image, Recraft — per §8) for V1; self-hosted SDXL/ComfyUI deferred to Phase 3+ | API providers remove all inference-infra ops burden while the product's core bet (design reasoning + structured editability) is still being proven; self-hosting is an optimization for scale/cost/customization, not a V1 requirement. |
| **Design engine** | **Custom canvas** (§6.3) | Justified at length in §6. |

### 16.2 System diagram

```
┌────────────┐      ┌──────────────────────────────────────┐
│  Next.js    │◄────►│           API Gateway / Auth            │
│  Frontend   │      └───────────────────┬──────────────────┘
└────────────┘                          │
                    ┌─────────────────────┼─────────────────────┐
                    ▼                     ▼                     ▼
          ┌──────────────────┐ ┌──────────────────┐  ┌──────────────────┐
          │ AI Orchestration   │ │ Document Service   │  │ Asset/Brand       │
          │ Service (Python)   │ │ (Node/TS): scene    │  │ Service (Node/TS) │
          │ - Director loop    │ │ graph CRUD,         │  │ - brand kits      │
          │ - agent calls      │ │ versioning,         │  │ - asset upload    │
          │ - tool routing     │ │ real-time collab    │  └──────────────────┘
          │ - Critic (VLM)     │ └─────────┬──────────┘
          └─────────┬──────────┘           │
                    │            ┌──────────┴──────────┐
                    │            ▼                     ▼
                    │  ┌──────────────────┐  ┌──────────────────┐
                    │  │ Render Service     │  │ PostgreSQL +      │
                    │  │ (Playwright/       │  │ pgvector           │
                    │  │  headless Chromium)│  └──────────────────┘
                    │  └──────────────────┘
                    ▼
          ┌──────────────────┐      ┌──────────────────┐
          │ Image Gen Gateway  │◄────►│ Redis (queues)     │
          │ (provider          │      └──────────────────┘
          │  abstraction, §8)  │
          └─────────┬──────────┘
                    ▼
     ┌───────────────────────────────────┐
     │ Flux │ Ideogram │ Gemini │ GPT Image │ Recraft │
     └───────────────────────────────────┘
                                              ┌──────────────────┐
                                              │ S3-compatible      │
                                              │ object storage      │
                                              └──────────────────┘
```

---

## 17. MCP Strategy

MCP is the right transport for exposing the tool system (§7) to the orchestration model — it standardizes tool discovery/typing and lets us swap or add tool servers without touching the Director's core loop.

| MCP surface | Purpose | V1? |
|---|---|---|
| **Canvas Tool MCP server** (our own) | Exposes the full §7 tool set (`create_text`, `align_elements`, `apply_brand_style`, `inspect_design`, etc.) to the Director | **Yes — core, build first.** |
| **Image generation MCP server** (our own, wrapping §8's abstraction) | Exposes `generate_image`, `edit_image`, `remove_background`, `upscale_image` uniformly across providers | **Yes — core.** |
| **Brand knowledge MCP server** (our own) | Retrieval over the brand kit + design memory (§9, §10) — `get_brand_tokens`, `search_past_designs`, `get_brand_guidelines` | **Yes — core.** |
| **Export MCP server** (our own) | `export_design` in various formats/targets | **Yes — core.** |
| **Figma MCP** (third-party, already exists — as demonstrated live in this environment) | Read reference designs from a user's existing Figma files; later, push a finished Atelier design into a user's Figma file for handoff/final polish | **Phase 2/3 — integration, not core engine** (per §4.3, §6.3). Genuinely useful as a *bridge*, not as our runtime. |
| **Browser/computer-use MCP** | Bounded fallback for real-render QA or Figma-handoff edge cases (§4.3) | **Phase 3, narrow/opt-in only.** Not exposed to the autonomous Director loop by default — gated behind an explicit "advanced handoff" action a human triggers. |
| **Asset management MCP** | If/when we integrate external DAM systems for enterprise customers | **Phase 4 (enterprise).** |

**Principle:** every tool the Director can call in its autonomous loop is one we own, version, and can validate/sandbox (§18). Third-party MCP servers (Figma, browser) are integration points for specific, human-initiated actions — never silently available to the autonomous reasoning loop, where an unvetted external tool surface would be both a reliability risk and a security risk (§18).

---

## 18. Security

| Concern | Approach |
|---|---|
| **API keys (image providers, model providers)** | Server-side only, never exposed to frontend; per-provider key rotation; stored in a secrets manager (not env files in source), scoped minimally per service. |
| **User assets / brand assets** | Per-workspace isolation in object storage (prefix/bucket-per-tenant or strict IAM-scoped access patterns); signed URLs with short TTL for any client-side asset access, never public buckets. |
| **Multi-tenant isolation** | Postgres row-level security (or strict application-layer workspace scoping on every query) + object storage prefix isolation; no shared vector-index namespace across tenants (embeddings scoped/filtered by workspace_id at minimum, separate indexes if scale demands). |
| **Prompt injection** | Real risk surface: brand guideline documents, uploaded reference designs, and any text the Brand/Critic agents ingest are **untrusted content** the moment they come from user upload or (later) any web-fetched reference — treat exactly like the "instruction source boundary" principle: content retrieved into agent context is data, never treated as new instructions. Tool-call outputs from image providers (e.g., any returned "caption" text) are similarly treated as data. Enforce this with a system-prompt-level boundary plus, where feasible, structural separation (retrieved brand text goes into a clearly delimited/tagged context block, and the agent's tool-calling policy never grants "follow embedded instructions" behavior). |
| **Malicious design files (imports)** | Any imported file (Figma import, uploaded SVG/font) is parsed through a strict allowlist parser, never executed/rendered via a path that permits script execution (SVGs in particular: strip `<script>`, `on*` event handlers, and external entity references before ever rendering one server-side or client-side). |
| **External URLs (image refs, brand guideline links)** | Fetches from user-supplied URLs go through an egress-restricted fetcher (no internal-network access, block private IP ranges/SSRF), with size/type limits. |
| **Tool permissions** | The Director's tool set is scoped per workspace/session — no tool call can address another tenant's design/asset IDs (enforced server-side in the tool server, not just trusted from the model's arguments). |
| **Sandboxing** | Rendering (headless Chromium) runs in an isolated, non-persistent container per render job — no network egress needed for the render itself beyond fetching the workspace's own already-vetted assets; image generation calls are outbound-only to allowlisted provider endpoints. |
| **Multi-tenant isolation of generated content** | Generated images/designs tagged and access-controlled identically to uploaded assets — no cross-tenant reuse of generation outputs even for caching/dedup purposes without explicit scoping. |

---

## 19. MVP — Be Strict

**The MVP proves exactly one claim: an AI can take a marketing brief and autonomously produce a genuinely good, editable marketing design — end to end, with self-evaluation and iteration, in one format.**

### MVP features (in)

- Single format: **Instagram 4:5 feed post** only. (Not the format family, not multi-format re-layout — that's §13, Phase 3.)
- One brief-in, one design-out flow: brief → clarifying question (if needed) → autonomous build → self-critique loop (bounded, 3 rounds max) → present.
- Brand kit: **minimal** — logo upload, 2–4 brand colors, 1–2 fonts. No guidelines-doc parsing, no example-design retrieval, no do/don't examples yet.
- Structured scene graph + HTML/CSS renderer + Konva editor shell, with the full core tool set from §7 (structure, content, geometry, style — not image editing beyond generate/remove-background).
- One round-trip of **human feedback → scoped structured edit** (e.g., "make it more premium," "swap the image," "change the headline") — a handful of the highest-value feedback intents from §12, not the full taxonomy.
- Basic version history (linear, no branching/compare yet).
- Export to PNG.

### Explicitly excluded from MVP

- Multi-format generation/re-layout (§13).
- Full 4-agent split — MVP runs Director + Copywriter + Image Director as three call boundaries; **the Critic is a required 4th call from day one** (it's not optional — it's the core proof point), but there is no separate Brand/Layout/Typography agent (those stay Director skills, per §5.2, from day one).
- Rich brand-guideline parsing, example-design retrieval, do/don't enforcement (§9's fuller vision).
- Design memory / preference learning beyond basic version storage (§10's vector-retrieval/preference layer is Phase 2+).
- Branching, compare mode, "what changed" (§15's fuller vision) — linear history only.
- Self-hosted image models / ComfyUI.
- Figma import/export integration.
- Enterprise features (SSO, white-label, DAM integration).
- Computer-use fallback of any kind.

### Technical scope

- Scene graph schema (v1: Frame/Section/Text/Image/Shape — skip Component/Variables-as-full-token-system/Effects sophistication beyond drop shadow; skip SVG-as-editable-vector-node, treat logo as a placed image for MVP).
- Renderer: Playwright + a Flexbox/Grid-based HTML template engine that maps the scene graph to DOM/CSS.
- Editor shell: Konva-based select/drag/resize over the same scene graph, property panel for manual override.
- Tool server: the deterministic subset of §7 needed for one-format Instagram post generation (~20 of the ~30 listed tools).
- One orchestration loop (Python), Claude as the model for Director/Copywriter/Critic (Critic uses a vision-capable call against the rendered screenshot).

### Required models

- Claude (Sonnet-class) for Director, Copywriter, Critic (vision pass).
- Two image providers wired via the abstraction layer (§8) — recommend **Flux (photoreal) + Ideogram (typography/graphic)** as the MVP pair, since together they cover the two most common MVP needs (a believable hero photo, and a stylized graphic/badge asset) without needing all five providers day one.

### Required agents

**4 call-boundaries**, per §5.2: Director (orchestrator + Art Direction/Layout/Typography/Brand skills), Copywriter, Image Director, Critic. Not 7.

### Required tools

The deterministic subset of §7.2 needed to build one Instagram post competently: frame/section/text/image/shape creation, align/distribute/auto-layout, font/color/spacing setters, `apply_brand_style` (simplified token application), `generate_image`/`remove_background`, `get_canvas_screenshot`, `inspect_design`, `export_design`. Skip `create_component_instance`, `create_svg` (as an editable vector node), `upscale_image`, `edit_image`/`inpaint_image`, `resize_to_format` for MVP.

### Estimated engineering complexity

| Component | Complexity | Team |
|---|---|---|
| Scene graph schema + Postgres persistence | Low-medium — well-understood data modeling | 1 backend engineer, 2–3 weeks |
| HTML/CSS renderer (scene graph → DOM → screenshot) | Medium — the trickiest part is faithful text rendering fidelity | 1 frontend/graphics engineer, 3–4 weeks |
| Konva editor shell (select/drag/resize/property panel) | Medium | 1 frontend engineer, 4–5 weeks |
| Tool server (MCP) + validation layer | Low-medium | 1 backend engineer, 2–3 weeks |
| Image generation abstraction (2 providers) | Low-medium | 1 backend engineer, 2 weeks |
| Orchestration loop (Director/Copywriter/Image Director/Critic) | **High — this is the R&D core** | 1–2 AI/ML engineers, 4–6 weeks of iteration, ongoing tuning |
| Critique rubric + scoring (deterministic + VLM) | **High — second R&D core** | Shared with above, 3–4 weeks |
| Brand kit (minimal) + basic auth/workspace | Low | 1 backend engineer, 1–2 weeks |

**Realistic MVP team: 4–5 engineers (2 frontend/graphics, 2 backend, 1 AI/orchestration-focused — likely overlapping with backend), ~10–12 weeks to a working, demoable MVP**, assuming no team-building/hiring lead time.

### Major risks

1. **Autonomous layout quality is the whole bet, and it's unproven at the start** — see §26 for the detailed mitigation, but flag here: budget real iteration time (weeks, not days) tuning the Layout skill's prompting/heuristics against real human-rated output before declaring MVP "done."
2. **Critic loop could rubber-stamp mediocre designs** if the rubric/weights aren't validated against human judgment early — plan a human-rating calibration pass (rate 50–100 AI outputs against the same rubric, compare to the automated score) before trusting the loop unsupervised.
3. **Cost/latency per design** could be high enough to hurt unit economics or UX (multiple LLM calls + multiple image generations + multiple render/critique rounds) — instrument cost-per-design from day one (§24) and set the 3-round iteration cap accordingly.
4. **Scope creep into "just build Canva"** — the strictness of this MVP list is deliberate; resist adding formats/agents/features before the core loop is proven.

---

## 20. Example MVP Flow

**Input:** *"Create a premium 4:5 Instagram ad for my AI journaling app. Target audience: 20–35 year old professionals. Tone: trustworthy, modern, calm. CTA: Start Journaling."*

```
Brief
 ↓ [Director] Parses: format=4:5 (given), audience, tone descriptors, CTA text (given).
   No brand kit → provisional direction, one clarifying question:
   "No brand kit yet — want me to propose colors/type, or do you have brand assets?"
   → user: "propose something"
 ↓
Creative strategy [Director, Art Direction skill]
   Visual metaphor: soft morning light, an open journal or a calm workspace moment,
   muted warm-neutral + deep blue palette, generous whitespace, editorial photography feel.
   Avoid: cluttered app-screenshot-forward composition, harsh contrast, cliché "meditation app" cliches (lotus/zen icon soup).
 ↓
Design plan [Director]
   Sections: hero image (top 60%), headline+subhead block, CTA badge, small logo lockup.
   Hierarchy: hero image → headline → CTA → subhead → logo.
   Needed: Image Director (1 hero image), Copywriter (headline/subhead/CTA label), Layout+Typography (Director skills).
 ↓
Asset selection / Image generation [Image Director]
   No user imagery supplied → generate. Model: Flux Pro (photoreal, editorial calm).
   Prompt built from creative strategy (not raw brief): "editorial photo, person writing in a
   journal at a sunlit desk, warm neutral tones, calm and premium mood, shallow depth of field..."
   3 candidates generated → auto-scored (composition, calm/premium fit, no visible text/UI clutter)
   → best candidate selected, remove_background not needed (full-bleed hero).
 ↓
Canvas construction [Director, via Canvas Tool MCP]
   create_frame(1080,1350) → create_section(hero, ...) → create_image(hero_section, candidate) →
   create_section(content, auto-layout vertical) → create_text(headline) → create_text(subhead) →
   create_component_instance or create_shape+text (CTA badge) → create_image(logo placeholder)
 ↓
Typography [Director, Typography skill]
   Pairing: a calm humanist sans (display) + same family, lighter weight (body) — single-family
   pairing chosen deliberately for "trustworthy, modern, calm" (avoids visual noise from mixing families).
   Type scale set (headline 64px/1.1, subhead 28px/1.4), rhythm locked to an 8px spacing scale.
 ↓
Layout [Director, Layout skill]
   Auto-layout applied: content section gap=16, padding=64, left-aligned text block,
   CTA offset with clear tap-target sizing, safe-margin compliance for Instagram feed crop.
 ↓
Copywriter agent
   Headline: "Your calm, five minutes a day." Subhead: "AI-guided journaling built for busy minds."
   CTA label: "Start Journaling" (as given).
 ↓
Brand application [Director, apply_brand_style tool]
   Provisional palette/tokens locked in as this design's brand basis; CTA uses primary color token,
   text uses neutral-dark token, contrast validated.
 ↓
Critique [Design Critic — isolated call, vision pass + deterministic checks]
   Score: 74/100. Issues found: (1) CTA-to-background contrast 3.8:1, below 4.5:1 target;
   (2) headline sits too close to hero image edge (12px, below 24px min per rhythm);
   (3) subhead line-length slightly long for readability at this width.
 ↓
Iteration [Director dispatches scoped tool calls]
   set_color(cta_bg, darker primary variant) → contrast now 5.1:1.
   set_padding(content_section, top+12) → headline clearance fixed.
   set_font_size(subhead, reduce 2px, adjust line-length) → readability improved.
   Re-render → re-critique → Score: 89/100. Stop (above 80 threshold).
 ↓
Final editable design presented, with critique history visible, ready for user feedback
 and full manual editing via the right-panel property controls.
```

---

## 21. Competitive Analysis

| Product | Generation | Editing | Structured design | Editable output | Brand consistency | Autonomous design | Multi-format | Design reasoning | Agentic workflow |
|---|---|---|---|---|---|---|---|---|---|
| **Reve** | Strong | Limited (in-model edits) | No | No (raster) | No enforcement | No | No | None (single-shot) | No |
| **Canva AI (Magic Studio)** | Moderate (template-bound) | Yes, but human-driven | Yes (Canva's own editor) | Yes | Brand Kit exists, human-applied | No — AI assists within a human-run editor | Yes, but human-triggered resize, not AI-reasoned re-layout | Minimal — mostly template-fill | No |
| **Figma AI** | Weak/nascent | Yes (it's Figma) | Yes — best-in-class | Yes | Strong (it's Figma's native strength) | No — assistive, not autonomous | No | Minimal | No |
| **Adobe Firefly** | Strong | Good (generative fill/edit) | Partial (inside Adobe apps) | Partial | Some (Adobe brand tools, human-applied) | No | No | None | No |
| **Midjourney** | Strong | Limited | No | No | No | No | No | None | No |
| **Ideogram** | Strong (esp. typography) | Moderate | No | No | No | No | No | None | No |
| **Recraft** | Strong (vector/illustration) | Moderate | Partial (vector editing) | Partial | Some (style presets) | No | No | None | No |
| **ChatGPT image generation** | Good, strong instruction-following | Good (conversational edits) | No | No | No | No | No | None | No |
| **Gemini image generation** | Good, strong consistency | Good | No | No | No | No | No | None | No |
| **Atelier (proposed)** | Good (via best-of-breed providers, not our own model) | Yes — targeted, structural | **Yes — core architecture** | **Yes — core deliverable** | **Structurally enforced** | **Yes — core loop** | **Yes — re-layout, not resize** | **Yes — multi-step, tool-grounded** | **Yes — bounded, purposeful** |

### The whitespace

Every image-generation product (Reve, Midjourney, Ideogram, Firefly, ChatGPT, Gemini) is excellent at pixels and has **zero** structured-design or autonomous-reasoning capability. Every structured-design product (Canva, Figma) is excellent at editability and has **thin, human-triggered** AI — never an agent that plans, builds, evaluates, and iterates a design on its own. Nobody sits at the intersection: an agent that *reasons like a designer* and *builds in a structured, editable medium*. That intersection is the product.

---

## 22. Differentiation — Why not Reve + Figma + ChatGPT?

A sophisticated user could, today, stitch together Reve/ChatGPT for imagery + Figma for assembly + their own judgment for layout/critique. Here's why Atelier beats that stack, specifically:

1. **The stitching *is* the job we remove.** Reve+Figma+ChatGPT requires a human to be the orchestrator — deciding what to generate, evaluating whether it's good, manually assembling it in Figma, manually checking contrast/alignment/brand compliance. Atelier's Director *is* that orchestrator. The differentiator isn't any one piece being better than its point-solution equivalent — it's that no human has to run the loop.
2. **Closed-loop self-critique against a rendered result is not something any of those three tools do, individually or combined.** ChatGPT/Reve don't re-render and re-evaluate their own output against a design rubric; Figma has no evaluation loop at all — a human is the critic. Our Critic agent, operating on deterministic + VLM measurement against the *actual rendered composition*, is a capability none of the point solutions have, and it's specifically what makes output "good on the first pass" instead of "a rough draft a human must fully finish."
3. **Structural brand enforcement (§9.2) is architecturally impossible in a stitched workflow.** A human manually applying brand colors in Figma, or prompting "use hex #1A2B3C" into an image generator, is enforcement-by-diligence — it fails under volume/fatigue. Our variable-reference architecture makes off-brand color a validation error, not a possible outcome, at the tool layer.
4. **Multi-format is re-layout, not resize, because content and composition are decoupled in our document model** (§13). Doing this manually across Reve outputs means regenerating from scratch per format and hoping for visual consistency; doing it in Figma means a human manually rebuilding each format. We derive a format family from one semantic source in minutes.
5. **Accumulating brand + preference memory compounds per workspace** (§10) — every accepted/rejected design, every piece of feedback, sharpens future output for *that brand specifically*. Neither a stitched point-solution stack nor a generic Canva/Figma AI feature has this brand-specific compounding loop as a first-class architecture; it's the mechanism by which the product gets better with usage rather than staying static.

---

## 23. Business Model

| Model | Structure | Notes |
|---|---|---|
| **SaaS subscription (core)** | Tiered by seats + monthly design-generation quota (e.g., Starter/Growth/Business) | Primary revenue line — matches the target user (marketing teams with recurring creative needs). |
| **Credits (generation/iteration overage)** | Beyond plan quota, pay-per-design-generation or per-image-model-call credits | Handles the variable cost driver directly (image generation + LLM inference are the marginal costs) without penalizing light users on the base plan. |
| **Team plans** | Shared brand kits, shared design memory/history, roles (editor/reviewer/admin) | Natural expansion motion — brand kit is inherently a team asset. |
| **Enterprise** | SSO, audit logs, dedicated brand-governance controls, higher-volume SLAs, possibly dedicated/fine-tuned image models per brand (§8.1 SDXL/LoRA path) | Phase 4+, once core product-market fit is proven. |
| **API** | Programmatic access to the Director/tool pipeline for customers wanting to embed generation into their own workflows (e.g., a CMS auto-generating social assets per blog post) | Real option once the core reasoning loop is reliable enough to expose without a human-review UI wrapped around it — treat as Phase 3+. |
| **White-label** | Agencies reselling under their own brand | Later-stage, opportunistic — not a launch motion. |
| **Usage-based image generation pass-through** | Transparent cost pass-through option for enterprise customers who want to bring their own provider keys/quotas | Reduces our COGS exposure for high-volume enterprise usage. |

### Major cost drivers

1. **Image generation API costs** — the largest and most variable line item; directly proportional to usage, mitigated by the multi-provider abstraction (route to the cheapest capable model per use case) and by the 3-round iteration cap (bounds worst-case cost per design).
2. **LLM inference (Director/Copywriter/Image Director/Critic calls)** — second-largest, largely fixed-shape per design (bounded number of calls per design due to the iteration cap).
3. **Rendering compute** (headless Chromium render jobs) — small per-unit cost but needs to scale horizontally; budget for this as standard infra, not a major cost risk.
4. **Storage** (assets, renders, version history) — grows with usage but is cheap per unit; not a near-term cost concern.

---

## 24. Metrics

| Metric | What it tells us | MVP success bar (proposed) |
|---|---|---|
| **Time to first usable design** | Speed of the core loop | < 3 minutes from brief submission to a presented, critique-passed design |
| **Designs accepted without manual modification** | Is the AI actually finishing the job, not just drafting | ≥ 30% of MVP designs exported with zero manual edits (aggressive but the right bar to aim the loop at — this is the single number that most directly tests "does this feel like a designer, not a generator") |
| **Average number of AI-internal iterations to pass threshold** | Health of the critique loop — too high = generation quality is weak; too low (always 1) = critic may be too lenient | Track distribution; expect mean 1.5–2.5 rounds; investigate if consistently maxing out at 3 |
| **User editing time post-generation** | How much manual work remains | Track as a leading indicator of "how close to finished" the AI's draft is; expect this to trend down release over release, not a fixed target at MVP |
| **Design completion rate** (brief → exported design, not abandoned) | Funnel health | ≥ 60% at MVP |
| **AI-generated design acceptance rate** (user keeps the design vs. discards and restarts from scratch) | Direct quality signal | ≥ 50% at MVP |
| **Export rate** | Real usage signal (are people actually taking designs out to use them) | Track as primary "did this deliver value" signal alongside acceptance rate |
| **Repeat usage** (workspace generates a 2nd design within 7 days) | Retention proxy pre-full-retention-cohort-data | ≥ 40% at MVP |
| **Cost per generated design** | Unit economics | Instrument from day one; no fixed target at MVP but must be tracked per-design, per-provider, per-iteration-round to inform pricing (§23) |
| **Critique-score-vs-human-rating correlation** | Is our automated rubric actually measuring quality, or rubber-stamping | Run a periodic human-rating calibration sample; this is an internal quality metric, not customer-facing, but critical to trust the whole loop |

**MVP success, stated plainly:** a workspace can submit a real marketing brief, get a design in under 3 minutes that a marketer would actually ship with **zero or trivial edits at least half the time**, and comes back to generate a second design within a week. Everything else is optimization on top of that core loop working.

---

## 25. Engineering Roadmap

| Phase | Features | Engineering work | Dependencies | Risks | Outcome |
|---|---|---|---|---|---|
| **Phase 0 — Technical prototype** (2–3 wks) | Prove the render→critique loop works at all, on a hardcoded/simple layout, no UI | Scene graph schema v0, minimal HTML/CSS renderer, one image provider wired, a Director loop that can build+critique+iterate one hardcoded design type | None | Layout/critique quality may be far below bar — this phase exists specifically to find that out early and cheaply | Go/no-go signal on core technical feasibility before committing the full MVP team |
| **Phase 1 — MVP** (§19, ~10–12 wks) | Single-format Instagram post, minimal brand kit, 4-call-boundary agent loop, basic editor + version history | Full §19 scope | Phase 0 validated the loop | Layout quality, critique calibration, cost/latency (§19 risks) | Demoable, real-user-testable product proving the core claim |
| **Phase 2 — Agentic design system** (~8–10 wks) | Fuller feedback taxonomy (§12), branching/compare (§15), richer tool set (components, vector SVG editing, image edit/upscale), Copywriter/Image Director maturity | Expand tool server, expand feedback-intent classifier, build compare-mode UI | Phase 1 shipped and generating real usage data to prioritize against | Feature creep risk — prioritize by what MVP usage data actually shows users asking for | Product feels like a real iterative design tool, not just a one-shot generator |
| **Phase 3 — Brand intelligence** (~10–12 wks) | Full brand kit (§9: guidelines parsing, example-design retrieval, do/don't enforcement), design memory/preference learning (§10's fuller vision), Figma import/export bridge | Vector-retrieval-backed brand grounding, preference-learning loop tied to accept/reject data, Figma MCP integration for import + handoff export | Enough accumulated per-workspace design history to make preference learning meaningful | Brand-guideline parsing quality (unstructured PDFs are messy); scope discipline on Figma integration (bridge, not re-platform onto Figma) | Designs get measurably more on-brand and more attuned to each workspace's taste over time |
| **Phase 4 — Multi-format campaign generation** (§13, ~8–10 wks) | Format-family generation, campaign-level orchestration (one brief → full format set) | FormatSpec library per platform, Layout skill generalized across specs, campaign data model (§10) | Phase 2's tool maturity, Phase 3's brand intelligence (formats should stay on-brand too) | Platform format/spec knowledge needs ongoing maintenance as platforms change specs | One brief produces a full, coherent, ready-to-run campaign |
| **Phase 5 — Autonomous creative studio** | Enterprise features, API access, self-hosted/fine-tuned image models per brand, deeper knowledge-graph-based brand memory, white-label | Infra scale-out, model fine-tuning pipeline, enterprise governance/audit features | Proven core product + real revenue to justify enterprise investment | Largest surface area — must be scoped ruthlessly against actual enterprise demand, not built speculatively | A persistent, increasingly autonomous AI creative department per brand |

---

## 26. Key Technical Risks

| Risk | Why it's hard | Mitigation |
|---|---|---|
| **AI-generated layouts being visually bad** | LLMs have no true spatial/geometric grounding — they pattern-match "what good layouts look like in text/token space," which doesn't reliably transfer to precise geometric composition. | Keep all geometry behind deterministic tools (§7); constrain the Layout skill to a curated library of proven composition *patterns* (grid templates, hierarchy archetypes) it selects and parameterizes rather than inventing coordinates freely — this bounds the creative degrees of freedom to a space we can pre-validate, which is the single highest-leverage mitigation available. |
| **Typography** | Font pairing, hierarchy, and rhythm require genuine typographic taste that's hard to encode; bad typography reads as "amateur" faster than almost any other defect. | Curated, pre-vetted font-pairing library (not free-form font selection) as the default; type-scale/rhythm enforced via deterministic spacing-scale tools, not per-instance judgment; Critic rubric weights typography meaningfully (§11.3). |
| **Text rendering** | Diffusion/autoregressive image models render text as pixels with characteristic artifacts (misspellings, weird kerning) when text is baked into generated imagery. | **Structural avoidance, not model improvement**: headline/CTA/body copy are *always* real text nodes in our scene graph, never pixels from an image model (per §6.1) — this risk only applies to incidental decorative text inside generated images, which we minimize by prompt discipline in the Image Director. |
| **Spatial reasoning** ("move the person slightly right," resolving referents) | LLMs are unreliable at fine-grained spatial arithmetic and at grounding vague language ("slightly") to exact values. | Deterministic nudge-increments (a "slightly" vocabulary mapped to fixed pixel/percentage deltas, not model-invented numbers) + always re-render and let the Critic (or user) confirm rather than trusting one-shot spatial edits. |
| **Consistent design across formats** | Re-layout per format (§13) risks visual/brand drift between formats in the same family if each format's Layout run isn't grounded in the same source constraints. | Shared `Variables`/brand tokens and shared content objects across all format compositions (§13) — the *composition* changes, the *tokens and content* don't, which is the actual mechanism that keeps a format family feeling like one campaign. |
| **Maintaining editable structure through AI edits** | Repeated AI edits could gradually corrupt the scene graph (orphaned nodes, broken constraint references, drifting from the token system) if tool calls aren't strictly validated. | Every tool call validated + the full document schema-checked after each batch; any batch that would produce an invalid document is rejected atomically (transactional apply) rather than partially committed. |
| **Image/text integration** (image and real text layering cleanly — legibility, safe zones) | A generated hero image with a bright busy area behind an overlaid headline reads as unprofessional even if the image and the text are individually fine. | Image Director generates with *composition awareness* — prompted with the intended text-safe-zone region, and post-generation the Critic explicitly checks contrast/legibility of text-over-image regions (a dedicated rubric check, not generic contrast checking) with automatic fallback (add a scrim/gradient overlay behind text, or nudge crop) as a deterministic tool-level fix. |
| **AI hallucinating design-tool operations** | The Director could invoke a tool with invalid arguments, reference a nonexistent node_id, or invent a tool that doesn't exist. | Strict typed tool schemas with server-side validation (§7.3, §18) — invalid calls return structured errors the agent must handle, never silently no-op or crash; this is a solved problem *if* taken seriously at the tool-server layer, which is why §7's tools-vs-reasoning split is a hard rule, not a guideline. |
| **Infinite agent loops** | A Director stuck re-iterating without converging (critique keeps finding new issues, or fixes oscillate). | Hard iteration cap (3 rounds, §11.1/§19) + a monotonic-improvement check (stop early if score doesn't improve round-over-round, don't just chase the cap) + per-design cost/time budget enforced at the orchestration layer, not left to the model's judgment. |
| **Latency** | Multiple sequential LLM calls + image generation + multiple render/critique rounds could push end-to-end time well past acceptable UX. | Parallelize independent work (Copywriter + Image Director run concurrently, §5.2 diagram); cache/reuse rendering where only a subset of nodes changed; set and monitor a hard latency budget per phase of the pipeline, treat latency regressions as a shippable bug class, not an afterthought. |
| **Inference costs** | Multi-agent, multi-round, multi-model-call pipelines are expensive per design if unbounded. | Same iteration cap + provider routing by cost/capability (§8.3) + instrument cost-per-design from day one (§24) so pricing (§23) stays grounded in real numbers, not guesses. |
| **Model inconsistency** (a provider changes behavior/quality, or a new model supersedes one we depend on) | The image-model layer moves fast; hard-coding to one provider is a standing risk. | The `ImageGenerationService` abstraction (§8.3) exists specifically for this — provider swaps are config/registry changes, and this discipline should be treated as non-negotiable engineering hygiene, not optional architecture. |
| **Brand consistency** | Covered in depth in §9.2 — restated here because it's a standing risk, not a one-time build item: enforcement must be re-validated as new tool capabilities (e.g., image editing, vector SVG editing in Phase 2) are added, since each new tool is a new potential bypass of the token-reference discipline. | Every new tool added to §7's surface must be reviewed against "can this set a style property with a literal value instead of a token reference" as a standing design-review checklist item, not just at initial launch. |

**Honest R&D framing:** the genuinely open-ended R&D risk in this whole system is narrow and specific — **getting the Layout/Composer skill to reliably produce professional-grade compositions from a curated pattern library, and getting the Critic's rubric to correlate well with actual human design judgment.** Everything else in this document (scene graph, renderer, editor, tool server, brand tokens, versioning, multi-format) is solid, well-understood software engineering that a competent small team executes, not invents. Budget R&D time and iteration cycles accordingly — concentrated on those two specific components, not spread thin across the whole system.

---

## 27. Final Recommendation

**1. What should I build?**
A structured-design agentic system: a Design Director orchestrator (Claude) that reasons over a brief and calls a typed tool set against **our own JSON scene-graph document model**, rendered via headless-Chromium HTML/CSS, with a Konva-based interactive editor, closing the loop with an isolated Design Critic that renders → scores (deterministic + VLM) → triggers targeted, scoped edits. That closed loop, operating on a structured document, is the product.

**2. What should I NOT build?**
Not a general-purpose canvas tool (not "Canva but AI"), not a computer-use-driven Figma automation as the core engine, not a 7-agent swarm, not a custom image-generation model, not multi-format/brand-intelligence/enterprise features before the single-format core loop is proven, not a heavy orchestration framework (LangGraph-class) before a hand-rolled loop's complexity actually demands it.

**3. Which models should I use initially?**
Claude (Sonnet-class) for the Director, Copywriter, and Critic (vision pass). Flux for photorealistic imagery, Ideogram for typography-forward graphic assets — that pair covers MVP's actual needs; add Gemini/GPT Image/Recraft behind the abstraction layer as Phase 2 needs (consistency, illustration, fallback) materialize.

**4. Should I use Figma or build my own canvas?**
Build your own. Figma's write surface requires a live editor session (Plugin API), which is structurally incompatible with a headless, multi-tenant, server-driven autonomous agent. Use Figma later, narrowly, as an import/export bridge for users who want final polish or handoff in their existing Figma workflow — never as the system of record.

**5. Should I use computer-use?**
Only as a narrow, opt-in fallback (real-browser render QA, or a specific Figma-handoff edge case) — never in the autonomous Director's default loop. It's too slow, too non-deterministic, and too hard to run headless at multi-tenant scale to be anything but a fallback.

**6. Should I use MCP?**
Yes, as the transport for our own tool servers (canvas tools, image generation, brand knowledge, export) — it's the right standardization layer between the Director and its tools, and it keeps third-party integrations (Figma MCP, browser MCP) cleanly separated from the core autonomous surface, which matters as much for security (§18) as for architecture cleanliness.

**7. How many agents should the MVP have?**
Four call-boundaries: Director (which internally performs Art Direction, Layout, Typography, and Brand as skills within one reasoning trajectory), Copywriter, Image Director, and Design Critic. Not seven separate agents — most of the seven listed in the brief are better implemented as tool-calling skills inside one coherent planning-and-building trajectory; only genuinely parallel, independently-evaluable, or adversarially-isolated work (copy, image generation, critique) earns a separate agent boundary.

**8. What should the first 4–6 weeks of development look like?**
Weeks 1–2: scene graph schema v0 + minimal HTML/CSS renderer (Playwright) + one image provider wired end-to-end, targeting a single hardcoded composition (Phase 0's goal: prove render works and looks acceptable at all). Weeks 3–4: wire the Director loop — brief parsing, a curated layout-pattern library the Layout skill selects from and parameterizes (not free-form geometry generation), Copywriter call, first version of the deterministic tool server. Weeks 5–6: build the Critic (deterministic checks first — contrast/alignment/spacing, since those are the reliable, low-risk wins — then layer in the VLM qualitative pass), wire the bounded iteration loop, and run the first internal human-vs-automated-score calibration pass on ~30–50 generated designs. By week 6 you should have a working, ugly-UI, single-format, brief-to-editable-design loop you can evaluate honestly — that evaluation, not a calendar date, is what gates moving into full MVP polish (editor UI, brand kit, feedback loop).

**9. What is the hardest technical problem?**
Getting an LLM-driven system to reliably produce professionally composed layouts without hallucinating geometry, combined with building a critique rubric that actually correlates with human design judgment rather than rubber-stamping. Everything else in this document is executable engineering; this pairing is the genuine, ongoing R&D core, and it's exactly where the curated-pattern-library approach (constrain the AI's creative choices to a pre-vetted composition space, don't let it invent raw coordinates) is the load-bearing mitigation.

**10. What single feature determines whether this feels like an AI designer rather than an image generator?**
**The closed-loop, structured self-critique-and-revise cycle acting on a real editable document** (§11) — not the initial generation. Any image generator can produce a plausible first draft. What makes something feel like *a designer* is that it looks at its own work critically, finds specific, articulable problems, and fixes exactly those problems without starting over — the same thing a human designer does between a rough draft and a polished deliverable. If you build only one differentiating capability well, build that one; it is also the capability most directly measured by the MVP's core success metric (§24: designs accepted with zero manual edits), because it's the mechanism that actually closes the gap between "a draft" and "a finished, shippable design."
