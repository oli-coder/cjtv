import React from 'react';
import { useApp } from '../../context/AppContext';
import { SoulHarvestCenter } from './SoulHarvestCenter';
import { MemberDirectoryCRM } from './MemberDirectoryCRM';
import { StoreInventoryManager } from './StoreInventoryManager';
import { FinancialAuditReports } from './FinancialAuditReports';
import { ProgramsManager } from './ProgramsManager';
import { EvangelistApprovals } from './EvangelistApprovals';
import { ClaimsManagementConsole } from './ClaimsManagementConsole';
import { CoordinatorMessages } from './CoordinatorMessages';
import { LocationsLearningPage } from '../LocationsLearningPage';
import {
  Globe,
  Users,
  Package,
  DollarSign,
  Radio,
  Shield,
  Key,
  Flame,
  CheckCircle,
  Lock,
  ShieldAlert,
  ArrowRight,
  MessageCircle,
  MapPinned,
} from 'lucide-react';

interface AdminDashboardProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({ activeTab, setActiveTab }) => {
  const {
    totalSoulsHarvested,
    members,
    currentUser,
    activeClaimRole,
    hasClaim,
    setViewMode,
    openAuthModal,
  } = useApp();

  const pendingApprovalsCount = members.filter(
    (m) => m.membershipType === '300K_WORKER' && m.workerApprovalStatus === 'PENDING_APPROVAL'
  ).length;

  const isSuperAdmin = hasClaim('SUPER_ADMIN');
  const isCoordinator = hasClaim('COORDINATOR');
  const isStaff = hasClaim('STAFF');

