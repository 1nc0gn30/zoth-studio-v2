import { describe, it, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import * as clipboardFallback from '../src/utils/clipboardFallback.js';
import { installClipboardFallback } from '../src/utils/clipboardFallback.js';

const origWindowDesc = Object.getOwnPropertyDescriptor(globalThis, 'window');
const origDocumentDesc = Object.getOwnPropertyDescriptor(globalThis, 'document');

function setGlobal(name, value) {
  if (value === undefined) {
    delete globalThis[name];
  } else {
    Object.defineProperty(globalThis, name, {
      value,
      configurable: true,
      writable: true,
    });
  }
}

function restoreGlobals() {
  if (origWindowDesc) Object.defineProperty(globalThis, 'window', origWindowDesc);
  else delete globalThis.window;
  if (origDocumentDesc) Object.defineProperty(globalThis, 'document', origDocumentDesc);
  else delete globalThis.document;
}

function createMockBrowser({ navigator = {}, execCommand = () => true } = {}) {
  const events = [];
  const created = [];
  const children = [];

  const document = {
    body: {
      children,
      appendChild(el) {
        events.push('appendChild');
        children.push(el);
        return el;
      },
    },
    createElement(tag) {
      events.push(`createElement:${tag}`);
      const attrs = new Map();
      const el = {
        tagName: tag.toUpperCase(),
        value: '',
        style: { cssText: '' },
        attrs,
        setAttribute(k, v) {
          attrs.set(k, v);
        },
        getAttribute(k) {
          return attrs.get(k);
        },
        select() {
          events.push('select');
        },
        remove() {
          events.push('remove');
          const idx = children.indexOf(el);
          if (idx !== -1) children.splice(idx, 1);
        },
      };
      created.push(el);
      return el;
    },
    execCommand(cmd) {
      events.push(`execCommand:${cmd}`);
      return execCommand(cmd);
    },
  };

  const window = { navigator };
  setGlobal('window', window);
  setGlobal('document', document);

  return { window, document, events, created, children };
}

afterEach(() => {
  restoreGlobals();
});

describe('clipboardFallback exports', () => {
  it('exports installClipboardFallback as a function and no unintended exports', () => {
    assert.equal(typeof installClipboardFallback, 'function');
    assert.deepEqual(Object.keys(clipboardFallback), ['installClipboardFallback']);
  });
});

describe('installClipboardFallback non-browser guards', () => {
  it('no-ops safely when both window and document are undefined', () => {
    setGlobal('window', undefined);
    setGlobal('document', undefined);
    assert.equal(installClipboardFallback(), undefined);
  });

  it('no-ops safely when window exists but document is undefined', () => {
    setGlobal('window', { navigator: {} });
    setGlobal('document', undefined);
    assert.equal(installClipboardFallback(), undefined);
    assert.equal(globalThis.window.navigator.clipboard, undefined);
  });

  it('no-ops safely when document exists but window is undefined', () => {
    setGlobal('window', undefined);
    setGlobal('document', {});
    assert.equal(installClipboardFallback(), undefined);
  });
});

describe('installClipboardFallback legacy textarea path', () => {
  it('installs navigator.clipboard when missing and copies via a hidden readonly textarea', async () => {
    const { window, events, created, children } = createMockBrowser({
      navigator: {},
      execCommand: () => true,
    });

    installClipboardFallback();

    const desc = Object.getOwnPropertyDescriptor(window.navigator, 'clipboard');
    assert.equal(desc.configurable, true);
    assert.equal(typeof window.navigator.clipboard.writeText, 'function');

    await window.navigator.clipboard.writeText('hello world');

    assert.equal(created.length, 1);
    const [ta] = created;
    assert.equal(ta.tagName, 'TEXTAREA');
    assert.equal(ta.value, 'hello world');
    assert.equal(ta.getAttribute('readonly'), '');
    assert.equal(ta.style.cssText, 'position:fixed;top:-1000px;left:-1000px;opacity:0;');
    assert.deepEqual(events, [
      'createElement:textarea',
      'appendChild',
      'select',
      'execCommand:copy',
      'remove',
    ]);
    assert.equal(children.length, 0);
  });

  it('installs writeText on an existing navigator.clipboard lacking a function writeText', async () => {
    const existingClipboard = { readText: async () => 'x', writeText: 'not-a-function' };
    const { window, created } = createMockBrowser({
      navigator: { clipboard: existingClipboard },
      execCommand: () => true,
    });

    installClipboardFallback();

    assert.equal(window.navigator.clipboard, existingClipboard);
    assert.equal(typeof window.navigator.clipboard.readText, 'function');
    assert.equal(Object.getOwnPropertyDescriptor(existingClipboard, 'writeText').configurable, true);

    await window.navigator.clipboard.writeText('patched');
    assert.equal(created.length, 1);
    assert.equal(created[0].value, 'patched');
  });

  it('rejects with "Copy blocked by the browser" and removes textarea when execCommand returns false', async () => {
    const { window, events, children } = createMockBrowser({
      navigator: {},
      execCommand: () => false,
    });

    installClipboardFallback();

    await assert.rejects(
      () => window.navigator.clipboard.writeText('blocked'),
      { name: 'Error', message: 'Copy blocked by the browser' },
    );
    assert.equal(events.at(-1), 'remove');
    assert.equal(children.length, 0);
  });

  it('rejects with "Copy blocked by the browser" and still removes textarea when execCommand throws', async () => {
    const { window, events, children } = createMockBrowser({
      navigator: {},
      execCommand: () => {
        throw new Error('SecurityError');
      },
    });

    installClipboardFallback();

    await assert.rejects(
      () => window.navigator.clipboard.writeText('throws'),
      { name: 'Error', message: 'Copy blocked by the browser' },
    );
    assert.equal(events.at(-1), 'remove');
    assert.equal(children.length, 0);
  });

  it('coerces nullish and non-string values via String(text ?? "")', async () => {
    const { window, created } = createMockBrowser({
      navigator: {},
      execCommand: () => true,
    });

    installClipboardFallback();

    const cases = [
      [null, ''],
      [undefined, ''],
      ['', ''],
      [0, '0'],
      [false, 'false'],
      [42, '42'],
      ['line1\nline2 — ✓', 'line1\nline2 — ✓'],
    ];

    for (const [input, expected] of cases) {
      await window.navigator.clipboard.writeText(input);
      assert.equal(created.at(-1).value, expected);
    }
    assert.equal(created.length, cases.length);
  });
});

describe('installClipboardFallback native clipboard integration', () => {
  it('uses native writeText bound to navigator.clipboard and skips legacy DOM when native resolves', async () => {
    const calls = [];
    const clipboard = {
      tag: 'native-clipboard',
      async writeText(text) {
        calls.push({ self: this, text });
        return 'ok';
      },
    };
    const { window, created } = createMockBrowser({
      navigator: { clipboard },
      execCommand: () => {
        throw new Error('legacy path must not run');
      },
    });

    installClipboardFallback();

    const res = await window.navigator.clipboard.writeText('native-payload');
    assert.equal(res, 'ok');
    assert.equal(calls.length, 1);
    assert.equal(calls[0].self, clipboard);
    assert.equal(calls[0].text, 'native-payload');
    assert.equal(created.length, 0);
  });

  it('falls back to legacy textarea copy when native writeText rejects', async () => {
    let nativeCalled = 0;
    const clipboard = {
      async writeText() {
        nativeCalled += 1;
        throw new Error('Document is not focused.');
      },
    };
    const { window, created, children } = createMockBrowser({
      navigator: { clipboard },
      execCommand: () => true,
    });

    installClipboardFallback();

    await window.navigator.clipboard.writeText('recovered');
    assert.equal(nativeCalled, 1);
    assert.equal(created.length, 1);
    assert.equal(created[0].value, 'recovered');
    assert.equal(children.length, 0);
  });

  it('rejects with "Copy blocked by the browser" when both native writeText and legacy copy fail', async () => {
    const clipboard = {
      async writeText() {
        throw new Error('NotAllowedError');
      },
    };
    const { window, children } = createMockBrowser({
      navigator: { clipboard },
      execCommand: () => false,
    });

    installClipboardFallback();

    await assert.rejects(
      () => window.navigator.clipboard.writeText('fail-both'),
      { name: 'Error', message: 'Copy blocked by the browser' },
    );
    assert.equal(children.length, 0);
  });
});

describe('installClipboardFallback read-only and re-install resilience', () => {
  it('does not throw when navigator.clipboard is frozen and preserves original writeText', async () => {
    const originalWrite = async (t) => `native:${t}`;
    const clipboard = Object.freeze({ writeText: originalWrite });
    const { window } = createMockBrowser({
      navigator: { clipboard },
    });

    assert.doesNotThrow(() => installClipboardFallback());
    assert.equal(window.navigator.clipboard.writeText, originalWrite);
    assert.equal(await window.navigator.clipboard.writeText('x'), 'native:x');
  });

  it('does not throw when navigator is frozen and has no clipboard property', () => {
    const navigator = Object.freeze({});
    const { window } = createMockBrowser({ navigator });

    assert.doesNotThrow(() => installClipboardFallback());
    assert.equal(window.navigator.clipboard, undefined);
  });

  it('can be called multiple times safely without throwing', async () => {
    const { window, created } = createMockBrowser({
      navigator: {},
      execCommand: () => true,
    });

    installClipboardFallback();
    assert.doesNotThrow(() => installClipboardFallback());

    await window.navigator.clipboard.writeText('twice');
    assert.equal(created.length, 1);
    assert.equal(created[0].value, 'twice');
  });
});
