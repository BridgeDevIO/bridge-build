import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { validatePlan, V014_FILES, LEGACY_FILES } from '../scripts/validate-plan.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const VALIDATOR_PATH = path.join(ROOT, 'scripts', 'validate-plan.mjs');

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
