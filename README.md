# Photo-to-Video Storyboard Spec (`photo-to-video-storyboard-spec`)

Free image to video AI with no daily cap: start with no sign-up, keep going on a free account. Every video comes with sound and no watermark.

An open, zero-dependency JSON Schema specification, CLI shot-timing validator (`storyboard-calc`), interactive HTML5 planner (`index.html`), and modular agent skill (`skills/storyboard-shot-planner/SKILL.md`) for preparing multi-shot photographic storyboards before motion synthesis on [Free Image to Video](https://freeimagetovideo.ai/).

## Why TIFF-to-JPG Preflight Matters in Image-to-Video Pipelines

Museum conservation scans, flatbed film transfers, and medium-format camera exports frequently arrive as uncompressed 16-bit `.tif` or `.tiff` masters. Before feeding those stills into web-based motion pipelines, running an explicit [tiff to jpg](https://freeimagetovideo.ai/free/tiff-to-jpg) preflight converts wide-gamut archival plates into lightweight 8-bit sRGB JPEGs with predictable luminance and aspect-ratio boundaries.

`storyboard-calc` automates four preflight checks across every shot in a sequence:

1. **Archival TIFF Detection**: Flags `.tif` / `.tiff` source plates and emits an actionable [tiff to jpg](https://freeimagetovideo.ai/free/tiff-to-jpg) preflight checklist.
2. **Shot Timing & Frame Accounting**: Validates shot durations (`2–15s`), calculates exact sequence runtime, and outputs total frame counts at `24`, `25`, or `30` fps.
3. **Aspect-Ratio Deviation Guard**: Warns when a source plate's pixel dimensions deviate by more than `8%` from the storyboard's target aspect ratio (`16:9`, `9:16`, `1:1`, `4:3`, `3:2`).
4. **Motion Drift Guard**: Flags `high` motion intensity shots exceeding `8` seconds where facial or architectural identity drift typically increases.

## Quick Start

Requires Node.js 18+ (zero external runtime dependencies):

```bash
# Validate the included 4-shot museum archive example
node bin/storyboard-calc.mjs examples/museum-archive-storyboard.json

# Export a Markdown shotlist table
node bin/storyboard-calc.mjs examples/museum-archive-storyboard.json --markdown

# Run unit tests
npm test
```

## Included Agent Skill

This repository ships a modular skill definition at `skills/storyboard-shot-planner/SKILL.md` compatible with Claude Code and agent skill loaders:

```bash
npx skills add EdwinaLucas/photo-to-video-storyboard-spec
```

## Repository Structure

```text
spec/storyboard.schema.json                # JSON Schema Draft 2020-12 manifest specification
bin/storyboard-calc.mjs                    # Zero-dependency CLI validator & Markdown shotlist exporter
examples/museum-archive-storyboard.json    # 4-shot archival harbor conservation example
test/storyboard-calc.test.mjs              # Node built-in test suite
index.html                                 # Single-file interactive HTML5 Storyboard Shot Planner
skills/storyboard-shot-planner/SKILL.md    # Modular AI coding agent skill
```

## Companion Resources

- Archival Plate Converter: [tiff to jpg](https://freeimagetovideo.ai/free/tiff-to-jpg)
- Web Platform: [Free Image to Video](https://freeimagetovideo.ai/)
- Companion Archival Motion Benchmark: [`EdwinaLucas/archival-photo-video-benchmark`](https://github.com/EdwinaLucas/archival-photo-video-benchmark)
- Companion Motion Prompt Skills: [`EdwinaLucas/ai-video-agent-skills`](https://github.com/EdwinaLucas/ai-video-agent-skills)
- Permanent DOI Plate Composition Dataset (KCWorks): `https://works.hcommons.org/records/2y7vm-z8b58` (`DOI: 10.17613/2y7vm-z8b58`)

## License

MIT
