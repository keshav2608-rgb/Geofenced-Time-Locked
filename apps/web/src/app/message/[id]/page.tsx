'use client';

import { useState, useEffect, useCallback } from 'react';
import { useParams } from 'next/navigation';
import { fetchApi } from '@/lib/api';

export default function MessageDetailPage() {
  const params = useParams();
  const id = params.id as string;

  const [message, setMessage] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [userCoords, setUserCoords] = useState<{ lat?: number; lng?: number }>({});
  const [reportReason, setReportReason] = useState('HARASSMENT');
  const [reported, setReported] = useState(false);

  const loadMessage = useCallback(async (lat?: number, lng?: number) => {
    setLoading(true);
    setError('');

    try {
      let queryStr = '';
      if (lat !== undefined && lng !== undefined) {
        queryStr = `?lat=${lat}&lng=${lng}`;
      }

      const data = await fetchApi(`/api/messages/${id}${queryStr}`);
      setMessage(data);
    } catch (err: any) {
      setError(err.message || 'Failed to load message.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadMessage();
  }, [loadMessage]);

  const handleVerifyLocation = () => {
    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition((pos) => {
        const lat = parseFloat(pos.coords.latitude.toFixed(6));
        const lng = parseFloat(pos.coords.longitude.toFixed(6));
        setUserCoords({ lat, lng });
        loadMessage(lat, lng);
      }, (err) => {
        setError('GPS Error: ' + err.message);
      });
    }
  };

  const handleReport = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await fetchApi(`/api/messages/${id}/report`, {
        method: 'POST',
        body: JSON.stringify({ reason: reportReason })
      });
      setReported(true);
    } catch (err: any) {
      alert('Report failed: ' + err.message);
    }
  };

  if (loading) {
    return <div className="py-20 text-center text-slate-400">Loading & verifying authorization rules...</div>;
  }

  if (error) {
    return (
      <div className="max-w-xl mx-auto p-6 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-center space-y-4">
        <p className="font-semibold">{error}</p>
      </div>
    );
  }

  return (
    <div className="max-w-xl mx-auto space-y-6">
      <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl space-y-6">
        <div className="flex justify-between items-center border-b border-slate-800 pb-4">
          <span className="text-xs font-mono text-slate-500">ID: {message.id}</span>
          <span className={`text-xs font-bold px-3 py-1 rounded-full ${message.locked ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20' : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'}`}>
            {message.locked ? '🔒 LOCKED' : '🔓 UNLOCKED'}
          </span>
        </div>

        {message.locked ? (
          <div className="space-y-4 text-center py-6">
            <div className="text-5xl">🔒</div>
            <h2 className="text-xl font-bold text-slate-200">Message Content Protected</h2>
            <p className="text-sm text-slate-400 max-w-md mx-auto">
              This message is encrypted at rest. The server will decrypt and return plaintext only when configured unlock constraints are satisfied.
            </p>

            <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 text-left text-xs space-y-2 text-slate-300">
              <p>Condition: <strong className="text-emerald-400">{message.unlockType}</strong></p>
              <p>Required Radius: <strong className="text-emerald-400">{message.unlockRadiusMeters} meters</strong></p>
              {message.distanceMeters !== undefined && (
                <p>Your Current Distance: <strong className={message.distanceMeters <= message.unlockRadiusMeters ? 'text-emerald-400' : 'text-rose-400'}>{message.distanceMeters} meters</strong></p>
              )}
              {message.unlockAt && (
                <p>Unlocks At: <strong className="text-emerald-400">{new Date(message.unlockAt).toLocaleString()}</strong></p>
              )}
            </div>

            <button
              onClick={handleVerifyLocation}
              className="bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold px-6 py-3 rounded-xl text-sm transition-all shadow-lg shadow-emerald-500/20"
            >
              🎯 Provide Current Location & Verify
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-xs text-emerald-400 font-semibold">
              <span>✅ Decrypted Server-Side</span>
            </div>
            <div className="p-5 bg-slate-950 border border-emerald-500/30 rounded-xl text-slate-100 text-lg whitespace-pre-wrap leading-relaxed">
              {message.content}
            </div>
            <p className="text-xs text-slate-500">Created At: {new Date(message.createdAt).toLocaleString()}</p>
          </div>
        )}
      </div>

      {/* Report Section */}
      <div className="bg-slate-900/50 border border-slate-800 p-4 rounded-xl">
        <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Abuse Prevention & Moderation</h4>
        {reported ? (
          <p className="text-xs text-emerald-400 font-medium">Thank you. Report has been submitted for moderation.</p>
        ) : (
          <form onSubmit={handleReport} className="flex gap-2">
            <select
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value)}
              className="bg-slate-950 border border-slate-800 text-xs rounded-lg p-2 text-slate-300"
            >
              <option value="HARASSMENT">Harassment</option>
              <option value="THREAT">Threat</option>
              <option value="SPAM">Spam</option>
              <option value="ILLEGAL_CONTENT">Illegal Content</option>
              <option value="SEXUAL_CONTENT">Sexual Content</option>
              <option value="OTHER">Other</option>
            </select>
            <button type="submit" className="px-3 py-1.5 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-400 text-xs font-semibold rounded-lg">
              Report Message
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