  // ROOT SECURITY ENFORCEMENT:
  // If active user only has 'MEMBER' claim, access to Admin Operating Dashboard is completely restricted.
  if (activeClaimRole === 'MEMBER') {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16">
        <div className="p-8 sm:p-12 rounded-3xl bg-slate-900 border border-slate-800 text-center space-y-6 shadow-2xl">
          <div className="w-16 h-16 rounded-3xl bg-rose-500/10 text-rose-500 flex items-center justify-center mx-auto border border-rose-500/20">
            <Lock className="w-8 h-8" />
          </div>

          <div className="space-y-2">
            <span className="px-3 py-1 rounded bg-rose-500/20 text-rose-400 font-mono text-[11px] font-bold uppercase tracking-wider">
              FIREBASE CLAIMS GUARD · 403 FORBIDDEN
            </span>
            <h2 className="text-2xl font-bold text-white">
              Apostolic Operating Center Access Restricted
            </h2>
            <p className="text-xs text-slate-400 max-w-lg mx-auto leading-relaxed">
              Your active Firebase user token holds the claim <code className="text-rose-400 font-mono bg-slate-800 px-1.5 py-0.5 rounded">role: 'MEMBER'</code>. Access to church operations, the 1B Soul Harvest Directorate, and financial ledgers requires elevated administrative claims:
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-left text-xs max-w-lg mx-auto">
            <div className="p-3 rounded-2xl bg-slate-800/60 border border-slate-700 space-y-1">
              <span className="font-mono text-amber-400 font-bold block text-[10px]">
                SUPER_ADMIN
              </span>
              <p className="text-[11px] text-slate-300">
                Apostle Tamrat Tarekegn. Complete apostolic authority.
              </p>
            </div>
            <div className="p-3 rounded-2xl bg-slate-800/60 border border-slate-700 space-y-1">
              <span className="font-mono text-indigo-400 font-bold block text-[10px]">
                COORDINATOR
              </span>
              <p className="text-[11px] text-slate-300">
                Appointed field generals overseeing 1B harvest and squads.
              </p>
            </div>
            <div className="p-3 rounded-2xl bg-slate-800/60 border border-slate-700 space-y-1">
              <span className="font-mono text-blue-400 font-bold block text-[10px]">
                STAFF
              </span>
              <p className="text-[11px] text-slate-300">
                Media broadcasting and bookstore inventory staff.
              </p>
            </div>
          </div>

          <div className="pt-2 border-t border-slate-800 space-y-3">
            <p className="text-xs text-slate-400">
              Access is granted only to accounts provisioned with a verified Firebase role. Contact a church administrator if you need access.
            </p>
            <button
              onClick={() => setViewMode('MEMBER_APP')}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium"
            >
              Return to Member App
            </button>
          </div>
        </div>
      </div>
    );
  }

  const renderActiveTab = () => {
    if (activeClaimRole === 'FIELD_WORKER' &&
      !['overview', 'harvest', 'register-soul', 'messages'].includes(activeTab)) {
      return <SoulHarvestCenter />;
    }
    if (activeClaimRole === 'COORDINATOR' &&
      !['overview', 'harvest', 'crm', 'register-soul', 'add-field-worker', 'messages', 'locations-learning'].includes(activeTab)) {
      return <MemberDirectoryCRM />;
    }

    switch (activeTab) {
      case 'overview':
      case 'harvest':
        return <SoulHarvestCenter />;
      case 'register-soul':
        return <SoulHarvestCenter view="register-soul" />;
      case 'add-field-worker':
        return <SoulHarvestCenter view="add-field-worker" />;
      case 'messages':
        return activeClaimRole === 'COORDINATOR' || activeClaimRole === 'FIELD_WORKER'
          ? <CoordinatorMessages />
          : <SoulHarvestCenter />;
      case 'approvals':
        return <EvangelistApprovals />;
      case 'claims':
        return <ClaimsManagementConsole />;
      case 'crm':
        return <MemberDirectoryCRM />;
      case 'inventory':
        return <StoreInventoryManager />;
      case 'finance':
        return <FinancialAuditReports />;
      case 'programs':
        return <ProgramsManager />;
      case 'locations-learning':
        return isSuperAdmin
          ? <LocationsLearningPage mode="admin" />
          : isCoordinator
            ? <LocationsLearningPage mode="leader" />
            : <SoulHarvestCenter />;
      default:
        return <SoulHarvestCenter />;
    }
  };

  const navItems = [
    {
      id: 'overview',
      label: '1B Harvest Operations',
      icon: Globe,
      allowed: hasClaim(['SUPER_ADMIN', 'COORDINATOR', 'FIELD_WORKER']),
    },
    {
      id: 'register-soul',
      label: 'Register New Soul',
      icon: Flame,
      allowed: hasClaim(['SUPER_ADMIN', 'COORDINATOR', 'FIELD_WORKER']),
    },
    {
      id: 'add-field-worker',
      label: 'Add Missionary',
      icon: Users,
      allowed: hasClaim(['SUPER_ADMIN', 'COORDINATOR']),
    },
    {
      id: 'messages',
      label: 'Messages',
      icon: MessageCircle,
      allowed: activeClaimRole === 'COORDINATOR' || activeClaimRole === 'FIELD_WORKER',
    },
    {
      id: 'approvals',
      label: '300k Evangelist Approvals',
      icon: Flame,
      badge: pendingApprovalsCount > 0 ? pendingApprovalsCount : undefined,
      allowed: isSuperAdmin,
    },
    {
      id: 'claims',
      label: 'Role Management',
      icon: Key,
      allowed: isSuperAdmin,
    },
    {
      id: 'crm',
      label: 'Member Directory',
      icon: Users,
      allowed: hasClaim(['SUPER_ADMIN', 'COORDINATOR']),
    },
    {
      id: 'inventory',
      label: 'Bookstore & Stock',
      icon: Package,
      allowed: hasClaim(['SUPER_ADMIN', 'STAFF']),
    },
    {
      id: 'finance',
      label: 'Financial Audits & Revenue',
      icon: DollarSign,
      allowed: isSuperAdmin,
      locked: !isSuperAdmin,
    },
    {
      id: 'programs',
      label: 'Streaming & Programs',
      icon: Radio,
      allowed: hasClaim(['SUPER_ADMIN', 'STAFF']),
    },
    {
      id: 'locations-learning',
      label: 'Bible Study Members',
      icon: MapPinned,
      allowed: hasClaim(['SUPER_ADMIN', 'COORDINATOR']),
    },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* Leadership Admin Header Banner */}
      <div className="p-6 rounded-3xl bg-slate-900 text-white border border-slate-800 shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded bg-indigo-500 text-white font-bold text-[10px] tracking-wider uppercase">
              APOSTOLIC HEADQUARTERS · ADDIS ABABA
            </span>
            <span className="text-slate-400 text-xs">·</span>
            <span className="text-slate-300 text-xs font-medium">
              Christ Jesus Life International Church (CJ Church)
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
            1 Billion Souls &amp; 300,000 Evangelist Operating Center
          </h1>
          <p className="text-xs text-slate-400 max-w-2xl">
            Apostolic command console under Super Admin oversight. Field evangelist sign-ups require vetting and approval; Global Coordinators are credentialed directly.
          </p>
        </div>

        {/* Live Authenticated Claim Token Indicator */}
        <div className="flex items-center gap-3 bg-slate-800/90 p-3 rounded-2xl border border-slate-700">
          <div className="w-8 h-8 rounded-xl bg-slate-700 flex items-center justify-center font-bold text-xs text-amber-400">
            <Key className="w-4 h-4" />
          </div>
          <div className="text-left">
            <span className="text-[10px] text-slate-400 uppercase tracking-wider block font-semibold">
              Authenticated Token
            </span>
            <span className="font-mono text-xs font-bold text-amber-400">
              claim.role: '{activeClaimRole}'
            </span>
          </div>
          {activeClaimRole !== 'COORDINATOR' && (
            <>
              <div className="w-px h-8 bg-slate-700" />
              <div className="text-right">
                <span className="text-[10px] text-slate-400 uppercase tracking-wider block font-semibold">
                  Pending 300k
                </span>
                <span className="font-mono text-xs font-bold text-emerald-400 tabular-nums">
                  {pendingApprovalsCount} Vetting
                </span>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Admin Module Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-2 overflow-x-auto">
        {navItems
          .filter((item) => item.allowed)
          .map((item) => {
            const Icon = item.icon;
            const isActive =
              activeTab === item.id || (item.id === 'overview' && activeTab === 'harvest');
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`flex items-center gap-2 py-2 px-4 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                  isActive
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{item.label}</span>
                {item.locked && (
                  <Lock className="w-3 h-3 text-amber-400 opacity-80" />
                )}
                {item.badge && (
                  <span className="px-1.5 py-0.2 rounded-full bg-rose-500 text-white text-[10px] font-bold">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
      </div>

      {/* Active Tab View */}
      {renderActiveTab()}
    </div>
  );
};
