#!/usr/bin/env node
// Tier 2 Regression Corpus Evaluator, 8-Metric Scorecard Diff, & Visual HTML Report Generator (zero dependencies).
// Usage:
//   node scripts/eval-corpus.mjs                    # validate all fixtures against evals/fixtures/manifest.json
//   node scripts/eval-corpus.mjs --json             # machine-readable JSON output
//   node scripts/eval-corpus.mjs --diff             # print markdown delta table for latest 2 cycles
//   node scripts/eval-corpus.mjs --html [out.html]  # generate visual HTML dashboard with inline SVG plots
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validatePlan } from '../skills/bridge-build/scripts/validate-plan.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MANIFEST_PATH = path.join(ROOT, 'evals', 'fixtures', 'manifest.json');
const HISTORY_PATH = path.join(ROOT, 'metrics', 'history.jsonl');
const DEFAULT_HTML_OUT = path.join(ROOT, 'metrics', 'reports', 'latest-handoff.html');

export function evaluateCorpus(manifestPath = MANIFEST_PATH) {
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  const baseDir = path.dirname(manifestPath);
  const results = [];
  let allPassed = true;

  for (const fixture of manifest.fixtures) {
    const dir = path.join(baseDir, fixture.path);
    const actual = validatePlan(dir);
    const strictPassed = actual.ok && actual.warnings.length === 0 && !actual.needsSynthesis;
    const mismatches = [];

    const checkEq = (label, got, exp) => {
      if (JSON.stringify(got) !== JSON.stringify(exp)) {
        mismatches.push(`${label}: expected ${JSON.stringify(exp)}, got ${JSON.stringify(got)}`);
      }
    };

    const exp = fixture.expected;
    checkEq('ok', actual.ok, exp.ok);
    if (exp.format !== undefined) checkEq('format', actual.format, exp.format);
    if (exp.needsSynthesis !== undefined) checkEq('needsSynthesis', actual.needsSynthesis, exp.needsSynthesis);
    checkEq('strictPassed', strictPassed, exp.strictPassed);
    checkEq('reviewChecksCount', actual.reviewChecksCount, exp.reviewChecksCount);
    checkEq('openDecisionsCount', actual.openDecisionsCount, exp.openDecisionsCount);
    checkEq('missingDefaultsCount', actual.missingDefaultsCount, exp.missingDefaultsCount);
    checkEq('deferredIdeasCount', actual.deferredIdeasCount, exp.deferredIdeasCount);
    checkEq('clarificationsCount', actual.clarifications.length, exp.clarificationsCount);
    checkEq('portMismatch', actual.portMismatch, exp.portMismatch);
    if (exp.missingEssentialsCount !== undefined) {
      checkEq('missingEssentialsCount', actual.missingEssentials.length, exp.missingEssentialsCount);
    }
    if (exp.ambiguitySignalsCount !== undefined) {
      checkEq('ambiguitySignalsCount', actual.ambiguitySignals.length, exp.ambiguitySignalsCount);
    }

    const passed = mismatches.length === 0;
    if (!passed) allPassed = false;

    results.push({
      slug: fixture.slug,
      tier: fixture.tier,
      format: actual.format,
      needsSynthesis: actual.needsSynthesis,
      archetype: fixture.archetype,
      passed,
      ok: actual.ok,
      strictPassed,
      estimatedTokens: actual.estimatedTokens,
      reviewChecksCount: actual.reviewChecksCount,
      openDecisionsCount: actual.openDecisionsCount,
      missingDefaultsCount: actual.missingDefaultsCount,
      deferredIdeasCount: actual.deferredIdeasCount,
      portMismatch: actual.portMismatch,
      missingEssentialsCount: actual.missingEssentials.length,
      ambiguitySignalsCount: actual.ambiguitySignals.length,
      warningsCount: actual.warnings.length,
      errorsCount: actual.errors.length,
      knownSpecDefects: fixture.knownSpecDefects ?? [],
      mismatches,
    });
  }

  return { ok: allPassed, total: results.length, passedCount: results.filter((r) => r.passed).length, results };
}

export function loadHistory(historyPath = HISTORY_PATH) {
  const lines = fs
    .readFileSync(historyPath, 'utf8')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  return lines.map((l) => JSON.parse(l));
}

