import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';

export default function LoginPage() {
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (isRegister) {
        await register(email, username, password, displayName);
      } else {
        await login(username, password);
      }
      navigate('/');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const inputClass = "w-full bg-white/5 border border-gray-700/50 rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:border-[var(--casino-gold)] focus:outline-none focus:bg-white/[0.07] transition-all";

  return (
    <div className="min-h-screen flex items-center justify-center bg-[radial-gradient(ellipse_at_top,var(--casino-green)_0%,var(--casino-dark)_60%)] px-4">
      <div className="w-full max-w-sm animate-[fadeInScale_0.4s_ease-out]">
        {/* Title */}
        <div className="text-center mb-10">
          <h1 className="text-3xl font-bold text-white tracking-tight mb-1">
            Poker Tournament
          </h1>
          <p className="text-[var(--casino-gold)] text-sm font-medium tracking-[0.2em] uppercase">
            Manager
          </p>
        </div>

        {/* Card */}
        <div className="bg-[var(--casino-green)]/60 backdrop-blur-md rounded-2xl p-8 border border-white/[0.08] shadow-[0_20px_60px_rgba(0,0,0,0.5)]">
          {/* Tab switcher */}
          <div className="flex bg-white/5 rounded-xl p-1 mb-7">
            <button
              onClick={() => { setIsRegister(false); setError(''); }}
              className={`flex-1 py-2 text-sm font-semibold rounded-lg transition-all ${
                !isRegister
                  ? 'bg-[var(--casino-gold)] text-[var(--casino-dark)] shadow-md'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              Sign In
            </button>
            <button
              onClick={() => { setIsRegister(true); setError(''); }}
              className={`flex-1 py-2 text-sm font-semibold rounded-lg transition-all ${
                isRegister
                  ? 'bg-[var(--casino-gold)] text-[var(--casino-dark)] shadow-md'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              Register
            </button>
          </div>

          {error && (
            <div className="bg-[var(--casino-red)]/10 border border-[var(--casino-red)]/30 text-[var(--casino-red)] px-4 py-2.5 rounded-xl mb-5 text-sm animate-[fadeIn_0.2s_ease-out]">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {isRegister && (
              <div className="animate-[fadeIn_0.2s_ease-out]">
                <label className="block text-xs text-gray-400 mb-1.5 font-medium uppercase tracking-wider">Email</label>
                <input
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="your@email.com"
                  className={inputClass}
                  required
                />
              </div>
            )}

            <div>
              <label className="block text-xs text-gray-400 mb-1.5 font-medium uppercase tracking-wider">Username</label>
              <input
                type="text"
                value={username}
                onChange={e => setUsername(e.target.value)}
                placeholder="Enter username"
                className={inputClass}
                required
              />
            </div>

            <div>
              <label className="block text-xs text-gray-400 mb-1.5 font-medium uppercase tracking-wider">Password</label>
              <input
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="••••••••"
                className={inputClass}
                required
              />
            </div>

            {isRegister && (
              <div className="animate-[fadeIn_0.2s_ease-out]">
                <label className="block text-xs text-gray-400 mb-1.5 font-medium uppercase tracking-wider">Display Name</label>
                <input
                  type="text"
                  value={displayName}
                  onChange={e => setDisplayName(e.target.value)}
                  placeholder="Your name"
                  className={inputClass}
                  required
                />
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-[var(--casino-gold)] text-[var(--casino-dark)] font-bold py-3 rounded-xl hover:bg-[var(--casino-gold-light)] transition-all shadow-lg hover:shadow-[0_0_30px_rgba(212,175,55,0.3)] active:scale-[0.97] disabled:opacity-50 mt-2 text-sm uppercase tracking-wider"
            >
              {loading ? 'Please wait...' : isRegister ? 'Create Account' : 'Sign In'}
            </button>
          </form>
        </div>

        {/* Footer */}
        <p className="text-center text-gray-600 text-xs mt-6">
          Poker Tournament Manager
        </p>
      </div>
    </div>
  );
}
