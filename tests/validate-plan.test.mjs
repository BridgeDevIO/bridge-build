import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validatePlan, LEGACY_FILES } from '../scripts/validate-plan.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('worked example reading-list-alpha passes cleanly with zero errors and zero warnings', () => {
  const res = validatePlan(path.join(ROOT, 'examples', 'reading-list-alpha'));
  assert.equal(res.ok, true);
  assert.equal(res.format, 'v0.14+');
  assert.equal(res.filesMissing.length, 0);
  assert.equal(res.reviewChecksCount, 5);
  assert.equal(res.openDecisionsCount, 1);
  assert.equal(res.suggestionsCount, 2);
  assert.equal(res.errors.length, 0);
  assert.equal(res.warnings.length, 0);
  assert.ok(res.estimatedTokens > 500 && res.estimatedTokens < 6000);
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
