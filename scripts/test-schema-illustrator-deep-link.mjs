import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  SCHEMA_DEEP_LINK_VERSION,
  SCHEMA_SAMPLES,
  SCHEMA_LANGS,
  SCHEMA_DEFAULT_SAMPLE,
  parseSchemaDeepLink,
  buildSchemaDeepLink,
} from '../src/utils/schemaIllustratorDeepLink.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

test('schemaIllustratorDeepLink mirror is byte-identical and pure', () => {
  const browserSrc = fs.readFileSync(path.join(ROOT, 'src', 'utils', 'schemaIllustratorDeepLink.js'));
  const serverSrc = fs.readFileSync(path.join(ROOT, 'server', 'schema-illustrator-deep-link.mjs'));
  assert.equal(Buffer.compare(browserSrc, serverSrc), 0, 'Browser and server schema-illustrator deep-link modules must be byte-identical');
  const srcText = browserSrc.toString('utf8');
  assert.doesNotMatch(srcText, /\beval\s*\(/);
  assert.doesNotMatch(srcText, /\bnew\s+Function\b/);
  assert.doesNotMatch(srcText, /\bMath\.random\s*\(/);
  assert.equal(SCHEMA_DEEP_LINK_VERSION, '1.0.1');
});

test('parseSchemaDeepLink validates sample and lang with defaults', () => {
  assert.deepEqual(parseSchemaDeepLink('?sample=auth&lang=prisma'), { sample: 'auth', lang: 'prisma' });
  assert.deepEqual(parseSchemaDeepLink('?sample=xx&lang=xx'), { sample: 'ecommerce', lang: 'typescript' });
  assert.deepEqual(parseSchemaDeepLink(''), { sample: 'ecommerce', lang: 'typescript' });
  assert.equal(SCHEMA_DEFAULT_SAMPLE, 'ecommerce');
  assert.equal(SCHEMA_SAMPLES.length, 3);
});

test('buildSchemaDeepLink emits only non-default validated params', () => {
  assert.equal(buildSchemaDeepLink('http://127.0.0.1:3000', '/tools/schema-illustrator-studio', { sample: 'social', lang: 'mermaid' }), 'http://127.0.0.1:3000/tools/schema-illustrator-studio?sample=social&lang=mermaid');
  assert.equal(buildSchemaDeepLink('http://x', '/w', { sample: 'xx', lang: 'xx' }), 'http://x/w');
  assert.equal(buildSchemaDeepLink('http://x', '/w', { sample: 'ecommerce', lang: 'typescript' }), 'http://x/w');
});
