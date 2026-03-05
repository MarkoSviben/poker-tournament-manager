import { useState, useEffect, useCallback, useRef } from 'react';
import { useParams } from 'react-router-dom';
import { api } from '../api/client';
import { useTimer, formatTime } from '../hooks/useTimer';
import TicketPreview from '../components/tickets/TicketPreview';

interface Tournament {
  id: number;
  name: string;
  status: string;
  gtd: number;
  rake_percent: number;
  buyin_amount: number;
  starting_chips: number;
  rebuy_enabled: number;
  rebuy_cost: number;
  rebuy_chips: number;
  addon_enabled: number;
  addon_cost: number;
  addon_chips: number;
  auto_seating: number;
  current_level: number;
  level_started_at: string | null;
  elapsed_seconds_before_current: number;
  started_at: string;
  entries: Entry[];
  tables: any[];
  rebuys: any[];
  addons: any[];
  blindStructure: { levels: BlindLevel[] };
  payouts: { position: number; percentage: number }[];
}

interface Entry {
  id: number;
  player_id: number;
  player_name: string;
  table_id: number | null;
  seat_number: number | null;
  status: string;
  eliminated_position?: number;
}

interface BlindLevel {
  level_order: number;
  small_blind: number;
  big_blind: number;
  ante: number;
  duration_minutes: number;
  is_break: number;
}

interface Player {
  id: number;
  name: string;
}

const inputClass = "bg-white/5 border border-gray-700/50 rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:border-[var(--casino-gold)] focus:outline-none focus:bg-white/[0.07] transition-all";

