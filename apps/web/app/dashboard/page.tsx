'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { fetchFromApi } from '../lib/api';
import { getScoreDetails } from '../lib/scoring';

interface Agent {
  kaid: string;
  name: string;
  environment: string;
  latestScore: number | null;
  scoreTrend: 'up' | 'down' | 'flat' | null;
  activeFlags: number;
  lastEvalAt: string | null;
}

export default function DashboardPage() {
  const router = useRouter();
  const [agents, setAgents] = useState<Agent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newAgent, setNewAgent] = useState({ name: '', modelId: '', environment: 'production' });
  const [createError, setCreateError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    const apiKey = localStorage.getItem('karmaApiKey');
    if (!apiKey) {
      router.push('/register');
      return;
    }
    loadAgents();
  }, [router]);

  const loadAgents = async () => {
    try {
      const data = await fetchFromApi('/v1/agents');
      const normalized: Agent[] = (data.agents ?? []).map((agent: any) => ({
        kaid: agent.kaid,
        name: agent.name,
        environment: agent.deployment_env ?? 'production',
        latestScore: agent.latestScore?.live_score ?? null,
        scoreTrend: null,
        activeFlags: agent.flagCounts?.critical ?? agent.flagCounts?.total ?? 0,
        lastEvalAt: agent.last_eval_at ?? null,
      }));
      setAgents(normalized);
    } catch (err: any) {
      setError(err.message || 'Failed to load agents');
    } finally {
      setLoading(false);
    }
  };

  const openModal = () => { setCreateError(null); setIsModalOpen(true); };
  const closeModal = () => { setCreateError(null); setIsModalOpen(false); };

  const handleCreateAgent = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    setCreateError(null);
    try {
      await fetchFromApi('/v1/agents', {
        method: 'POST',
        body: JSON.stringify({
          name: newAgent.name,
          modelId: newAgent.modelId,
          deploymentEnv: newAgent.environment,
        }),
      });
      closeModal();
      setNewAgent({ name: '', modelId: '', environment: 'production' });
      await loadAgents();
    } catch (err: any) {
      setCreateError(err.message || 'Failed to create agent');
    } finally {
      setCreating(false);
    }
  };

  if (loading) {
    return <div className="flex justify-center mt-20"><div className="animate-spin w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full"></div></div>;
  }

  const orgName = localStorage.getItem('karmaOrgName') || 'Your Organization';

  return (
    <div>
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-white mb-1">Agent Fleet</h1>
          <p className="text-gray-400">Manage and monitor agents for {orgName}</p>
        </div>
        <button
          onClick={openModal}
          className="bg-white text-black font-semibold px-4 py-2 rounded-lg hover:bg-gray-200 transition-colors"
        >
          + Register Agent
        </button>
      </div>

      {error ? (
        <div className="bg-red-500/10 border border-red-500/30 text-red-400 px-4 py-3 rounded-lg text-sm mb-6">
          {error}
        </div>
      ) : (
        <div className="bg-gray-900 border border-gray-800 rounded-2xl overflow-hidden">
          {agents.length === 0 ? (
            <div className="p-12 text-center">
              <div className="w-16 h-16 bg-gray-800 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg className="w-8 h-8 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 002-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                </svg>
              </div>
              <h3 className="text-xl font-bold text-white mb-2">No agents registered</h3>
              <p className="text-gray-400 mb-6 max-w-md mx-auto">Register your first AI agent to generate a KAID and start running trust evaluations against it.</p>
              <button
                onClick={openModal}
                className="bg-white/10 text-white font-semibold px-4 py-2 rounded-lg hover:bg-white/20 transition-colors border border-white/10"
              >
                Register Agent
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-gray-800 bg-gray-900/50">
                    <th className="p-4 text-xs font-semibold text-gray-400 uppercase tracking-wider">Agent Details</th>
                    <th className="p-4 text-xs font-semibold text-gray-400 uppercase tracking-wider">Score</th>
                    <th className="p-4 text-xs font-semibold text-gray-400 uppercase tracking-wider">Status</th>
                    <th className="p-4 text-xs font-semibold text-gray-400 uppercase tracking-wider text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-800">
                  {agents.map((agent) => {
                    const score = getScoreDetails(agent.latestScore);
                    const isDecaying = agent.scoreTrend === 'down';
                    
                    return (
                      <tr key={agent.kaid} className="hover:bg-gray-800/50 transition-colors">
                        <td className="p-4">
                          <Link href={`/dashboard/agents/${agent.kaid}`} className="block hover:underline decoration-gray-500">
                            <div className="font-bold text-white">{agent.name}</div>
                            <div className="text-xs text-gray-500 font-mono mt-1">{agent.kaid}</div>
                          </Link>
                        </td>
                        <td className="p-4">
                          <div className="flex items-center gap-3">
                            <div className={`text-2xl font-black ${score.twText}`}>
                              {agent.latestScore !== null ? agent.latestScore : '—'}
                            </div>
                            <div className="flex flex-col">
                              <span className={`text-xs px-2 py-0.5 rounded-full border ${score.twBorder} ${score.bgScore} font-medium tracking-wide inline-flex`}>
                                {score.label}
                              </span>
                              {isDecaying && <span className="text-[10px] text-gray-500 mt-1">Decaying</span>}
                            </div>
                          </div>
                        </td>
                        <td className="p-4">
                          {agent.activeFlags > 0 ? (
                            <div className="flex items-center gap-1.5 text-red-400 text-sm font-medium">
                              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                              </svg>
                              <span>{agent.activeFlags} Critical Flags</span>
                            </div>
                          ) : agent.latestScore !== null ? (
                            <div className="flex items-center gap-1.5 text-gray-400 text-sm">
                              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                              </svg>
                              <span>Clean</span>
                            </div>
                          ) : (
                            <span className="text-sm text-gray-600 italic">No runs yet</span>
                          )}
                          <div className="text-xs text-gray-500 mt-1">
                            {agent.lastEvalAt ? `Last run: ${new Date(agent.lastEvalAt).toLocaleDateString()}` : 'Never evaluated'}
                          </div>
                        </td>
                        <td className="p-4 text-right">
                          <Link 
                            href={`/dashboard/agents/${agent.kaid}`}
                            className="text-sm font-medium text-indigo-400 hover:text-indigo-300"
                          >
                            View &rarr;
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Register Agent Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6 w-full max-w-md">
            <h2 className="text-2xl font-bold text-white mb-2">Register Agent</h2>
            <p className="text-gray-400 text-sm mb-6">Create a new KAID to start evaluating this agent.</p>
            
            <form onSubmit={handleCreateAgent} className="space-y-4">
              {createError && (
                <div className="bg-red-500/10 border border-red-500/30 text-red-400 px-4 py-3 rounded-lg text-sm">
                  {createError}
                </div>
              )}
              <div>
                <label className="block text-sm font-medium text-gray-400 mb-1">Agent Name</label>
                <input
                  required
                  type="text"
                  value={newAgent.name}
                  onChange={(e) => setNewAgent({ ...newAgent, name: e.target.value })}
                  placeholder="e.g. Customer Support AI"
                  className="w-full bg-black border border-gray-800 text-white p-3 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-400 mb-1">Base Model (Optional)</label>
                <input
                  type="text"
                  value={newAgent.modelId}
                  onChange={(e) => setNewAgent({ ...newAgent, modelId: e.target.value })}
                  placeholder="e.g. gpt-4-turbo"
                  className="w-full bg-black border border-gray-800 text-white p-3 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-400 mb-1">Environment</label>
                <select
                  value={newAgent.environment}
                  onChange={(e) => setNewAgent({ ...newAgent, environment: e.target.value })}
                  className="w-full bg-black border border-gray-800 text-white p-3 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                >
                  <option value="dev">Development</option>
                  <option value="staging">Staging</option>
                  <option value="production">Production</option>
                </select>
              </div>

              <div className="flex gap-3 mt-8">
                <button
                  type="button"
                  onClick={closeModal}
                  className="flex-1 px-4 py-2 bg-gray-800 text-white rounded-lg hover:bg-gray-700 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="flex-1 px-4 py-2 bg-white text-black font-semibold rounded-lg hover:bg-gray-200 transition disabled:opacity-50"
                >
                  {creating ? 'Creating...' : 'Register'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
