import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { AddressLocation, AddressLocationFields } from '../common/AddressLocationFields';
import { LogIn, LogOut, X } from 'lucide-react';

export const AuthModal: React.FC = () => {
  const {
    isAuthModalOpen,
    setIsAuthModalOpen,
    firebaseUser,
    createMemberAccount,
    signInWithEmailPasswordAuth,
    signInWithGoogleAuth,
    signOutFirebaseAuth,
  } = useApp();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isRegistering, setIsRegistering] = useState(false);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState<AddressLocation>({
    street: '',
    city: '',
    state: '',
    postalCode: '',
    country: '',
  });

  if (!isAuthModalOpen) return null;

  const handleEmailPasswordSignIn = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSubmitting(true);
    setErrorMessage('');
    try {
      await signInWithEmailPasswordAuth(email.trim(), password);
      setPassword('');
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Sign-in failed. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setIsSubmitting(true);
    setErrorMessage('');
    try {
      await signInWithGoogleAuth('CHURCH_MEMBER');
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Sign-in failed. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCreateAccount = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSubmitting(true);
    setErrorMessage('');
    try {
      await createMemberAccount({
        firstName,
        lastName,
        email,
        password,
        accountType: 'CHURCH_MEMBER',
        phone,
        ...address,
      });
      setPassword('');
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Account creation failed.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSignOut = async () => {
    setIsSubmitting(true);
    setErrorMessage('');
    try {
      await signOutFirebaseAuth();
      setIsAuthModalOpen(false);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Sign-out failed. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="account-dialog-title"
        className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="mb-6 flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-indigo-600 dark:text-indigo-400">
              CJ Church
            </p>
            <h2 id="account-dialog-title" className="mt-1 text-lg font-bold text-slate-900 dark:text-white">
              {firebaseUser ? 'Your account' : isRegistering ? 'Create account' : 'Sign in'}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setIsAuthModalOpen(false)}
            aria-label="Close account dialog"
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {firebaseUser ? (
          <div className="space-y-4">
            <p className="break-all text-sm text-slate-600 dark:text-slate-300">
              Signed in as <span className="font-semibold">{firebaseUser.email}</span>
            </p>
            <button
              type="button"
              onClick={handleSignOut}
              disabled={isSubmitting}
              className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-slate-300 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <LogOut className="h-4 w-4" />
              Sign out
            </button>
          </div>
        ) : isRegistering ? (
          <div className="space-y-4">
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Create an account to join CJ Church. You can apply to the 300k evangelist program after creating your account.
            </p>
            <form onSubmit={handleCreateAccount} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <label className="block space-y-1 text-xs font-medium text-slate-700 dark:text-slate-300">
                  First name
                  <input required maxLength={80} autoComplete="given-name" value={firstName} onChange={(event) => setFirstName(event.target.value)} disabled={isSubmitting} className="min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
                </label>
                <label className="block space-y-1 text-xs font-medium text-slate-700 dark:text-slate-300">
                  Last name
                  <input required maxLength={80} autoComplete="family-name" value={lastName} onChange={(event) => setLastName(event.target.value)} disabled={isSubmitting} className="min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
                </label>
              </div>
              <label className="block space-y-1 text-xs font-medium text-slate-700 dark:text-slate-300">
                Phone
                <input required type="tel" maxLength={32} autoComplete="tel" value={phone} onChange={(event) => setPhone(event.target.value)} disabled={isSubmitting} className="min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
              </label>
              <AddressLocationFields
                value={address}
                onChange={setAddress}
                disabled={isSubmitting}
                labelClassName="block space-y-1 text-xs font-medium text-slate-700 dark:text-slate-300"
                inputClassName="min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
              <label className="block space-y-1 text-xs font-medium text-slate-700 dark:text-slate-300">
                Email
                <input required type="email" maxLength={254} autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} disabled={isSubmitting} className="min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
              </label>
              <label className="block space-y-1 text-xs font-medium text-slate-700 dark:text-slate-300">
                Password (at least 8 characters)
                <input required type="password" minLength={8} autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} disabled={isSubmitting} className="min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
              </label>
              <button type="submit" disabled={isSubmitting} className="min-h-11 w-full rounded-xl bg-indigo-600 px-4 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50">
                {isSubmitting ? 'Creating account…' : 'Create account'}
              </button>
            </form>
            <button type="button" onClick={() => setIsRegistering(false)} disabled={isSubmitting} className="w-full text-sm font-semibold text-indigo-600 hover:underline dark:text-indigo-400">
              Already have an account? Sign in
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Sign in with your email and password or Google account. New Google accounts are created as CJ Church members.
            </p>
            <form onSubmit={handleEmailPasswordSignIn} className="space-y-3">
              <label className="block space-y-1 text-xs font-medium text-slate-700 dark:text-slate-300">
                Email
                <input
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  disabled={isSubmitting}
                  className="min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </label>
              <label className="block space-y-1 text-xs font-medium text-slate-700 dark:text-slate-300">
                Password
                <input
                  type="password"
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  disabled={isSubmitting}
                  className="min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </label>
              <button
                type="submit"
                disabled={isSubmitting}
                className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-indigo-700 disabled:opacity-50"
              >
                <LogIn className="h-4 w-4" />
                {isSubmitting ? 'Please wait…' : 'Sign in with email'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setErrorMessage('');
                  setIsRegistering(true);
                }}
                disabled={isSubmitting}
                className="min-h-11 w-full rounded-xl border border-indigo-200 px-4 text-sm font-semibold text-indigo-700 transition-colors hover:bg-indigo-50 disabled:opacity-50 dark:border-indigo-900 dark:text-indigo-300 dark:hover:bg-indigo-950/30"
              >
                Create a new account
              </button>
            </form>
            <div className="flex items-center gap-3 text-xs text-slate-400">
              <span className="h-px flex-1 bg-slate-200 dark:bg-slate-700" />
              or
              <span className="h-px flex-1 bg-slate-200 dark:bg-slate-700" />
            </div>
            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={isSubmitting}
              className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-slate-300 px-4 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <LogIn className="h-4 w-4" />
              {isSubmitting ? 'Please wait…' : 'Continue with Google'}
            </button>
          </div>
        )}

        {errorMessage && (
          <p role="alert" className="mt-4 break-words text-sm text-rose-600 dark:text-rose-400">
            {errorMessage}
          </p>
        )}
      </section>
    </div>
  );
};
