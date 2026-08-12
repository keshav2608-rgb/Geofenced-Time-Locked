import './globals.css';
import Link from 'next/link';

export const metadata = {
  title: 'GeoTimeLock - Anonymous Geofenced Time-Locked Messages',
  description: 'Cryptographically protected, location and time-locked anonymous capsules.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="flex flex-col min-h-screen bg-slate-950 text-slate-100">
        <header className="border-b border-slate-800 bg-slate-900/80 backdrop-blur sticky top-0 z-50">
          <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
            <Link href="/" className="flex items-center gap-2 font-bold text-xl tracking-tight text-emerald-400">
              <span>📍⏳</span>
              <span>GeoTimeLock</span>
            </Link>
            <nav className="flex items-center gap-6 text-sm font-medium">
              <Link href="/map" className="hover:text-emerald-400 transition-colors">Discover Nearby</Link>
              <Link href="/create" className="bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-semibold px-4 py-2 rounded-lg transition-all shadow-lg shadow-emerald-500/20">
                + Create Message
              </Link>
            </nav>
          </div>
        </header>
        <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-8">
          {children}
        </main>
        <footer className="border-t border-slate-800 py-6 text-center text-xs text-slate-500">
          GeoTimeLock Privacy-First Platform • Server-Side Authorized • End-to-End Envelope Encrypted
        </footer>
      </body>
    </html>
  );
}
