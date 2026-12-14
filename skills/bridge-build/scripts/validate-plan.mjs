#!/usr/bin/env node
// Zero-dependency Build Plan validator for BridgeBuild (supports v0.14+/v0.18+ and legacy pre-v0.14 formats).
// Usage:
//   node skills/bridge-build/scripts/validate-plan.mjs <plan-dir> [--json] [--strict]
//   node scripts/validate-plan.mjs <plan-dir> [--json] [--strict]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const V014_FILES = [
  'AGENTS.md',
  '00_start_here.md',
  '01_starting_point.md',
  '02_end_point.md',
  '03_constraints.md',
  '04_review_checks.md',
  '05_open_questions.md',
  '06_research.md',
];

export const LEGACY_FILES = [
  'AGENTS.md',
  '00_index.md',
  '01_brief.md',
  '02_user_flow.md',
  '03_architecture.md',
  '04_data_model.md',
  '05_tasks.md',
  '06_acceptance.md',
  '07_scope.md',
];

const CLARIFICATION_RE = /\[NEEDS CLARIFICATION(?::[^\]]*)?\]/gi;
const PLACEHOLDER_RE = /<[A-Z][^>\n]{1,60}>|<e\.g\.,[^>\n]+>|<[a-z][^>\n]{1,40}>/g;
const CHECK_HEADING_RE = /^#{2,4}\s+Check\s+\d+\b/i;
const QUESTION_HEADING_RE = /^#{2,4}\s+Question\s+\d+\b/i;
const DEFERRED_HEADING_RE = /^#{2,4}\s+(?:Idea|Suggestion)\s+\d+\b/i;
const NUMBERED_ITEM_RE = /^\s*\d+\.\s+\S/;
const TOP_LEVEL_NUMBERED_RE = /^\d+\.\s+\S/;
const DEFAULT_LINE_RE = /^\s*(?:[-*]\s*(?:\*\*)?Default\b|(?:\*\*)?Default(?:\*\*)?\s*[,:])/im;
const LOCAL_PORT_RE = /(?:localhost|127\.0\.0\.1):(\d{2,5})\b/gi;

