/**
 * AdminLogin Page - Dedicated, restricted login portal at /admins
 * Only allowlisted ADMIN accounts (and optional ADMIN_ACCESS_KEY) can authenticate here.
 */

import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Shield, Lock, Mail, KeyRound, Loader2, AlertCircle, ArrowLeft } from 'lucide-react';
import toast from 'react-hot-toast';
import useAuthStore from '../hooks/useAuthStore';
import api from '../services/api';
import SEO from '../components/SEO';

function AdminLogin() {
  const navigate = useNavigate();
  const { user, isAuthenticated, adminLogin, isLoading } = useAuthStore();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [accessKey, setAccessKey] = useState('');
  const [requiresAccessKey, setRequiresAccessKey] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (isAuthenticated && user?.role === 'ADMIN') {
      navigate('/admin-dashboard', { replace: true });
    }
  }, [isAuthenticated, user, navigate]);

  useEffect(() => {
    let active = true;
    api
      .get('/auth/admin-config')
      .then((res) => {
        if (active && res.data?.requiresAccessKey) {
          setRequiresAccessKey(true);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (!email.trim() || !password) {
      setErrorMsg('Please enter your admin email and password.');
      return;
    }

    if (requiresAccessKey && !accessKey.trim()) {
      setErrorMsg('Admin access key is required.');
      return;
    }

    const result = await adminLogin(email.trim(), password, accessKey.trim());
    if (result.success) {
      toast.success('Admin session authenticated');
      navigate('/admin-dashboard', { replace: true });
    } else {
      setErrorMsg(result.error || 'Access denied.');
    }
  };

  return (
    <div className="min-h-screen bg-[#0B0B0F] text-[#F4F6FF] flex items-center justify-center p-5 relative overflow-hidden">
      <SEO title="Restricted Admin Portal — GoAxonAI" noindex={true} />

      {/* Subtle violet ambient glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[520px] h-[520px] rounded-full bg-[#6870FF]/10 blur-[120px]"
      />

      <div className="relative z-10 w-full max-w-md">
        <div className="mb-6 flex items-center justify-between">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-xs font-medium text-[#8A8F98] hover:text-[#F4F6FF] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to GoAxonAI
          </Link>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#6870FF]">
            <Shield className="w-3.5 h-3.5" />
            Restricted Access
          </span>
        </div>

        <div className="rounded-3xl bg-[#12131A]/95 border border-white/[0.1] p-7 sm:p-8 shadow-[0_24px_70px_rgba(0,0,0,0.65)] backdrop-blur-xl">
          <div className="flex items-center gap-3.5 mb-6">
            <div className="w-11 h-11 rounded-2xl bg-[#6870FF]/15 border border-[#6870FF]/35 flex items-center justify-center">
              <Lock className="w-5 h-5 text-[#6870FF]" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-[#F4F6FF] tracking-tight">
                Admin Portal Sign In
              </h1>
              <p className="text-xs text-[#8A8F98] mt-0.5">
                Authorized GoAxonAI administrators only.
              </p>
            </div>
          </div>

          {errorMsg && (
            <div className="mb-5 flex items-start gap-2.5 rounded-xl bg-red-500/10 border border-red-500/30 px-3.5 py-3 text-xs text-red-300">
              <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-[#8A8F98] mb-1.5">
                Admin Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#8A8F98] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  autoComplete="username"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@goaxonai.in"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#0B0B0F] border border-white/[0.1] text-sm text-[#F4F6FF] placeholder-[#8A8F98]/50 focus:outline-none focus:border-[#6870FF] transition-colors"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#8A8F98] mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#8A8F98] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#0B0B0F] border border-white/[0.1] text-sm text-[#F4F6FF] placeholder-[#8A8F98]/50 focus:outline-none focus:border-[#6870FF] transition-colors"
                />
              </div>
            </div>

            {requiresAccessKey && (
              <div>
                <label className="block text-xs font-medium text-[#8A8F98] mb-1.5">
                  Admin Access Key
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-[#8A8F98] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    value={accessKey}
                    onChange={(e) => setAccessKey(e.target.value)}
                    placeholder="Enter secret admin key"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#0B0B0F] border border-white/[0.1] text-sm text-[#F4F6FF] placeholder-[#8A8F98]/50 focus:outline-none focus:border-[#6870FF] transition-colors"
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={isLoading}
              className="w-full mt-2 py-3 px-4 rounded-xl bg-[#6870FF] hover:bg-[#5760F0] disabled:opacity-60 text-sm font-semibold text-[#F4F6FF] shadow-lg shadow-[#6870FF]/25 flex items-center justify-center gap-2 transition-all"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Verifying Credentials...
                </>
              ) : (
                <>
                  <Shield className="w-4 h-4" />
                  Authenticate Admin
                </>
              )}
            </button>
          </form>

          <p className="mt-5 pt-4 border-t border-white/[0.07] text-[11px] text-[#8A8F98] text-center">
            Unauthorized access attempts are denied. Standard users should sign in at{' '}
            <Link to="/login" className="text-[#6870FF] hover:underline">
              /login
            </Link>
            .
          </p>
        </div>
      </div>
    </div>
  );
}

export default AdminLogin;
