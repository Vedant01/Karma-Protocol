'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { getScoreDetails } from '../../lib/scoring';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

export default function PublicProfilePage() {
  const params = useParams();
  const kaid = params.kaid as string;
  
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadProfile = async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/public/agents/${kaid}`);
        if (!response.ok) {
          throw new Error('Profile not found');
        }
        const profileData = await response.json();
        setData(profileData);
      } catch (err: any) {
        setError(err.message || 'Failed to load profile');
      } finally {
        setLoading(false);
      }
    };
    
    loadProfile();
  }, [kaid]);

  if (loading) {
    return <div className="flex justify-center mt-32"><div className="animate-spin w-10 h-10 border-4 border-indigo-500 border-t-transparent rounded-full"></div></div>;
  }

  if (error || !data) {
    return (
      <div className="max-w-2xl mx-auto mt-32 text-center">
        <h1 className="text-2xl font-bold text-white mb-2">Profile Not Found</h1>
        <p className="text-gray-400">The requested agent could not be found or is not active.</p>
      </div>
    );
  }

  const scoreInfo = getScoreDetails(data.score?.liveScore ?? null);

  return (
    <div className="max-w-3xl mx-auto mt-16 pb-20">
      <div className="text-center mb-12">
        <div className="inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-gradient-to-br from-gray-800 to-gray-900 border border-gray-700 shadow-2xl mb-6">
          <svg className="w-10 h-10 text-white opacity-80" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
          </svg>
        </div>
        <h1 className="text-4xl md:text-5xl font-black text-white mb-3 tracking-tight">{data.name}</h1>
        <div className="flex flex-wrap items-center justify-center gap-3 text-sm">
          <span className="text-gray-400 font-mono bg-white/5 py-1 px-3 rounded-full border border-white/10">{kaid}</span>
          <span className="text-gray-500">by</span>
          <span className="text-white font-medium">Public Profile</span>
        </div>
      </div>

      <div className="bg-gray-900/80 backdrop-blur-3xl border border-gray-800 rounded-3xl p-8 md:p-12 shadow-2xl relative overflow-hidden">
        {/* Glow effect based on score */}
        <div 
          className="absolute inset-0 opacity-10 pointer-events-none"
          style={{ background: `radial-gradient(circle at center, ${scoreInfo.color} 0%, transparent 70%)` }}
        />

        <div className="relative z-10 flex flex-col items-center">
          <h2 className="text-sm font-bold text-gray-400 uppercase tracking-[0.2em] mb-8">Official Trust Score</h2>
          
          <div className="flex items-end gap-6 mb-4">
            <span className="text-8xl md:text-[140px] font-black tracking-tighter leading-none" style={{ color: scoreInfo.color }}>
              {data.score?.liveScore ?? '—'}
            </span>
          </div>

          <div className={`mt-2 mb-12 px-6 py-2 rounded-full border ${scoreInfo.twBorder} ${scoreInfo.bgScore} font-bold tracking-wide text-lg shadow-lg`}>
            {scoreInfo.badge}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 w-full gap-4 max-w-lg mt-8 border-t border-gray-800/80 pt-8">
            <div className="bg-black/40 rounded-2xl p-5 border border-white/5">
              <div className="text-xs text-gray-500 font-semibold uppercase tracking-wider mb-1">Status</div>
              <div className="text-white font-medium flex items-center gap-2">
                {data.score?.isStale ? (
                  <><span className="w-2 h-2 rounded-full bg-red-500"></span> Stale (Evaluation Required)</>
                ) : (
                  <><span className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span> Active Tracking</>
                )}
              </div>
            </div>
            
            <div className="bg-black/40 rounded-2xl p-5 border border-white/5">
              <div className="text-xs text-gray-500 font-semibold uppercase tracking-wider mb-1">Last Evaluation</div>
              <div className="text-white font-medium">
                {data.lastEvalAt ? new Date(data.lastEvalAt).toLocaleDateString(undefined, {
                  year: 'numeric', month: 'long', day: 'numeric'
                }) : 'Never'}
              </div>
            </div>
          </div>
        </div>
      </div>
      
      <div className="mt-12 text-center text-sm text-gray-500">
        Results independently verified by the <a href="https://karmaprotocol.io" className="text-indigo-400 hover:text-indigo-300">KARMA Protocol</a>.
      </div>
    </div>
  );
}
