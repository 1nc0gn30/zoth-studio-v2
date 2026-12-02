import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  POD_MOCKUP_DEEP_LINK_VERSION,
  POD_SURFACES,
  POD_FRAMES,
  POD_BACKDROPS,
  parsePodMockupDeepLink,
  buildPodMockupDeepLink,
} from '../src/utils/podMockupDeepLink.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

test('podMockupDeepLink mirror is byte-identical and pure', () => {
  const browserSrc = fs.readFileSync(path.join(ROOT, 'src', 'utils', 'podMockupDeepLink.js'));
  const serverSrc = fs.readFileSync(path.join(ROOT, 'server', 'pod-mockup-deep-link.mjs'));
  assert.equal(Buffer.compare(browserSrc, serverSrc), 0, 'Browser and server pod mockup deep-link modules must be byte-identical');
  const srcText = browserSrc.toString('utf8');
  assert.doesNotMatch(srcText, /\beval\s*\(/);
  assert.doesNotMatch(srcText, /\bnew\s+Function\b/);
  assert.doesNotMatch(srcText, /\bMath\.random\s*\(/);
  assert.equal(POD_MOCKUP_DEEP_LINK_VERSION, '2.5.1');
});

test('parsePodMockupDeepLink validates surface, frame, backdrop with defaults', () => {
  assert.deepEqual(parsePodMockupDeepLink('?surface=apparel&frame=gold&backdrop=slate'), { surface: 'apparel', frame: 'gold', backdrop: 'slate' });
  assert.deepEqual(parsePodMockupDeepLink('?surface=xx&frame=xx&backdrop=xx'), { surface: 'wall-art', frame: 'oak', backdrop: 'ivory' });
  assert.deepEqual(parsePodMockupDeepLink(''), { surface: 'wall-art', frame: 'oak', backdrop: 'ivory' });
  assert.deepEqual([...POD_SURFACES], ['wall-art', 'apparel']);
  assert.deepEqual([...POD_FRAMES], ['oak', 'walnut', 'black', 'gold']);
  assert.deepEqual([...POD_BACKDROPS], ['ivory', 'plaster', 'slate', 'obsidian']);
});

test('buildPodMockupDeepLink emits only non-default validated params', () => {
  assert.equal(buildPodMockupDeepLink('http://127.0.0.1:3000', '/tools/pod-mockup-forge', { surface: 'apparel', frame: 'gold', backdrop: 'slate' }), 'http://127.0.0.1:3000/tools/pod-mockup-forge?surface=apparel&frame=gold&backdrop=slate');
  assert.equal(buildPodMockupDeepLink('http://x', '/w', { surface: 'xx', frame: 'xx', backdrop: 'xx' }), 'http://x/w');
  assert.equal(buildPodMockupDeepLink('http://x', '/w', { surface: 'wall-art', frame: 'oak', backdrop: 'ivory' }), 'http://x/w');
});
