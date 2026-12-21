/* ポップアップのバッジ説明: HTMLの文言がすべての言語に訳されていること、赤の数え方（失敗中＋未読の種類）がポップアップの表示と揃っていること */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const html = readFileSync(new URL('../src/popup/popup.html', import.meta.url), 'utf8');
const help = html.match(/<p class="badge-help">([\s\S]*?)<\/p>/)?.[1] || '';
const lines = [...help.matchAll(/<span[^>]*>([^<]+)<\/span>/g)].map((m) => m[1].trim());

test('バッジ説明が3行あり、オレンジ・赤・開発版のみに触れている', () => {
  assert.equal(lines.length, 3);
  assert.match(lines.join('\n'), /オレンジ.*残り件数/);
  assert.match(lines.join('\n'), /赤.*開発版のみ/);
});

test('バッジ説明は全言語に訳がある', () => {
  const dir = new URL('../tools/translations/', import.meta.url);
  for (const f of readdirSync(dir).filter((n) => /^[a-z]{2}(_[A-Z]{2})?\.json$/.test(n))) {
    const dict = JSON.parse(readFileSync(new URL(f, dir), 'utf8'));
    for (const l of lines) assert.ok(dict[l], `${f}: ${l}`);
  }
});

test('失敗・未読があるとき、サイト変化チェックを上へ出す', () => {
  const js = readFileSync(new URL('../src/popup/popup.js', import.meta.url), 'utf8');
  assert.match(js, /failing\.length \+ unseen\.length > 0/);
  assert.match(js, /\.badge-help'\)\.after\(box\)/);
});
