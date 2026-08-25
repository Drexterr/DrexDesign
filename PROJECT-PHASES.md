# Project Phasing & Implementation Roadmap — Atelier AI-Native Creative Editor for Claude

> **Document Purpose:** This document defines the restructured architectural roadmap to evolve Atelier into an **AI-Native Creative Editing Environment that can be operated directly by Claude and specialized Claude design agents** via structured MCP/Tool APIs, while providing human designers with an interactive canvas editor.

---

## 1. Executive Summary & Product Direction

Atelier is **not an image generator**. It is a **professional structured creative editor that Claude can operate**.

The AI does not manipulate the editor via screenshots or blind mouse clicks. Instead, the editor exposes its full canvas, layer tree, vector shapes, typography, brand styles, and asset libraries through a **structured, validated tool layer and Model Context Protocol (MCP)**.

```
Claude / Claude Code / Specialized Agents
                  │
                  │  Model Context Protocol (MCP) / Tool API
                  ▼
┌────────────────────────────────────────────────────────┐
│               CREATIVE DESIGN TOOL SERVICE             │
│                                                        │
│  • Canvas & Layers (create, move, resize, rotate, zIndex)
│  • Typography (fonts, hierarchy, letter-spacing, line-height)
│  • Shapes & Vectors (rectangles, ellipses, pills, SVG paths)
│  • Asset Library (Flux/Ideogram/Stock, crop, mask, place)
│  • Brand System (tokens, color palettes, guidelines)
│  • Inspection & Critique (contrast, spacing, rubric scoring)
└─────────────────────────┬──────────────────────────────┘
                          │
                          ▼
┌────────────────────────────────────────────────────────┐
│            STRUCTURED DESIGN DOCUMENT MODEL            │
│       (Inspectable, Editable JSON Scene Graph)         │
└─────────────────────────┬──────────────────────────────┘
                          │
            ┌─────────────┴─────────────┐
            ▼                           ▼
┌───────────────────────┐   ┌────────────────────────────┐
│  Headless Playwright  │   │  Interactive Web Canvas    │
│  Retina Pixel Render  │   │  (Select, Handles, Layers) │
└───────────────────────┘   └────────────────────────────┘
```

---

## 2. Restructuring Phases

### Phase 1: Structured Design Document & Core Tool Service Layer (P0 — Essential)
* **Objective:** Expand the scene graph data model and build a unified, standalone `DesignToolService` with 25+ validated atomic operations.
* **Why P0:** Core foundation for all AI operations. Claude needs a rich, typed document schema and a predictable tool service to inspect and manipulate layers without ad-hoc route handling.
* **Deliverables:**
  - Extended `types.ts` (`x`, `y`, `width`, `height`, `rotation`, `opacity`, `zIndex`, `visible`, `locked`, `SvgNode`, `GroupNode`, hybrid auto-layout & freeform positioning).
  - `packages/tools/src/design-tool-service.ts` implementing:
    - Canvas: `create_canvas`, `get_canvas`, `inspect_layer`, `set_dimensions`.
    - Layers: `create_text`, `update_text`, `create_image`, `update_image`, `create_shape`, `create_svg`, `delete_layer`, `duplicate_layer`.
    - Transform & Ordering: `move_layer`, `resize_layer`, `rotate_layer`, `reorder_layer`, `group_layers`, `ungroup_layers`.
    - Alignment: `align_layers`, `distribute_layers`, `set_padding`, `set_spacing`.
    - History: `undo`, `redo`, `get_history`.
  - Comprehensive unit test suite (`packages/tools/src/design-tool-service.test.ts`).

---

### Phase 2: MCP Server & Claude Agent Protocol Layer (P0 — Essential)
* **Objective:** Expose the design tool service directly to Claude, Claude Code, and autonomous design agents via Model Context Protocol (MCP) and JSON Tool APIs.
* **Why P0:** Enables Claude to act as a first-class user of the application via standard tool calling.
* **Deliverables:**
  - `packages/tools/src/mcp-schema.ts` defining standard JSON Schemas for all 25+ design tools.
  - `packages/server/src/mcp-server.ts` exposing `/api/mcp/tools` and `/api/mcp/execute`.
  - Specialized agent configurations/skills:
    - **Creative Director:** Understands brief, defines design strategy.
    - **Art Director & Layout Designer:** Composes visual hierarchy, margins, grid, and alignment.
    - **Typography Specialist:** Selects fonts, sizes, and leading.
    - **Brand Guardian:** Enforces brand tokens and guideline rules.

