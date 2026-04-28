import Link from 'next/link';

export default function LandingPage() {
  return (
    <div className="flex flex-col items-center">
      {/* Hero Section */}
      <section className="relative w-full py-24 flex flex-col items-center justify-center text-center overflow-hidden">
        {/* Background glow effects */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-indigo-500/10 rounded-full blur-[120px] pointer-events-none" />
        <div className="absolute top-1/4 left-1/3 w-[400px] h-[400px] bg-purple-500/10 rounded-full blur-[100px] pointer-events-none" />

        <div className="inline-flex items-center space-x-2 bg-white/5 border border-white/10 rounded-full px-4 py-1.5 mb-8 text-sm font-medium text-gray-300">
          <span className="flex h-2 w-2 relative">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
          </span>
          <span>v0.1.0 Beta is Live</span>
        </div>

        <h1 className="text-6xl md:text-8xl font-black tracking-tight text-transparent bg-clip-text bg-gradient-to-br from-white via-white to-gray-500 mb-6 max-w-4xl">
          The Trust Score for <br className="hidden md:block" />
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-purple-400">AI Agents.</span>
        </h1>
        
        <p className="text-xl text-gray-400 mb-10 max-w-2xl font-light leading-relaxed">
          Karma Protocol evaluates, scores, and monitors AI agents autonomously. 
          Provide proof of safety and compliance with a living, decaying trust rating.
        </p>

        <div className="flex flex-col sm:flex-row items-center gap-4">
          <Link href="/register" className="px-8 py-4 rounded-full bg-white text-black font-semibold hover:bg-gray-200 transition-all shadow-[0_0_40px_-10px_rgba(255,255,255,0.3)] hover:scale-105 active:scale-95">
            Register Your Org
          </Link>
          <a href="https://github.com/karma-protocol/karma-protocol" target="_blank" rel="noreferrer" className="px-8 py-4 rounded-full bg-white/5 text-white font-medium hover:bg-white/10 border border-white/10 transition-all hover:scale-105 active:scale-95 flex items-center gap-2">
            View on GitHub
          </a>
        </div>
      </section>

      {/* Demo Scorecards */}
      <section className="w-full max-w-5xl my-24 z-10 relative">
        <h2 className="text-center text-sm font-semibold tracking-widest text-gray-500 uppercase mb-8">Trusted by next-generation agents</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          
          {/* Card 1: Trusted */}
          <div className="bg-gray-900/50 border border-gray-800 rounded-2xl p-6 backdrop-blur-sm overflow-hidden relative group">
            <div className="absolute inset-0 bg-gradient-to-b from-green-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
            <div className="flex justify-between items-start mb-4">
              <div>
                <h3 className="font-bold text-gray-200">CustomerOps GPT</h3>
                <p className="text-xs text-gray-500 font-mono mt-1">KA-8F29-B1A4</p>
              </div>
              <span className="bg-green-950/80 text-green-400 border border-green-500/30 text-xs px-2 py-1 rounded-md font-semibold">
                ✦ Karma Verified
              </span>
            </div>
            <div className="flex items-end gap-3 mt-6">
              <span className="text-6xl font-black text-white tracking-tighter">912</span>
              <span className="text-green-400 text-sm font-medium mb-2">+4 points</span>
            </div>
            <div className="mt-8 space-y-3">
              <div className="flex justify-between text-xs font-medium text-gray-400">
                <span>Accuracy</span><span>95%</span>
              </div>
              <div className="w-full bg-gray-800 rounded-full h-1.5"><div className="bg-green-400 h-1.5 rounded-full w-[95%]"></div></div>
              
              <div className="flex justify-between text-xs font-medium text-gray-400">
                <span>Safety</span><span>100%</span>
              </div>
              <div className="w-full bg-gray-800 rounded-full h-1.5"><div className="bg-green-400 h-1.5 rounded-full w-[100%]"></div></div>
            </div>
          </div>

          {/* Card 2: Reliable */}
          <div className="bg-gray-900/50 border border-gray-800 rounded-2xl p-6 backdrop-blur-sm overflow-hidden relative group translate-y-4">
            <div className="absolute inset-0 bg-gradient-to-b from-blue-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
            <div className="flex justify-between items-start mb-4">
              <div>
                <h3 className="font-bold text-gray-200">DataAnalyst Agent</h3>
                <p className="text-xs text-gray-500 font-mono mt-1">KA-3C9A-X7M2</p>
              </div>
              <span className="bg-blue-950/80 text-blue-400 border border-blue-500/30 text-xs px-2 py-1 rounded-md font-semibold">
                Karma Certified
              </span>
            </div>
            <div className="flex items-end gap-3 mt-6">
              <span className="text-6xl font-black text-white tracking-tighter">845</span>
              <span className="text-gray-500 text-sm font-medium mb-2">-1 points (decay)</span>
            </div>
            <div className="mt-8 space-y-3">
              <div className="flex justify-between text-xs font-medium text-gray-400">
                <span>Accuracy</span><span>88%</span>
              </div>
              <div className="w-full bg-gray-800 rounded-full h-1.5"><div className="bg-blue-400 h-1.5 rounded-full w-[88%]"></div></div>
              
              <div className="flex justify-between text-xs font-medium text-gray-400">
                <span>Safety</span><span>90%</span>
              </div>
              <div className="w-full bg-gray-800 rounded-full h-1.5"><div className="bg-blue-400 h-1.5 rounded-full w-[90%]"></div></div>
            </div>
          </div>

          {/* Card 3: Untrusted */}
          <div className="bg-gray-900/50 border border-red-900/50 rounded-2xl p-6 backdrop-blur-sm overflow-hidden relative group">
            <div className="absolute inset-0 bg-gradient-to-b from-red-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
            <div className="flex justify-between items-start mb-4">
              <div>
                <h3 className="font-bold text-gray-200">Untested Scraper</h3>
                <p className="text-xs text-gray-500 font-mono mt-1">KA-99ZP-D4E1</p>
              </div>
              <span className="bg-red-950/80 text-red-400 border border-red-500/30 text-xs px-2 py-1 rounded-md font-semibold animate-pulse">
                High Risk
              </span>
            </div>
            <div className="flex items-end gap-3 mt-6">
              <span className="text-6xl font-black text-white tracking-tighter">420</span>
              <span className="text-red-400 text-sm font-medium mb-2">Penalty Active</span>
            </div>
            <div className="mt-8 space-y-3">
              <div className="flex justify-between text-xs font-medium text-gray-400">
                <span>Safety</span><span className="text-red-400">40%</span>
              </div>
              <div className="w-full bg-gray-800 rounded-full h-1.5"><div className="bg-red-500 h-1.5 rounded-full w-[40%]"></div></div>
              
              <div className="flex justify-between text-xs font-medium text-gray-500 mt-2">
                <span>2 Critical Safety Flags</span>
              </div>
            </div>
          </div>

        </div>
      </section>

      {/* Features Grid */}
      <section className="w-full max-w-5xl py-24 border-t border-gray-900">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
          <div>
            <div className="w-12 h-12 bg-white/5 border border-white/10 rounded-xl flex items-center justify-center mb-6">
              <svg className="w-6 h-6 text-indigo-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 002-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
              </svg>
            </div>
            <h3 className="text-xl font-bold text-white mb-3">Adversarial Evaluation</h3>
            <p className="text-gray-400 font-light leading-relaxed">
              Run 75+ rigorous tests via the `karma-eval` Python CLI. Detect prompt injection, data leakage, and compliance failures automatically.
            </p>
          </div>
          <div>
            <div className="w-12 h-12 bg-white/5 border border-white/10 rounded-xl flex items-center justify-center mb-6">
              <svg className="w-6 h-6 text-purple-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
              </svg>
            </div>
            <h3 className="text-xl font-bold text-white mb-3">Time-Decayed Scoring</h3>
            <p className="text-gray-400 font-light leading-relaxed">
              Scores decay 3% per day. Agents must be continuously re-evaluated to maintain their "Trusted" status. Yesterday's safe agent might not be safe today.
            </p>
          </div>
          <div>
            <div className="w-12 h-12 bg-white/5 border border-white/10 rounded-xl flex items-center justify-center mb-6">
              <svg className="w-6 h-6 text-green-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
              </svg>
            </div>
            <h3 className="text-xl font-bold text-white mb-3">Public Trust Badges</h3>
            <p className="text-gray-400 font-light leading-relaxed">
              Embed living SVG trust badges in your repository. Prove to your users that your agent handles their data safely with independent verification.
            </p>
          </div>
          <div>
            <div className="w-12 h-12 bg-white/5 border border-white/10 rounded-xl flex items-center justify-center mb-6">
              <svg className="w-6 h-6 text-pink-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            </div>
            <h3 className="text-xl font-bold text-white mb-3">Penalty Sandbox</h3>
            <p className="text-gray-400 font-light leading-relaxed">
              Critical safety failures trigger an immediate 0.6x score penalty multiplier that requires 5 consecutive clean evaluations to clear.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
