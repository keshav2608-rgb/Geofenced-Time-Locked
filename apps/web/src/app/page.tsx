import Link from 'next/link';

export default function HomePage() {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center space-y-8">
      <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 text-emerald-400 text-xs font-semibold tracking-wide">
        🔒 Cryptographically Sealed & Geofenced
      </div>
      
      <h1 className="text-4xl md:text-6xl font-extrabold tracking-tight max-w-3xl leading-tight">
        Leave Messages Tied to <span className="text-emerald-400">Real-World Locations</span> and <span className="text-cyan-400">Future Time</span>
      </h1>
      
      <p className="text-slate-400 max-w-2xl text-lg">
        GeoTimeLock allows you to anchor anonymous, encrypted messages to specific geographic locations and time conditions. Unlocks occur strictly server-side only when constraints are met.
      </p>

      <div className="flex flex-col sm:flex-row gap-4 pt-4">
        <Link href="/create" className="bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold px-8 py-3.5 rounded-xl transition-all text-base shadow-lg shadow-emerald-500/25">
          Drop a Location Time Capsule
        </Link>
        <Link href="/map" className="bg-slate-900 border border-slate-700 hover:border-slate-500 text-slate-200 font-medium px-8 py-3.5 rounded-xl transition-all text-base">
          Explore Nearby Messages
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-4xl w-full pt-16 text-left">
        <div className="bg-slate-900/60 border border-slate-800 p-6 rounded-2xl">
          <div className="text-2xl mb-3">📍</div>
          <h3 className="font-bold text-lg mb-1">Geofence Lock</h3>
          <p className="text-sm text-slate-400">Messages remain encrypted until the reader is physically located within the defined radius.</p>
        </div>
        <div className="bg-slate-900/60 border border-slate-800 p-6 rounded-2xl">
          <div className="text-2xl mb-3">⏳</div>
          <h3 className="font-bold text-lg mb-1">Time Lock</h3>
          <p className="text-sm text-slate-400">Configure a future timestamp. The message cannot be decrypted by anyone before that moment.</p>
        </div>
        <div className="bg-slate-900/60 border border-slate-800 p-6 rounded-2xl">
          <div className="text-2xl mb-3">🔐</div>
          <h3 className="font-bold text-lg mb-1">Envelope Encryption</h3>
          <p className="text-sm text-slate-400">AES-256-GCM symmetric encryption protects secrets at rest in PostgreSQL/PostGIS.</p>
        </div>
      </div>
    </div>
  );
}
