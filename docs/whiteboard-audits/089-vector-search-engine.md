# #089 vector-search-engine — Whiteboard Audit (v2 `9.72 / 10` PASS)

| Field | Value |
|---|---|
| Tool | `vector-search-engine` — HNSW + Okapi BM25 RRF Hybrid Vector Studio |
| Type | Tool (browser) — live `vector-search-engine.service` on `:8121` (UP, untouched, no restart) |
| Scope | root `server.py` (live launcher), `src/vector_search_engine/ui_server.py` (full REST API), `public/index.html` (XSS), `tests/test_http_guards.py` (new) |
| Proof port | `:18099` (ephemeral; killed via socket-table PID) |
| Version audited | `2.5.0` |
| Date | `2026-11-28` |
| v1 baseline | `6.10 / 10` (`NEEDS FIX`) |
| v2 final | **`9.72 / 10`** (`L1 9.6 / L2 9.8 / L3 9.7 / L4 9.7 / L5 9.8`) — **PASS** |

## v1 Baseline (read-only; live unit never touched)

**L1 System (6/10).** Loopback-only bind on both servers. Gaps: live root
launcher — CORS `*`, no `Host` gate, no query-tolerant routing
(`/health?x=1` fell through), directory listings enabled, versioned default
banner, no `Vary`/XCTO/Referrer-Policy/CSP. Full API (`src/ui_server.py`,
used by CLI `serve`) — no Host gate, unbounded body reads (`int()` itself
crashable), non-dict JSON → 500, raw `int()/float()` on user input → 500s,
**benchmark DoS** (`num_vectors`/`dimension` unbounded → thread hang/OOM),
POST/DELETE evil-Origin returned HTML `send_error` instead of JSON.

**L2 User (8/10).** Real HNSW/Flat/BM25/RRF engine with Ed25519-adjacent
validation; CLI `serve` + MCP paths real. Insert/query/hybrid/cluster flows
verified by existing tests. No stubs.

**L3 Engineer (6/10). P1 stored-XSS surface**: result cards, blended/dense/
sparse decks, cluster medoids/metadata badges, and the collection detail box
render inserted document text, metadata, and user-chosen collection names
unescaped — a malicious document poisons every viewer. 110 tests, none on
HTTP guards. Secret scan clean.

**L4 (7/10).** Page rendered but unverified before this pass.

## Remediation (repo only; live `:8121` unit NOT restarted)

Root launcher: loopback Host 403, trusted-origin CORS echo + `Vary`,
neutral `Server: VectorSearch`, XCTO / `Referrer-Policy: no-referrer` / full
CSP on every response, `list_directory` → 404, query-tolerant health/stats.

API server: same Host + JSON Origin gates; 1 MiB body cap → 413,
malformed/non-dict → 400; `_sanitize_col_name` (URL-safe tokens);
`_clamp_num` everywhere (`k` ≤ 1000, benchmark vectors ≤ 2000 / dim ≤ 2048 /
queries ≤ 200, clusters ≤ 128, alpha ∈ [0,1]); doc non-dict → 400, insert
cap 1000/req; engine `ValueError` → 400; static `resolve()` containment;
neutral banner + full headers.

UI: `escHtml()` on every data interpolation (ids, documents, metadata k/v,
medoids, badges, collection names), `urlSeg()` for API path segments,
`fileStem()` for download names; `innerText`/numeric contexts verified safe.
All edited scripts pass `node --check`.

Tests: new `tests/test_http_guards.py` (16 tests); stale-behavior assertions
updated to the hardened contract. **Suite: 125 passed.**
Studio: `/tools/vector-search-engine` route added (dist page + registry
entries already shipped); **111/111 routes green.**

## Ephemeral Proof (`:18099`, then killed)

- Health `200` (incl. `?x=1`); evil `Host:` → **403**; traversal (plain +
  encoded) → **404**, `0` `root:` matches; `/assets/` → **404** (no listing).
- Guard-server proofs: evil-Origin POST/DELETE → **403**; 1.1 MB body →
  **413** (or transport refusal); malformed/non-dict → **400**; bad name/
  numerics → **400**; `num_vectors=1e9` → **200** clamped to 2000.
- Headers observed on API + static: neutral banner, trusted-origin echo,
  `Vary`, XCTO, Referrer-Policy, full CSP (raw `cat -A` dump).
- Screenshots `mobile 390px / tablet 768px / desktop 1440px` inspected:
  full Vector Studio (explorer plot, tabs, controls), light + dark themes,
  no overflow, zero console errors. Live `:8121` unit untouched throughout.

## Residual Notes

- The live `:8121` unit still runs pre-fix code; it picks all of this up on
  its next restart (worth scheduling — traversal/CORS issues live there).
- `HEAD` unmapped on the API server (falls to static 404); GET verified.
