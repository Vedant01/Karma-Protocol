import Link from 'next/link';

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-black text-gray-100 font-sans selection:bg-indigo-500/30 selection:text-indigo-200">
      <nav className="border-b border-gray-900 bg-black/50 backdrop-blur-xl sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <Link href="/" className="flex items-center space-x-2">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-lg shadow-indigo-500/20">
                <span className="text-white font-bold text-xl leading-none">K</span>
              </div>
              <span className="font-bold text-xl tracking-tight text-white">KARMA Protocol</span>
            </Link>
            <div className="flex items-center space-x-8">
              <Link href="/dashboard" className="text-sm font-medium text-gray-400 hover:text-white transition-colors">
                Dashboard
              </Link>
              <Link href="/register" className="text-sm font-medium bg-white/10 hover:bg-white/20 text-white px-4 py-2 rounded-full transition-colors border border-white/10">
                Register Org
              </Link>
            </div>
          </div>
        </div>
      </nav>
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        {children}
      </main>
    </div>
  );
}