---

### Phase 3: Asset Generation & Media Library Abstraction (P1 — Important)
* **Objective:** Decouple generative AI from final canvas layout by creating a reusable asset generation service and media library.
* **Why P1:** Generative models (Flux, Ideogram, Recraft, Unsplash) should create *assets* (product shots, icons, illustrations, backgrounds) that Claude places and manipulates on the canvas, rather than flattening the entire composition into a static image.
* **Deliverables:**
  - `packages/server/src/asset-service.ts` supporting multi-provider generation (Flux Pro, Ideogram, Recraft, Unsplash stock, SVG icons).
  - `packages/server/src/asset-library-store.ts` providing persistent asset catalog, metadata search, and direct canvas insertion (`search_assets`, `place_asset`, `remove_background`).

---

### Phase 4: Autonomous Vision Critique & Self-Correction Loop (P1 — Important)
* **Objective:** Build an autonomous loop where Claude renders the canvas, runs deterministic and vision-based evaluation, receives structured issue feedback, and dispatches targeted tool fixes.
* **Why P1:** Design is iterative. Claude needs a reliable critique-and-repair mechanism to evaluate contrast, balance, typography, and platform fit, automatically fixing flaws before presenting the design.
* **Deliverables:**
  - Refactored `CriticEngine` reporting structured issues with specific element IDs and recommended tool actions.
  - `packages/orchestrator/src/critique-loop.ts` running autonomous multi-turn repair cycles until the design achieves a passing score ($\ge 85/100$).

---

### Phase 5: Interactive Web Editor Canvas & Layer Tree UI (P0 — Essential)
* **Objective:** Upgrade the frontend from a static preview into a professional, lightweight creative editor where human designers and Claude collaborate in real time.
* **Why P0:** Human designers must be able to click, select, drag, resize, reorder, and edit layers directly on the canvas alongside Claude's automated edits.
* **Deliverables:**
  - Interactive Canvas with direct element selection, visual bounding boxes, transform resize handles, rotation indicators, and snapping guides.
  - Interactive Layer Tree with drag reordering, lock/hide toggles, renaming, and grouping indicators.
  - Live AI Tool Execution Stream visualizer showing tool calls as Claude executes them.
  - Asset Library drawer for searching and dragging media directly onto the canvas.

---

### Phase 6: Multi-Format Intelligent Re-Layout & Production Export (P1 — Important)
* **Objective:** Enable multi-channel campaign derivation across 4 social formats with full layer editability and native Figma Auto-Layout export.
* **Why P1:** Solves the marketing production problem by generating complete format families (Instagram 4:5, Story 9:16, Square 1:1, LinkedIn 1.91:1) while preserving every layer as an editable vector document.
* **Deliverables:**
  - Multi-format derivation engine in `campaign-engine.ts`.
  - Native Figma JSON export bridge in `figma-bridge.ts`.
  - Comprehensive end-to-end integration test (`scripts/test-ai-editor-flow.ts`).

---

## 3. Prioritization Matrix

| Feature / Subsystem | Priority | Rationale |
|---|---|---|
| **Structured Scene Graph & Coordinate Transforms** | **P0 (Essential)** | Prerequisite for all tool operations, vector graphics, and freeform layouts. |
| **Atomic Design Tool Service (25+ Tools)** | **P0 (Essential)** | The fundamental execution layer enabling Claude to manipulate design objects. |
| **MCP Protocol Adapter & Tool Schemas** | **P0 (Essential)** | Connects Claude and Claude Code directly to the editor environment. |
| **Interactive Canvas & Layer Tree UI** | **P0 (Essential)** | Transforms the frontend from a passive viewer into a real creative editing tool. |
| **Asset Generation & Library Abstraction** | **P1 (Important)** | Treats image generation as asset creation rather than canvas flattening. |
| **Autonomous Critique & Self-Repair Loop** | **P1 (Important)** | Enables closed-loop quality assurance and autonomous design polish. |
| **Multi-Format Re-Layout Engine** | **P1 (Important)** | Enables commercial multi-channel campaign generation. |
| **Figma Auto-Layout REST Bridge** | **P1 (Important)** | Seamless export into professional design systems. |
| **Self-Hosted GPU Cluster / Private LoRA** | **P2 (Future)** | Optimization for high-volume enterprise production at scale. |
| **Live Multi-User WebRTC Collaboration** | **P2 (Future)** | Real-time multi-human cursor sync. |
