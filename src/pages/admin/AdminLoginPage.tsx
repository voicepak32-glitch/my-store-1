import React, { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { ShieldCheck, Mail, Lock, Eye, EyeOff, ArrowRight, ArrowLeft } from 'lucide-react';
import { useStore } from '../../context/StoreContext';

export const AdminLoginPage: React.FC = () => {
  const navigate = useNavigate();
  const { db, isAdminAuthenticated, signInAdmin, signInDemoAdmin, supabaseEnabled } = useStore();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (isAdminAuthenticated) {
    return <Navigate to="/admin" replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await signInAdmin(email, password);
      if (!res.ok) {
        setError(res.error || 'Access denied.');
        return;
      }
      navigate('/admin');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col justify-between">
      <div className="w-full h-1.5 bg-[#14263D]" />

      <main className="flex-1 flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-md bg-surface-container-lowest border border-outline-variant rounded-xl shadow-sm p-6 sm:p-8 space-y-6">
          <div className="text-center space-y-2">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-[#14263D] text-white shadow-sm">
              <ShieldCheck className="w-7 h-7" />
            </div>
            <h1 className="text-headline-md text-primary font-extrabold">{db.settings.store_name}</h1>
            <span className="inline-block bg-[#14263D]/10 px-3 py-1 rounded-full text-[#14263D] text-xs font-semibold tracking-wide uppercase">
              Store Admin Portal
            </span>
          </div>

          {error && (
            <div className="p-3 bg-error-container text-on-error-container rounded-lg text-xs font-medium">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-label-sm text-on-surface-variant mb-1" htmlFor="admin-email">
                Staff / Admin Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 absolute start-3 top-3.5 text-on-surface-variant" />
                <input
                  id="admin-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter staff email"
                  className="w-full ps-9 pe-4 py-2.5 bg-surface-container-low border border-outline-variant rounded-lg text-sm focus:outline-none focus:border-secondary"
                />
              </div>
            </div>

            <div>
              <label className="block text-label-sm text-on-surface-variant mb-1" htmlFor="admin-pass">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 absolute start-3 top-3.5 text-on-surface-variant" />
                <input
                  id="admin-pass"
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full ps-9 pe-10 py-2.5 bg-surface-container-low border border-outline-variant rounded-lg text-sm focus:outline-none focus:border-secondary"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  aria-label="Toggle password visibility"
                  className="absolute end-3 top-3 text-on-surface-variant hover:text-on-surface"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 px-4 bg-secondary hover:bg-[#00553e] disabled:opacity-60 text-white font-semibold rounded-lg shadow-sm flex items-center justify-center gap-2 text-sm transition-colors"
            >
              <span>{submitting ? 'Signing In...' : 'Sign In to Dashboard'}</span>
              <ArrowRight className="w-4 h-4 rtl-flip" />
            </button>
          </form>

          <div className="pt-2 border-t border-outline-variant space-y-3">
            {!supabaseEnabled && (
              <button
                type="button"
                onClick={() => {
                  signInDemoAdmin();
                  navigate('/admin');
                }}
                className="w-full py-2.5 px-4 bg-primary-container hover:bg-primary text-white text-xs font-semibold rounded-lg transition-colors"
              >
                Use Local Dev Admin Session
              </button>
            )}
            <Link
              to="/"
              className="w-full py-2 text-xs text-on-surface-variant hover:text-primary flex items-center justify-center gap-1.5"
            >
              <ArrowLeft className="w-3.5 h-3.5 rtl-flip" />
              <span>Return to Storefront</span>
            </Link>
          </div>
        </div>
      </main>

      <footer className="py-5 text-center text-xs text-on-surface-variant border-t border-outline-variant bg-surface-container-low">
        © {new Date().getFullYear()} {db.settings.store_name}. Authorized Personnel Only.
      </footer>
    </div>
  );
};
