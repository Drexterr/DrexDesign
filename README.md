# DrexDesign

An AI-operable structured creative editor. A design is a real document — frames,
text layers, image layers, shapes, groups — not a picture. An agent (Claude,
Gemini, GPT, or a human through the UI) builds it the way a designer would:
create a canvas, add a text layer, add an image layer, position it, style it,
render a preview, look at it, fix what's wrong, render again. The output stays
editable the whole time — never a single flattened image.

Two things live in this repo: the app itself (a local Node service — Express,
SQLite, Playwright) and a companion Claude Code skill
(`~/.claude/skills/drexdesign/SKILL.md`) that teaches an agent how to operate
it. Both currently assume you're running everything on your own machine.

## Requirements

- **Node.js 22.5+** (this project uses the built-in `node:sqlite` module for
  persistence — no native build step, but it does need a recent Node). Check
  with `node --version`.
- ~300MB free for Playwright's bundled Chromium (downloaded automatically on
  first `npm install`).
- Optionally, an `ANTHROPIC_API_KEY` if you want real LLM-backed copywriting,
  vision critique, and brand-brief interpretation instead of the honest
  deterministic fallbacks (see [Without an API key](#without-an-api-key)
  below).

## Setup

```bash
npm install
npx playwright install chromium   # only needed the first time
```

## Running it

**As a plain HTTP server** (also serves a small built-in web UI at
`http://localhost:3000`):

```bash
npm run server
```

**As a real MCP server** (stdio/JSON-RPC, for connecting an MCP-capable
agent — Claude Code, Claude Desktop, Google Antigravity/Gemini, or any other
MCP client):

```bash
npm run mcp
```

Both transports operate the exact same tool layer and share the same
SQLite-backed session/brand-kit store (`output/drexdesign.db`) — a session
started through one is visible through the other.

To connect an MCP client, point it at:

```json
{
  "mcpServers": {
    "drexdesign": {
      "command": "npx",
      "args": ["tsx", "packages/server/src/mcp-stdio-server.ts"],
      "cwd": "/absolute/path/to/DrexDesign"
    }
  }
}
```

(Exact config location depends on the client — check its MCP/tools settings.)

## What it can do

~39 structured tools, discoverable live at `GET /api/mcp/tools` (or via
`list_tools` over MCP) rather than a list that goes stale here. Broad
strokes:

- **Canvas & layers** — `create_canvas`, `create_text`, `create_image`,
  `create_shape`, `create_svg`, `move_layer`, `resize_layer`, `align_layers`,
  `distribute_layers`, `group_layers`, undo/redo, and more.
- **Brand kits** — `list_brand_kits` / `get_brand_kit` / `save_brand_kit`.
  Persistent, real, and (with an API key configured) interpretable from a
  free-text description of the brand — not just literal hex codes.
- **Assets, without DrexDesign holding any image-provider API key** —
  `upload_asset` registers an image the *calling agent* generated using
  whatever capability it already has; `place_asset` puts it on the canvas.
  There's a `generate_asset` fallback (a free public proxy) for headless use
  with no agent watching, but it's not the primary path. `assess_image_opportunity`
  judges whether the current design would genuinely benefit from imagery at
  all (a real compositional call with an API key, an honest canvas-coverage
  estimate without one) — the operating agent is expected to ask before
  adding one, never insert an image unprompted.
- **Rendering & export** — `render_preview` (look without mutating),
  `export_design` (`png_2x`/`png_3x`/`json`/`html`/`figma`).
- **Critique** — deterministic checks (WCAG contrast, 8px spacing rhythm,
  alignment, brand-token compliance) always run; hierarchy/balance get a
  real vision-model pass when an API key is configured.

## Without an API key

Nothing pretends to be AI-generated when it isn't. Copy generation, vision
critique, and brand-brief interpretation all check for a real LLM provider
first; when none is configured they fall back to deterministic logic and say
so explicitly in the response (`source: "template-fallback"`,
`visionSource: "heuristic-fallback"`) rather than silently passing off a
template as a creative decision. Set `ANTHROPIC_API_KEY` in your environment
to turn all three on.

## Tests

```bash
npm test
```

Runs the full suite across scene-graph validation, the deterministic tool
service, MCP dispatch, asset handling, the critique/repair loop, and export —
real assertions against real render output, not smoke tests.

## Current limitations

- Single local instance, single trusted user — no auth, no multi-tenancy.
  Don't expose port 3000 beyond your own machine as-is.
- RBAC/role and Figma-export endpoints exist but are shallow; treat them as
  experimental compared to the core create/edit/render/critique/brand loop.
- The critic is one evaluation pass (deterministic + a single vision call),
  not an ensemble of independent reviewers.
