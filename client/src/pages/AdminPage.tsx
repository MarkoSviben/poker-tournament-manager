import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { api } from '../api/client';

interface AdminUser {
  id: number;
  email: string;
  username: string;
  display_name: string;
  created_at: string;
}

const inputClass = "w-full bg-white/5 border border-gray-700/50 rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:border-[var(--casino-gold)] focus:outline-none focus:bg-white/[0.07] transition-all text-sm";

export default function AdminPage() {
  const { admin } = useAuth();
  const navigate = useNavigate();
  const [admins, setAdmins] = useState<AdminUser[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Reset password state
  const [resetId, setResetId] = useState<number | null>(null);
  const [resetPassword, setResetPassword] = useState('');

  // Only super admin (id=1) can access
  useEffect(() => {
    if (admin && admin.id !== 1) {
      navigate('/');
    }
  }, [admin, navigate]);

  const loadAdmins = async () => {
    try {
      const data = await api.get<AdminUser[]>('/admin/admins');
      setAdmins(data);
    } catch {
      navigate('/');
    }
  };

  useEffect(() => {
    loadAdmins();
  }, []);

  const createAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      await api.post('/admin/admins', { email, username, password, displayName });
      setShowForm(false);
      setEmail('');
      setUsername('');
      setPassword('');
      setDisplayName('');
      setSuccess('Admin created successfully');
      loadAdmins();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const deleteAdmin = async (id: number, name: string) => {
    if (!confirm(`Delete admin "${name}"? This cannot be undone.`)) return;
    try {
      await api.delete(`/admin/admins/${id}`);
      setSuccess(`Admin "${name}" deleted`);
      loadAdmins();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const doResetPassword = async () => {
    if (!resetId || !resetPassword) return;
    try {
      await api.put(`/admin/admins/${resetId}/password`, { password: resetPassword });
      setResetId(null);
      setResetPassword('');
      setSuccess('Password reset successfully');
    } catch (err: any) {
      setError(err.message);
    }
  };

  if (admin?.id !== 1) return null;

  return (
    <div className="max-w-3xl mx-auto p-6 animate-[fadeIn_0.3s_ease-out]">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-white">Admin Management</h1>
        <button
          onClick={() => { setShowForm(!showForm); setError(''); }}
          className="bg-[var(--casino-gold)] text-[var(--casino-dark)] px-5 py-2.5 rounded-xl text-sm font-bold hover:bg-[var(--casino-gold-light)] transition-all shadow-md hover:shadow-lg active:scale-[0.97] uppercase tracking-wider"
        >
          {showForm ? 'Cancel' : '+ New Admin'}
        </button>
      </div>

      {error && (
        <div className="bg-[var(--casino-red)]/10 border border-[var(--casino-red)]/30 text-[var(--casino-red)] px-4 py-2.5 rounded-xl mb-4 text-sm animate-[fadeIn_0.2s_ease-out]">
          {error}
        </div>
      )}
      {success && (
        <div className="bg-green-500/10 border border-green-500/20 text-green-400 px-4 py-2.5 rounded-xl mb-4 text-sm animate-[fadeIn_0.2s_ease-out]">
          {success}
        </div>
      )}

      {/* Create admin form */}
      {showForm && (
        <div className="bg-[var(--casino-green)]/60 backdrop-blur-sm rounded-2xl p-6 border border-white/[0.06] shadow-[0_4px_20px_rgba(0,0,0,0.3)] mb-6 animate-[fadeIn_0.2s_ease-out]">
          <h2 className="text-lg font-bold text-white mb-4">Create New Admin</h2>
          <form onSubmit={createAdmin} className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-gray-400 mb-1.5 font-medium uppercase tracking-wider">Email</label>
              <input type="email" value={email} onChange={e => setEmail(e.target.value)} className={inputClass} placeholder="admin@example.com" required />
            </div>
            <div>
              <label className="block text-xs text-gray-400 mb-1.5 font-medium uppercase tracking-wider">Username</label>
              <input type="text" value={username} onChange={e => setUsername(e.target.value)} className={inputClass} placeholder="username" required />
            </div>
            <div>
              <label className="block text-xs text-gray-400 mb-1.5 font-medium uppercase tracking-wider">Password</label>
              <input type="password" value={password} onChange={e => setPassword(e.target.value)} className={inputClass} placeholder="••••••••" required />
            </div>
            <div>
              <label className="block text-xs text-gray-400 mb-1.5 font-medium uppercase tracking-wider">Display Name</label>
              <input type="text" value={displayName} onChange={e => setDisplayName(e.target.value)} className={inputClass} placeholder="Name" required />
            </div>
            <div className="col-span-2">
              <button
                type="submit"
                className="bg-[var(--casino-gold)] text-[var(--casino-dark)] px-6 py-2.5 rounded-xl text-sm font-bold hover:bg-[var(--casino-gold-light)] transition-all shadow-md hover:shadow-lg active:scale-[0.97] uppercase tracking-wider"
              >
                Create Admin
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Admins table */}
      <div className="bg-[var(--casino-green)]/60 backdrop-blur-sm rounded-2xl border border-white/[0.06] overflow-hidden shadow-[0_4px_20px_rgba(0,0,0,0.3)]">
        <table className="w-full">
          <thead>
            <tr className="text-xs text-gray-500 uppercase tracking-wider border-b border-white/[0.06]">
              <th className="text-left px-5 py-3.5">ID</th>
              <th className="text-left px-5 py-3.5">Username</th>
              <th className="text-left px-5 py-3.5">Display Name</th>
              <th className="text-left px-5 py-3.5">Email</th>
              <th className="text-right px-5 py-3.5">Actions</th>
            </tr>
          </thead>
          <tbody>
            {admins.map(a => (
              <tr key={a.id} className="border-t border-white/[0.04] hover:bg-white/[0.03] transition-colors">
                <td className="px-5 py-3.5 text-gray-500 text-sm font-mono">{a.id}</td>
                <td className="px-5 py-3.5 text-white text-sm font-medium">
                  {a.username}
                  {a.id === 1 && <span className="ml-2 text-xs text-[var(--casino-gold)] bg-[var(--casino-gold)]/10 px-2 py-0.5 rounded-md font-medium">Super</span>}
                </td>
                <td className="px-5 py-3.5 text-white text-sm">{a.display_name}</td>
                <td className="px-5 py-3.5 text-gray-400 text-sm">{a.email}</td>
                <td className="px-5 py-3.5 text-right">
                  <div className="flex gap-3 justify-end">
                    <button
                      onClick={() => { setResetId(a.id); setResetPassword(''); setError(''); }}
                      className="text-xs text-gray-400 hover:text-[var(--casino-gold)] transition-colors font-medium"
                    >
                      Reset Password
                    </button>
                    {a.id !== 1 && (
                      <button
                        onClick={() => deleteAdmin(a.id, a.username)}
                        className="text-xs text-gray-600 hover:text-[var(--casino-red)] transition-colors"
                      >
                        Delete
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Reset password modal */}
      {resetId !== null && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={() => setResetId(null)}>
          <div className="bg-[var(--casino-green)]/90 backdrop-blur-md rounded-2xl p-7 max-w-sm w-full border border-white/[0.08] shadow-[0_20px_60px_rgba(0,0,0,0.5)] animate-[fadeInScale_0.2s_ease-out]" onClick={e => e.stopPropagation()}>
            <h3 className="text-lg font-bold text-white mb-4">Reset Password</h3>
            <p className="text-gray-400 text-sm mb-4">
              Admin: <span className="text-white font-medium">{admins.find(a => a.id === resetId)?.username}</span>
            </p>
            <input
              type="password"
              value={resetPassword}
              onChange={e => setResetPassword(e.target.value)}
              placeholder="New password"
              className={`${inputClass} mb-5`}
            />
            <div className="flex gap-3">
              <button
                onClick={doResetPassword}
                disabled={!resetPassword}
                className="flex-1 bg-[var(--casino-gold)] text-[var(--casino-dark)] py-2.5 rounded-xl font-bold text-sm hover:bg-[var(--casino-gold-light)] transition-all shadow-md disabled:opacity-40 active:scale-[0.97] uppercase tracking-wider"
              >
                Reset
              </button>
              <button
                onClick={() => setResetId(null)}
                className="flex-1 bg-white/5 text-white py-2.5 rounded-xl hover:bg-white/10 transition-all text-sm font-medium"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
