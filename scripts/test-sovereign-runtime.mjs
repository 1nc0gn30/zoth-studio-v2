/**
 * Acceptance test: Sovereign Runtime & Device Capability Detection.
 *
 * Run: node --test scripts/test-sovereign-runtime.mjs
 *
 * Exercises the REAL module src/utils/sovereignRuntime.js — the security-
 * relevant logic that decides whether Zoth Studio v2 treats the current origin
 * as a LOCAL ZothOS loopback or a PUBLIC remote host, and how each tool is
 * presented for launch. This is the gate that prevents Mixed-Content /
 * Private-Network-Access console errors and dead 127.0.0.1 anchor tabs when
 * the app is served on public HTTPS domains.
 *
 * Coverage rationale: isLocalRuntime() must NOT trust any public hostname
 * (nullai.tech / netlify.app / github.io) as local, must honor the explicit
 * mock_* override queries, and must treat only loopback / .local / .test /
 * file: origins as local. canExecuteToolOnClient() must coerce the three
 * browser-side modes and never claim ZothOS-installed hardware when the origin
 * is remote.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  canExecuteToolOnClient,
  isLocalRuntime,
  resolveLocalOrFallbackUrl,
} from '../src/utils/sovereignRuntime.js';

/** Point globalThis.window at a fake origin, run fn, then restore. */
function withWindow({ hostname = 'localhost', protocol = 'http:', search = '' }, fn) {
  const realWindow = globalThis.window;
  globalThis.window = {
    location: { hostname, protocol, search },
  };
  try {
    return fn();
  } finally {
    if (realWindow === undefined) delete globalThis.window;
    else globalThis.window = realWindow;
  }
}

/** When no window exists (SSR / test bootstrap), the runtime must be non-local. */
test('isLocalRuntime is false when window is undefined (SSR-safe)', () => {
  delete globalThis.window;
  assert.equal(isLocalRuntime(), false);
});

test('isLocalRuntime classifies loopback and local-development hostnames as LOCAL', () => {
  for (const hostname of ['localhost', '127.0.0.1', '0.0.0.0', '::1', 'mybox.local', 'dev.test']) {
    assert.equal(
      withWindow({ hostname }, () => isLocalRuntime()),
      true,
      `expected ${hostname} to be LOCAL`,
    );
  }
  assert.equal(
    withWindow({ protocol: 'file:' }, () => isLocalRuntime()),
    true,
    'file: protocol must be LOCAL',
  );
});

test('isLocalRuntime NEVER classifies public remote hostnames as LOCAL', () => {
  for (const hostname of ['zoth.nullai.tech', 'app.netlify.app', 'user.github.io', 'studio.nullai.tech']) {
    assert.equal(
      withWindow({ hostname }, () => isLocalRuntime()),
      false,
      `expected ${hostname} to be REMOTE`,
    );
  }
});

test('isLocalRuntime honors explicit mock_* / remote=1 override queries', () => {
  // mock_remote=true forces REMOTE even on localhost (e.g. QAing the public path locally).
  assert.equal(
    withWindow({ hostname: 'localhost', search: '?mock_remote=true' }, () => isLocalRuntime()),
    false,
    'mock_remote=true must force REMOTE on a local hostname',
  );
  assert.equal(
    withWindow({ hostname: 'localhost', search: '?remote=1' }, () => isLocalRuntime()),
    false,
    'remote=1 must force REMOTE on a local hostname',
  );
  // mock_local=true forces LOCAL even on a public hostname (e.g. staging the loopback path).
  assert.equal(
    withWindow({ hostname: 'zoth.nullai.tech', search: '?mock_local=true' }, () => isLocalRuntime()),
    true,
    'mock_local=true must force LOCAL on a public hostname',
  );
  assert.equal(
    withWindow({ hostname: 'zoth.nullai.tech', search: '?local=1' }, () => isLocalRuntime()),
    true,
    'local=1 must force LOCAL on a public hostname',
  );
});

test('resolveLocalOrFallbackUrl routes to localUrl on LOCAL origins, fallback on REMOTE', () => {
  const localUrl = 'http://127.0.0.1:11434/v1';
  const fallback = 'https://github.com/NullAITech/zoth-studio-v2';
  assert.equal(
    withWindow({ hostname: '127.0.0.1' }, () => resolveLocalOrFallbackUrl(localUrl, fallback)),
    localUrl,
  );
  assert.equal(
    withWindow({ hostname: 'zoth.nullai.tech' }, () => resolveLocalOrFallbackUrl(localUrl, fallback)),
    fallback,
  );
  // Default fallback applies when none is supplied.
  assert.equal(
    withWindow({ hostname: 'zoth.nullai.tech' }, () => resolveLocalOrFallbackUrl(localUrl)),
    'https://github.com/NullAITech/zoth-studio-v2',
  );
});

test('canExecuteToolOnClient: null tool falls back to in-browser god-mode', () => {
  const res = canExecuteToolOnClient(null, false, false);
  assert.equal(res.canExecute, true);
  assert.equal(res.mode, 'in_browser_godmode');
});

test('canExecuteToolOnClient: LOCAL origin claims ZothOS-installed hardware', () => {
  const res = canExecuteToolOnClient({ id: 'x' }, true, false);
  assert.equal(res.canExecute, true);
  assert.equal(res.mode, 'local_node');
  assert.equal(res.isLocal, true);
  assert.match(res.badge, /ZOTHOS INSTALLED/);
  assert.equal(res.label, 'Launch Tool ⚡');
});

test('canExecuteToolOnClient: REMOTE origin selects webgpu vs standard god-mode by capability', () => {
  const gpu = canExecuteToolOnClient({ id: 'x' }, false, true);
  assert.equal(gpu.canExecute, true);
  assert.equal(gpu.mode, 'in_browser_webgpu');
  assert.equal(gpu.isLocal, false);
  assert.match(gpu.badge, /100% FREE/);

  const std = canExecuteToolOnClient({ id: 'x' }, false, false);
  assert.equal(std.mode, 'in_browser_godmode');
  assert.equal(std.isLocal, false);
  // A remote host must NEVER present itself as a local ZothOS install.
  assert.equal(std.mode, 'in_browser_godmode');
  assert.notEqual(std.mode, 'local_node');
});

test('canExecuteToolOnClient never flags LOCAL=false when origin is remote', () => {
  // Belt-and-braces: on a REMOTE origin every mode must set isLocal false,
  // regardless of webgpu availability.
  for (const hasWebGPU of [true, false]) {
    const res = canExecuteToolOnClient({ id: 'x' }, false, hasWebGPU);
    assert.equal(res.isLocal, false, `isLocal must be false with hasWebGPU=${hasWebGPU}`);
    assert.notEqual(res.mode, 'local_node');
  }
});
