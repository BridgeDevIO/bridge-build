#!/usr/bin/env node
// Tier 2 Regression Corpus Evaluator & 8-Metric Scorecard Diff Helper (zero dependencies).
// Usage:
//   node scripts/eval-corpus.mjs           # validate all fixtures against evals/fixtures/manifest.json
//   node scripts/eval-corpus.mjs --json    # machine-readable JSON output
//   node scripts/eval-corpus.mjs --diff    # print markdown delta table for latest 2 cycles in metrics/history.jsonl
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validatePlan } from '../skills/bridge-build/scripts/validate-plan.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MANIFEST_PATH = path.join(ROOT, 'evals', 'fixtures', 'manifest.json');
const HISTORY_PATH = path.join(ROOT, 'metrics', 'history.jsonl');

export function evaluateCorpus(manifestPath = MANIFEST_PATH) {
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  const baseDir = path.dirname(manifestPath);
  const results = [];
  let allPassed = true;

  for (const fixture of manifest.fixtures) {
    const dir = path.join(baseDir, fixture.path);
    const actual = validatePlan(dir);
    const strictPassed = actual.ok && actual.warnings.length === 0;
    const mismatches = [];

    const checkEq = (label, got, exp) => {
      if (JSON.stringify(got) !== JSON.stringify(exp)) {
        mismatches.push(`${label}: expected ${JSON.stringify(exp)}, got ${JSON.stringify(got)}`);
      }
    };

    const exp = fixture.expected;
    checkEq('ok', actual.ok, exp.ok);
    checkEq('strictPassed', strictPassed, exp.strictPassed);
    checkEq('reviewChecksCount', actual.reviewChecksCount, exp.reviewChecksCount);
    checkEq('openDecisionsCount', actual.openDecisionsCount, exp.openDecisionsCount);
    checkEq('missingDefaultsCount', actual.missingDefaultsCount, exp.missingDefaultsCount);
    checkEq('deferredIdeasCount', actual.deferredIdeasCount, exp.deferredIdeasCount);
    checkEq('clarificationsCount', actual.clarifications.length, exp.clarificationsCount);
    checkEq('portMismatch', actual.portMismatch, exp.portMismatch);

    const passed = mismatches.length === 0;
    if (!passed) allPassed = false;

    results.push({
      slug: fixture.slug,
      tier: fixture.tier,
      passed,
      estimatedTokens: actual.estimatedTokens,
      reviewChecksCount: actual.reviewChecksCount,
      openDecisionsCount: actual.openDecisionsCount,
      missingDefaultsCount: actual.missingDefaultsCount,
      deferredIdeasCount: actual.deferredIdeasCount,
      warningsCount: actual.warnings.length,
      errorsCount: actual.errors.length,
      mismatches,
    });
  }

  return { ok: allPassed, total: results.length, passedCount: results.filter((r) => r.passed).length, results };
}

