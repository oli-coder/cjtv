import { useApp } from '../../context/AppContext';
import { ShoppingBag, Shield, Church, LogIn } from 'lucide-react';

export const Header = () => {
  const {
    viewMode,
    setViewMode,
    cart,
    setIsCartOpen,
    openAuthModal,
    firebaseUser,
  } = useApp();

  const totalCartCount = cart.reduce((total, item) => total + item.quantity, 0);

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/95">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-2.5">
          <span aria-hidden="true" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-600 text-base font-bold text-white">
            ✝
          </span>
          <span className="truncate text-base font-bold tracking-tight text-slate-900 dark:text-white sm:text-lg">
            CJ Church
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={openAuthModal}
            className="inline-flex min-h-10 items-center gap-2 rounded-lg px-3 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <LogIn className="h-4 w-4" />
            <span className="hidden sm:inline">
              {firebaseUser?.displayName || firebaseUser?.email || 'Sign in'}
            </span>
            <span className="sm:hidden">{firebaseUser ? 'Account' : 'Sign in'}</span>
          </button>

          <button
            type="button"
            onClick={() => setIsCartOpen(true)}
            aria-label={`Open bookstore cart${totalCartCount ? `, ${totalCartCount} items` : ''}`}
            className="relative flex h-10 w-10 items-center justify-center rounded-lg text-slate-700 transition-colors hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <ShoppingBag className="h-4 w-4" />
            {totalCartCount > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-indigo-600 px-1 text-[10px] font-bold text-white">
                {totalCartCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setViewMode(viewMode === 'ADMIN_PORTAL' ? 'MEMBER_APP' : 'ADMIN_PORTAL')}
            aria-label={viewMode === 'ADMIN_PORTAL' ? 'Return to member area' : 'Open leadership portal'}
            className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-slate-900 px-3 text-xs font-semibold text-white transition-colors hover:bg-slate-700 dark:bg-indigo-600 dark:hover:bg-indigo-500"
          >
            {viewMode === 'ADMIN_PORTAL' ? <Church className="h-4 w-4" /> : <Shield className="h-4 w-4" />}
            <span className="hidden sm:inline">{viewMode === 'ADMIN_PORTAL' ? 'Member area' : 'Leadership'}</span>
          </button>
        </div>
      </div>
    </header>
  );
};
