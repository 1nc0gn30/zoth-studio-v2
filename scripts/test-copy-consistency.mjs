#!/usr/bin/env node
// Audit #152: public-repo count copy consistency pin.
// Ground truth: the studio catalog holds 85 tools across 79 public GitHub
// repositories (faqsData: "79 public tool repositories (${TOOL_COUNT} in
// the catalog)"). Every user-visible count must say 79 — never a stale 82.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
// Unified Zoth landing (HomePage.jsx) and Navbar.jsx intentionally omit tool/repo
// totals per docs/ZOTH-ONE-PRODUCT.md; catalog/docs surfaces remain pinned here.
const SCANNED = ['src/pages/ToolsPage.jsx', 'src/pages/ArsenalPage.jsx',
  'src/data/faqsData.js', 'src/pages/DocsPage.jsx'];

describe('public repo count copy consistency (#152)', () => {
  it('no stale "82 public GitHub" count survives anywhere in src/', () => {
    const hits = [];
    const walk = (dir) => {
      for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
        const p = path.join(dir, e.name);
        if (e.isDirectory()) { if (e.name !== 'node_modules') walk(p); continue; }
        if (!/\.(jsx?|tsx?)$/.test(e.name)) continue;
        const s = fs.readFileSync(p, 'utf8');
        if (/82 public GitHub/.test(s)) hits.push(path.relative(root, p));
      }
    };
    walk(path.join(root, 'src'));
    assert.deepEqual(hits, []);
  });

  it('all four catalog surfaces state the 79-repo ground truth', () => {
    for (const rel of SCANNED) {
      const s = fs.readFileSync(path.join(root, rel), 'utf8');
      assert.match(s, /79 public/, `${rel} must state the 79-repo ground truth`);
    }
  });
});
