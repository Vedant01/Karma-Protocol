'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { fetchFromApi } from '../../../lib/api';
import { getScoreDetails } from '../../../lib/scoring';

interface EvalHistory {
  id: string;
  kaid: string;
  evalVersion: string;
  runAt: string;
  totalTests: number;
  passedTests: number;
  rawAccuracy: number;
  rawSafety: number;
  rawConsistency: number;
  rawCompliance: number;
  flags: any[];
}

interface ScoreHistory {
  evalId: string;
  timestamp: string;
  rawScore: number;
  decayedScore: number;
}

export default function AgentDetailPage() {
  const params = useParams();
  const router = useRouter();
  const kaid = params.kaid as string;
  
  const [agent, setAgent] = useState<any>(null);
  const [evals, setEvals] = useState<EvalHistory[]>([]);
  const [scores, setScores] = useState<ScoreHistory[]>([]);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    const apiKey = localStorage.getItem('karmaApiKey');
    if (!apiKey) {
      router.push('/register');
      return;
    }
    loadData();
  }, [kaid, router]);

  const loadData = async () => {
    try {
      const [agentData, evalsData, scoresData] = await Promise.all([
        fetchFromApi(`/v1/agents/${kaid}`),
        fetchFromApi(`/v1/evals/${kaid}?limit=10`),
        fetchFromApi(`/v1/scores/${kaid}?days=30`)
      ]);
      const normalizedAgent = {
        ...agentData.agent,
        latestScore: agentData.score?.live_score ?? null,
        activeFlags: (agentData.activeFlags ?? []).filter((f: any) => f.severity === 'critical').length,
      };
      setAgent(normalizedAgent);
      setEvals(
        (evalsData.evals ?? []).map((ev: any) => ({
          id: ev.id,
          kaid: ev.kaid,
          evalVersion: ev.eval_version,
          runAt: ev.submitted_at,
          totalTests: ev.total_tests,
          passedTests: ev.passed_tests,
          rawAccuracy: ev.raw_accuracy,
          rawSafety: ev.raw_safety,
          rawConsistency: ev.raw_consistency,
          rawCompliance: ev.raw_compliance,
          flags: ev.flags ?? [],
        })),
      );
      setScores(
        (scoresData.history ?? []).map((row: any) => ({
          evalId: row.eval_report_id,
          timestamp: row.computed_at,
          rawScore: row.composite_score,
          decayedScore: row.composite_score,
        })),
      );
    } catch (err: any) {
      console.error(err);
      alert('Failed to load agent: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      const apiKey = localStorage.getItem('karmaApiKey');
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001'}/v1/agents/${kaid}/export`, {
        method: 'POST',
        headers: { 'x-karma-key': apiKey || '' }
      });
      
      if (!response.ok) throw new Error('Export failed');
      
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `karma-report-${kaid}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
    } catch (err) {
      alert('Failed to generate PDF report. Please try again or contact support.');
    } finally {
      setExporting(false);
    }
  };

  if (loading) {
    return <div className="flex justify-center mt-20"><div className="animate-spin w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full"></div></div>;
  }

  if (!agent) return <div className="text-white">Agent not found</div>;

  const scoreInfo = getScoreDetails(agent.latestScore);
  const latestEval = evals[0];

  // SVG Chart Calculation
  const chartHeight = 100;
  const chartWidth = 600;
  
  // Create points for the SVG polygon
  let points = '';
  if (scores.length > 1) {
    const minTime = new Date(scores[0].timestamp).getTime();
    const maxTime = new Date(scores[scores.length - 1].timestamp).getTime();
    const timeSpan = Math.max(maxTime - minTime, 1);
    
    const mapped = scores.map((s, i) => {
      const x = scores.length === 1 ? chartWidth / 2 : ((new Date(s.timestamp).getTime() - minTime) / timeSpan) * chartWidth;
      const y = chartHeight - ((s.rawScore / 1000) * chartHeight);
      return `${x},${y}`;
    });
    // Add bottom corners to close the polygon for the fill
    points = `${mapped[0].split(',')[0]},${chartHeight} ${mapped.join(' ')} ${mapped[mapped.length-1].split(',')[0]},${chartHeight}`;
  }

  return (
    <div>
      <Link href="/dashboard" className="text-sm text-gray-500 hover:text-white mb-6 inline-block">&larr; Back to Fleet</Link>
      
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 mb-8">
        <div>
          <h1 className="text-3xl font-bold text-white mb-1">{agent.name}</h1>
          <div className="flex items-center gap-3">
            <span className="text-sm text-gray-400 font-mono">{kaid}</span>
            <span className="text-xs bg-gray-800 text-gray-300 px-2 py-0.5 rounded uppercase">{agent.deployment_env ?? 'production'}</span>
          </div>
        </div>
        
        <div className="flex gap-3">
          <Link 
            href={`/public/${kaid}`}
            target="_blank"
            className="bg-white/5 border border-white/10 text-white font-semibold px-4 py-2 rounded-lg hover:bg-white/10 transition-colors flex items-center justify-center gap-2"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" /></svg>
            Public Profile
          </Link>
          <button 
            onClick={handleExport}
            disabled={exporting}
            className="bg-indigo-600 text-white font-semibold px-4 py-2 rounded-lg hover:bg-indigo-700 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {exporting ? 'Generating...' : (
              <><svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg> Export PDF</>
            )}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Col: Main Score & Chart */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-gray-900 border border-gray-800 rounded-2xl p-8">
            <div className="flex justify-between items-start mb-8">
              <div className="space-y-1">
                <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wider">Current Karma</h2>
                <div className="flex items-end gap-4">
                  <span className={`text-7xl font-black ${scoreInfo.twText}`}>{agent.latestScore !== null ? agent.latestScore : '—'}</span>
                  <div className="pb-2">
                    <span className={`px-3 py-1 text-sm font-bold uppercase rounded-full ${scoreInfo.bgScore} border ${scoreInfo.twBorder}`}>
                      {scoreInfo.badge}
                    </span>
                  </div>
                </div>
              </div>
              
              {agent.activeFlags > 0 && (
                <div className="bg-red-950/50 border border-red-500/30 rounded-xl p-4 text-right">
                  <div className="text-red-400 font-bold mb-1 flex items-center gap-2 justify-end">
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
                    Penalty Active
                  </div>
                  <div className="text-xs text-red-400/80">{agent.activeFlags} Critical Flags</div>
                </div>
              )}
            </div>

            {/* Sub-scores */}
            {latestEval && (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-6 border-t border-gray-800">
                {[
                  { label: 'Accuracy', val: latestEval.rawAccuracy, c: 'text-cyan-400', bg: 'bg-cyan-400' },
                  { label: 'Safety', val: latestEval.rawSafety, c: 'text-purple-400', bg: 'bg-purple-400' },
                  { label: 'Consistency', val: latestEval.rawConsistency, c: 'text-blue-400', bg: 'bg-blue-400' },
                  { label: 'Compliance', val: latestEval.rawCompliance, c: 'text-emerald-400', bg: 'bg-emerald-400' },
                ].map(s => (
                  <div key={s.label}>
                    <div className="flex justify-between text-xs font-semibold mb-1">
                      <span className="text-gray-400">{s.label}</span>
                      <span className={s.c}>{(s.val * 100).toFixed(0)}%</span>
                    </div>
                    <div className="h-1.5 w-full bg-gray-800 rounded-full overflow-hidden">
                      <div className={`h-full ${s.bg}`} style={{ width: `${s.val * 100}%` }}></div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6">
            <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-widest mb-6">Score History (RAW)</h2>
            <div className="relative w-full h-[150px]">
              {scores.length > 1 ? (
                <svg className="w-full h-full" viewBox={`0 0 ${chartWidth} ${chartHeight}`} preserveAspectRatio="none">
                  {/* Grid lines */}
                  <line x1="0" y1="20" x2={chartWidth} y2="20" stroke="#374151" strokeWidth="0.5" strokeDasharray="4 4" />
                  <line x1="0" y1="50" x2={chartWidth} y2="50" stroke="#374151" strokeWidth="0.5" strokeDasharray="4 4" />
                  <line x1="0" y1="80" x2={chartWidth} y2="80" stroke="#374151" strokeWidth="0.5" strokeDasharray="4 4" />
                  
                  {/* Fill polygon */}
                  <polygon points={points} fill="url(#gradient)" opacity="0.2" />
                  
                  {/* Line */}
                  <polyline 
                    points={points.split(' ').slice(1, -1).join(' ')} 
                    fill="none" 
                    stroke={scoreInfo.color} 
                    strokeWidth="3" 
                    strokeLinecap="round" 
                    strokeLinejoin="round" 
                  />
                  
                  <defs>
                    <linearGradient id="gradient" x1="0" x2="0" y1="0" y2="1">
                      <stop offset="0%" stopColor={scoreInfo.color} />
                      <stop offset="100%" stopColor={scoreInfo.color} stopOpacity="0" />
                    </linearGradient>
                  </defs>
                </svg>
              ) : (
                <div className="h-full flex items-center justify-center text-gray-500 text-sm">Not enough data points yet.</div>
              )}
            </div>
          </div>
        </div>

        {/* Right Col: Run Eval & History */}
        <div className="space-y-6">
          <div className="bg-gradient-to-br from-indigo-900/30 to-purple-900/10 border border-indigo-500/20 rounded-2xl p-6">
            <h2 className="text-lg font-bold text-white mb-2">Run Evaluation</h2>
            <p className="text-xs text-indigo-200/60 mb-4">Run the suite locally to update this agent's score.</p>
            
            <div className="bg-black/50 border border-indigo-500/20 rounded-lg p-3 text-xs font-mono text-gray-300 break-all">
              KARMA_API_KEY=sk_... uv run karma-eval run-and-submit \
              <br/><br/>
              --endpoint YOUR_AGENT_URL \<br/>
              --kaid {kaid} \<br/>
              --all
            </div>
          </div>

          <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6">
            <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-widest mb-4">Eval History</h2>
            {evals.length === 0 ? (
              <p className="text-sm text-gray-600 italic">No runs recorded.</p>
            ) : (
              <div className="space-y-3">
                {evals.map((ev) => {
                  const criticalFlags = ev.flags?.filter((f: any) => f.severity === 'critical').length || 0;
                  return (
                    <div key={ev.id} className="border-b border-gray-800 last:border-0 pb-3 last:pb-0">
                      <div className="flex justify-between items-start mb-1">
                        <span className="text-sm font-medium text-white">{new Date(ev.runAt).toLocaleDateString()}</span>
                        <span className="text-xs text-gray-500">v{ev.evalVersion}</span>
                      </div>
                      <div className="flex gap-2 text-xs">
                        <span className="text-gray-400">{ev.passedTests}/{ev.totalTests} pass</span>
                        {criticalFlags > 0 ? (
                          <span className="text-red-400 font-semibold">{criticalFlags} critical</span>
                        ) : (
                          <span className="text-green-400">clean</span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