function extractSection(markdown, headingPattern) {
  const lines = markdown.split(/\r?\n/);
  let inSection = false;
  let sectionLevel = 0;
  const collected = [];

  for (const line of lines) {
    const headingMatch = line.match(/^(#{1,6})\s+(.+?)\s*$/);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const title = headingMatch[2].trim();
      if (!inSection && headingPattern.test(title)) {
        inSection = true;
        sectionLevel = level;
        continue;
      }
      if (inSection && level <= sectionLevel) {
        break;
      }
    }
    if (inSection) {
      collected.push(line);
    }
  }
  return { found: inSection, content: collected.join('\n') };
}

function extractFirstSection(markdown, headingPatterns) {
  for (const pattern of headingPatterns) {
    const match = extractSection(markdown, pattern);
    if (match.found) {
      return match.content;
    }
  }
  return '';
}

function stripFencedCode(markdown) {
  return markdown.replace(/```[\s\S]*?```/g, '');
}

function countHeadingItems(text, headingRe) {
  return stripFencedCode(text)
    .split(/\r?\n/)
    .filter((line) => headingRe.test(line.trim())).length;
}

function countNumberedItems(text) {
  return stripFencedCode(text)
    .split(/\r?\n/)
    .filter((line) => NUMBERED_ITEM_RE.test(line)).length;
}

function countBulletItems(text) {
  return stripFencedCode(text)
    .split(/\r?\n/)
    .filter((line) => /^\s*[-*]\s+\S/.test(line)).length;
}

function splitBlocksByLinePattern(text, startRe) {
  const lines = stripFencedCode(text).split(/\r?\n/);
  const blocks = [];
  let current = null;
  for (const line of lines) {
    if (startRe.test(line)) {
      if (current) blocks.push(current.join('\n'));
      current = [line];
    } else if (current) {
      current.push(line);
    }
  }
  if (current) blocks.push(current.join('\n'));
  return blocks;
}

function parseReviewChecksCount(markdown) {
  const headingCount = countHeadingItems(markdown, CHECK_HEADING_RE);
  if (headingCount > 0) return headingCount;
  return countNumberedItems(markdown);
}

function parseOpenDecisions(sectionMarkdown) {
  if (!sectionMarkdown.trim()) {
    return { count: 0, missingDefaultsCount: 0 };
  }
  let blocks = splitBlocksByLinePattern(sectionMarkdown, QUESTION_HEADING_RE);
  if (blocks.length === 0) {
    blocks = splitBlocksByLinePattern(sectionMarkdown, TOP_LEVEL_NUMBERED_RE);
  }
  if (blocks.length === 0) {
    blocks = splitBlocksByLinePattern(sectionMarkdown, NUMBERED_ITEM_RE);
  }
  let missingDefaultsCount = 0;
  for (const block of blocks) {
    if (!DEFAULT_LINE_RE.test(block)) {
      missingDefaultsCount += 1;
    }
  }
  return { count: blocks.length, missingDefaultsCount };
}

function parseDeferredIdeasCount(sectionMarkdown) {
  if (!sectionMarkdown.trim()) return 0;
  const headingCount = countHeadingItems(sectionMarkdown, DEFERRED_HEADING_RE);
  if (headingCount > 0) return headingCount;
  const numberedCount = countNumberedItems(sectionMarkdown);
  if (numberedCount > 0) return numberedCount;
  return countBulletItems(sectionMarkdown);
}

function extractLocalPorts(markdown) {
  const withoutComments = markdown.replace(/<!--[\s\S]*?-->/g, '');
  const ports = new Set();
  for (const match of withoutComments.matchAll(LOCAL_PORT_RE)) {
    ports.add(match[1]);
  }
  return [...ports].sort();
}

function findUnfilledPlaceholders(markdown) {
  // Strip fenced code blocks and inline code spans before scanning for template placeholders.
  const withoutFences = markdown.replace(/```[\s\S]*?```/g, '');
  const withoutComments = withoutFences.replace(/<!--[\s\S]*?-->/g, '');
  const withoutInlineCode = withoutComments.replace(/`[^`\n]+`/g, '');
  const matches = withoutInlineCode.match(PLACEHOLDER_RE) ?? [];
  return [...new Set(matches)];
}

export function validatePlan(planDir) {
  const resolvedDir = path.resolve(planDir);
  const errors = [];
  const warnings = [];

  if (!fs.existsSync(resolvedDir) || !fs.statSync(resolvedDir).isDirectory()) {
    return {
      ok: false,
      dir: resolvedDir,
      format: 'unknown',
      filesPresent: [],
      filesMissing: [],
      estimatedTokens: 0,
      reviewChecksCount: 0,
      openDecisionsCount: 0,
      missingDefaultsCount: 0,
      deferredIdeasCount: 0,
      suggestionsCount: 0,
      portMismatch: null,
      clarifications: [],
      errors: [`Directory does not exist: ${resolvedDir}`],
      warnings: [],
    };
  }

  const hasV014Marker = fs.existsSync(path.join(resolvedDir, '00_start_here.md'));
  const hasLegacyMarker = fs.existsSync(path.join(resolvedDir, '00_index.md'));

  let format = 'unknown';
  let expectedFiles = V014_FILES;
  if (hasV014Marker) {
    format = 'v0.14+';
    expectedFiles = V014_FILES;
  } else if (hasLegacyMarker) {
    format = 'legacy';
    expectedFiles = LEGACY_FILES;
  } else {
    errors.push('Could not detect Build Plan format: missing both 00_start_here.md (v0.14+) and 00_index.md (legacy).');
  }

  const filesPresent = [];
  const filesMissing = [];
  const contents = new Map();
  let totalChars = 0;

  for (const name of expectedFiles) {
    const filePath = path.join(resolvedDir, name);
    if (!fs.existsSync(filePath)) {
      filesMissing.push(name);
      errors.push(`Missing required file: ${name}`);
      continue;
    }
    const text = fs.readFileSync(filePath, 'utf8');
    filesPresent.push(name);
    contents.set(name, text);
    totalChars += text.length;
    if (text.trim().length < 20) {
      errors.push(`File appears empty or too short: ${name}`);
    }
  }

  // Check AGENTS.md points to the right entry file
  if (contents.has('AGENTS.md') && format !== 'unknown') {
    const entryFile = format === 'v0.14+' ? '00_start_here.md' : '00_index.md';
    if (!contents.get('AGENTS.md').includes(entryFile)) {
      warnings.push(`AGENTS.md does not reference the entry file (${entryFile}).`);
    }
  }

  // Check review / acceptance checks (supports both numbered lists and Bridge v0.18+ ### Check N headings)
  let reviewChecksCount = 0;
  if (format === 'v0.14+' && contents.has('04_review_checks.md')) {
    reviewChecksCount = parseReviewChecksCount(contents.get('04_review_checks.md'));
    if (reviewChecksCount === 0) {
      errors.push('04_review_checks.md has 0 numbered review checks (expected `1. ...` items or `### Check N` headings).');
    }
  } else if (format === 'legacy' && contents.has('06_acceptance.md')) {
    const acc = contents.get('06_acceptance.md');
    reviewChecksCount = countNumberedItems(acc) + countBulletItems(acc);
    if (reviewChecksCount === 0) {
      errors.push('06_acceptance.md has 0 verifiable acceptance conditions.');
    }
  }

  // Check open decisions & deferred post-alpha ideas (v0.14+/v0.18+, with backward-compatible Suggestions fallback)
  let openDecisionsCount = 0;
  let missingDefaultsCount = 0;
  let deferredIdeasCount = 0;
  if (format === 'v0.14+' && contents.has('05_open_questions.md')) {
    const oq = contents.get('05_open_questions.md');
    const decisionsSection = extractFirstSection(oq, [/^open decisions$/i]);
    const deferredSection = extractFirstSection(oq, [
      /^post-alpha ideas\s*\(deferred\)$/i,
      /^post-alpha ideas$/i,
      /^suggestions$/i,
    ]);
    const parsedDecisions = parseOpenDecisions(decisionsSection);
    openDecisionsCount = parsedDecisions.count;
    missingDefaultsCount = parsedDecisions.missingDefaultsCount;
    deferredIdeasCount = parseDeferredIdeasCount(deferredSection);

    if (missingDefaultsCount > 0) {
      warnings.push(
        `05_open_questions.md has ${missingDefaultsCount} open decision(s) missing a declared Default.`
      );
    }
  }

  // Cross-file localhost port sanity check (03_constraints.md vs 04_review_checks.md)
  let portMismatch = null;
  if (format === 'v0.14+' && contents.has('03_constraints.md') && contents.has('04_review_checks.md')) {
    const constraintsPorts = extractLocalPorts(contents.get('03_constraints.md'));
    const checksPorts = extractLocalPorts(contents.get('04_review_checks.md'));
    if (
      constraintsPorts.length > 0 &&
      checksPorts.length > 0 &&
      constraintsPorts.every((p) => !checksPorts.includes(p))
    ) {
      portMismatch = { constraints: constraintsPorts, reviewChecks: checksPorts };
      warnings.push(
        `Port mismatch: 03_constraints.md specifies localhost:${constraintsPorts.join('/')} while 04_review_checks.md tests localhost:${checksPorts.join('/')}.`
      );
    }
  }

  // Scan all present files for [NEEDS CLARIFICATION: ...] and unfilled template placeholders
  const clarifications = [];
  for (const [name, text] of contents.entries()) {
    const lines = text.split(/\r?\n/);
    lines.forEach((line, idx) => {
      const matches = line.match(CLARIFICATION_RE);
      if (matches) {
        for (const match of matches) {
          clarifications.push({ file: name, line: idx + 1, marker: match });
        }
      }
    });

    const placeholders = findUnfilledPlaceholders(text);
    if (placeholders.length > 0) {
      warnings.push(`${name} contains unfilled template placeholders: ${placeholders.slice(0, 3).join(', ')}`);
    }
  }

  const estimatedTokens = Math.ceil(totalChars / 4);
  if (estimatedTokens > 8000) {
    warnings.push(
      `Plan is ~${estimatedTokens} tokens (>8,000). Consider tightening specs to stay near the ~4,000-token target.`
    );
  }

  return {
    ok: errors.length === 0,
    dir: resolvedDir,
    format,
    filesPresent,
    filesMissing,
    estimatedTokens,
    reviewChecksCount,
    openDecisionsCount,
    missingDefaultsCount,
    deferredIdeasCount,
    suggestionsCount: deferredIdeasCount,
    portMismatch,
    clarifications,
    errors,
    warnings,
  };
}