export function formatMetricsDiff(historyPath = HISTORY_PATH) {
  const lines = fs
    .readFileSync(historyPath, 'utf8')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  const entries = lines.map((l) => JSON.parse(l));
  if (entries.length === 0) return 'No scorecard entries found in metrics/history.jsonl.';

  const curr = entries[entries.length - 1];
  const prev = entries.length > 1 ? entries[entries.length - 2] : null;

  const pct = (n) => `${(n * 100).toFixed(1)}%`;
  const deltaNum = (c, p, isPct = false) => {
    if (p === null || p === undefined) return '—';
    const d = c - p;
    const sign = d > 0 ? '+' : '';
    return isPct ? `${sign}${(d * 100).toFixed(1)}pp` : `${sign}${Number.isInteger(d) ? d : d.toFixed(2)}`;
  };

  const rows = [
    ['Structural Validator Pass Rate', pct(curr.bridgeAppMetrics.structuralValidatorPassRate), prev ? pct(prev.bridgeAppMetrics.structuralValidatorPassRate) : '—', deltaNum(curr.bridgeAppMetrics.structuralValidatorPassRate, prev?.bridgeAppMetrics.structuralValidatorPassRate, true)],
    ['Strict Validator Pass Rate', pct(curr.bridgeAppMetrics.strictValidatorPassRate), prev ? pct(prev.bridgeAppMetrics.strictValidatorPassRate) : '—', deltaNum(curr.bridgeAppMetrics.strictValidatorPassRate, prev?.bridgeAppMetrics.strictValidatorPassRate, true)],
    ['Avg Plan Token Budget (target 3k–4.5k)', `${curr.bridgeAppMetrics.avgPlanTokens}`, prev ? `${prev.bridgeAppMetrics.avgPlanTokens}` : '—', deltaNum(curr.bridgeAppMetrics.avgPlanTokens, prev?.bridgeAppMetrics.avgPlanTokens)],
    ['Unresolved Ambiguity / Spec Defects', `${curr.bridgeAppMetrics.unresolvedAmbiguityCount}`, prev ? `${prev.bridgeAppMetrics.unresolvedAmbiguityCount}` : '—', deltaNum(curr.bridgeAppMetrics.unresolvedAmbiguityCount, prev?.bridgeAppMetrics.unresolvedAmbiguityCount)],
    ['App Workflow Friction Count', `${curr.bridgeAppMetrics.appWorkflowFrictionCount}`, prev ? `${prev.bridgeAppMetrics.appWorkflowFrictionCount}` : '—', deltaNum(curr.bridgeAppMetrics.appWorkflowFrictionCount, prev?.bridgeAppMetrics.appWorkflowFrictionCount)],
    ['First-Pass Check Rate (Rule-Verified)', pct(curr.bridgeBuildMetrics.firstPassCheckRateRuleVerified), prev ? pct(prev.bridgeBuildMetrics.firstPassCheckRateRuleVerified) : '—', deltaNum(curr.bridgeBuildMetrics.firstPassCheckRateRuleVerified, prev?.bridgeBuildMetrics.firstPassCheckRateRuleVerified, true)],
    ['Final Verification Pass Rate (Rule-Verified)', pct(curr.bridgeBuildMetrics.finalCheckPassRateRuleVerified), prev ? pct(prev.bridgeBuildMetrics.finalCheckPassRateRuleVerified) : '—', deltaNum(curr.bridgeBuildMetrics.finalCheckPassRateRuleVerified, prev?.bridgeBuildMetrics.finalCheckPassRateRuleVerified, true)],
    ['Scope & Constraint Violations', `${curr.bridgeBuildMetrics.scopeAndConstraintViolations}`, prev ? `${prev.bridgeBuildMetrics.scopeAndConstraintViolations}` : '—', deltaNum(curr.bridgeBuildMetrics.scopeAndConstraintViolations, prev?.bridgeBuildMetrics.scopeAndConstraintViolations)],
    ['Avg Iterations to Green', `${curr.bridgeBuildMetrics.iterationsToGreenAvg}`, prev ? `${prev.bridgeBuildMetrics.iterationsToGreenAvg}` : '—', deltaNum(curr.bridgeBuildMetrics.iterationsToGreenAvg, prev?.bridgeBuildMetrics.iterationsToGreenAvg)],
    ['Cold-Start Clean Rate', pct(curr.bridgeBuildMetrics.coldStartCleanRate), prev ? pct(prev.bridgeBuildMetrics.coldStartCleanRate) : '—', deltaNum(curr.bridgeBuildMetrics.coldStartCleanRate, prev?.bridgeBuildMetrics.coldStartCleanRate, true)],
  ];

  const header = `### BridgeBuild 8-Metric Scorecard Diff\n\n- **Previous:** \`${prev ? `${prev.cycle} (v${prev.version})` : 'none'}\`\n- **Current:** \`${curr.cycle} (v${curr.version})\`\n\n| Metric | Previous | Current | Delta |\n|---|---|---|---|`;
  const body = rows.map(([m, c, p, d]) => `| ${m} | ${p} | ${c} | ${d} |`).join('\n');
  return `${header}\n${body}\n`;
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));
if (isMain) {
  const flags = new Set(process.argv.slice(2));
  if (flags.has('--diff')) {
    console.log(formatMetricsDiff());
  } else {
    const report = evaluateCorpus();
    if (flags.has('--json')) {
      console.log(JSON.stringify(report, null, 2));
    } else {
      console.log(`BridgeBuild Tier 2 Corpus Evaluation: ${report.ok ? 'PASS' : 'FAIL'} (${report.passedCount}/${report.total})`);
      for (const r of report.results) {
        const tag = r.passed ? 'PASS' : 'FAIL';
        console.log(`  [${tag}] ${r.slug} (${r.tier}) — ~${r.estimatedTokens} tok, ${r.reviewChecksCount} checks, ${r.openDecisionsCount} Qs (${r.missingDefaultsCount} missing default), ${r.warningsCount} warn`);
        for (const m of r.mismatches) console.log(`         ! ${m}`);
      }
    }
    if (!report.ok) process.exitCode = 1;
  }
}
