'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { fetchFromApi } from '../lib/api';

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [apiKeyData, setApiKeyData] = useState<{ orgId: string; apiKey: string } | null>(null);
  const [copied, setCopied] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const data = await fetchFromApi('/v1/orgs', {
        method: 'POST',
        body: JSON.stringify({ name, email }),
      });
      
      setApiKeyData({ orgId: data.org.id, apiKey: data.apiKey });
      localStorage.setItem('karmaApiKey', data.apiKey);
      localStorage.setItem('karmaOrgName', data.org.name);
    } catch (err: any) {
      setError(err.message || 'Failed to register organization');
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = () => {
    if (apiKeyData) {
      navigator.clipboard.writeText(apiKeyData.apiKey);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  if (apiKeyData) {
    return (
      <div className="max-w-2xl mx-auto mt-24">
        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-8 backdrop-blur-xl relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-green-400 to-emerald-500"></div>
          
          <div className="w-16 h-16 bg-green-500/10 rounded-full flex items-center justify-center mb-6">
            <svg className="w-8 h-8 text-green-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          </div>
          
          <h1 className="text-3xl font-bold text-white mb-2">Registration Complete!</h1>
          <p className="text-gray-400 mb-8 border-b border-gray-800 pb-8">
            Your organization has been created. You can now register agents and submit evaluations.
          </p>

          <div className="bg-amber-500/10 border border-amber-500/30 rounded-lg p-4 mb-8 flex gap-3">
            <svg className="w-6 h-6 text-amber-500 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            <div>
              <h3 className="text-amber-500 font-semibold mb-1">Save your API Key securely</h3>
              <p className="text-amber-500/80 text-sm">This is the only time your API key will be shown. We do not store the plain text key. If you lose it, you will need to register a new organization.</p>
            </div>
          </div>

          <div className="mb-8">
            <label className="block text-sm font-medium text-gray-400 mb-2">Your API Key</label>
            <div className="flex relative">
              <input
                type="text"
                readOnly
                value={apiKeyData.apiKey}
                className="w-full bg-black border border-gray-800 text-green-400 font-mono py-3 px-4 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500 selection:bg-green-500/30"
              />
              <button
                onClick={handleCopy}
                className="absolute right-2 top-2 bg-gray-800 hover:bg-gray-700 text-white px-4 py-1.5 rounded-md text-sm font-medium transition-colors"
              >
                {copied ? 'Copied!' : 'Copy'}
              </button>
            </div>
          </div>

          <div className="flex gap-4">
            <button
              onClick={() => router.push('/dashboard')}
              className="flex-1 bg-white text-black font-semibold py-3 px-4 rounded-lg hover:bg-gray-200 transition-colors"
            >
              Go to Dashboard
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto mt-24">
      <div className="text-center mb-10">
        <h1 className="text-4xl font-bold text-white mb-3">Register Organization</h1>
        <p className="text-gray-400">Get your API key to start evaluating AI agents.</p>
      </div>

      <form onSubmit={handleSubmit} className="bg-gray-900 border border-gray-800 rounded-2xl p-8 backdrop-blur-xl">
        {error && (
          <div className="bg-red-500/10 border border-red-500/30 text-red-400 px-4 py-3 rounded-lg text-sm mb-6">
            {error}
          </div>
        )}

        <div className="space-y-6">
          <div>
            <label htmlFor="name" className="block text-sm font-medium text-gray-400 mb-2">Organization Name</label>
            <input
              id="name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full bg-black border border-gray-800 text-white py-3 px-4 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500 transition-all"
              placeholder="Acme Corp"
            />
          </div>

          <div>
            <label htmlFor="email" className="block text-sm font-medium text-gray-400 mb-2">Admin Email</label>
            <input
              id="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-black border border-gray-800 text-white py-3 px-4 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500 transition-all"
              placeholder="admin@acmecorp.com"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-white text-black font-semibold py-3 px-4 rounded-lg hover:bg-gray-200 transition-all disabled:opacity-50 disabled:cursor-not-allowed mt-4"
          >
            {loading ? 'Registering...' : 'Generate API Key'}
          </button>
        </div>
      </form>
    </div>
  );
}
