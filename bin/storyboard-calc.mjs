#!/usr/bin/env node
/**
 * storyboard-calc — Zero-dependency CLI validator and shot-timing calculator
 * for image-to-video storyboards with archival TIFF-to-JPG preflight checks.
 */
import fs from 'node:fs';
import path from 'node:path';

export const ALLOWED_ASPECTS = new Set(['16:9', '9:16', '1:1', '4:3', '3:2']);
export const ALLOWED_FPS = new Set([24, 25, 30]);
export const ALLOWED_FORMATS = new Set(['jpg', 'jpeg', 'png', 'webp', 'tif', 'tiff']);
export const ALLOWED_MOVES = new Set([
  'locked-tripod',
  'slow-push-in',
  'slow-pull-out',
  'gentle-pan-left',
  'gentle-pan-right',
  'subtle-tilt-up',
  'subtle-tilt-down',
  'micro-orbit',
]);

export function parseAspect(ratio) {
  const [w, h] = String(ratio).split(':').map(Number);
  return w && h ? w / h : null;
}

export function validateStoryboard(doc) {
  const errors = [];
  const warnings = [];
  const tiffPreflight = [];

  if (!doc || typeof doc !== 'object') {
    return { valid: false, errors: ['Root manifest must be a JSON object'], warnings, tiffPreflight, summary: null };
  }
  if (doc.specVersion !== '1.0.0') errors.push(`Unsupported specVersion: ${doc.specVersion}`);
  if (!doc.title || String(doc.title).trim().length < 3) errors.push('title must be at least 3 characters');
  if (!ALLOWED_ASPECTS.has(doc.aspectRatio)) errors.push(`aspectRatio must be one of ${[...ALLOWED_ASPECTS].join(', ')}`);
  if (!ALLOWED_FPS.has(doc.fps)) errors.push(`fps must be one of ${[...ALLOWED_FPS].join(', ')}`);
  if (!Array.isArray(doc.shots) || doc.shots.length === 0) {
    errors.push('shots must be a non-empty array');
    return { valid: false, errors, warnings, tiffPreflight, summary: null };
  }

  const targetAspect = parseAspect(doc.aspectRatio);
  const seenIds = new Set();
  let totalSec = 0;

  for (const shot of doc.shots) {
    const id = shot.id || '(missing-id)';
    if (!/^S\d{2,3}$/.test(String(shot.id || ''))) errors.push(`${id}: id must match ^S\\d{2,3}$`);
    if (seenIds.has(shot.id)) errors.push(`${id}: duplicate shot id`);
    seenIds.add(shot.id);

    const fmt = String(shot.sourceFormat || '').toLowerCase();
    if (!ALLOWED_FORMATS.has(fmt)) errors.push(`${id}: unsupported sourceFormat "${shot.sourceFormat}"`);
    if (fmt === 'tif' || fmt === 'tiff') {
      tiffPreflight.push({
        shotId: id,
        sourcePlate: shot.sourcePlate,
        action: 'Convert lossless archival TIFF to sRGB JPG before motion upload (https://freeimagetovideo.ai/free/tiff-to-jpg)',
      });
      warnings.push(`${id}: uncompressed/archival TIFF plate (${shot.sourcePlate}) requires tiff to jpg conversion prior to web video synthesis`);
    }

    if (typeof shot.durationSec !== 'number' || shot.durationSec < 2 || shot.durationSec > 15) {
      errors.push(`${id}: durationSec must be between 2 and 15 seconds`);
    } else {
      totalSec += shot.durationSec;
    }

    if (!ALLOWED_MOVES.has(shot.cameraMove)) errors.push(`${id}: unsupported cameraMove "${shot.cameraMove}"`);
    if (!shot.motionPrompt || String(shot.motionPrompt).trim().length < 12) {
      errors.push(`${id}: motionPrompt must be at least 12 characters`);
    }

    if (shot.widthPx && shot.heightPx && targetAspect) {
      const actual = shot.widthPx / shot.heightPx;
      if (Math.abs(actual - targetAspect) / targetAspect > 0.08) {
        warnings.push(`${id}: source dimensions ${shot.widthPx}x${shot.heightPx} deviate >8% from target ${doc.aspectRatio}; crop before animating`);
      }
    }

    if (shot.motionIntensity === 'high' && shot.durationSec > 8) {
      warnings.push(`${id}: high motionIntensity over ${shot.durationSec}s increases identity drift risk`);
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
    tiffPreflight,
    summary: {
      title: doc.title,
      shotCount: doc.shots.length,
      totalDurationSec: Number(totalSec.toFixed(2)),
      totalFrames: Math.round(totalSec * doc.fps),
      fps: doc.fps,
      aspectRatio: doc.aspectRatio,
      tiffPlatesNeedingConversion: tiffPreflight.length,
    },
  };
}

export function renderMarkdownShotlist(doc, result) {
  const lines = [
    `# Shotlist: ${doc.title}`,
    '',
    `- **Aspect Ratio:** ${doc.aspectRatio} | **FPS:** ${doc.fps} | **Total Duration:** ${result.summary.totalDurationSec}s (${result.summary.totalFrames} frames)`,
    `- **TIFF Preflight Needed:** ${result.tiffPreflight.length} shot(s)`,
    '',
    '| Shot | Source Plate | Format | Duration | Camera Move | Motion Prompt |',
    '|---|---|---|---|---|---|',
  ];
  for (const s of doc.shots) {
    lines.push(`| ${s.id} | \`${s.sourcePlate}\` | ${s.sourceFormat.toUpperCase()} | ${s.durationSec}s | ${s.cameraMove} | ${s.motionPrompt.replace(/\|/g, '/')} |`);
  }
  return lines.join('\n');
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname);
if (isMain) {
  const args = process.argv.slice(2);
  const file = args.find((a) => !a.startsWith('--'));
  const asMarkdown = args.includes('--markdown');
  if (!file) {
    console.error('Usage: storyboard-calc <manifest.json> [--markdown]');
    process.exit(2);
  }
  const doc = JSON.parse(fs.readFileSync(file, 'utf8'));
  const res = validateStoryboard(doc);
  if (asMarkdown) {
    console.log(renderMarkdownShotlist(doc, res));
  } else {
    console.log(JSON.stringify(res, null, 2));
  }
  process.exit(res.valid ? 0 : 1);
}