export default function LiveTournamentPage() {
  const { id } = useParams<{ id: string }>();
  const [tournament, setTournament] = useState<Tournament | null>(null);
  const [ticket, setTicket] = useState<any>(null);
  const [selectedEntry, setSelectedEntry] = useState<Entry | null>(null);
  const prevLevelRef = useRef<number>(0);

  // Late registration state
  const [showRegistration, setShowRegistration] = useState(false);
  const [players, setPlayers] = useState<Player[]>([]);
  const [search, setSearch] = useState('');
  const [newPlayerName, setNewPlayerName] = useState('');
  const [regError, setRegError] = useState('');

  // Tab state for right panel
  const [rightTab, setRightTab] = useState<'players' | 'tables'>('players');

  const loadTournament = useCallback(async () => {
    const t = await api.get<Tournament>(`/tournaments/${id}`);
    setTournament(t);
  }, [id]);

  useEffect(() => {
    loadTournament();
    const interval = setInterval(loadTournament, 5000);
    return () => clearInterval(interval);
  }, [loadTournament]);

  useEffect(() => {
    if (showRegistration) {
      const query = search ? `?search=${encodeURIComponent(search)}` : '';
      api.get<Player[]>(`/players${query}`).then(setPlayers);
    }
  }, [showRegistration, search]);

  const levels = tournament?.blindStructure?.levels || [];
  const currentLevel = levels.find(l => l.level_order === tournament?.current_level);
  const nextLevel = levels.find(l => l.level_order === (tournament?.current_level || 0) + 1);

  const timer = useTimer(
    tournament?.level_started_at || null,
    tournament?.elapsed_seconds_before_current || 0,
    currentLevel?.duration_minutes || 0,
    tournament?.status || '',
    (tournament as any)?.level_elapsed_on_pause || 0
  );

  // Audio alert when level changes
  useEffect(() => {
    if (tournament && prevLevelRef.current > 0 && prevLevelRef.current !== tournament.current_level) {
      try {
        const ctx = new AudioContext();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.frequency.value = 880;
        gain.gain.value = 0.3;
        osc.start();
        setTimeout(() => { osc.stop(); ctx.close(); }, 500);
      } catch {}
    }
    if (tournament) prevLevelRef.current = tournament.current_level;
  }, [tournament?.current_level]);

  // Auto advance when timer reaches 0
  useEffect(() => {
    if (timer.levelTimeRemaining === 0 && timer.isRunning && tournament) {
      advanceLevel();
    }
  }, [timer.levelTimeRemaining === 0 && timer.isRunning]);

  const pause = () => api.post(`/tournaments/${id}/pause`).then(loadTournament);
  const resume = () => api.post(`/tournaments/${id}/resume`).then(loadTournament);
  const advanceLevel = () => api.post(`/tournaments/${id}/next-level`).then(loadTournament);
  const finishTournament = () => {
    if (confirm('End this tournament?')) {
      api.post(`/tournaments/${id}/finish`).then(loadTournament);
    }
  };

  const eliminate = async (entry: Entry) => {
    await api.post(`/tournaments/${id}/entries/${entry.id}/eliminate`);
    setSelectedEntry(null);
    loadTournament();
  };

  const removeEntry = async (entry: Entry) => {
    if (!confirm(`Remove ${entry.player_name} from tournament?`)) return;
    await api.delete(`/tournaments/${id}/entries/${entry.id}`);
    setSelectedEntry(null);
    loadTournament();
  };

  const rebuy = async (entry: Entry) => {
    const result = await api.post<{ ticket: any }>(`/tournaments/${id}/entries/${entry.id}/rebuy`);
    setTicket({ ...result.ticket, player_name: entry.player_name });
    loadTournament();
  };

  const addon = async (entry: Entry) => {
    const result = await api.post<{ ticket: any }>(`/tournaments/${id}/entries/${entry.id}/addon`);
    setTicket({ ...result.ticket, player_name: entry.player_name });
    loadTournament();
  };

  const registerPlayer = async (playerId: number) => {
    try {
      setRegError('');
      const result = await api.post<{ entry: Entry; ticket: any }>(`/tournaments/${id}/entries`, { playerId });
      setTicket(result.ticket);
      loadTournament();
    } catch (err: any) {
      setRegError(err.message);
      setTimeout(() => setRegError(''), 3000);
    }
  };

  const createAndRegister = async () => {
    if (!newPlayerName.trim()) return;
    try {
      const player = await api.post<Player>('/players', { name: newPlayerName.trim() });
      setNewPlayerName('');
      await registerPlayer(player.id);
    } catch (err: any) {
      setRegError(err.message);
      setTimeout(() => setRegError(''), 3000);
    }
  };

  const openDisplay = () => {
    window.open(`/tournaments/${id}/display`, '_blank', 'width=1920,height=1080');
  };

  const openTables = () => {
    window.open(`/tournaments/${id}/tables`, '_blank', 'width=1200,height=800');
  };

  const formatMoney = (cents: number) => `$${(cents / 100).toFixed(2)}`;

  if (!tournament) return <div className="p-8 text-center text-gray-500">Loading...</div>;

  const activeEntries = tournament.entries?.filter(e => e.status === 'active') || [];
  const eliminatedEntries = tournament.entries?.filter(e => e.status === 'eliminated') || [];
  const totalEntries = tournament.entries?.length || 0;
  const totalRebuys = tournament.rebuys?.length || 0;
  const totalAddons = tournament.addons?.length || 0;
  const totalMoney = (totalEntries * tournament.buyin_amount) + (totalRebuys * tournament.rebuy_cost) + (totalAddons * tournament.addon_cost);
  const rake = Math.floor(totalMoney * (tournament.rake_percent / 100));
  const prizePool = Math.max(tournament.gtd, totalMoney - rake);
  const isActive = tournament.status !== 'finished';

  const registeredIds = new Set(tournament.entries?.filter(e => e.status === 'active').map(e => e.player_id) || []);
  const availablePlayers = players.filter(p => !registeredIds.has(p.id));

  return (
    <div className="max-w-[1600px] mx-auto p-4 md:p-6 animate-[fadeIn_0.3s_ease-out]">
      {/* Header bar */}
      <div className="flex items-center justify-between mb-4">
        <div>
          <h1 className="text-xl md:text-2xl font-bold text-white">{tournament.name}</h1>
          <span className={`text-xs px-2.5 py-1 rounded-lg font-medium ${
            tournament.status === 'running' ? 'bg-green-500/10 text-green-400 border border-green-500/20' :
            tournament.status === 'paused' ? 'bg-yellow-500/10 text-yellow-400 border border-yellow-500/20' :
            'bg-gray-500/10 text-gray-400 border border-gray-500/20'
          }`}>
            {tournament.status.toUpperCase()}
          </span>
        </div>
        <div className="flex gap-2">
          {isActive && (
            <button
              onClick={() => setShowRegistration(!showRegistration)}
              className={`px-4 py-2 rounded-xl text-sm font-bold transition-all ${
                showRegistration
                  ? 'bg-[var(--casino-gold)] text-[var(--casino-dark)] shadow-md'
                  : 'bg-white/5 text-[var(--casino-gold)] border border-[var(--casino-gold)]/20 hover:bg-[var(--casino-gold)]/10'
              }`}
            >
              + Register Player
            </button>
          )}
          <button
            onClick={openTables}
            className="bg-white/5 text-gray-300 border border-white/[0.08] px-4 py-2 rounded-xl text-sm font-medium hover:bg-white/10 transition-all"
          >
            Tables
          </button>
          <button
            onClick={openDisplay}
            className="bg-white/5 text-gray-300 border border-white/[0.08] px-4 py-2 rounded-xl text-sm font-medium hover:bg-white/10 transition-all"
          >
            Open Display
          </button>
        </div>
      </div>

      {/* Registration panel (collapsible) */}
      {showRegistration && (
        <div className="bg-[var(--casino-green)]/60 backdrop-blur-sm rounded-2xl p-4 border border-white/[0.06] mb-4 shadow-[0_4px_20px_rgba(0,0,0,0.3)] animate-[fadeIn_0.2s_ease-out]">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-xs font-bold text-[var(--casino-gold)] uppercase tracking-wider">Late Registration</h2>
            <button onClick={() => setShowRegistration(false)} className="text-gray-500 hover:text-white text-xs transition-colors">Close</button>
          </div>
          {regError && <div className="bg-[var(--casino-red)]/10 border border-[var(--casino-red)]/30 text-[var(--casino-red)] px-3 py-2 rounded-xl mb-3 text-sm animate-[fadeIn_0.15s_ease-out]">{regError}</div>}
          <div className="flex gap-3 flex-wrap">
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search existing players..."
              className={`${inputClass} text-sm w-56`}
            />
            <div className="flex gap-1.5 flex-wrap max-w-xl">
              {availablePlayers.slice(0, 10).map(p => (
                <button
                  key={p.id}
                  onClick={() => registerPlayer(p.id)}
                  className="px-3 py-2 rounded-lg bg-white/[0.03] hover:bg-[var(--casino-gold)]/10 text-white text-sm border border-white/[0.06] hover:border-[var(--casino-gold)]/30 transition-all"
                >
                  {p.name}
                </button>
              ))}
              {availablePlayers.length > 10 && <span className="text-gray-600 text-sm self-center">+{availablePlayers.length - 10} more</span>}
            </div>
            <div className="flex gap-2 ml-auto">
              <input
                type="text"
                value={newPlayerName}
                onChange={e => setNewPlayerName(e.target.value)}
                placeholder="New player name"
                className={`${inputClass} text-sm w-44 !py-2`}
                onKeyDown={e => e.key === 'Enter' && createAndRegister()}
              />
              <button onClick={createAndRegister} className="bg-[var(--casino-gold)] text-[var(--casino-dark)] px-4 py-2 rounded-xl text-sm font-bold whitespace-nowrap shadow-sm active:scale-[0.97]">
                Create & Register
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main layout: Left (timer + stats) | Right (players/tables) */}
      <div className="grid lg:grid-cols-[1fr_380px] gap-4">
        {/* Left column */}
        <div className="space-y-4">
          {/* Timer */}
          <div className="bg-[var(--casino-felt)]/80 backdrop-blur-sm rounded-2xl p-6 border border-[var(--casino-gold)]/20 text-center shadow-[0_4px_30px_rgba(0,0,0,0.4),0_0_20px_rgba(212,175,55,0.05)]">
            {currentLevel?.is_break ? (
              <div className="text-3xl font-bold text-[var(--casino-gold)] mb-2">BREAK</div>
            ) : (
              <>
                <div className="text-xs text-gray-400 mb-1 uppercase tracking-wider font-medium">Level {tournament.current_level}</div>
                <div className="text-2xl md:text-4xl font-bold text-white mb-1">
                  {currentLevel ? `${currentLevel.small_blind.toLocaleString()} / ${currentLevel.big_blind.toLocaleString()}` : '-'}
                </div>
                {currentLevel && currentLevel.ante > 0 && (
                  <div className="text-sm text-gray-400">Ante: {currentLevel.ante.toLocaleString()}</div>
                )}
              </>
            )}

            <div
              className={`text-5xl md:text-7xl font-mono font-bold my-4 tabular-nums ${
                timer.levelTimeRemaining < 60 ? 'text-[var(--casino-red)]' :
                timer.levelTimeRemaining < 120 ? 'text-yellow-400' :
                'text-[var(--casino-gold)]'
              }`}
              style={{ textShadow: timer.levelTimeRemaining < 60 ? '0 0 30px rgba(192,57,43,0.5)' : '0 0 30px rgba(212,175,55,0.3)' }}
            >
              {formatTime(timer.levelTimeRemaining)}
            </div>

            {nextLevel && (
              <div className="text-sm text-gray-400 mb-4">
                Next: {nextLevel.is_break ? 'BREAK' : `${nextLevel.small_blind.toLocaleString()} / ${nextLevel.big_blind.toLocaleString()}`}
                {nextLevel.ante > 0 && !nextLevel.is_break && ` (ante ${nextLevel.ante.toLocaleString()})`}
              </div>
            )}

            {isActive && (
              <div className="flex gap-2.5 justify-center">
                {tournament.status === 'running' ? (
                  <button onClick={pause} className="bg-yellow-600/80 text-white px-5 py-2 rounded-xl text-sm font-bold hover:bg-yellow-500 shadow-md active:scale-[0.97] transition-all">Pause</button>
                ) : tournament.status === 'paused' ? (
                  <button onClick={resume} className="bg-green-600/80 text-white px-5 py-2 rounded-xl text-sm font-bold hover:bg-green-500 shadow-md active:scale-[0.97] transition-all">Resume</button>
                ) : null}
                <button onClick={advanceLevel} className="bg-blue-600/80 text-white px-5 py-2 rounded-xl text-sm font-bold hover:bg-blue-500 shadow-md active:scale-[0.97] transition-all">Next Level</button>
                <button onClick={finishTournament} className="bg-[var(--casino-red)]/80 text-white px-5 py-2 rounded-xl text-sm font-bold hover:bg-[var(--casino-red)] shadow-md active:scale-[0.97] transition-all">End</button>
              </div>
            )}
          </div>

          {/* Stats grid */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {[
              { label: 'Players', value: <>{activeEntries.length}<span className="text-gray-600 text-sm">/{totalEntries}</span></>, highlight: false },
              { label: 'Prize Pool', value: formatMoney(prizePool), highlight: true },
              { label: 'Rebuys', value: totalRebuys, highlight: false },
              { label: 'Add-ons', value: totalAddons, highlight: false },
              { label: 'Elapsed', value: formatTime(timer.totalElapsed), highlight: false },
              { label: 'Clock', value: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }), highlight: false },
              { label: 'Collected', value: formatMoney(totalMoney), highlight: false },
              ...(tournament.rake_percent > 0 ? [{ label: `Rake (${tournament.rake_percent}%)`, value: formatMoney(rake), highlight: false }] : []),
            ].map((stat, i) => (
              <div key={i} className={`bg-[var(--casino-green)]/60 backdrop-blur-sm rounded-xl p-3.5 text-center border transition-all ${
                stat.highlight ? 'border-[var(--casino-gold)]/20 shadow-[0_0_15px_rgba(212,175,55,0.08)]' : 'border-white/[0.06]'
              }`}>
                <div className="text-xs text-gray-500 uppercase tracking-wider font-medium mb-1">{stat.label}</div>
                <div className={`text-xl font-bold ${stat.highlight ? 'text-[var(--casino-gold)]' : 'text-white'}`}>{stat.value}</div>
              </div>
            ))}
          </div>

          {/* Payouts */}
          {tournament.payouts?.length > 0 && (
            <div className="bg-[var(--casino-green)]/60 backdrop-blur-sm rounded-2xl p-4 border border-white/[0.06]">
              <h2 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">Payouts</h2>
              <div className="flex flex-wrap gap-4">
                {tournament.payouts.map(p => (
                  <div key={p.position} className="text-sm">
                    <span className="text-gray-500">#{p.position}</span>{' '}
                    <span className="text-white font-bold">{formatMoney(Math.floor(prizePool * p.percentage / 100))}</span>{' '}
                    <span className="text-gray-600">({p.percentage}%)</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right column: Player list with actions */}
        <div className="space-y-4">
          {/* Tabs */}
          <div className="flex bg-white/5 rounded-xl p-1">
            <button
              onClick={() => setRightTab('players')}
              className={`flex-1 py-2 text-sm font-bold rounded-lg transition-all ${
                rightTab === 'players' ? 'bg-[var(--casino-gold)]/15 text-[var(--casino-gold)]' : 'text-gray-500 hover:text-white'
              }`}
            >
              Active ({activeEntries.length})
            </button>
            <button
              onClick={() => setRightTab('tables')}
              className={`flex-1 py-2 text-sm font-bold rounded-lg transition-all ${
                rightTab === 'tables' ? 'bg-[var(--casino-gold)]/15 text-[var(--casino-gold)]' : 'text-gray-500 hover:text-white'
              }`}
            >
              Eliminated ({eliminatedEntries.length})
            </button>
          </div>

          {rightTab === 'players' ? (
            <div className="space-y-2 max-h-[calc(100vh-200px)] overflow-y-auto pr-1">
              {activeEntries.map(entry => {
                const table = tournament.tables?.find(t => t.id === entry.table_id);
                const isSelected = selectedEntry?.id === entry.id;
                return (
                  <div key={entry.id} className={`bg-[var(--casino-green)]/60 backdrop-blur-sm rounded-xl border transition-all ${
                    isSelected ? 'border-[var(--casino-gold)]/40 shadow-[0_0_15px_rgba(212,175,55,0.08)]' : 'border-white/[0.06] hover:border-white/[0.1]'
                  }`}>
                    {/* Player row */}
                    <div
                      className="flex items-center justify-between px-4 py-3 cursor-pointer"
                      onClick={() => setSelectedEntry(isSelected ? null : entry)}
                    >
                      <div>
                        <div className="text-white font-medium text-sm">{entry.player_name}</div>
                        <div className="text-xs text-gray-600">
                          {table ? `Table ${table.table_number} · Seat ${entry.seat_number}` : 'Unseated'}
                        </div>
                      </div>
                      <svg className={`w-4 h-4 text-gray-600 transition-transform duration-200 ${isSelected ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                      </svg>
                    </div>

                    {/* Expanded actions */}
                    {isSelected && isActive && (
                      <div className="px-4 pb-3 flex flex-wrap gap-2 animate-[fadeIn_0.15s_ease-out]">
                        <button
                          onClick={() => eliminate(entry)}
                          className="flex-1 bg-[var(--casino-red)]/80 text-white py-2 rounded-lg text-xs font-bold hover:bg-[var(--casino-red)] min-w-[80px] shadow-sm active:scale-[0.97] transition-all"
                        >
                          Eliminate
                        </button>
                        {tournament.rebuy_enabled === 1 && (
                          <button
                            onClick={() => rebuy(entry)}
                            className="flex-1 bg-blue-600/80 text-white py-2 rounded-lg text-xs font-bold hover:bg-blue-500 min-w-[80px] shadow-sm active:scale-[0.97] transition-all"
                          >
                            Rebuy {formatMoney(tournament.rebuy_cost)}
                          </button>
                        )}
                        {tournament.addon_enabled === 1 && (
                          <button
                            onClick={() => addon(entry)}
                            className="flex-1 bg-purple-600/80 text-white py-2 rounded-lg text-xs font-bold hover:bg-purple-500 min-w-[80px] shadow-sm active:scale-[0.97] transition-all"
                          >
                            Add-on {formatMoney(tournament.addon_cost)}
                          </button>
                        )}
                        <button
                          onClick={() => removeEntry(entry)}
                          className="flex-1 bg-white/5 text-[var(--casino-red)] py-2 rounded-lg text-xs font-bold hover:bg-white/10 border border-[var(--casino-red)]/20 min-w-[80px] active:scale-[0.97] transition-all"
                        >
                          Remove
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
              {activeEntries.length === 0 && (
                <p className="text-gray-600 text-center py-8 text-sm">No active players</p>
              )}
            </div>
          ) : (
            <div className="space-y-2 max-h-[calc(100vh-200px)] overflow-y-auto pr-1">
              {eliminatedEntries
                .sort((a, b) => (a.eliminated_position || 0) - (b.eliminated_position || 0))
                .map(entry => (
                <div key={entry.id} className="bg-[var(--casino-green)]/60 backdrop-blur-sm rounded-xl px-4 py-3 border border-white/[0.04]">
                  <div className="flex items-center justify-between">
                    <span className="text-gray-600 line-through text-sm">{entry.player_name}</span>
                    <span className="text-xs text-gray-700 font-mono">#{entry.eliminated_position}</span>
                  </div>
                </div>
              ))}
              {eliminatedEntries.length === 0 && (
                <p className="text-gray-600 text-center py-8 text-sm">No eliminations yet</p>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Ticket Modal */}
      {ticket && (
        <TicketPreview
          ticket={ticket}
          tournamentName={tournament.name}
          startingChips={ticket.ticket_type === 'rebuy' ? tournament.rebuy_chips : ticket.ticket_type === 'addon' ? tournament.addon_chips : tournament.starting_chips}
          onClose={() => setTicket(null)}
        />
      )}
    </div>
  );
}
