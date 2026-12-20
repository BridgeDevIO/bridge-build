import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { validatePlan, V014_FILES, LEGACY_FILES } from '../scripts/validate-plan.mjs';
import { evaluateCorpus, formatMetricsDiff, renderHtmlReport } from '../scripts/eval-corpus.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const VALIDATOR_PATH = path.join(ROOT, 'scripts', 'validate-plan.mjs');
const SKILL_VALIDATOR_PATH = path.join(ROOT, 'skills', 'bridge-build', 'scripts', 'validate-plan.mjs');

function createV014Fixture(overrides = {}) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'bridge-v014-'));
  for (const file of V014_FILES) {
    let body = `# ${file}\n\nSample specification content for v0.14+ format testing.\n`;
    if (file === 'AGENTS.md') body = '# Project\n\nRead `00_start_here.md` first.\n';
    if (file === '03_constraints.md') body = '# Constraints\n\nServes on http://localhost:8000.\n';
    if (file === '04_review_checks.md') body = '# Review Checks\n\n1. **Smoke test** — Open http://localhost:8000 and exit 0.\n';
    if (file === '05_open_questions.md') {
      body = '# Open Questions\n\n## Open Decisions\n\n1. **Port?**\n   - **Default:** 8000\n\n## Post-Alpha Ideas (Deferred)\n\n1. **Dark mode**\n';
    }
    if (Object.prototype.hasOwnProperty.call(overrides, file)) {
      body = overrides[file];
    }
    fs.writeFileSync(path.join(tmp, file), body, 'utf8');
  }
  return tmp;
}

test('worked example reading-list-alpha passes cleanly with zero errors, zero warnings, and <3500 tokens', () => {
  const res = validatePlan(path.join(ROOT, 'examples', 'reading-list-alpha'));
  assert.equal(res.ok, true);
  assert.equal(res.format, 'v0.14+');
  assert.equal(res.filesMissing.length, 0);
  assert.equal(res.reviewChecksCount, 5);
  assert.equal(res.openDecisionsCount, 1);
  assert.equal(res.deferredIdeasCount, 2);
  assert.equal(res.suggestionsCount, 2);
  assert.equal(res.errors.length, 0);
  assert.equal(res.warnings.length, 0);
  assert.ok(res.estimatedTokens > 500 && res.estimatedTokens < 3500, `Expected <3500 tokens, got ${res.estimatedTokens}`);
});

test('blank templates pass structural check but warn on unfilled placeholders', () => {
  const res = validatePlan(path.join(ROOT, 'templates'));
  assert.equal(res.ok, true);
  assert.equal(res.format, 'v0.14+');
  assert.equal(res.filesMissing.length, 0);
  assert.ok(res.warnings.length > 0, 'Expected placeholder warnings on blank templates');
});

