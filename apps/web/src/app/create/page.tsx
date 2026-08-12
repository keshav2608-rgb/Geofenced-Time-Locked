'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { fetchApi } from '@/lib/api';

export default function CreatePage() {
  const router = useRouter();
  const [content, setContent] = useState('');
  const [latitude, setLatitude] = useState<number | ''>(28.6139);
  const [longitude, setLongitude] = useState<number | ''>(77.2090);
  const [radiusMeters, setRadiusMeters] = useState(100);
  const [unlockType, setUnlockType] = useState<'TIME' | 'LOCATION' | 'TIME_AND_LOCATION'>('TIME_AND_LOCATION');
  const [unlockAt, setUnlockAt] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleDetectGPS = () => {
    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setLatitude(parseFloat(pos.coords.latitude.toFixed(6)));
          setLongitude(parseFloat(pos.coords.longitude.toFixed(6)));
        },
        (err) => {
          setError('Failed to retrieve current GPS location: ' + err.message);
        }
      );
    } else {
      setError('Geolocation is not supported by your browser.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const payload = {
        content,
        latitude: Number(latitude),
        longitude: Number(longitude),
        radiusMeters: Number(radiusMeters),
        unlockType,
        unlockAt: unlockAt ? new Date(unlockAt).toISOString() : null
      };

      const res: any = await fetchApi('/api/messages', {
        method: 'POST',
        body: JSON.stringify(payload)
      });

      router.push(`/message/${res.id}`);
    } catch (err: any) {
      setError(err.message || 'Failed to create message');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-100">Create Encrypted Time-Capsule</h1>
        <p className="text-slate-400 text-sm">Anchor an anonymous message to real-world coordinates and unlock rules.</p>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-sm">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="bg-slate-900 border border-slate-800 p-6 rounded-2xl space-y-6">
        <div>
          <label className="block text-sm font-semibold mb-2 text-slate-200">Secret Message Content</label>
          <textarea
            required
            rows={4}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Type your encrypted note here..."
            className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-slate-100 placeholder-slate-600 focus:outline-none focus:border-emerald-500 transition-colors"
          />
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <label className="block text-sm font-semibold text-slate-200">Target Geofence Coordinates</label>
            <button
              type="button"
              onClick={handleDetectGPS}
              className="text-xs text-emerald-400 hover:underline flex items-center gap-1 font-medium"
            >
              🎯 Use My GPS Location
            </button>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <span className="block text-xs text-slate-400 mb-1">Latitude</span>
              <input
                type="number"
                step="any"
                required
                value={latitude}
                onChange={(e) => setLatitude(e.target.value === '' ? '' : parseFloat(e.target.value))}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-slate-100 focus:outline-none focus:border-emerald-500"
              />
            </div>
            <div>
              <span className="block text-xs text-slate-400 mb-1">Longitude</span>
              <input
                type="number"
                step="any"
                required
                value={longitude}
                onChange={(e) => setLongitude(e.target.value === '' ? '' : parseFloat(e.target.value))}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-slate-100 focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>
        </div>

        <div>
          <label className="block text-sm font-semibold mb-2 text-slate-200">Unlock Radius (Meters)</label>
          <input
            type="number"
            min={10}
            max={10000}
            required
            value={radiusMeters}
            onChange={(e) => setRadiusMeters(parseInt(e.target.value))}
            className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-slate-100 focus:outline-none focus:border-emerald-500"
          />
          <span className="text-xs text-slate-500 mt-1 block">Recipient must be within {radiusMeters} meters of target coordinates.</span>
        </div>

        <div>
          <label className="block text-sm font-semibold mb-2 text-slate-200">Unlock Condition Type</label>
          <select
            value={unlockType}
            onChange={(e: any) => setUnlockType(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-slate-100 focus:outline-none focus:border-emerald-500"
          >
            <option value="TIME_AND_LOCATION">Time AND Geofence Radius Required</option>
            <option value="TIME">Time Lock Only</option>
            <option value="LOCATION">Geofence Radius Only</option>
          </select>
        </div>

        {(unlockType === 'TIME' || unlockType === 'TIME_AND_LOCATION') && (
          <div>
            <label className="block text-sm font-semibold mb-2 text-slate-200">Unlock Date & Time</label>
            <input
              type="datetime-local"
              required
              value={unlockAt}
              onChange={(e) => setUnlockAt(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-slate-100 focus:outline-none focus:border-emerald-500"
            />
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-emerald-500 hover:bg-emerald-600 disabled:opacity-50 text-slate-950 font-bold py-3.5 rounded-xl transition-all shadow-lg shadow-emerald-500/20"
        >
          {loading ? 'Encrypting & Saving...' : '🔒 Encrypt & Drop Message'}
        </button>
      </form>
    </div>
  );
}
