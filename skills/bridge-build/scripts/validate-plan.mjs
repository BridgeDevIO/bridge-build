#!/usr/bin/env node
// Zero-dependency Build Plan & Project Summary validator for BridgeBuild (supports v0.14+/v0.18+, legacy pre-v0.14, and arbitrary project summary documents).
// Usage:
//   node skills/bridge-build/scripts/validate-plan.mjs <plan-dir-or-summary-file> [--json] [--strict]
//   node scripts/validate-plan.mjs <plan-dir-or-summary-file> [--json] [--strict]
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

export const ALPHA_ESSENTIALS = [
  {
    id: 'goal_and_user',
    label: 'Goal & target user',
    pattern: /\b(problem|idea|goal|purpose|overview|summary|audience|target user|persona|who it is for|users?)\b/i,
  },
  {
    id: 'scope_boundaries',
    label: 'Alpha scope & out-of-scope boundaries',
    pattern: /\b(out of scope|non-?goals?|deferred|post-?alpha|v2|excludes?|won'?t|not included|alpha scope|mvp)\b/i,
  },
  {
    id: 'stack_and_constraints',
    label: 'Tech stack & local constraints',
    pattern: /\b(tech stack|language|framework|python|rust|node(?:\.js)?|typescript|javascript|flask|fastapi|express|sqlite|localhost|127\.0\.0\.1|port\s+\d+|dependencies|packages|constraints|local-?only)\b/i,
  },
  {
    id: 'rules_and_examples',
    label: 'Product rules & worked examples',
    pattern: /\b(rules?|validation|edge cases?|invariants?|formula|calculation|worked example|expected|must\b|behavior|workflow)\b/i,
  },
  {
    id: 'standins_and_seed_data',
    label: 'Stand-ins & sample/seed data',
    pattern: /\b(stand-?ins?|mock|stub|seed(?:ed)?|sample data|fixtures?|demo data|local file|fake)\b/i,
  },
  {
    id: 'verifiable_checks',
    label: 'Verifiable acceptance / review checks',
    pattern: /\b(acceptance|review checks?|test plan|verification|verify|given\b[\s\S]{0,60}\bwhen\b|curl\b|pytest|node --test|cargo test|status\s+(?:200|201|400|404)|click-?through|smoke test)\b/i,
  },
];

const SUMMARY_EXTENSIONS = new Set(['.md', '.markdown', '.mdx', '.txt']);
const PRIORITY_SUMMARY_NAMES = [
  'project_summary.md',
  'project-summary.md',
  'summary.md',
  'prd.md',
  'spec.md',
  'brief.md',
  'design.md',
  'rfc.md',
  'proposal.md',
  'overview.md',
  'project_summary.txt',
  'prd.txt',
  'spec.txt',
  'readme.md',
];
const IGNORED_SUMMARY_NAMES = new Set([
  'license',
  'license.md',
  'license.txt',
  'changelog.md',
  'contributing.md',
  'code_of_conduct.md',
  'security.md',
  'tasks.md',
  'agents.md',
  'claude.md',
]);
const EXISTING_PROJECT_MARKERS = new Set([
  'package.json',
  'pyproject.toml',
  'requirements.txt',
  'cargo.toml',
  'go.mod',
  'pom.xml',
  'build.gradle',
  'pubspec.yaml',
  'agents.md',
  'src',
  'app',
  'lib',
]);

const AMBIGUITY_PATTERNS = [
  { id: 'tbd', re: /\b(?:TBD|TBC|to be decided|to be determined)\b/i },
  { id: 'todo', re: /\b(?:TODO|FIXME)\b/ },
  { id: 'question_marks', re: /\?\?\?/ },
  { id: 'open_choice', re: /\b(?:or similar|as appropriate|pick a\b|choose a\b|of your choice|etc\.?\s*\(?TBD\)?)\b/i },
  { id: 'open_question', re: /\b(?:open questions?|unresolved|decide later)\b/i },
  { id: 'deferred_candidate', re: /\b(?:nice to have|maybe later)\b/i },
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

function stripOutOfScopeText(markdown) {
  const lines = markdown.split(/\r?\n/);
  const kept = [];
  let inOutOfScopeSection = false;
  let sectionLevel = 0;
  let inOutOfScopeBullet = false;
  let bulletIndent = 0;

  for (const line of lines) {
    const headingMatch = line.match(/^(#{1,6})\s+(.+?)\s*$/);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const title = headingMatch[2].trim();
      inOutOfScopeBullet = false;
      if (/^out of scope\b/i.test(title)) {
        inOutOfScopeSection = true;
        sectionLevel = level;
        continue;
      }
      if (inOutOfScopeSection && level <= sectionLevel) {
        inOutOfScopeSection = false;
      }
    }
    if (inOutOfScopeSection) continue;

    const outOfScopeBulletMatch = line.match(/^(\s*)[-*]\s+\*{0,2}out of scope\b/i);
    if (outOfScopeBulletMatch) {
      inOutOfScopeBullet = true;
      bulletIndent = outOfScopeBulletMatch[1].length;
      continue;
    }
    if (inOutOfScopeBullet) {
      if (line.trim() === '') continue;
      const indent = line.match(/^(\s*)/)[1].length;
      if (indent > bulletIndent) continue;
      inOutOfScopeBullet = false;
    }

    kept.push(line);
  }
  return kept.join('\n');
}

function hasPinnedPackage(packagesSection, pkgName) {
  if (!packagesSection.trim()) return false;
  const escaped = pkgName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const pkgRe = new RegExp(`(?<![a-z0-9_-])${escaped}(?![a-z0-9_-])`, 'i');
  const negatedRe = new RegExp(
    `\\b(?:no|without|omit(?:ting|ted)?|avoid|not\\s+using|forbid(?:s|den)?)\\s+(?:\\w+\\s+){0,2}${escaped}(?![a-z0-9_-])`,
    'i'
  );
  for (const line of stripFencedCode(packagesSection).split(/\r?\n/)) {
    if (pkgRe.test(line) && !negatedRe.test(line)) {
      return true;
    }
  }
  return false;
}

function checkToolchainPackageConsistency(constraintsMd, reviewChecksMd = '') {
  const cleanedConstraints = constraintsMd
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<e\.g\.,[^>\n]+>/gi, '');
  const packagesSection = extractFirstSection(cleanedConstraints, [
    /^exact packages$/i,
    /^packages$/i,
    /^dependencies$/i,
  ]);
  const prose = stripOutOfScopeText(cleanedConstraints)
    .replace(packagesSection, '')
    .replace(
      /\b(?:no|without|avoid|not\s+using|zero|skip(?:ping)?|omit(?:ting|ted)?)\s+(?:typescript|npx\s+tsc|tsc|vite|react(?:-dom)?|build\s+step)\b/gi,
      ''
    );
  const checksClean = reviewChecksMd
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/\b(?:no|without|skip(?:ping)?|omit(?:ting|ted)?)\s+(?:npx\s+)?tsc\b/gi, '');

  const hasNativeTsMode =
    /\b(?:stripTypeScriptTypes|experimental-strip-types|native\s+\.?ts\b|node\s+(?:22|23|24|25|26)\+?\s+native|zero-?build(?:\s+mode|\s+step)?)\b/i.test(
      cleanedConstraints
    );

  const mentionsTsc = /\b(?:npx\s+)?tsc\b/i.test(prose) || /\b(?:npx\s+)?tsc\b/i.test(checksClean);
  const mentionsTs = /\btypescript\b/i.test(prose);
  const mentionsVite = /\bvite\b/i.test(prose);
  const mentionsReact = /\breact\b/i.test(prose) || hasPinnedPackage(packagesSection, 'react');

  const missingPackages = [];
  if ((mentionsTsc || (mentionsTs && !hasNativeTsMode)) && !hasPinnedPackage(packagesSection, 'typescript')) {
    missingPackages.push('typescript');
  }
  if (mentionsVite && !hasNativeTsMode && !hasPinnedPackage(packagesSection, 'vite')) {
    missingPackages.push('vite');
  }
  if (mentionsReact) {
    if (!hasPinnedPackage(packagesSection, 'react')) missingPackages.push('react');
    if (!hasPinnedPackage(packagesSection, 'react-dom')) missingPackages.push('react-dom');
  }

  return missingPackages.length > 0 ? { missingPackages } : null;
}

function checkTypeDefinitionsAndRunners(constraintsMd, reviewChecksMd = '') {
  const cleanedConstraints = constraintsMd
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<e\.g\.,[^>\n]+>/gi, '');
  const packagesSection = extractFirstSection(cleanedConstraints, [
    /^exact packages$/i,
    /^packages$/i,
    /^dependencies$/i,
  ]);
  const activeProse = stripOutOfScopeText(cleanedConstraints);
  const checksClean = reviewChecksMd
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/\b(?:no|without|avoid|omit(?:ting|ted)?)\s+(?:npx\s+)?ts-node\b/gi, '');

  const missingTypePackages = [];
  const pinsTypeScript = hasPinnedPackage(packagesSection, 'typescript');
  const pinsReact = hasPinnedPackage(packagesSection, 'react');
  const pinsReactDom = hasPinnedPackage(packagesSection, 'react-dom');

  if (pinsTypeScript && pinsReact) {
    if (!hasPinnedPackage(packagesSection, '@types/react')) {
      missingTypePackages.push('@types/react');
    }
    if (pinsReactDom && !hasPinnedPackage(packagesSection, '@types/react-dom')) {
      missingTypePackages.push('@types/react-dom');
    }
  }

  const usesNodeBuiltins = /\bnode:(?:http|https|fs|path|crypto|url|stream|os|child_process)\b/i.test(activeProse);
  if (pinsTypeScript && usesNodeBuiltins && !hasPinnedPackage(packagesSection, '@types/node')) {
    missingTypePackages.push('@types/node');
  }

  const unpinnedCheckRunners = [];
  if (/(?:^|[\s`"'(\[])(?:npx\s+)?ts-node(?![a-z0-9_-])/im.test(checksClean) && !hasPinnedPackage(packagesSection, 'ts-node')) {
    unpinnedCheckRunners.push('ts-node');
  }

  return { missingTypePackages, unpinnedCheckRunners };
}

const BENIGN_HTML_TAG_RE = /^<(?:br|hr)\s*\/?>$/i;

function findUnfilledPlaceholders(markdown) {
  // Strip fenced code blocks and inline code spans before scanning for template placeholders.
  const withoutFences = markdown.replace(/```[\s\S]*?```/g, '');
  const withoutComments = withoutFences.replace(/<!--[\s\S]*?-->/g, '');
  const withoutInlineCode = withoutComments.replace(/`[^`\n]+`/g, '');
  const matches = (withoutInlineCode.match(PLACEHOLDER_RE) ?? []).filter((m) => !BENIGN_HTML_TAG_RE.test(m));
  return [...new Set(matches)];
}

function detectCandidateSummaryFiles(dirPath) {
  const entries = fs.readdirSync(dirPath, { withFileTypes: true });
  const readableDocs = entries
    .filter((entry) => entry.isFile())
    .map((entry) => entry.name)
    .filter((name) => {
      const lower = name.toLowerCase();
      if (IGNORED_SUMMARY_NAMES.has(lower)) return false;
      return SUMMARY_EXTENSIONS.has(path.extname(lower));
    });

  if (readableDocs.length === 0) return [];

  const lowerToActual = new Map(readableDocs.map((n) => [n.toLowerCase(), n]));
  const prioritized = [];
  for (const preferred of PRIORITY_SUMMARY_NAMES) {
    if (lowerToActual.has(preferred)) {
      prioritized.push(lowerToActual.get(preferred));
    }
  }
  if (prioritized.length > 0) {
    return prioritized.slice(0, 5);
  }
  return readableDocs.sort().slice(0, 5);
}

function detectSuggestedPlanDir(dirPath, summaryFileNames) {
  const summarySet = new Set(summaryFileNames.map((n) => n.toLowerCase()));
  const entries = fs.readdirSync(dirPath, { withFileTypes: true });
  for (const entry of entries) {
    const lower = entry.name.toLowerCase();
    if (lower === '.git' || lower === '.gitignore' || lower === '.bridge-plan') continue;
    if (summarySet.has(lower)) continue;
    if (EXISTING_PROJECT_MARKERS.has(lower)) return './.bridge-plan';
    if (entry.isDirectory() && !lower.startsWith('.')) return './.bridge-plan';
    if (entry.isFile() && !SUMMARY_EXTENSIONS.has(path.extname(lower))) return './.bridge-plan';
  }
  return './';
}

function scanAmbiguitySignals(fileName, text) {
  const signals = [];
  const lines = text.split(/\r?\n/);
  let inFence = false;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (/^\s*`{3,}/.test(line)) {
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;
    // Skip markdown section headings so structural headers (e.g. "## Open Questions") do not inflate inline ambiguity counts.
    if (/^\s*#{1,6}\s+/.test(line)) continue;
    for (const { id, re } of AMBIGUITY_PATTERNS) {
      if (re.test(line)) {
        signals.push({
          file: fileName,
          line: i + 1,
          signal: id,
          excerpt: line.trim().slice(0, 140),
        });
        break;
      }
    }
  }
  return signals;
}

function validateSummaryInput(resolvedTarget, isFile) {
  const dir = isFile ? path.dirname(resolvedTarget) : resolvedTarget;
  const summaryFiles = isFile ? [path.basename(resolvedTarget)] : detectCandidateSummaryFiles(resolvedTarget);
  const errors = [];
  const warnings = [];
  const clarifications = [];
  const ambiguitySignals = [];
  const filesPresent = [];
  let combinedText = '';
  let totalChars = 0;

  for (const name of summaryFiles) {
    const fullPath = isFile ? resolvedTarget : path.join(dir, name);
    const text = fs.readFileSync(fullPath, 'utf8');
    if (text.includes('\u0000')) {
      errors.push(`File appears to be binary, not a text summary document: ${name}`);
      continue;
    }
    filesPresent.push(name);
    totalChars += text.length;
    combinedText += `\n${text}`;
    if (text.trim().length < 20) {
      errors.push(`Summary file appears empty or too short: ${name}`);
    }
    const lines = text.split(/\r?\n/);
    lines.forEach((line, idx) => {
      const matches = line.match(CLARIFICATION_RE);
      if (matches) {
        for (const match of matches) {
          clarifications.push({ file: name, line: idx + 1, marker: match });
        }
      }
    });
    ambiguitySignals.push(...scanAmbiguitySignals(name, text));
  }

  const estimatedTokens = Math.ceil(totalChars / 4);
  const suggestedPlanDir = detectSuggestedPlanDir(dir, filesPresent);
  const missingEssentials = ALPHA_ESSENTIALS
    .filter((e) => !e.pattern.test(combinedText))
    .map((e) => e.id);

  warnings.push(
    `Summary input detected (${filesPresent.join(', ')}): synthesize a v0.14+ Build Plan into ${suggestedPlanDir} (Phase 0.5) and validate with --strict before building.`
  );
  if (estimatedTokens > 0 && estimatedTokens < 60) {
    warnings.push(
      `Summary is very short (~${estimatedTokens} tokens). Expect several blocking Open Decisions in Phase 0.5/Phase 1.`
    );
  }
  if (estimatedTokens > 8000) {
    warnings.push(
      `Summary is ~${estimatedTokens} tokens (>8,000). Distill strictly to one core alpha feature (~3,000–4,500 tokens) and defer extras to Post-Alpha Ideas (Deferred).`
    );
  }
  if (missingEssentials.length > 0) {
    warnings.push(
      `Summary is missing ${missingEssentials.length}/6 Alpha Essentials: ${missingEssentials.join(', ')}.`
    );
  }
  if (ambiguitySignals.length > 0) {
    warnings.push(
      `Summary contains ${ambiguitySignals.length} ambiguity/open-choice signal(s) to resolve into 05_open_questions.md.`
    );
  }

  return {
    ok: errors.length === 0,
    dir,
    target: resolvedTarget,
    format: 'summary',
    readyToBuild: false,
    needsSynthesis: true,
    suggestedPlanDir,
    summaryFiles: filesPresent,
    filesPresent,
    filesMissing: [],
    estimatedTokens,
    reviewChecksCount: 0,
    openDecisionsCount: 0,
    missingDefaultsCount: 0,
    deferredIdeasCount: 0,
    suggestionsCount: 0,
    portMismatch: null,
    toolchainMismatch: null,
    missingTypePackages: [],
    unpinnedCheckRunners: [],
    missingEssentials,
    ambiguitySignals,
    clarifications,
    errors,
    warnings,
  };
}

export function validatePlan(planPath) {
  const resolvedPath = path.resolve(planPath);
  const errors = [];
  const warnings = [];

  if (!fs.existsSync(resolvedPath)) {
    return {
      ok: false,
      dir: resolvedPath,
      target: resolvedPath,
      format: 'unknown',
      readyToBuild: false,
      needsSynthesis: false,
      suggestedPlanDir: null,
      summaryFiles: [],
      filesPresent: [],
      filesMissing: [],
      estimatedTokens: 0,
      reviewChecksCount: 0,
      openDecisionsCount: 0,
      missingDefaultsCount: 0,
      deferredIdeasCount: 0,
      suggestionsCount: 0,
      portMismatch: null,
      toolchainMismatch: null,
      missingTypePackages: [],
      unpinnedCheckRunners: [],
      missingEssentials: [],
      ambiguitySignals: [],
      clarifications: [],
      errors: [`Path does not exist: ${resolvedPath}`],
      warnings: [],
    };
  }

  const stat = fs.statSync(resolvedPath);
  if (stat.isFile()) {
    return validateSummaryInput(resolvedPath, true);
  }
  if (!stat.isDirectory()) {
    return {
      ok: false,
      dir: resolvedPath,
      target: resolvedPath,
      format: 'unknown',
      readyToBuild: false,
      needsSynthesis: false,
      suggestedPlanDir: null,
      summaryFiles: [],
      filesPresent: [],
      filesMissing: [],
      estimatedTokens: 0,
      reviewChecksCount: 0,
      openDecisionsCount: 0,
      missingDefaultsCount: 0,
      deferredIdeasCount: 0,
      suggestionsCount: 0,
      portMismatch: null,
      toolchainMismatch: null,
      missingTypePackages: [],
      unpinnedCheckRunners: [],
      missingEssentials: [],
      ambiguitySignals: [],
      clarifications: [],
      errors: [`Path is neither a directory nor a readable file: ${resolvedPath}`],
      warnings: [],
    };
  }

  const resolvedDir = resolvedPath;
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
    const candidateSummaries = detectCandidateSummaryFiles(resolvedDir);
    if (candidateSummaries.length > 0) {
      return validateSummaryInput(resolvedDir, false);
    }
    errors.push(
      'Could not detect Build Plan or project summary document: missing 00_start_here.md (v0.14+), 00_index.md (legacy), and any readable markdown/text summary file.'
    );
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

  // Cross-file localhost port sanity check (02_end_point.md, 03_constraints.md, 04_review_checks.md)
  let portMismatch = null;
  if (format === 'v0.14+') {
    const endPointPorts = contents.has('02_end_point.md')
      ? extractLocalPorts(contents.get('02_end_point.md'))
      : [];
    const constraintsPorts = contents.has('03_constraints.md')
      ? extractLocalPorts(contents.get('03_constraints.md'))
      : [];
    const checksPorts = contents.has('04_review_checks.md')
      ? extractLocalPorts(contents.get('04_review_checks.md'))
      : [];

    const hasDisjointPorts = (a, b) => a.length > 0 && b.length > 0 && a.every((p) => !b.includes(p));
    const constraintsVsChecks = hasDisjointPorts(constraintsPorts, checksPorts);
    const endPointVsConstraints = hasDisjointPorts(endPointPorts, constraintsPorts);
    const endPointVsChecks =
      constraintsPorts.length === 0
        ? hasDisjointPorts(endPointPorts, checksPorts)
        : hasDisjointPorts(endPointPorts, checksPorts) && (endPointVsConstraints || constraintsVsChecks);

    if (constraintsVsChecks || endPointVsConstraints || endPointVsChecks) {
      portMismatch = {};
      if (endPointPorts.length > 0 && (endPointVsConstraints || endPointVsChecks)) {
        portMismatch.endPoint = endPointPorts;
      }
      if (constraintsPorts.length > 0 && (constraintsVsChecks || endPointVsConstraints)) {
        portMismatch.constraints = constraintsPorts;
      }
      if (checksPorts.length > 0 && (constraintsVsChecks || endPointVsChecks)) {
        portMismatch.reviewChecks = checksPorts;
      }

      const parts = [];
      if (portMismatch.endPoint) parts.push(`02_end_point.md references localhost:${portMismatch.endPoint.join('/')}`);
      if (portMismatch.constraints) parts.push(`03_constraints.md specifies localhost:${portMismatch.constraints.join('/')}`);
      if (portMismatch.reviewChecks) parts.push(`04_review_checks.md tests localhost:${portMismatch.reviewChecks.join('/')}`);
      warnings.push(`Port mismatch: ${parts.join(' while ')}.`);
    }
  }

  // Toolchain/package consistency check (TypeScript/Vite/React prose vs ## Packages pinning)
  let toolchainMismatch = null;
  let missingTypePackages = [];
  let unpinnedCheckRunners = [];
  if (format === 'v0.14+' && contents.has('03_constraints.md')) {
    const constraintsText = contents.get('03_constraints.md');
    const checksText = contents.get('04_review_checks.md') ?? '';
    toolchainMismatch = checkToolchainPackageConsistency(constraintsText, checksText);
    if (toolchainMismatch) {
      warnings.push(
        `Toolchain/package mismatch: 03_constraints.md references TypeScript/Vite/React toolchain without pinning ${toolchainMismatch.missingPackages.join(', ')} in ## Packages (either pin the required packages or explicitly document Node native .ts / zero-build mode when tsc/vite are omitted).`
      );
    }

    const typeAndRunnerAudit = checkTypeDefinitionsAndRunners(constraintsText, checksText);
    missingTypePackages = typeAndRunnerAudit.missingTypePackages;
    unpinnedCheckRunners = typeAndRunnerAudit.unpinnedCheckRunners;
    if (missingTypePackages.length > 0) {
      warnings.push(
        `Missing TypeScript type packages: 03_constraints.md omits ${missingTypePackages.join(', ')} from ## Packages (either pin them or create minimal local ambient .d.ts files such as src/env.d.ts without adding unlisted packages).`
      );
    }
    if (unpinnedCheckRunners.length > 0) {
      warnings.push(
        `Unpinned check runner: 04_review_checks.md invokes ${unpinnedCheckRunners.join(', ')} without pinning it in 03_constraints.md ## Packages (either pin it or adapt checks to Node 26 native .ts execution).`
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
    target: resolvedDir,
    format,
    readyToBuild: errors.length === 0,
    needsSynthesis: false,
    suggestedPlanDir: null,
    summaryFiles: [],
    filesPresent,
    filesMissing,
    estimatedTokens,
    reviewChecksCount,
    openDecisionsCount,
    missingDefaultsCount,
    deferredIdeasCount,
    suggestionsCount: deferredIdeasCount,
    portMismatch,
    toolchainMismatch,
    missingTypePackages,
    unpinnedCheckRunners,
    missingEssentials: [],
    ambiguitySignals: [],
    clarifications,
    errors,
    warnings,
  };
}

export function printHumanReport(result) {
  const status = result.ok ? 'PASS' : 'FAIL';
  console.log(`BridgeBuild Plan Validation: ${status}`);
  console.log(`Target:           ${result.target ?? result.dir}`);
  console.log(`Format:           ${result.format}`);
  if (result.format === 'summary') {
    console.log(`Summary files:    ${result.summaryFiles.join(', ')}`);
    console.log(`Suggested output: ${result.suggestedPlanDir} (Phase 0.5 Synthesis)`);
    console.log(`Estimated size:   ~${result.estimatedTokens} tokens`);
    const covered = ALPHA_ESSENTIALS.length - result.missingEssentials.length;
    console.log(`Alpha essentials: ${covered}/${ALPHA_ESSENTIALS.length}`);
    console.log(`Ambiguity flags:  ${result.ambiguitySignals.length}`);
  } else {
    console.log(`Files present:    ${result.filesPresent.length}/${result.filesPresent.length + result.filesMissing.length}`);
    console.log(`Estimated size:   ~${result.estimatedTokens} tokens`);
    console.log(`Review checks:    ${result.reviewChecksCount}`);
    if (result.format === 'v0.14+') {
      const missingNote = result.missingDefaultsCount > 0 ? `, ${result.missingDefaultsCount} missing Default` : '';
      console.log(`Open decisions:   ${result.openDecisionsCount} (Phase 1 Ask${missingNote})`);
      console.log(`Deferred ideas:   ${result.deferredIdeasCount} (Post-Alpha, non-blocking)`);
    }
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
  if (result.format === 'summary' && result.ambiguitySignals.length > 0) {
    console.log('\nAmbiguity signals:');
    for (const s of result.ambiguitySignals.slice(0, 10)) {
      console.log(`  - ${s.file}:${s.line} [${s.signal}] ${s.excerpt}`);
    }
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
  const strictPassed = result.ok && result.warnings.length === 0 && !result.needsSynthesis;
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