test('legacy pre-v0.14 plan format is detected and validated', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'bridge-legacy-'));
  try {
    for (const file of LEGACY_FILES) {
      let body = `# ${file}\n\nSample specification content for legacy format testing.\n`;
      if (file === 'AGENTS.md') body = '# Project\n\nRead `00_index.md` first.\n';
      if (file === '06_acceptance.md') body = '# Acceptance\n\n- GET /health returns 200 OK.\n';
      fs.writeFileSync(path.join(tmp, file), body, 'utf8');
    }
    const res = validatePlan(tmp);
    assert.equal(res.ok, true);
    assert.equal(res.format, 'legacy');
    assert.equal(res.reviewChecksCount, 1);
    assert.equal(res.warnings.length, 0);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('missing files and clarification markers are reported accurately', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'bridge-broken-'));
  try {
    fs.writeFileSync(
      path.join(tmp, '00_start_here.md'),
      '# Start Here\n\nFollow phase 1 then phase 2. [NEEDS CLARIFICATION: Confirm port]\n',
      'utf8'
    );
    const res = validatePlan(tmp);
    assert.equal(res.ok, false);
    assert.equal(res.format, 'v0.14+');
    assert.ok(res.filesMissing.includes('04_review_checks.md'));
    assert.equal(res.clarifications.length, 1);
    assert.equal(res.clarifications[0].file, '00_start_here.md');
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('templates and example have zero standalone ## Suggestions headings', () => {
  const dirs = [path.join(ROOT, 'templates'), path.join(ROOT, 'examples', 'reading-list-alpha')];
  for (const dir of dirs) {
    for (const file of V014_FILES) {
      const content = fs.readFileSync(path.join(dir, file), 'utf8');
      assert.equal(
        /^##\s+Suggestions\s*$/im.test(content),
        false,
        `Found standalone ## Suggestions heading in ${path.join(dir, file)}`
      );
    }
    const oq = fs.readFileSync(path.join(dir, '05_open_questions.md'), 'utf8');
    assert.ok(/^##\s+Post-Alpha Ideas \(Deferred\)\s*$/m.test(oq));
  }
});

test('validator supports both ## Post-Alpha Ideas (Deferred) and backward-compatible ## Suggestions', () => {
  const makeFixture = (openQuestionsContent) => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'bridge-deferred-'));
    for (const file of V014_FILES) {
      let body = `# ${file}\n\nSample specification content for v0.14+ format testing.\n`;
      if (file === 'AGENTS.md') body = '# Project\n\nRead `00_start_here.md` first.\n';
      if (file === '04_review_checks.md') body = '# Review Checks\n\n1. **Smoke test** — Run `node --test` and exit 0.\n';
      if (file === '05_open_questions.md') body = openQuestionsContent;
      fs.writeFileSync(path.join(tmp, file), body, 'utf8');
    }
    return tmp;
  };

  const modernDir = makeFixture(
    '# Open Questions\n\n## Open Decisions\n\n1. **Port?**\n   - **Default:** 3100\n\n## Post-Alpha Ideas (Deferred)\n\n1. **Export CSV**\n2. **Dark mode**\n'
  );
  const legacyHeadingDir = makeFixture(
    '# Open Questions\n\n## Open Decisions\n\n1. **Port?**\n   - **Default:** 3100\n\n## Suggestions\n\n1. **Export CSV**\n2. **Dark mode**\n'
  );
  const bothHeadingsDir = makeFixture(
    '# Open Questions\n\n## Open Decisions\n\n1. **Port?**\n   - **Default:** 3100\n\n## Post-Alpha Ideas (Deferred)\n\n1. **Export CSV**\n\n## Suggestions\n\n1. **A**\n2. **B**\n3. **C**\n'
  );

  try {
    for (const dir of [modernDir, legacyHeadingDir]) {
      const res = validatePlan(dir);
      assert.equal(res.ok, true);
      assert.equal(res.deferredIdeasCount, 2);
      assert.equal(res.suggestionsCount, 2);

      const cliOut = execFileSync(process.execPath, [VALIDATOR_PATH, dir, '--json'], { encoding: 'utf8' });
      const parsed = JSON.parse(cliOut);
      assert.equal(parsed.ok, true);
      assert.equal(parsed.deferredIdeasCount, 2);
      assert.equal(parsed.suggestionsCount, 2);
    }

    const pref = validatePlan(bothHeadingsDir);
    assert.equal(pref.ok, true);
    assert.equal(pref.deferredIdeasCount, 1);
  } finally {
    fs.rmSync(modernDir, { recursive: true, force: true });
    fs.rmSync(legacyHeadingDir, { recursive: true, force: true });
    fs.rmSync(bothHeadingsDir, { recursive: true, force: true });
  }
});

