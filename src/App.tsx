import React, { useState } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { Header } from './components/layout/Header';
import { MemberApp } from './components/member/MemberApp';
import { AdminDashboard } from './components/admin/AdminDashboard';
import { CartModal } from './components/modals/CartModal';
import { TaxReceiptModal } from './components/modals/TaxReceiptModal';
import { DigitalReaderModal } from './components/modals/DigitalReaderModal';
import { AuthModal } from './components/modals/AuthModal';

function AppContent() {
  const { viewMode } = useApp();
  const [activeMemberTab, setActiveMemberTab] = useState('services');
  const [activeAdminTab, setActiveAdminTab] = useState('overview');

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col justify-between selection:bg-indigo-600 selection:text-white">
      <div>
        <Header />

        {/* Dynamic Dual-Facing Experience: Member Mobile/Web vs Admin Operating Dashboard */}
        <main className="transition-opacity duration-200">
          {viewMode === 'ADMIN_PORTAL' ? (
            <AdminDashboard
              activeTab={activeAdminTab}
              setActiveTab={setActiveAdminTab}
            />
          ) : (
            <MemberApp
              activeTab={activeMemberTab}
              setActiveTab={setActiveMemberTab}
            />
          )}
        </main>
      </div>

      {/* Modals */}
      <AuthModal />
      <CartModal />
      <TaxReceiptModal />
      <DigitalReaderModal />

      <footer className="border-t border-slate-200 bg-white px-4 py-5 text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-400">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 sm:flex-row sm:px-2">
          <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
            <span className="font-bold text-slate-900 dark:text-white tracking-tight">
              Christ Jesus Life International Church (CJ Church)
            </span>
            <span aria-hidden="true">·</span>
            <span>Addis Ababa, Ethiopia</span>
          </div>
          <span>&copy; {new Date().getFullYear()} CJ Church</span>
        </div>
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  );
}
