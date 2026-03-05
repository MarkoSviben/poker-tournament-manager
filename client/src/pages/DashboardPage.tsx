import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';

interface Tournament {
  id: number;
  name: string;
  status: string;
  gtd: number;
  buyin_amount: number;
  created_at: string;
}

export default function DashboardPage() {
  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get<Tournament[]>('/tournaments').then(setTournaments).finally(() => setLoading(false));
  }, []);

  const statusColors: Record<string, string> = {
    registration: 'bg-blue-500/10 text-blue-400 border border-blue-500/20',
    running: 'bg-green-500/10 text-green-400 border border-green-500/20',
    paused: 'bg-yellow-500/10 text-yellow-400 border border-yellow-500/20',
    finished: 'bg-gray-500/10 text-gray-400 border border-gray-500/20',
  };

  const formatMoney = (cents: number) => `$${(cents / 100).toFixed(2)}`;

  if (loading) return <div className="p-8 text-center text-gray-500">Loading...</div>;

  return (
    <div className="max-w-7xl mx-auto p-6 animate-[fadeIn_0.3s_ease-out]">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-white">Tournaments</h1>
          <p className="text-sm text-gray-500 mt-1">{tournaments.length} total</p>
        </div>
        <Link
          to="/tournaments/new"
          className="bg-[var(--casino-gold)] text-[var(--casino-dark)] px-5 py-2.5 rounded-xl font-bold text-sm hover:bg-[var(--casino-gold-light)] transition-all shadow-lg hover:shadow-[0_0_30px_rgba(212,175,55,0.2)] hover:scale-[1.02] active:scale-[0.98] uppercase tracking-wider"
        >
          + New Tournament
        </Link>
      </div>

      {tournaments.length === 0 ? (
        <div className="text-center py-20">
          <div className="text-gray-600 text-5xl mb-4">♠</div>
          <p className="text-gray-500 text-lg mb-4">No tournaments yet</p>
          <Link to="/tournaments/new" className="text-[var(--casino-gold)] hover:text-[var(--casino-gold-light)] transition-colors text-sm font-medium">
            Create your first tournament
          </Link>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {tournaments.map(t => (
            <Link
              key={t.id}
              to={t.status === 'registration' ? `/tournaments/${t.id}/lobby` :
                  t.status === 'finished' ? `/tournaments/${t.id}/lobby` :
                  `/tournaments/${t.id}/live`}
              className="bg-[var(--casino-green)]/60 backdrop-blur-sm rounded-2xl p-5 border border-white/[0.06] hover:border-[var(--casino-gold)]/30 transition-all group shadow-[0_4px_20px_rgba(0,0,0,0.3)] hover:shadow-[0_8px_30px_rgba(0,0,0,0.4)] hover:-translate-y-0.5"
            >
              <div className="flex items-start justify-between mb-3">
                <h3 className="font-semibold text-white group-hover:text-[var(--casino-gold)] transition-colors">
                  {t.name}
                </h3>
                <span className={`text-xs px-2.5 py-1 rounded-lg font-medium ${statusColors[t.status] || ''}`}>
                  {t.status}
                </span>
              </div>
              <div className="text-sm text-gray-400 space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-gray-500">Buy-in</span>
                  <span className="text-white font-medium">{formatMoney(t.buyin_amount)}</span>
                </div>
                {t.gtd > 0 && (
                  <div className="flex justify-between">
                    <span className="text-gray-500">GTD</span>
                    <span className="text-[var(--casino-gold)] font-medium">{formatMoney(t.gtd)}</span>
                  </div>
                )}
                <div className="pt-2 border-t border-white/5 text-xs text-gray-600">
                  {new Date(t.created_at).toLocaleDateString()}
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
