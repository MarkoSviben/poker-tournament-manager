import { useState, useEffect } from 'react';
import { api } from '../api/client';

interface Player {
  id: number;
  name: string;
}

const inputClass = "bg-white/5 border border-gray-700/50 rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:border-[var(--casino-gold)] focus:outline-none focus:bg-white/[0.07] transition-all";

export default function PlayersPage() {
  const [players, setPlayers] = useState<Player[]>([]);
  const [search, setSearch] = useState('');
  const [newName, setNewName] = useState('');
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editName, setEditName] = useState('');

  const loadPlayers = () => {
    const query = search ? `?search=${encodeURIComponent(search)}` : '';
    api.get<Player[]>(`/players${query}`).then(setPlayers);
  };

  useEffect(() => { loadPlayers(); }, [search]);

  const addPlayer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    await api.post('/players', { name: newName.trim() });
    setNewName('');
    loadPlayers();
  };

  const saveEdit = async (id: number) => {
    await api.put(`/players/${id}`, { name: editName });
    setEditingId(null);
    loadPlayers();
  };

  return (
    <div className="max-w-3xl mx-auto p-6 animate-[fadeIn_0.3s_ease-out]">
      <h1 className="text-2xl font-bold text-white mb-6">Players</h1>

      <form onSubmit={addPlayer} className="flex gap-3 mb-6">
        <input
          type="text"
          value={newName}
          onChange={e => setNewName(e.target.value)}
          placeholder="New player name"
          className={`flex-1 ${inputClass}`}
        />
        <button
          type="submit"
          className="bg-[var(--casino-gold)] text-[var(--casino-dark)] px-5 py-3 rounded-xl font-bold text-sm hover:bg-[var(--casino-gold-light)] transition-all shadow-md hover:shadow-lg active:scale-[0.97] uppercase tracking-wider"
        >
          Add
        </button>
      </form>

      <input
        type="text"
        value={search}
        onChange={e => setSearch(e.target.value)}
        placeholder="Search players..."
        className={`w-full ${inputClass} mb-5`}
      />

      <div className="space-y-2">
        {players.map(p => (
          <div key={p.id} className="bg-[var(--casino-green)]/60 backdrop-blur-sm rounded-xl px-4 py-3 flex items-center justify-between border border-white/[0.06] shadow-sm hover:shadow-md hover:border-white/[0.1] transition-all">
            {editingId === p.id ? (
              <div className="flex gap-2 flex-1 animate-[fadeIn_0.15s_ease-out]">
                <input
                  type="text"
                  value={editName}
                  onChange={e => setEditName(e.target.value)}
                  className={`flex-1 ${inputClass} !py-1.5 !rounded-lg`}
                  autoFocus
                />
                <button onClick={() => saveEdit(p.id)} className="text-[var(--casino-gold)] text-sm font-medium hover:text-[var(--casino-gold-light)]">Save</button>
                <button onClick={() => setEditingId(null)} className="text-gray-500 text-sm hover:text-gray-300">Cancel</button>
              </div>
            ) : (
              <>
                <span className="text-white font-medium">{p.name}</span>
                <button
                  onClick={() => { setEditingId(p.id); setEditName(p.name); }}
                  className="text-gray-500 hover:text-[var(--casino-gold)] text-sm transition-colors"
                >
                  Edit
                </button>
              </>
            )}
          </div>
        ))}
        {players.length === 0 && (
          <p className="text-gray-600 text-center py-12 text-sm">No players found</p>
        )}
      </div>
    </div>
  );
}
