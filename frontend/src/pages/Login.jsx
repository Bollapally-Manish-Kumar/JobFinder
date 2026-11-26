/**
 * Login Page - User authentication
 */

import { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation, useSearchParams } from 'react-router-dom';
import { Eye, EyeOff, Mail, Lock, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import useAuthStore from '../hooks/useAuthStore';
import api, { BACKEND_BASE_URL } from '../services/api';
import SEO from '../components/SEO';

function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [authErrorBanner, setAuthErrorBanner] = useState(null);
  const [searchParams] = useSearchParams();
  
  const { login, isLoading, clearError } = useAuthStore();
  const navigate = useNavigate();
  const location = useLocation();

  const from = location.state?.from?.pathname || '/dashboard';

  // Handle OAuth error messages from URL
  useEffect(() => {
    const oauthError = searchParams.get('error');
    if (oauthError) {
      const errorMessages = {
        'google_not_configured': 'Google OAuth is not configured on the backend (GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET are missing in backend/.env). Please sign in with email & password or add Google OAuth credentials.',
        'google_auth_failed': 'Google authentication failed. Please try again.',
        'token_generation_failed': 'Failed to complete Google sign-in. Please try again.'
      };
      const msg = errorMessages[oauthError] || decodeURIComponent(oauthError);
      setAuthErrorBanner(msg);
      toast.error(msg);
    }
  }, [searchParams]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    clearError();
    setAuthErrorBanner(null);

    if (!email || !password) {
      setAuthErrorBanner('Please fill in both email and password.');
      toast.error('Please fill in all fields');
      return;
    }

    const result = await login(email, password);
    
    if (result.success) {
      toast.success('Welcome back!');
      navigate(from, { replace: true });
    } else {
      setAuthErrorBanner(result.error);
      toast.error(result.error);
    }
  };

  // Handle Google Sign-In
  const handleGoogleLogin = async () => {
    setAuthErrorBanner(null);
    try {
      const { data } = await api.get('/auth/google/status');
      if (!data.configured) {
        setAuthErrorBanner(data.message);
        toast.error(data.message);
        return;
      }
      window.location.href = `${BACKEND_BASE_URL}/api/auth/google`;
    } catch (err) {
      const msg = err.response?.data?.message || err.message || 'Could not reach backend server for Google Sign-In.';
      setAuthErrorBanner(msg);
      toast.error(msg);
    }
  };

  return (
    <div className="min-h-screen bg-dark-900 flex items-center justify-center p-4">
      <SEO 
        title="Login - Access Your Dashboard | GoAxonAI"
        description="Sign in to GoAxonAI to access AI job matching, resume builder, and personalized job recommendations. Continue your job search."
        keywords="login, sign in, job portal login, GoAxonAI login"
        url="https://www.goaxonai.in/login"
      />
      {/* Background effects */}
      <div className="absolute inset-0 stars-bg opacity-30" />
      <div className="absolute top-1/4 right-1/4 w-56 h-56 sm:w-96 sm:h-96 bg-primary-500/10 rounded-full blur-3xl" />
      <div className="absolute bottom-1/4 left-1/4 w-56 h-56 sm:w-96 sm:h-96 bg-blue-500/10 rounded-full blur-3xl" />

      <div className="relative w-full max-w-md">
        {/* Logo */}
        <Link to="/" className="flex items-center justify-center gap-2 mb-8">
          <img src="/logo.png" alt="GoAxon AI" className="w-10 h-10" />
          <span className="text-2xl font-bold text-white">GoAxon <span className="text-orange-500">AI</span></span>
        </Link>

        {/* Login card */}
        <div className="card p-6 sm:p-8">
          <h1 className="text-2xl font-bold text-white text-center mb-2">
            Login to Your Account
          </h1>
          <p className="text-dark-400 text-center mb-6">
            Enter your credentials to access your account
          </p>

          {authErrorBanner && (
            <div className="mb-6 p-3.5 rounded-xl border border-red-500/40 bg-red-500/10 text-red-200 text-xs sm:text-sm">
              {authErrorBanner}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Email */}
            <div>
              <label className="block text-sm font-medium text-dark-300 mb-2">
                Email
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-dark-400" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email"
                  className="input pl-10"
                  disabled={isLoading}
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="block text-sm font-medium text-dark-300">
                  Password
                </label>
                <a href="#" className="text-sm text-primary-500 hover:text-primary-400">
                  Forgot Password?
                </a>
              </div>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-dark-400" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="input pl-10 pr-10"
                  disabled={isLoading}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-dark-400 hover:text-white"
                >
                  {showPassword ? (
                    <EyeOff className="w-5 h-5" />
                  ) : (
                    <Eye className="w-5 h-5" />
                  )}
                </button>
              </div>
            </div>

            {/* Submit button */}
            <button
              type="submit"
              disabled={isLoading}
              className="btn-primary w-full py-3 flex items-center justify-center gap-2"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Logging in...
                </>
              ) : (
                'Login'
              )}
            </button>
          </form>

          {/* Divider */}
          <div className="relative my-8">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-dark-700" />
            </div>
            <div className="relative flex justify-center text-sm">
              <span className="px-4 bg-dark-800 text-dark-400">Or</span>
            </div>
          </div>

          {/* Social login - Google only */}
          <div className="space-y-3">
            <button 
              type="button"
              onClick={handleGoogleLogin}
              className="w-full btn-secondary flex items-center justify-center gap-3 py-3 hover:bg-dark-600 transition-colors"
            >
              <svg className="w-5 h-5" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
              </svg>
              Continue with Google
            </button>
          </div>

          {/* Register link */}
          <p className="mt-8 text-center text-dark-400">
            Don't have an account?{' '}
            <Link to="/register" className="text-primary-500 hover:text-primary-400 font-medium">
              Sign Up
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default Login;
