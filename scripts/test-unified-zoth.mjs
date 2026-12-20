import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const dist = process.env.ZOTH_DIST || 'dist';
const asset = (file) => fs.readFileSync(path.join(dist, file), 'utf8');

test('Zoth unified product build includes workspace, get, devices, brand kit, and official logo assets', () => {
  const html = asset('index.html');
  assert.ok(html.includes('Open Zoth'), 'landing prerender missing Open Zoth CTA');
  assert.ok(html.includes('href="/projects"'), 'landing prerender missing /projects link');
  assert.ok(html.includes('href="/get"'), 'landing prerender missing /get link');
  assert.ok(html.includes('href="/devices"'), 'landing prerender missing /devices link');
  assert.ok(html.includes('href="/brand"'), 'landing prerender missing /brand link');
  assert.ok(html.includes('/brand/zoth-icon.svg'), 'index.html missing official SVG favicon');
  assert.ok(html.includes('/brand/zoth-og.png'), 'index.html missing official OG image');

  for (const file of [
    'projects/index.html',
    'get/index.html',
    'devices/index.html',
    'brand/index.html',
    'brand/BRAND.md',
    'brand/zoth-mark.svg',
    'brand/zoth-mark-signal.svg',
    'brand/zoth-mono.svg',
    'brand/zoth-icon.svg',
    'brand/zoth-light.svg',
    'brand/zoth-dark.svg',
    'brand/zoth-white.svg',
    'brand/zoth-black.svg',
    'brand/zoth-icon-64.png',
    'brand/zoth-icon-192.png',
    'brand/zoth-icon-512.png',
    'brand/apple-touch-icon.png',
    'brand/zoth-lockup-dark-1200.png',
    'brand/zoth-lockup-light-1200.png',
    'brand/zoth-og.png',
    'brand/zoth.zip',
  ]) {
    const full = path.join(dist, file);
    assert.ok(fs.existsSync(full), `missing dist asset: ${file}`);
    assert.ok(fs.statSync(full).size > 100, `dist asset unexpectedly tiny: ${file}`);
  }

  assert.match(asset('brand/zoth-mark.svg'), /<path/);
  assert.match(asset('brand/zoth-light.svg'), /#D4AF37/);
  assert.match(asset('brand/zoth-dark.svg'), /#0E1015/);

  const sitemap = asset('sitemap.xml');
  for (const route of ['/projects', '/get', '/devices', '/brand']) {
    assert.ok(sitemap.includes(`https://zoth.nullai.tech${route}`), `sitemap missing ${route}`);
  }

  const manifest = JSON.parse(asset('manifest.json'));
  assert.equal(manifest.short_name, 'Zoth');
  assert.ok(manifest.icons.some((i) => i.src === '/brand/zoth-icon-512.png'));
});
