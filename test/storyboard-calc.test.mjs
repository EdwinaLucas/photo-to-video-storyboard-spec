import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { validateStoryboard, renderMarkdownShotlist } from '../bin/storyboard-calc.mjs';

const sample = JSON.parse(
  fs.readFileSync(new URL('../examples/museum-archive-storyboard.json', import.meta.url), 'utf8')
);

test('validates museum archive example and flags archival TIFF plates for preflight', () => {
  const res = validateStoryboard(sample);
  assert.equal(res.valid, true);
  assert.equal(res.errors.length, 0);
  assert.equal(res.summary.shotCount, 4);
  assert.equal(res.summary.totalDurationSec, 20);
  assert.equal(res.summary.totalFrames, 480);
  assert.equal(res.tiffPreflight.length, 2);
  assert.equal(res.tiffPreflight[0].shotId, 'S01');
  assert.equal(res.tiffPreflight[1].shotId, 'S02');
});

test('renders clean markdown shotlist table', () => {
  const res = validateStoryboard(sample);
  const md = renderMarkdownShotlist(sample, res);
  assert.match(md, /# Shotlist: 1920s Harbor Postcard Conservation Sequence/);
  assert.match(md, /\| S01 \|/);
  assert.match(md, /480 frames/);
});

test('rejects invalid duration and duplicate shot ids', () => {
  const broken = structuredClone(sample);
  broken.shots[0].durationSec = 42;
  broken.shots[1].id = 'S01';
  const res = validateStoryboard(broken);
  assert.equal(res.valid, false);
  assert.ok(res.errors.some((e) => e.includes('durationSec')));
  assert.ok(res.errors.some((e) => e.includes('duplicate shot id')));
});

test('warns on aspect ratio mismatch and long high-intensity motion', () => {
  const skewed = structuredClone(sample);
  skewed.shots[2].widthPx = 1080;
  skewed.shots[2].heightPx = 1920;
  skewed.shots[2].motionIntensity = 'high';
  skewed.shots[2].durationSec = 10;
  const res = validateStoryboard(skewed);
  assert.equal(res.valid, true);
  assert.ok(res.warnings.some((w) => w.includes('deviate >8%')));
  assert.ok(res.warnings.some((w) => w.includes('identity drift risk')));
});