export function printHumanReport(result) {
  const status = result.ok ? 'PASS' : 'FAIL';
  console.log(`BridgeBuild Plan Validation: ${status}`);
  console.log(`Directory:        ${result.dir}`);
  console.log(`Format:           ${result.format}`);
  console.log(`Files present:    ${result.filesPresent.length}/${result.filesPresent.length + result.filesMissing.length}`);
  console.log(`Estimated size:   ~${result.estimatedTokens} tokens`);
  console.log(`Review checks:    ${result.reviewChecksCount}`);
  if (result.format === 'v0.14+') {
    const missingNote = result.missingDefaultsCount > 0 ? `, ${result.missingDefaultsCount} missing Default` : '';
    console.log(`Open decisions:   ${result.openDecisionsCount} (Phase 1 Ask${missingNote})`);
    console.log(`Deferred ideas:   ${result.deferredIdeasCount} (Post-Alpha, non-blocking)`);
  }
  console.log(`Clarifications:   ${result.clarifications.length}`);

  if (result.errors.length > 0) {
    console.log('\nErrors:');
    for (const err of result.errors) console.log(`  - ${err}`);
  }
  if (result.warnings.length > 0) {
    console.log('\nWarnings:');
    for (const warn of result.warnings) console.log(`  - ${warn}`);
  }
  if (result.clarifications.length > 0) {
    console.log('\nClarification markers:');
    for (const c of result.clarifications) {
      console.log(`  - ${c.file}:${c.line} ${c.marker}`);
    }
  }
}

export function runCli(argv = process.argv.slice(2)) {
  const flags = new Set(argv.filter((a) => a.startsWith('--')));
  const positional = argv.filter((a) => !a.startsWith('--'));
  const targetDir = positional[0] ?? '.';
  const asJson = flags.has('--json');
  const strict = flags.has('--strict');

  const result = validatePlan(targetDir);
  const strictPassed = result.ok && result.warnings.length === 0;
  const passed = strict ? strictPassed : result.ok;

  if (asJson) {
    console.log(JSON.stringify({ ...result, strictPassed }, null, 2));
  } else {
    printHumanReport(result);
  }
  if (!passed) process.exitCode = 1;
  return { result, passed, strictPassed };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));
if (isMain) {
  runCli();
}
