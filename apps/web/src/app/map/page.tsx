'use client';

import { useState } from 'react';
import Link from 'next/link';
import { fetchApi } from '@/lib/api';

export default function DiscoverMapPage() {
  const [lat, setLat] = useState<number | ''>(28.6139);
  const [lng, setLng] = useState<number | ''>(77.2090);
  const [radius, setRadius] = useState(5000);
  const [messages, setMessages] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [error, setError] = useState('');

  const handleSearch = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const data: any = await fetchApi(`/api/messages/nearby?lat=${lat}&lng=${lng}&radius=${radius}`);
      setMessages(data);
      setSearched(true);
    } catch (err: any) {
      setError(err.message || 'Failed to fetch nearby messages');
    } finally {
      setLoading(false);
    }
  };

  const handleDetectLocation = () => {
    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition((pos) => {
        setLat(parseFloat(pos.coords.latitude.toFixed(6)));
        setLng(parseFloat(pos.coords.longitude.toFixed(6)));
      });
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold text-slate-100">Discover Nearby Capsules</h1>
        <p className="text-slate-400 text-sm">Query PostGIS spatial database for location-anchored messages.</p>
      </div>

      <form onSubmit={handleSearch} className="bg-slate-900 border border-slate-800 p-6 rounded-2xl space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs text-slate-400 mb-1">Latitude</label>
            <input
              type="number"
              step="any"
              required
              value={lat}
              onChange={(e) => setLat(e.target.value === '' ? '' : parseFloat(e.target.value))}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-slate-100 text-sm focus:outline-none focus:border-emerald-500"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-400 mb-1">Longitude</label>
            <input
              type="number"
              step="any"
              required
              value={lng}
              onChange={(e) => setLng(e.target.value === '' ? '' : parseFloat(e.target.value))}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-slate-100 text-sm focus:outline-none focus:border-emerald-500"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-400 mb-1">Search Radius (Meters)</label>
            <input
              type="number"
              min={100}
              max={50000}
              required
              value={radius}
              onChange={(e) => setRadius(parseInt(e.target.value))}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-slate-100 text-sm focus:outline-none focus:border-emerald-500"
            />
          </div>
        </div>

        <div className="flex gap-3 pt-2">
          <button
            type="submit"
            disabled={loading}
            className="flex-1 bg-emerald-500 hover:bg-emerald-600 disabled:opacity-50 text-slate-950 font-bold py-2.5 rounded-xl transition-all text-sm"
          >
            {loading ? 'Searching PostGIS...' : '🔍 Search Nearby'}
          </button>
          <button
            type="button"
            onClick={handleDetectLocation}
            className="px-4 bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-medium rounded-xl transition-all"
          >
            🎯 My GPS
          </button>
        </div>
      </form>

      {error && <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-sm">{error}</div>}

      {searched && (
        <div className="space-y-4">
          <h2 className="text-lg font-bold text-slate-200">Search Results ({messages.length})</h2>

          {messages.length === 0 ? (
            <div className="p-8 text-center text-slate-500 bg-slate-900/40 border border-slate-800 rounded-2xl">
              No messages found in this area. Be the first to drop one!
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {messages.map((msg) => (
                <Link
                  key={msg.id}
                  href={`/message/${msg.id}`}
                  className="block bg-slate-900/80 border border-slate-800 hover:border-emerald-500/50 p-5 rounded-2xl transition-all group"
                >
                  <div className="flex justify-between items-start mb-3">
                    <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-slate-800 text-slate-300">
                      {msg.unlockType}
                    </span>
                    <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${msg.locked ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20' : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'}`}>
                      {msg.locked ? '🔒 Locked' : '🔓 Ready to Read'}
                    </span>
                  </div>

                  <div className="text-xs text-slate-400 space-y-1">
                    <p>Distance: <strong className="text-slate-200">{msg.distanceMeters}m away</strong></p>
                    <p>Required Radius: <strong className="text-slate-200">{msg.unlockRadiusMeters}m</strong></p>
                    {msg.unlockAt && (
                      <p>Unlocks At: <strong className="text-slate-200">{new Date(msg.unlockAt).toLocaleString()}</strong></p>
                    )}
                  </div>

                  <div className="mt-4 text-xs font-semibold text-emerald-400 group-hover:underline flex items-center gap-1">
                    Inspect Message Details &rarr;
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