test('worked example 02_end_point.md Interface / API Contract covers all endpoints and status codes in 04_review_checks.md', () => {
  const endpointDoc = fs.readFileSync(path.join(ROOT, 'examples', 'reading-list-alpha', '02_end_point.md'), 'utf8');
  assert.ok(/^##\s+Interface \/ API Contract\s*$/m.test(endpointDoc));
  for (const required of ['GET', 'POST', 'PATCH', '/api/books', '/api/books/:id', '`200`', '`201`', '`400`']) {
    assert.ok(endpointDoc.includes(required), `Missing ${required} in 02_end_point.md`);
  }
});

test('validator supports Bridge v0.18+ heading-style ### Check N and ### Question N without double-counting sublists', () => {
  const dir = createV014Fixture({
    '04_review_checks.md': [
      '# Review checks',
      '',
      '### Check 1 (`chk_seed`)',
      '',
      'Steps:',
      '1. Delete local file.',
      '2. Open http://localhost:8000.',
      '',
      '### Check 2 (`chk_add`)',
      '',
      'Steps:',
      'Open http://localhost:8000 and submit form.',
    ].join('\n'),
    '05_open_questions.md': [
      '# Open questions',
      '',
      '## Open decisions',
      '',
      '### Question 1 (`q_dates`)',
      '',
      'Allow future dates?',
      '- Default, if the user leaves it unanswered: Disallow future dates.',
      '- What changes with the answer: validation rule',
      '',
      '### Question 2 (`gap1`)',
      '',
      'Tie-breaker order?',
      '- Default, if the user leaves it unanswered: Sort alphabetically.',
    ].join('\n'),
  });

  try {
    const res = validatePlan(dir);
    assert.equal(res.ok, true);
    assert.equal(res.reviewChecksCount, 2);
    assert.equal(res.openDecisionsCount, 2);
    assert.equal(res.missingDefaultsCount, 0);
    assert.equal(res.portMismatch, null);
    assert.equal(res.errors.length, 0);
    assert.equal(res.warnings.length, 0);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('validator supports Bridge v0.18+ heading-style ### Idea N and ### Suggestion N under deferred sections', () => {
  const ideaDir = createV014Fixture({
    '05_open_questions.md': [
      '# Open questions',
      '',
      '## Open decisions',
      '',
      '### Question 1 (`q_port`)',
      'Default: 8000',
      '',
      '## Post-Alpha Ideas (Deferred)',
      '',
      '### Idea 1 (`idea_csv`)',
      '1. Add CSV export button.',
      '2. Download books.csv.',
      '',
      '### Idea 2 (`idea_tags`)',
      'Add genre tags.',
    ].join('\n'),
  });

  const suggestionDir = createV014Fixture({
    '05_open_questions.md': [
      '# Open questions',
      '',
      '## Open decisions',
      '',
      '1. **Port?**',
      '   - **Default:** 8000',
      '',
      '## Suggestions',
      '',
      '### Suggestion 1 (`sug_dark`)',
      'Add dark mode toggle.',
      '',
      '### Suggestion 2 (`sug_print`)',
      'Add printable view.',
      '',
      '### Suggestion 3 (`sug_notes`)',
      'Add markdown notes.',
    ].join('\n'),
  });

  try {
    const ideaRes = validatePlan(ideaDir);
    assert.equal(ideaRes.ok, true);
    assert.equal(ideaRes.openDecisionsCount, 1);
    assert.equal(ideaRes.missingDefaultsCount, 0);
    assert.equal(ideaRes.deferredIdeasCount, 2);
    assert.equal(ideaRes.suggestionsCount, 2);
    assert.equal(ideaRes.warnings.length, 0);

    const sugRes = validatePlan(suggestionDir);
    assert.equal(sugRes.ok, true);
    assert.equal(sugRes.openDecisionsCount, 1);
    assert.equal(sugRes.missingDefaultsCount, 0);
    assert.equal(sugRes.deferredIdeasCount, 3);
    assert.equal(sugRes.suggestionsCount, 3);
    assert.equal(sugRes.warnings.length, 0);
  } finally {
    fs.rmSync(ideaDir, { recursive: true, force: true });
    fs.rmSync(suggestionDir, { recursive: true, force: true });
  }
});

test('validator warns when open decisions omit a declared Default', () => {
  const dir = createV014Fixture({
    '05_open_questions.md': [
      '# Open questions',
      '',
      '## Open decisions',
      '',
      '### Question 1 (`q_with_default`)',
      '- Default, if the user leaves it unanswered: Use SQLite.',
      '',
      '### Question 2 (`q_missing_default`)',
      'Should we support dark mode or light mode?',
    ].join('\n'),
  });

  try {
    const res = validatePlan(dir);
    assert.equal(res.ok, true);
    assert.equal(res.openDecisionsCount, 2);
    assert.equal(res.missingDefaultsCount, 1);
    assert.ok(res.warnings.some((w) => /missing a declared Default/i.test(w)));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('validator warns on localhost port mismatch between 03_constraints.md and 04_review_checks.md', () => {
  const mismatchDir = createV014Fixture({
    '03_constraints.md': '# Constraints\n\nServes on http://localhost:8000.\n',
    '04_review_checks.md': '# Review checks\n\n### Check 1 (`chk_ui`)\n\nOpen http://localhost:8080/.\n',
  });
  const matchedDir = createV014Fixture({
    '03_constraints.md': '# Constraints\n\nServes on http://127.0.0.1:5000.\n',
    '04_review_checks.md': '# Review checks\n\n### Check 1 (`chk_ui`)\n\nOpen http://localhost:5000/.\n',
  });

  try {
    const mis = validatePlan(mismatchDir);
    assert.equal(mis.ok, true);
    assert.deepEqual(mis.portMismatch, { constraints: ['8000'], reviewChecks: ['8080'] });
    assert.ok(mis.warnings.some((w) => /Port mismatch:.*8000.*8080/i.test(w)));

    const misJson = JSON.parse(execFileSync(process.execPath, [SKILL_VALIDATOR_PATH, mismatchDir, '--json'], { encoding: 'utf8' }));
    assert.equal(misJson.ok, true);
    assert.equal(misJson.strictPassed, false);

    const ok = validatePlan(matchedDir);
    assert.equal(ok.ok, true);
    assert.equal(ok.portMismatch, null);
    assert.equal(ok.warnings.length, 0);
  } finally {
    fs.rmSync(mismatchDir, { recursive: true, force: true });
    fs.rmSync(matchedDir, { recursive: true, force: true });
  }
});

test('standalone skills/bridge-build copy runs validator identically to repo root wrapper with zero parent dependencies', () => {
  const standaloneDir = fs.mkdtempSync(path.join(os.tmpdir(), 'bridge-standalone-skill-'));
  try {
    fs.cpSync(path.join(ROOT, 'skills', 'bridge-build'), standaloneDir, { recursive: true });
    const standaloneScript = path.join(standaloneDir, 'scripts', 'validate-plan.mjs');
    assert.equal(fs.existsSync(standaloneScript), true);

    const exampleDir = path.join(ROOT, 'examples', 'reading-list-alpha');
    const rootOut = execFileSync(process.execPath, [VALIDATOR_PATH, exampleDir, '--json'], { encoding: 'utf8' });
    const skillOut = execFileSync(process.execPath, [SKILL_VALIDATOR_PATH, exampleDir, '--json'], { encoding: 'utf8' });
    const standaloneOut = execFileSync(process.execPath, [standaloneScript, exampleDir, '--json'], { encoding: 'utf8' });

    assert.equal(skillOut, rootOut);
    assert.equal(standaloneOut, rootOut);
    const parsed = JSON.parse(standaloneOut);
    assert.equal(parsed.strictPassed, true);
  } finally {
    fs.rmSync(standaloneDir, { recursive: true, force: true });
  }
});

test('all plugin manifests declare the exact same SemVer version', () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  const agy = JSON.parse(fs.readFileSync(path.join(ROOT, 'plugin.json'), 'utf8'));
  const claude = JSON.parse(fs.readFileSync(path.join(ROOT, '.claude-plugin', 'plugin.json'), 'utf8'));

  assert.equal(agy.version, pkg.version, 'plugin.json version drifted from package.json');
  assert.equal(claude.version, pkg.version, '.claude-plugin/plugin.json version drifted from package.json');

  const marketplacePath = path.join(ROOT, '.claude-plugin', 'marketplace.json');
  if (fs.existsSync(marketplacePath)) {
    const mp = JSON.parse(fs.readFileSync(marketplacePath, 'utf8'));
    for (const entry of mp.plugins ?? []) {
      if (entry.version) {
        assert.equal(entry.version, pkg.version, '.claude-plugin/marketplace.json plugin version drifted from package.json');
      }
    }
  }

  const codexPath = path.join(ROOT, '.codex-plugin', 'plugin.json');
  if (fs.existsSync(codexPath)) {
    const codex = JSON.parse(fs.readFileSync(codexPath, 'utf8'));
    assert.equal(codex.version, pkg.version, '.codex-plugin/plugin.json version drifted from package.json');
  }

  const claudeBundleDir = path.join(ROOT, 'plugins', 'claude-bridge-build');
  const claudeBundleManifest = path.join(claudeBundleDir, '.claude-plugin', 'plugin.json');
  if (fs.existsSync(claudeBundleManifest)) {
    const bundle = JSON.parse(fs.readFileSync(claudeBundleManifest, 'utf8'));
    assert.equal(bundle.version, pkg.version, 'plugins/claude-bridge-build/.claude-plugin/plugin.json version drifted');
    assert.equal(
      fs.readFileSync(path.join(claudeBundleDir, 'skills', 'bridge-build', 'SKILL.md'), 'utf8'),
      fs.readFileSync(path.join(ROOT, 'skills', 'bridge-build', 'SKILL.md'), 'utf8'),
      'plugins/claude-bridge-build SKILL.md drifted from canonical skills/bridge-build/SKILL.md'
    );
    assert.equal(
      fs.existsSync(path.join(claudeBundleDir, 'skills', 'bridge-build', 'scripts')),
      false,
      'plugins/claude-bridge-build must stay markdown/JSON/image-only for Anthropic Directory compliance'
    );
  }
});

test('Tier 2 regression corpus (captured M1-A plans + targeted mocks + summary docs) matches manifest expectations', () => {
  const report = evaluateCorpus();
  assert.equal(report.total, 9);
  assert.equal(
    report.ok,
    true,
    `Tier 2 corpus mismatches:\n${report.results.filter((r) => !r.passed).map((r) => `${r.slug}: ${r.mismatches.join('; ')}`).join('\n')}`
  );

  const diffMd = formatMetricsDiff();
  assert.ok(diffMd.includes('BridgeBuild 8-Metric Scorecard Diff'));
  assert.ok(diffMd.includes('Structural Validator Pass Rate'));

  const html = renderHtmlReport();
  assert.ok(html.startsWith('<!doctype html>'));
  assert.ok(html.includes('Scorecard Trend Chart'));
  assert.ok(html.includes('Plan Token Budget Chart'));
  assert.ok(html.includes('Quality Breakdown Chart'));
  assert.ok(html.includes('id="copy-findings-btn"'));
  assert.ok(html.includes('id="findings-clipboard-data"'));
});

test('validator detects single-file project summary documents and audits Alpha Essentials & ambiguity', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'bridge-summary-file-'));
  try {
    const briefPath = path.join(tmp, 'PROJECT_SUMMARY.md');
    fs.writeFileSync(
      briefPath,
      [
        '# Habit Ping',
        '',
        'A lightweight app for busy students to track daily study streaks.',
        'Pick a lightweight web framework (TBD) and maybe later add SMS reminders.',
        '[NEEDS CLARIFICATION: Confirm timezone rollover behavior]',
      ].join('\n'),
      'utf8'
    );

    const res = validatePlan(briefPath);
    assert.equal(res.ok, true);
    assert.equal(res.format, 'summary');
    assert.equal(res.needsSynthesis, true);
    assert.equal(res.readyToBuild, false);
    assert.equal(res.suggestedPlanDir, './');
    assert.deepEqual(res.summaryFiles, ['PROJECT_SUMMARY.md']);
    assert.ok(res.missingEssentials.includes('verifiable_checks'));
    assert.ok(res.missingEssentials.includes('standins_and_seed_data'));
    assert.ok(res.ambiguitySignals.length >= 1);
    assert.equal(res.clarifications.length, 1);

    // CLI normal mode exits 0 (guidance into Phase 0.5), while --strict reports strictPassed: false
    const jsonOut = execFileSync(process.execPath, [VALIDATOR_PATH, briefPath, '--json'], { encoding: 'utf8' });
    const parsed = JSON.parse(jsonOut);
    assert.equal(parsed.ok, true);
    assert.equal(parsed.format, 'summary');
    assert.equal(parsed.strictPassed, false);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('validator detects non-plan directories as summary mode and recommends ./.bridge-plan for existing repos', () => {
  const greenfield = fs.mkdtempSync(path.join(os.tmpdir(), 'bridge-summary-gf-'));
  const existingRepo = fs.mkdtempSync(path.join(os.tmpdir(), 'bridge-summary-repo-'));
  const emptyDir = fs.mkdtempSync(path.join(os.tmpdir(), 'bridge-summary-empty-'));

  const richSpec = [
    '# Local Invoice Tracker Spec',
    '',
    '## Overview & Target User',
    'Built for solo freelancers tracking unpaid invoices locally.',
    '',
    '## Tech Stack & Constraints',
    'Python 3.12 + Flask on http://localhost:8000, local-only JSON file storage.',
    '',
    '## Rules & Worked Example',
    'Late invoices (>30 days) must show Overdue. Expected status transitions: Draft -> Sent -> Paid.',
    '',
    '## Seed Data & Stand-ins',
    'Use sample data fixtures with a local stub email sender.',
    '',
    '## Acceptance Checks',
    'Check 1: curl http://localhost:8000/api/invoices returns status 200.',
    '',
    '## Out of Scope',
    'No user accounts, no cloud sync, no Stripe billing in MVP.',
  ].join('\n');

  try {
    fs.writeFileSync(path.join(greenfield, 'PRD.md'), richSpec, 'utf8');
    const gfRes = validatePlan(greenfield);
    assert.equal(gfRes.ok, true);
    assert.equal(gfRes.format, 'summary');
    assert.equal(gfRes.suggestedPlanDir, './');
    assert.deepEqual(gfRes.missingEssentials, []);
    assert.equal(gfRes.ambiguitySignals.length, 0);

    fs.writeFileSync(path.join(existingRepo, 'PRD.md'), richSpec, 'utf8');
    fs.writeFileSync(path.join(existingRepo, 'package.json'), '{"name":"existing-app"}\n', 'utf8');
    const repoRes = validatePlan(existingRepo);
    assert.equal(repoRes.ok, true);
    assert.equal(repoRes.format, 'summary');
    assert.equal(repoRes.suggestedPlanDir, './.bridge-plan');

    const emptyRes = validatePlan(emptyDir);
    assert.equal(emptyRes.ok, false);
    assert.equal(emptyRes.format, 'unknown');
  } finally {
    fs.rmSync(greenfield, { recursive: true, force: true });
    fs.rmSync(existingRepo, { recursive: true, force: true });
    fs.rmSync(emptyDir, { recursive: true, force: true });
  }
});

test('validator catches localhost port mismatch across 02_end_point.md, 03_constraints.md, and 04_review_checks.md', () => {
  const endPointMismatchDir = createV014Fixture({
    '02_end_point.md': '# End point\n\n## Interface / API Contract\n\nServed at http://localhost:5173/api/cards.\n',
    '03_constraints.md': '# Constraints\n\nServes on http://localhost:8000.\n',
    '04_review_checks.md': '# Review checks\n\n1. Open http://localhost:8000 and verify cards load.\n',
  });
  const endPointVsChecksDir = createV014Fixture({
    '02_end_point.md': '# End point\n\nServed at http://localhost:5173.\n',
    '03_constraints.md': '# Constraints\n\nLocal web app.\n',
    '04_review_checks.md': '# Review checks\n\n1. Open http://localhost:8000.\n',
  });
  const dualPortAllowedDir = createV014Fixture({
    '02_end_point.md': '# End point\n\nBrowser UI served at http://localhost:5173.\n',
    '03_constraints.md': '# Constraints\n\nAPI on http://localhost:8000 and dev UI on http://localhost:5173.\n',
    '04_review_checks.md': '# Review checks\n\n1. Curl http://localhost:8000/health.\n',
  });

  try {
    const res = validatePlan(endPointMismatchDir);
    assert.equal(res.ok, true);
    assert.deepEqual(res.portMismatch, {
      endPoint: ['5173'],
      constraints: ['8000'],
      reviewChecks: ['8000'],
    });
    assert.ok(res.warnings.some((w) => /Port mismatch:.*02_end_point\.md.*5173.*03_constraints\.md.*8000/i.test(w)));

    const cliJson = JSON.parse(
      execFileSync(process.execPath, [SKILL_VALIDATOR_PATH, endPointMismatchDir, '--json'], { encoding: 'utf8' })
    );
    assert.equal(cliJson.strictPassed, false);
    assert.throws(
      () => execFileSync(process.execPath, [SKILL_VALIDATOR_PATH, endPointMismatchDir, '--strict'], { encoding: 'utf8' }),
      (err) => err.status === 1
    );

    const epChecks = validatePlan(endPointVsChecksDir);
    assert.deepEqual(epChecks.portMismatch, { endPoint: ['5173'], reviewChecks: ['8000'] });
    assert.ok(epChecks.warnings.some((w) => /Port mismatch:.*02_end_point\.md.*5173.*04_review_checks\.md.*8000/i.test(w)));

    const dual = validatePlan(dualPortAllowedDir);
    assert.equal(dual.portMismatch, null);
    assert.equal(dual.warnings.length, 0);
  } finally {
    fs.rmSync(endPointMismatchDir, { recursive: true, force: true });
    fs.rmSync(endPointVsChecksDir, { recursive: true, force: true });
    fs.rmSync(dualPortAllowedDir, { recursive: true, force: true });
  }
});

test('validator catches TypeScript/Vite/React prose vs ## Packages omissions and allows pinned or native .ts mode', () => {
  const unpinnedTsViteDir = createV014Fixture({
    '03_constraints.md': [
      '# Constraints',
      '',
      'Write the alpha in TypeScript on Node.js 20+ (with Vite for browser UIs) serving on http://localhost:8000.',
      'Verify types with `npx tsc --noEmit`. Do not add unlisted packages.',
      '',
      '## Packages',
      '',
      '- `zod@3.24.2` — schema validation',
    ].join('\n'),
  });

  const missingReactPeerDir = createV014Fixture({
    '03_constraints.md': [
      '# Constraints',
      '',
      'Build the UI with React and Vite in TypeScript on http://localhost:8000.',
      '',
      '## Packages',
      '',
      '- `typescript@5.8.2`',
      '- `vite@6.2.0`',
      '- `react@19.0.0`',
    ].join('\n'),
  });

  const properlyPinnedDir = createV014Fixture({
    '03_constraints.md': [
      '# Constraints',
      '',
      'Build the UI with React and Vite in TypeScript on http://localhost:8000; verify with `npx tsc --noEmit`.',
      '',
      '## Packages',
      '',
      '- `typescript@5.8.2`',
      '- `vite@6.2.0`',
      '- `react@19.0.0`',
      '- `react-dom@19.0.0`',
      '- `@types/react@19.0.0`',
      '- `@types/react-dom@19.0.0`',
    ].join('\n'),
  });

  const nativeTsZeroBuildDir = createV014Fixture({
    '03_constraints.md': [
      '# Constraints',
      '',
      'Write the alpha in TypeScript on Node.js 26+ using native .ts (`stripTypeScriptTypes` / zero-build mode) on http://localhost:8000; omit tsc and Vite.',
      '',
      '## Packages',
      '',
      '- None — Node.js built-ins only.',
    ].join('\n'),
  });

  const outOfScopeMentionDir = createV014Fixture({
    '03_constraints.md': [
      '# Constraints',
      '',
      'Plain JavaScript on Node.js 20+ (no React, without Vite) serving on http://localhost:8000.',
      '',
      '## Packages',
      '',
      '- None',
      '',
      '## Out of scope',
      '',
      '- Migrating to TypeScript, React, or Vite.',
    ].join('\n'),
  });

  try {
    const unpinned = validatePlan(unpinnedTsViteDir);
    assert.equal(unpinned.ok, true);
    assert.deepEqual(unpinned.toolchainMismatch, { missingPackages: ['typescript', 'vite'] });
    assert.ok(unpinned.warnings.some((w) => /Toolchain\/package mismatch:.*typescript, vite/i.test(w)));
    assert.throws(
      () => execFileSync(process.execPath, [SKILL_VALIDATOR_PATH, unpinnedTsViteDir, '--strict'], { encoding: 'utf8' }),
      (err) => err.status === 1
    );

    const missingPeer = validatePlan(missingReactPeerDir);
    assert.deepEqual(missingPeer.toolchainMismatch, { missingPackages: ['react-dom'] });
    assert.ok(missingPeer.warnings.some((w) => /Toolchain\/package mismatch:.*react-dom/i.test(w)));

    const pinned = validatePlan(properlyPinnedDir);
    assert.equal(pinned.toolchainMismatch, null);
    assert.equal(pinned.warnings.length, 0);

    const nativeTs = validatePlan(nativeTsZeroBuildDir);
    assert.equal(nativeTs.toolchainMismatch, null);
    assert.equal(nativeTs.warnings.length, 0);

    const outOfScope = validatePlan(outOfScopeMentionDir);
    assert.equal(outOfScope.toolchainMismatch, null);
    assert.equal(outOfScope.warnings.length, 0);
  } finally {
    fs.rmSync(unpinnedTsViteDir, { recursive: true, force: true });
    fs.rmSync(missingReactPeerDir, { recursive: true, force: true });
    fs.rmSync(properlyPinnedDir, { recursive: true, force: true });
    fs.rmSync(nativeTsZeroBuildDir, { recursive: true, force: true });
    fs.rmSync(outOfScopeMentionDir, { recursive: true, force: true });
  }
});

test('validator warns on missing @types/* in strict TS plans and unpinned ts-node in 04_review_checks.md', () => {
  const missingReactTypesDir = createV014Fixture({
    '03_constraints.md': [
      '# Constraints',
      '',
      'Write the alpha in TypeScript on Node.js 20+ (with Vite and React) serving on http://localhost:8000 using node:http.',
      '',
      '## Packages',
      '',
      '- `typescript@7.1.2`',
      '- `vite@8.4.4`',
      '- `react@19.3.1`',
      '- `react-dom@19.3.1`',
    ].join('\n'),
  });

  const missingNodeTypesOnlyDir = createV014Fixture({
    '03_constraints.md': [
      '# Constraints',
      '',
      'Write the alpha in TypeScript on Node.js 20+ (with Vite) serving on http://localhost:8000 using node:http.',
      '',
      '## Packages',
      '',
      '- `typescript@7.1.2`',
      '- `vite@8.4.4`',
    ].join('\n'),
  });

  const unpinnedTsNodeDir = createV014Fixture({
    '03_constraints.md': [
      '# Constraints',
      '',
      'Write the alpha in TypeScript on Node.js 20+.',
      '',
      '## Packages',
      '',
      '- `typescript@7.1.2`',
      '- `@types/node@26.6.12`',
    ].join('\n'),
    '04_review_checks.md': [
      '# Review checks',
      '',
      '### Check 1 (`chk_defaults`)',
      '',
      'Steps:',
      '',
      'npx ts-node -e "console.log(1)"',
    ].join('\n'),
  });

  const pinnedTsNodeDir = createV014Fixture({
    '03_constraints.md': [
      '# Constraints',
      '',
      'Write the alpha in TypeScript on Node.js 20+.',
      '',
      '## Packages',
      '',
      '- `typescript@7.1.2`',
      '- `@types/node@26.6.12`',
      '- `ts-node@10.9.2`',
    ].join('\n'),
    '04_review_checks.md': [
      '# Review checks',
      '',
      '### Check 1 (`chk_defaults`)',
      '',
      'Steps:',
      '',
      'npx ts-node -e "console.log(1)"',
    ].join('\n'),
  });

  try {
    const reactTypes = validatePlan(missingReactTypesDir);
    assert.equal(reactTypes.ok, true);
    assert.deepEqual(reactTypes.missingTypePackages, ['@types/react', '@types/react-dom', '@types/node']);
    assert.ok(reactTypes.warnings.some((w) => /Missing TypeScript type packages:.*@types\/react, @types\/react-dom, @types\/node/i.test(w)));

    const nodeTypes = validatePlan(missingNodeTypesOnlyDir);
    assert.equal(nodeTypes.ok, true);
    assert.deepEqual(nodeTypes.missingTypePackages, ['@types/node']);
    assert.ok(nodeTypes.warnings.some((w) => /Missing TypeScript type packages:.*@types\/node/i.test(w)));

    const unpinnedRunner = validatePlan(unpinnedTsNodeDir);
    assert.equal(unpinnedRunner.ok, true);
    assert.deepEqual(unpinnedRunner.missingTypePackages, []);
    assert.deepEqual(unpinnedRunner.unpinnedCheckRunners, ['ts-node']);
    assert.ok(unpinnedRunner.warnings.some((w) => /Unpinned check runner:.*ts-node/i.test(w)));

    const pinnedRunner = validatePlan(pinnedTsNodeDir);
    assert.equal(pinnedRunner.ok, true);
    assert.deepEqual(pinnedRunner.missingTypePackages, []);
    assert.deepEqual(pinnedRunner.unpinnedCheckRunners, []);
    assert.equal(pinnedRunner.warnings.length, 0);
  } finally {
    fs.rmSync(missingReactTypesDir, { recursive: true, force: true });
    fs.rmSync(missingNodeTypesOnlyDir, { recursive: true, force: true });
    fs.rmSync(unpinnedTsNodeDir, { recursive: true, force: true });
    fs.rmSync(pinnedTsNodeDir, { recursive: true, force: true });
  }
});
