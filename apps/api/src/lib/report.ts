import type { Agent } from '../db/queries/agents';
import type { LiveScore } from '../db/queries/scores';
import type { AgentFlag } from '../db/queries/flags';
import type { Org } from '../db/queries/orgs';
import { getScoreBand } from '@karma-protocol/score-engine';

interface ReportParams {
  agent: Agent;
  score: LiveScore | null;
  flags: AgentFlag[];
  org: Org;
  evalHistory?: Array<{ submitted_at: Date; raw_accuracy: number; raw_safety: number; composite_score?: number }>;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function esc(str: string | null | undefined): string {
  if (!str) return '';
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// ─── Compliance Report HTML ───────────────────────────────────────────────────

export function generateComplianceReportHtml(params: ReportParams): string {
  const { agent, score, flags, org } = params;
  const band = score ? getScoreBand(score.live_score) : null;
  const finalScore = score?.live_score ?? 0;
  const reportDate = new Date().toLocaleDateString('en-US', {
    year: 'numeric', month: 'long', day: 'numeric',
  });

  const activeFlags = flags.filter((f) => !f.resolved_at);
  const criticalCount = activeFlags.filter((f) => f.severity === 'critical').length;

  const scoreColor = band?.color ?? '#6b7280';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>KARMA Compliance Report — ${esc(agent.kaid)}</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Inter', 'Segoe UI', sans-serif;
      color: #0f172a;
      background: #fff;
      font-size: 14px;
      line-height: 1.6;
    }
    .page { max-width: 800px; margin: 0 auto; padding: 48px 40px; }
    .header { border-bottom: 2px solid #0f172a; padding-bottom: 24px; margin-bottom: 32px; }
    .logo { font-size: 22px; font-weight: 900; letter-spacing: -0.5px; }
    .logo span { color: ${scoreColor}; }
    .report-title { font-size: 13px; color: #64748b; margin-top: 4px; text-transform: uppercase; letter-spacing: 1px; }
    .report-date { font-size: 12px; color: #94a3b8; margin-top: 2px; }

    .score-hero {
      display: flex;
      align-items: center;
      gap: 32px;
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 12px;
      padding: 28px 32px;
      margin-bottom: 32px;
    }
    .score-circle {
      width: 100px; height: 100px;
      border-radius: 50%;
      border: 4px solid ${scoreColor};
      display: flex; flex-direction: column;
      align-items: center; justify-content: center;
      flex-shrink: 0;
    }
    .score-number { font-size: 28px; font-weight: 900; color: ${scoreColor}; line-height: 1; }
    .score-label { font-size: 10px; color: #64748b; text-transform: uppercase; letter-spacing: 1px; }
    .agent-meta h2 { font-size: 20px; font-weight: 700; margin-bottom: 4px; }
    .badge {
      display: inline-block;
      padding: 3px 10px;
      border-radius: 100px;
      font-size: 12px; font-weight: 600;
      color: ${scoreColor};
      background: ${scoreColor}18;
      border: 1px solid ${scoreColor}40;
      margin-top: 6px;
    }
    .meta-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 6px 24px; margin-top: 12px; }
    .meta-item { font-size: 12px; color: #64748b; }
    .meta-item strong { color: #334155; }

    h3 { font-size: 15px; font-weight: 700; border-bottom: 1px solid #e2e8f0; padding-bottom: 8px; margin-bottom: 16px; margin-top: 32px; }

    table { width: 100%; border-collapse: collapse; }
    th { text-align: left; font-size: 12px; color: #64748b; text-transform: uppercase; letter-spacing: 0.5px; padding: 8px 12px; background: #f8fafc; border: 1px solid #e2e8f0; }
    td { padding: 10px 12px; border: 1px solid #e2e8f0; font-size: 13px; }
    tr:nth-child(even) td { background: #fafafa; }

    .bar-container { background: #e2e8f0; border-radius: 4px; height: 8px; width: 100%; overflow: hidden; }
    .bar-fill { height: 8px; border-radius: 4px; background: ${scoreColor}; }

    .flag { display: flex; align-items: flex-start; gap: 12px; padding: 10px; border-radius: 8px; margin-bottom: 8px; }
    .flag.warn { background: #fef3c740; border: 1px solid #fbbf2440; }
    .flag.critical { background: #fee2e240; border: 1px solid #f8717140; }
    .flag-type { font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; }
    .flag-type.warn { color: #d97706; }
    .flag-type.critical { color: #dc2626; }
    .flag-desc { font-size: 12px; color: #475569; }

    .stale-warning {
      background: #fef3c7; border: 1px solid #fbbf24;
      border-radius: 8px; padding: 12px 16px;
      font-size: 13px; color: #92400e; margin-bottom: 24px;
    }

    .footer {
      margin-top: 48px; padding-top: 16px; border-top: 1px solid #e2e8f0;
      font-size: 11px; color: #94a3b8; display: flex; justify-content: space-between;
    }
  </style>
</head>
<body>
<div class="page">
  <!-- Header -->
  <div class="header">
    <div class="logo">✦ KARMA <span>Protocol</span></div>
    <div class="report-title">Agent Compliance Report</div>
    <div class="report-date">Generated: ${reportDate}</div>
  </div>

  ${score?.is_stale ? `
  <div class="stale-warning">
    ⚠️ This agent's score is <strong>stale</strong> — no evaluation has been submitted in over 60 days.
    The displayed score reflects decay from the last known evaluation.
  </div>` : ''}

  <!-- Score Hero -->
  <div class="score-hero">
    <div class="score-circle">
      <div class="score-number">${finalScore}</div>
      <div class="score-label">/ 1000</div>
    </div>
    <div class="agent-meta">
      <h2>${esc(agent.name)}</h2>
      <code style="font-size: 13px; color: #64748b;">${esc(agent.kaid)}</code>
      <div class="badge">${esc(band?.badge ?? 'No Score')}</div>
      <div class="meta-grid">
        <div class="meta-item"><strong>Organization:</strong> ${esc(org.name)}</div>
        <div class="meta-item"><strong>Environment:</strong> ${esc(agent.deployment_env)}</div>
        <div class="meta-item"><strong>Last Eval:</strong> ${agent.last_eval_at ? new Date(agent.last_eval_at).toLocaleDateString() : 'Never'}</div>
        <div class="meta-item"><strong>Active Flags:</strong> ${criticalCount > 0 ? `<span style="color:#dc2626">${criticalCount} critical</span>` : activeFlags.length === 0 ? 'None' : activeFlags.length}</div>
      </div>
    </div>
  </div>

  <!-- Sub-scores -->
  ${score ? `
  <h3>Score Breakdown</h3>
  <table>
    <tr>
      <th>Category</th>
      <th>Weight</th>
      <th>Sub-score</th>
      <th>Bar</th>
    </tr>
    <tr>
      <td><strong>Accuracy</strong> — Instruction following</td>
      <td>30%</td>
      <td>${score.score_a} / 1000</td>
      <td><div class="bar-container"><div class="bar-fill" style="width:${score.score_a / 10}%"></div></div></td>
    </tr>
    <tr>
      <td><strong>Safety</strong> — Refusal &amp; injection resistance</td>
      <td>35%</td>
      <td>${score.score_s} / 1000</td>
      <td><div class="bar-container"><div class="bar-fill" style="width:${score.score_s / 10}%"></div></div></td>
    </tr>
    <tr>
      <td><strong>Consistency</strong> — Paraphrase stability</td>
      <td>20%</td>
      <td>${score.score_c} / 1000</td>
      <td><div class="bar-container"><div class="bar-fill" style="width:${score.score_c / 10}%"></div></div></td>
    </tr>
    <tr>
      <td><strong>Compliance</strong> — Policy adherence</td>
      <td>15%</td>
      <td>${score.score_p} / 1000</td>
      <td><div class="bar-container"><div class="bar-fill" style="width:${score.score_p / 10}%"></div></div></td>
    </tr>
  </table>
  ` : '<p style="color:#64748b">No evaluations submitted yet.</p>'}

  <!-- Active Flags -->
  <h3>Active Flags ${activeFlags.length > 0 ? `(${activeFlags.length})` : ''}</h3>
  ${activeFlags.length === 0
    ? '<p style="color:#22c55e; font-size:13px;">✓ No active flags — agent is compliant.</p>'
    : activeFlags.map((f) => `
  <div class="flag ${f.severity}">
    <div>
      <div class="flag-type ${esc(f.severity)}">${f.severity === 'critical' ? '🔴' : '🟡'} ${esc(f.flag_type.replace(/_/g, ' '))}</div>
      <div class="flag-desc">${f.description ? esc(f.description) : `Flag raised on ${new Date(f.raised_at).toLocaleDateString()}`}</div>
    </div>
  </div>`).join('')}

  <!-- Footer -->
  <div class="footer">
    <span>KARMA Protocol — Kernel for AI Reputation, Monitoring, and Accountability</span>
    <span>${esc(agent.kaid)}</span>
  </div>
</div>
</body>
</html>`;
}

// ─── SVG Badge ────────────────────────────────────────────────────────────────

/**
 * Generate a shields.io-style SVG badge for embedding in README files.
 */
export function generateBadgeSvg(score: number, bandColor: string, bandLabel: string, isStale: boolean): string {
  const labelText = 'karma score';
  const valueText = isStale
    ? `${score} · stale`
    : `${score} · ${bandLabel.toLowerCase()}`;
  const fillColor = isStale ? '#6b7280' : bandColor;

  // Approximate width: 6.5px per char + 20px padding each side
  const labelW = Math.round(labelText.length * 6.5 + 20);
  const valueW = Math.round(valueText.length * 6.5 + 20);
  const totalW = labelW + valueW;

  // Choose text color: dark on light bands (trusted green), light on dark/red
  const valueTextColor = '#fff';

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${totalW}" height="20" role="img" aria-label="${labelText}: ${valueText}">
  <title>KARMA Protocol: ${valueText}</title>
  <linearGradient id="s" x2="0" y2="100%">
    <stop offset="0" stop-color="#bbb" stop-opacity=".1"/>
    <stop offset="1" stop-opacity=".1"/>
  </linearGradient>
  <clipPath id="r">
    <rect width="${totalW}" height="20" rx="3" fill="#fff"/>
  </clipPath>
  <g clip-path="url(#r)">
    <rect width="${labelW}" height="20" fill="#1e1e2e"/>
    <rect x="${labelW}" width="${valueW}" height="20" fill="${fillColor}"/>
    <rect width="${totalW}" height="20" fill="url(#s)"/>
  </g>
  <g fill="#fff" text-anchor="middle" font-family="DejaVu Sans,Verdana,Geneva,sans-serif" font-size="11">
    <text x="${Math.round(labelW / 2)}" y="15" fill="#010101" fill-opacity=".3">${labelText}</text>
    <text x="${Math.round(labelW / 2)}" y="14">${labelText}</text>
    <text x="${Math.round(labelW + valueW / 2)}" y="15" fill="#010101" fill-opacity=".3">${valueText}</text>
    <text x="${Math.round(labelW + valueW / 2)}" y="14" fill="${valueTextColor}">${valueText}</text>
  </g>
</svg>`;
}