export function formatMetricsDiff(historyPath = HISTORY_PATH) {
  const entries = loadHistory(historyPath);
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

function esc(str) {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function buildTrendSvg(entries) {
  const W = 560;
  const H = 220;
  const pad = { top: 24, right: 20, bottom: 44, left: 42 };
  const plotW = W - pad.left - pad.right;
  const plotH = H - pad.top - pad.bottom;

  const series = [
    { key: 'struct', label: 'Structural Valid %', color: '#2F6F4E', get: (e) => e.bridgeAppMetrics.structuralValidatorPassRate * 100 },
    { key: 'strict', label: 'Strict Valid %', color: '#C27D38', get: (e) => e.bridgeAppMetrics.strictValidatorPassRate * 100 },
    { key: 'checks', label: 'Rule-Verified Checks %', color: '#3B6EA5', get: (e) => e.bridgeBuildMetrics.finalCheckPassRateRuleVerified * 100 },
  ];

  const xPos = (i) => (entries.length === 1 ? pad.left + plotW / 2 : pad.left + (i / (entries.length - 1)) * plotW);
  const yPos = (val) => pad.top + plotH - (Math.max(0, Math.min(100, val)) / 100) * plotH;

  const gridLines = [0, 25, 50, 75, 100]
    .map((v) => {
      const y = yPos(v).toFixed(1);
      return `<line x1="${pad.left}" y1="${y}" x2="${W - pad.right}" y2="${y}" stroke="#E6E1D8" stroke-dasharray="${v === 0 ? '' : '3 3'}"/>
        <text x="${pad.left - 8}" y="${(Number(y) + 4).toFixed(1)}" text-anchor="end" font-size="11" fill="#6F655A">${v}%</text>`;
    })
    .join('');

  const xLabels = entries
    .map((e, i) => {
      const x = xPos(i).toFixed(1);
      const shortLabel = `v${e.version} (${e.date.slice(5)})`;
      return `<text x="${x}" y="${H - 18}" text-anchor="middle" font-size="11" fill="#6F655A">${esc(shortLabel)}</text>`;
    })
    .join('');

  const linesAndDots = series
    .map((s) => {
      const pts = entries.map((e, i) => [xPos(i), yPos(s.get(e)), s.get(e)]);
      const poly = pts.length > 1
        ? `<polyline fill="none" stroke="${s.color}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" points="${pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ')}"/>`
        : '';
      const dots = pts
        .map(([x, y, val]) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4.5" fill="${s.color}" stroke="#FAF7F2" stroke-width="2"><title>${esc(s.label)}: ${val.toFixed(1)}%</title></circle>`)
        .join('');
      return poly + dots;
    })
    .join('');

  const legend = series
    .map((s, idx) => `<g transform="translate(${pad.left + idx * 165}, 12)">
      <rect width="10" height="10" rx="2" y="-8" fill="${s.color}"/>
      <text x="15" y="0" font-size="11" fill="#3D3127">${esc(s.label)}</text>
    </g>`)
    .join('');

  return `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Scorecard Trend Chart">
    ${gridLines}${linesAndDots}${xLabels}${legend}
  </svg>`;
}

function buildTokenBudgetSvg(corpusResults) {
  const captured = corpusResults.filter((r) => r.tier === 'captured');
  const rows = captured.length > 0 ? captured : corpusResults;
  const maxVal = Math.max(6000, ...rows.map((r) => r.estimatedTokens + 400));
  const W = 560;
  const rowH = 38;
  const pad = { top: 28, right: 56, bottom: 34, left: 138 };
  const H = pad.top + rows.length * rowH + pad.bottom;
  const plotW = W - pad.left - pad.right;
  const xScale = (v) => pad.left + (v / maxVal) * plotW;

  const bandX1 = xScale(3000).toFixed(1);
  const bandW = (xScale(4500) - xScale(3000)).toFixed(1);
  const plotH = rows.length * rowH;

  const targetBand = `<rect x="${bandX1}" y="${pad.top}" width="${bandW}" height="${plotH}" fill="#E6F2EC" rx="4"/>
    <text x="${((xScale(3000) + xScale(4500)) / 2).toFixed(1)}" y="${pad.top - 8}" text-anchor="middle" font-size="10.5" font-weight="600" fill="#2F6F4E">Target 3k–4.5k</text>`;

  const ticks = [0, 2000, 3000, 4500, 6000]
    .filter((v) => v <= maxVal)
    .map((v) => {
      const x = xScale(v).toFixed(1);
      return `<line x1="${x}" y1="${pad.top}" x2="${x}" y2="${pad.top + plotH}" stroke="#E6E1D8" stroke-dasharray="3 3"/>
        <text x="${x}" y="${H - 12}" text-anchor="middle" font-size="10.5" fill="#6F655A">${v === 0 ? '0' : `${(v / 1000).toFixed(v % 1000 === 0 ? 0 : 1)}k`}</text>`;
    })
    .join('');

  const bars = rows
    .map((r, i) => {
      const y = pad.top + i * rowH + 8;
      const bw = Math.max(4, xScale(r.estimatedTokens) - pad.left).toFixed(1);
      const inTarget = r.estimatedTokens >= 3000 && r.estimatedTokens <= 4500;
      const color = inTarget ? '#2F6F4E' : r.estimatedTokens > 8000 ? '#B5382A' : '#C27D38';
      return `<text x="${pad.left - 10}" y="${y + 15}" text-anchor="end" font-size="12" fill="#2C221A">${esc(r.slug)}</text>
        <rect x="${pad.left}" y="${y}" width="${bw}" height="20" rx="5" fill="${color}"/>
        <text x="${(pad.left + Number(bw) + 6).toFixed(1)}" y="${y + 15}" font-size="11.5" font-weight="600" fill="#3D3127">${r.estimatedTokens.toLocaleString()}</text>`;
    })
    .join('');

  return `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Plan Token Budget Chart">
    ${targetBand}${ticks}${bars}
  </svg>`;
}

function buildQualityBreakdownSvg(curr) {
  const metrics = [
    { label: 'Rule-Verified Checks', val: curr.bridgeBuildMetrics.finalCheckPassRateRuleVerified * 100, color: '#2F6F4E' },
    { label: 'Literal Checks', val: curr.bridgeBuildMetrics.finalCheckPassRateLiteral * 100, color: '#3B6EA5' },
    { label: 'Cold-Start Clean', val: curr.bridgeBuildMetrics.coldStartCleanRate * 100, color: '#2F6F4E' },
    { label: 'Structural Valid', val: curr.bridgeAppMetrics.structuralValidatorPassRate * 100, color: '#2F6F4E' },
    { label: 'Strict Valid (0 warn)', val: curr.bridgeAppMetrics.strictValidatorPassRate * 100, color: '#C27D38' },
  ];
  const W = 560;
  const rowH = 34;
  const pad = { top: 14, right: 54, bottom: 16, left: 150 };
  const H = pad.top + metrics.length * rowH + pad.bottom;
  const plotW = W - pad.left - pad.right;

  const bars = metrics
    .map((m, i) => {
      const y = pad.top + i * rowH + 6;
      const bw = ((Math.max(0, Math.min(100, m.val)) / 100) * plotW).toFixed(1);
      return `<text x="${pad.left - 10}" y="${y + 14}" text-anchor="end" font-size="12" fill="#2C221A">${esc(m.label)}</text>
        <rect x="${pad.left}" y="${y}" width="${plotW}" height="18" rx="9" fill="#EFEAE2"/>
        <rect x="${pad.left}" y="${y}" width="${bw}" height="18" rx="9" fill="${m.color}"/>
        <text x="${pad.left + plotW + 8}" y="${y + 14}" font-size="11.5" font-weight="600" fill="#3D3127">${m.val.toFixed(0)}%</text>`;
    })
    .join('');

  return `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Quality Breakdown Chart">${bars}</svg>`;
}

const DEFAULT_BRIDGE_FINDINGS = [
  { sev: 'HIGH', status: 'open', area: 'Port Parity', issue: '03_constraints.md hardcodes :8000 while checks test :8080 / :5000', fix: 'Inject single DecisionRecord port into both files' },
  { sev: 'HIGH', status: 'open', area: 'Hidden Contracts', issue: 'Element IDs, routes & hooks appear only in 04_review_checks.md', fix: 'Render selector & route table in 02_end_point.md' },
  { sev: 'MED', status: 'open', area: '00_start_here.md', issue: 'Says "Take the default of any suggestion too"', fix: 'Align with Post-Alpha Ideas (Deferred) rule' },
  { sev: 'MED', status: 'open', area: 'Check Accuracy', issue: 'BB2 Check 6 1-cent math error; BB1 hardcoded 2025 seed dates', fix: 'Validate sum invariants & use relative dates' },
];

export function renderHtmlReport({
  manifestPath = MANIFEST_PATH,
  historyPath = HISTORY_PATH,
  title = 'BridgeBuild Monthly Maintenance Report',
  bridgeFindings = null,
} = {}) {
  const corpus = evaluateCorpus(manifestPath);
  const entries = loadHistory(historyPath);
  const curr = entries[entries.length - 1];
  const prev = entries.length > 1 ? entries[entries.length - 2] : null;
  const findings = Array.isArray(bridgeFindings)
    ? bridgeFindings
    : Array.isArray(curr.bridgeFindings)
      ? curr.bridgeFindings
      : DEFAULT_BRIDGE_FINDINGS;

  const fmtPct = (n) => `${(n * 100).toFixed(0)}%`;
  const fmtDelta = (c, p, isPct = false) => {
    if (p === null || p === undefined) return 'baseline';
    const d = c - p;
    if (d === 0) return 'no change';
    const sign = d > 0 ? '+' : '';
    return isPct ? `${sign}${(d * 100).toFixed(0)}pp` : `${sign}${d}`;
  };

  const kpis = [
    {
      label: 'Structural Validator',
      value: fmtPct(curr.bridgeAppMetrics.structuralValidatorPassRate),
      delta: fmtDelta(curr.bridgeAppMetrics.structuralValidatorPassRate, prev?.bridgeAppMetrics.structuralValidatorPassRate, true),
      tone: curr.bridgeAppMetrics.structuralValidatorPassRate >= 1 ? 'good' : 'warn',
    },
    {
      label: 'Rule-Verified Checks',
      value: fmtPct(curr.bridgeBuildMetrics.finalCheckPassRateRuleVerified),
      delta: `${fmtPct(curr.bridgeBuildMetrics.finalCheckPassRateLiteral)} literal`,
      tone: 'good',
    },
    {
      label: 'Avg Plan Size',
      value: `${curr.bridgeAppMetrics.avgPlanTokens.toLocaleString()} tok`,
      delta: 'target 3k–4.5k',
      tone: curr.bridgeAppMetrics.avgPlanTokens <= 4500 ? 'good' : 'warn',
    },
    {
      label: 'Tier 2 Corpus',
      value: `${corpus.passedCount}/${corpus.total}`,
      delta: corpus.ok ? 'all expectations pass' : 'regression found',
      tone: corpus.ok ? 'good' : 'bad',
    },
    {
      label: 'Spec Defects (App)',
      value: `${curr.bridgeAppMetrics.unresolvedAmbiguityCount}`,
      delta: `${curr.bridgeBuildMetrics.scopeAndConstraintViolations} forced port dev.`,
      tone: curr.bridgeAppMetrics.unresolvedAmbiguityCount === 0 ? 'good' : 'warn',
    },
  ];

  const fixtureRows = corpus.results
    .map((r) => {
      const badge = !r.passed
        ? '<span class="pill bad">FAIL</span>'
        : r.needsSynthesis
          ? '<span class="pill warn">SUMMARY INTAKE</span>'
          : r.strictPassed
            ? '<span class="pill good">STRICT PASS</span>'
            : '<span class="pill warn">PASS · WARN</span>';
      const issueChip = r.needsSynthesis
        ? `<span class="chip">${6 - (r.missingEssentialsCount ?? 0)}/6 essentials · ${r.ambiguitySignalsCount ?? 0} ambig.</span>`
        : r.portMismatch
          ? `<span class="chip">Port ${esc(r.portMismatch.constraints.join('/'))}→${esc(r.portMismatch.reviewChecks.join('/'))}</span>`
          : r.missingDefaultsCount > 0
            ? `<span class="chip">${r.missingDefaultsCount} missing default</span>`
            : '<span class="muted">Clean</span>';
      return `<tr>
        <td><strong>${esc(r.slug)}</strong> <span class="tag">${esc(r.tier)}</span></td>
        <td>${badge}</td>
        <td class="num">${r.estimatedTokens.toLocaleString()}</td>
        <td class="num">${r.reviewChecksCount}</td>
        <td class="num">${r.openDecisionsCount}</td>
        <td>${issueChip}</td>
      </tr>`;
    })
    .join('');

  const openFindings = findings.filter((f) => (f.status ?? 'open') !== 'resolved');
  const findingRows = findings.length === 0
    ? '<tr><td colspan="4" class="muted">No Bridge App workflow findings queued for this cycle.</td></tr>'
    : findings
        .map((f) => {
          const isResolved = (f.status ?? 'open') === 'resolved';
          const pillClass = isResolved ? 'good' : f.sev === 'HIGH' ? 'bad' : 'warn';
          const pillText = isResolved ? 'RESOLVED' : f.sev;
          return `<tr>
      <td><span class="pill ${pillClass}">${esc(pillText)}</span></td>
      <td><strong>${esc(f.area)}</strong></td>
      <td>${esc(f.issue)}</td>
      <td>${esc(f.fix)}</td>
    </tr>`;
        })
        .join('');

  const findingsPlainText = openFindings.length === 0
    ? `Bridge App Build Plan Workflow Findings (${curr.cycle} · BridgeBuild v${curr.version})\n\nAll queued findings are resolved.`
    : [
        `Bridge App Build Plan Workflow Findings (${curr.cycle} · BridgeBuild v${curr.version})`,
        '',
        ...openFindings.map(
          (f, idx) => `${idx + 1}. [${f.sev}] ${f.area}: ${f.issue}\n   Suggested fix: ${f.fix}`
        ),
      ].join('\n');
  const safeFindingsJson = JSON.stringify(findingsPlainText).replaceAll('<', '\\u003c');

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)} — ${esc(curr.cycle)}</title>
<style>
  :root {
    --bg: #FAF7F2; --card: #FFFFFF; --ink: #2C221A; --muted: #6F655A;
    --border: #E8E1D5; --good: #2F6F4E; --good-bg: #E6F2EC;
    --warn: #A6631E; --warn-bg: #FDF1E2; --bad: #B5382A; --bad-bg: #FCE9E7;
    --accent: #3D2B1F;
  }
  * { box-sizing: border-box; }
  body { margin: 0; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background: var(--bg); color: var(--ink); line-height: 1.45; }
  .wrap { max-width: 1120px; margin: 0 auto; padding: 28px 20px 48px; }
  header { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: baseline; gap: 12px; border-bottom: 1px solid var(--border); padding-bottom: 16px; margin-bottom: 22px; }
  h1 { font-size: 22px; margin: 0; letter-spacing: -0.02em; }
  .meta { font-size: 13px; color: var(--muted); }
  .kpis { display: grid; grid-template-columns: repeat(auto-fit, minmax(185px, 1fr)); gap: 12px; margin-bottom: 20px; }
  .kpi { background: var(--card); border: 1px solid var(--border); border-radius: 12px; padding: 14px 16px; }
  .kpi .lbl { font-size: 11.5px; text-transform: uppercase; letter-spacing: 0.04em; color: var(--muted); }
  .kpi .val { font-size: 26px; font-weight: 700; margin: 4px 0 2px; }
  .kpi .sub { font-size: 12px; font-weight: 600; }
  .kpi.good .sub { color: var(--good); }
  .kpi.warn .sub { color: var(--warn); }
  .kpi.bad .sub { color: var(--bad); }
  .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(460px, 1fr)); gap: 16px; margin-bottom: 16px; }
  .card { background: var(--card); border: 1px solid var(--border); border-radius: 12px; padding: 16px 18px; margin-bottom: 16px; }
  .grid .card { margin-bottom: 0; }
  .card-head { display: flex; justify-content: space-between; align-items: center; gap: 12px; margin-bottom: 12px; }
  .card-head h2 { margin: 0; }
  .copy-btn { appearance: none; border: 1px solid var(--border); background: var(--accent); color: #FAF7F2; font-size: 12px; font-weight: 600; padding: 6px 12px; border-radius: 8px; cursor: pointer; transition: opacity 0.15s, background 0.15s; }
  .copy-btn:hover { opacity: 0.9; }
  .copy-btn.copied { background: var(--good); border-color: var(--good); }
  h2 { font-size: 14px; text-transform: uppercase; letter-spacing: 0.05em; color: var(--muted); margin: 0 0 12px; }
  table { width: 100%; border-collapse: collapse; font-size: 13px; }
  th { text-align: left; font-size: 11.5px; text-transform: uppercase; letter-spacing: 0.04em; color: var(--muted); border-bottom: 1px solid var(--border); padding: 8px 8px; }
  td { padding: 9px 8px; border-bottom: 1px solid #F2EDE4; vertical-align: middle; }
  tr:last-child td { border-bottom: none; }
  .num { text-align: right; font-variant-numeric: tabular-nums; }
  .pill { display: inline-block; font-size: 11px; font-weight: 700; padding: 2px 8px; border-radius: 999px; }
  .pill.good { background: var(--good-bg); color: var(--good); }
  .pill.warn { background: var(--warn-bg); color: var(--warn); }
  .pill.bad { background: var(--bad-bg); color: var(--bad); }
  .tag { font-size: 10.5px; color: var(--muted); background: #F2EDE4; padding: 1px 6px; border-radius: 4px; margin-left: 6px; }
  .chip { font-size: 11.5px; color: var(--warn); background: var(--warn-bg); padding: 2px 7px; border-radius: 6px; }
  .muted { color: var(--muted); font-size: 12px; }
  footer { margin-top: 20px; font-size: 12px; color: var(--muted); text-align: right; }
</style>
</head>
<body>
<div class="wrap">
  <header>
    <div>
      <h1>${esc(title)}</h1>
      <div class="meta">Cycle <strong>${esc(curr.cycle)}</strong> · BridgeBuild <strong>v${esc(curr.version)}</strong> · ${esc(curr.date)} · Tier: ${esc(curr.tier)}</div>
    </div>
    <div><span class="pill ${corpus.ok ? 'good' : 'bad'}">${corpus.ok ? 'CORPUS GREEN' : 'NEEDS ATTENTION'}</span></div>
  </header>

  <section class="kpis">
    ${kpis.map((k) => `<div class="kpi ${k.tone}"><div class="lbl">${esc(k.label)}</div><div class="val">${esc(k.value)}</div><div class="sub">${esc(k.delta)}</div></div>`).join('')}
  </section>

  <section class="grid">
    <div class="card">
      <h2>Cycle-over-Cycle Trend</h2>
      ${buildTrendSvg(entries)}
    </div>
    <div class="card">
      <h2>Quality Breakdown (Current Cycle)</h2>
      ${buildQualityBreakdownSvg(curr)}
    </div>
  </section>

  <section class="card">
    <h2>Captured Build Plan Token Budget</h2>
    ${buildTokenBudgetSvg(corpus.results)}
  </section>

  <section class="card">
    <h2>Tier 2 Regression Corpus (${corpus.passedCount}/${corpus.total} Passing)</h2>
    <table>
      <thead><tr><th>Fixture</th><th>Status</th><th class="num">Tokens</th><th class="num">Checks</th><th class="num">Open Qs</th><th>Detected Signal</th></tr></thead>
      <tbody>${fixtureRows}</tbody>
    </table>
  </section>

  <section class="card">
    <div class="card-head">
      <h2>Bridge App Workflow Action Queue</h2>
      <button type="button" id="copy-findings-btn" class="copy-btn">Copy Findings</button>
    </div>
    <table>
      <thead><tr><th>Priority</th><th>Area</th><th>Observed Issue</th><th>Suggested Fix</th></tr></thead>
      <tbody>${findingRows}</tbody>
    </table>
  </section>

  <footer>Generated by <code>scripts/eval-corpus.mjs --html</code> · Zero external dependencies · Safe offline viewing</footer>
</div>
<script type="application/json" id="findings-clipboard-data">${safeFindingsJson}</script>
<script>
(() => {
  const btn = document.getElementById('copy-findings-btn');
  const dataEl = document.getElementById('findings-clipboard-data');
  if (!btn || !dataEl) return;
  const text = JSON.parse(dataEl.textContent || '""');
  const markCopied = () => {
    btn.textContent = 'Copied!';
    btn.classList.add('copied');
    setTimeout(() => { btn.textContent = 'Copy Findings'; btn.classList.remove('copied'); }, 2000);
  };
  const fallbackCopy = () => {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
    markCopied();
  };
  btn.addEventListener('click', async () => {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        markCopied();
      } else {
        fallbackCopy();
      }
    } catch {
      fallbackCopy();
    }
  });
})();
</script>
</body>
</html>
`;
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));
if (isMain) {
  const args = process.argv.slice(2);
  const flags = new Set(args.filter((a) => a.startsWith('--')));
  const positional = args.filter((a) => !a.startsWith('--'));

  if (flags.has('--html')) {
    const outPath = positional[0] ? path.resolve(positional[0]) : DEFAULT_HTML_OUT;
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    const html = renderHtmlReport();
    fs.writeFileSync(outPath, html, 'utf8');
    console.log(`Generated HTML report: ${outPath}`);
  } else if (flags.has('--diff')) {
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
