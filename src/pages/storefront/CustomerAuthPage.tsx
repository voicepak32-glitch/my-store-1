import React, { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Lock, ShoppingBag, ArrowLeft } from 'lucide-react';
import { useStore } from '../../context/StoreContext';

export const CustomerAuthPage: React.FC = () => {
  const navigate = useNavigate();
  const { currentCustomer, signInCustomer, registerCustomer, db, supabaseEnabled } = useStore();
  const [tab, setTab] = useState<'signin' | 'register'>('signin');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (currentCustomer) {
    return <Navigate to="/account/dashboard" replace />;
  }

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMessage(null);
    setSubmitting(true);
    try {
      const res = await signInCustomer(identifier, password);
      if (!res.ok) {
        setError(res.error || 'Could not sign in.');
        return;
      }
      navigate('/account/dashboard');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMessage(null);
    setSubmitting(true);
    try {
      const res = await registerCustomer({
        fullName: regName,
        email: regEmail,
        phone: regPhone,
        password: regPassword || undefined,
      });
      if (!res.ok) {
        setError(res.error || 'Registration failed.');
        return;
      }
      if (res.needsEmailVerification) {
        setInfoMessage('Check your email inbox to confirm your account, then sign in.');
        setTab('signin');
        setIdentifier(regEmail);
        return;
      }
      navigate('/account/dashboard');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoCustomerSignIn = async () => {
    setError(null);
    setSubmitting(true);
    try {
      const res = await signInCustomer('ahmad.khan@example.pk');
      if (res.ok) {
        navigate('/account/dashboard');
      } else if (res.error) {
        setError(res.error);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-between bg-surface">
      <header className="bg-surface border-b border-outline-variant py-4 px-6 flex items-center justify-between max-w-7xl w-full mx-auto">
        <Link to="/" className="text-headline-md font-extrabold text-primary">
          {db.settings.store_name}
        </Link>
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm text-on-surface-variant hover:text-primary"
        >
          <ArrowLeft className="w-4 h-4 rtl-flip" />
          <span>Return to Store</span>
        </Link>
      </header>

      <main className="flex-1 flex items-center justify-center p-4 sm:p-8">
        <div className="bg-surface-container-lowest border border-outline-variant rounded-xl shadow-sm p-6 sm:p-8 w-full max-w-md space-y-6">
          <div className="text-center space-y-2">
            <div className="w-12 h-12 rounded-full bg-primary text-white flex items-center justify-center mx-auto">
              <Lock className="w-5 h-5" />
            </div>
            <h1 className="text-headline-md text-primary">Welcome to {db.settings.store_name}</h1>
            <p className="text-body-sm text-on-surface-variant">
              Sign in to manage orders, saved addresses, and wishlist items.
            </p>
          </div>

          {/* Tabs */}
          <div className="grid grid-cols-2 bg-surface-container p-1 rounded-lg">
            <button
              type="button"
              onClick={() => {
                setTab('signin');
                setError(null);
              }}
              className={`py-2 rounded-md text-sm font-semibold transition-colors ${
                tab === 'signin' ? 'bg-surface-container-lowest text-primary shadow-sm' : 'text-on-surface-variant'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('register');
                setError(null);
              }}
              className={`py-2 rounded-md text-sm font-semibold transition-colors ${
                tab === 'register' ? 'bg-surface-container-lowest text-primary shadow-sm' : 'text-on-surface-variant'
              }`}
            >
              Register
            </button>
          </div>

          {error && (
            <div className="p-3 bg-error-container text-on-error-container rounded-lg text-xs font-medium">
              {error}
            </div>
          )}

          {infoMessage && (
            <div className="p-3 bg-secondary-container text-on-secondary-container rounded-lg text-xs font-medium">
              {infoMessage}
            </div>
          )}

          {tab === 'signin' ? (
            <form onSubmit={handleSignIn} className="space-y-4">
              <div>
                <label className="block text-label-md mb-1">
                  {supabaseEnabled ? 'Email Address' : 'Email Address or Mobile'}
                </label>
                <input
                  type={supabaseEnabled ? 'email' : 'text'}
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder={supabaseEnabled ? 'you@example.com' : 'ahmad.khan@example.pk or 03001234567'}
                  className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-label-md mb-1">Password</label>
                <input
                  type="password"
                  required={supabaseEnabled}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-3.5 py-2.5 text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full bg-secondary hover:bg-[#00553e] disabled:opacity-60 text-white font-semibold py-3 rounded-lg text-sm transition-colors"
              >
                {submitting ? 'Signing In...' : 'Sign In'}
              </button>
              {!supabaseEnabled && (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleDemoCustomerSignIn}
                  className="w-full bg-surface-container hover:bg-surface-container-high text-primary font-medium py-2.5 rounded-lg text-xs border border-outline-variant"
                >
                  Continue with Demo Customer Profile (Ahmad Khan)
                </button>
              )}
            </form>
          ) : (
            <form onSubmit={handleRegister} className="space-y-4">
              <div>
                <label className="block text-label-md mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={regName}
                  onChange={(e) => setRegName(e.target.value)}
                  placeholder="Sara Ahmed"
                  className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-label-md mb-1">Email Address *</label>
                <input
                  type="email"
                  required
                  value={regEmail}
                  onChange={(e) => setRegEmail(e.target.value)}
                  placeholder="sara@example.pk"
                  className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-label-md mb-1">Pakistani Mobile (WhatsApp) *</label>
                <input
                  type="tel"
                  required
                  value={regPhone}
                  onChange={(e) => setRegPhone(e.target.value)}
                  placeholder="0300 1234567"
                  className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-label-md mb-1">
                  Password {supabaseEnabled ? '*' : '(Optional locally)'}
                </label>
                <input
                  type="password"
                  required={supabaseEnabled}
                  minLength={6}
                  value={regPassword}
                  onChange={(e) => setRegPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-3.5 py-2.5 text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full bg-secondary hover:bg-[#00553e] disabled:opacity-60 text-white font-semibold py-3 rounded-lg text-sm transition-colors"
              >
                {submitting ? 'Creating Account...' : 'Create Account'}
              </button>
            </form>
          )}

          <div className="relative flex py-1 items-center">
            <div className="flex-grow border-t border-outline-variant" />
            <span className="flex-shrink mx-3 text-xs text-on-surface-variant">or</span>
            <div className="flex-grow border-t border-outline-variant" />
          </div>

          <Link
            to="/search"
            className="w-full border border-outline-variant hover:bg-surface-container text-on-surface font-medium py-2.5 rounded-lg text-sm flex items-center justify-center gap-2 transition-colors"
          >
            <ShoppingBag className="w-4 h-4" />
            <span>Continue as Guest</span>
          </Link>
        </div>
      </main>

      <footer className="bg-surface-container-low border-t border-outline-variant py-5 px-6 text-center text-xs text-on-surface-variant">
        © {new Date().getFullYear()} {db.settings.store_name}. All rights reserved.
      </footer>
    </div>
  );
};
