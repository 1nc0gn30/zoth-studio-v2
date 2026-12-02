import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  PROMPT_MASTER_DEEP_LINK_VERSION,
  PROMPT_MASTER_DIALECTS,
  PROMPT_MASTER_MAX_PROMPT,
  parsePromptMasterDeepLink,
  buildPromptMasterDeepLink,
} from '../src/utils/promptMasterDeepLink.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

test('promptMasterDeepLink mirror is byte-identical and pure', () => {
  const browserSrc = fs.readFileSync(path.join(ROOT, 'src', 'utils', 'promptMasterDeepLink.js'));
  const serverSrc = fs.readFileSync(path.join(ROOT, 'server', 'prompt-master-deep-link.mjs'));
  assert.equal(Buffer.compare(browserSrc, serverSrc), 0, 'Browser and server prompt-master deep-link modules must be byte-identical');
  const srcText = browserSrc.toString('utf8');
  assert.doesNotMatch(srcText, /\beval\s*\(/);
  assert.doesNotMatch(srcText, /\bnew\s+Function\b/);
  assert.doesNotMatch(srcText, /\bMath\.random\s*\(/);
  assert.equal(PROMPT_MASTER_DEEP_LINK_VERSION, '3.1');
});

test('parsePromptMasterDeepLink validates dialect and prompt with defaults', () => {
  assert.deepEqual(parsePromptMasterDeepLink('?dialect=dspy&prompt=hello'), { dialect: 2, prompt: 'hello' });
  assert.deepEqual(parsePromptMasterDeepLink('?dialect=xx'), { dialect: 0, prompt: null });
  assert.deepEqual(parsePromptMasterDeepLink(''), { dialect: 0, prompt: null });
  assert.equal(parsePromptMasterDeepLink('?prompt=' + 'x'.repeat(900)).prompt.length, PROMPT_MASTER_MAX_PROMPT);
  assert.deepEqual([...PROMPT_MASTER_DIALECTS], ['claude', 'openai', 'dspy', 'ollama']);
});

test('buildPromptMasterDeepLink emits only non-default validated params', () => {
  assert.equal(buildPromptMasterDeepLink('http://127.0.0.1:3000', '/tools/promptmaster-studio', { dialect: 3, prompt: 'hi' }), 'http://127.0.0.1:3000/tools/promptmaster-studio?dialect=ollama&prompt=hi');
  assert.equal(buildPromptMasterDeepLink('http://x', '/w', { dialect: 9, prompt: '' }), 'http://x/w');
  assert.equal(buildPromptMasterDeepLink('http://x', '/w', { dialect: 0 }), 'http://x/w');
});
