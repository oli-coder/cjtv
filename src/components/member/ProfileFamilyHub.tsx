import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { INITIAL_FAMILIES } from '../../data/mockData';
import {
  QrCode,
  Users,
  Award,
  FileText,
  DollarSign,
  Heart,
  Calendar,
  CheckCircle2,
  Download,
  Share2,
  Shield,
  ChevronRight,
  UserPlus,
} from 'lucide-react';

export const ProfileFamilyHub: React.FC = () => {
  const {
    currentUser,
    transactions,
    formatMoney,
    setActiveTaxReceipt,
    openAuthModal,
  } = useApp();

  const [activeTab, setActiveTab] = useState<'id' | 'family' | 'giving' | 'growth'>('id');
  const [downloadStatementNotice, setDownloadStatementNotice] = useState(false);

  // User's transactions
  const userTransactions = transactions.filter((t) => t.userId === currentUser.memberId);
  const totalGivenYTD = userTransactions
    .filter((t) => t.type === 'DONATION' && t.status === 'SUCCESS')
    .reduce((sum, t) => sum + t.amount, 0);

  // Family unit
  const family = INITIAL_FAMILIES.find((f) => f.familyId === currentUser.familyId);

  const stages = [
    'New Believer',
    'Foundation Class',
    'Water Baptized',
    'Discipleship Worker',
    'Ordained Leader',
  ] as const;

  const currentStageIndex = stages.indexOf(currentUser.growthStage as typeof stages[number]);

  if (currentUser.memberId === 'guest') {
    return (
      <section className="mx-auto max-w-2xl rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-10">
        <h1 className="text-xl font-bold text-slate-900 dark:text-white">Member profile</h1>
        <p className="mt-3 text-sm text-slate-600 dark:text-slate-300">
          Sign in to view your account. Member records and digital passes are not yet connected to the church database.
        </p>
        <button
          type="button"
          onClick={openAuthModal}
          className="mt-5 min-h-11 rounded-xl bg-indigo-600 px-5 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          Sign in
        </button>
      </section>
    );
  }

  const handleDownloadAnnualStatement = () => {
    setDownloadStatementNotice(true);
    setTimeout(() => {
      setDownloadStatementNotice(false);
      window.print();
    }, 1000);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Profile Overview Card */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-8 shadow-sm flex flex-col sm:flex-row items-center sm:items-start gap-6">
        <div className="relative">
          <div className="w-24 h-24 rounded-2xl bg-gradient-to-tr from-indigo-600 to-indigo-800 text-white font-bold text-3xl flex items-center justify-center shadow-lg shadow-indigo-600/20">
            {currentUser.personalInfo.firstName[0]}
            {currentUser.personalInfo.lastName[0]}
          </div>

          <span className="absolute -bottom-2 -right-2 px-2 py-0.5 rounded-full bg-slate-900 text-white text-[10px] font-bold border-2 border-white dark:border-slate-900 uppercase">
            {currentUser.membershipType.replace('_', ' ')}
          </span>
        </div>

        <div className="flex-1 text-center sm:text-left space-y-2">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
                {currentUser.personalInfo.firstName} {currentUser.personalInfo.lastName}
              </h2>
              <div className="flex items-center justify-center sm:justify-start gap-2 text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                <span>{currentUser.location.city}, {currentUser.location.country}</span>
                <span aria-hidden="true">·</span>
                <span>Member since {new Date(currentUser.createdAt).getFullYear()}</span>
              </div>
            </div>

            <div className="flex items-center justify-center gap-2">
              <span className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/40 px-3 py-1 rounded-full border border-indigo-100 dark:border-indigo-900/50">
                {currentUser.growthStage}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-2">
            {currentUser.ministryGroups.map((group, i) => (
              <span
                key={i}
                className="text-[11px] font-medium text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 px-2.5 py-0.5 rounded-lg"
              >
                {group}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Sub Tabs */}
      <div className="flex items-center gap-2 p-1 bg-slate-100 dark:bg-slate-800 rounded-2xl overflow-x-auto max-w-full">
        {[
          { id: 'id', label: 'Digital Member ID & Pass', icon: QrCode },
          { id: 'family', label: 'Family Membership Hub', icon: Users },
          { id: 'giving', label: 'Giving Statements & Receipts', icon: DollarSign },
          { id: 'growth', label: 'Spiritual Growth Stage', icon: Award },
        ].map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as typeof activeTab)}
              className={`flex-1 flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors ${
                activeTab === tab.id
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab 1: Digital ID Card */}
      {activeTab === 'id' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Card Face */}
          <div className="relative rounded-3xl bg-gradient-to-br from-indigo-950 via-slate-900 to-slate-950 text-white p-7 shadow-xl border border-indigo-900/40 flex flex-col justify-between min-h-[260px] overflow-hidden">
            {/* Background design elements */}
            <div className="absolute -top-12 -right-12 w-48 h-48 bg-indigo-600/10 rounded-full blur-2xl pointer-events-none" />

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-7 h-7 rounded-lg bg-indigo-600 text-white flex items-center justify-center font-bold text-sm">
                  ✝
                </span>
                <span className="font-bold text-sm tracking-tight">CJ CHURCH · CHRIST JESUS LIFE</span>
              </div>
              <span className="text-[10px] uppercase font-bold tracking-wider text-amber-400 bg-amber-400/10 px-2 py-0.5 rounded border border-amber-400/30">
                ADDIS ABABA DIGITAL PASS
              </span>
            </div>

            <div className="py-4 space-y-1">
              <span className="text-[10px] text-slate-400 uppercase tracking-wider">Member Name</span>
              <h3 className="text-xl font-bold tracking-tight">
                {currentUser.personalInfo.firstName} {currentUser.personalInfo.lastName}
              </h3>
              <p className="text-xs text-indigo-300">
                {currentUser.growthStage} · {currentUser.location.city}
              </p>
            </div>

            <div className="flex items-end justify-between pt-4 border-t border-white/10 text-xs">
              <div>
                <span className="text-[10px] text-slate-400 block font-mono">MEMBER IDENTIFIER</span>
                <span className="font-mono font-bold text-indigo-300">
                  {currentUser.memberId.toUpperCase()}
                </span>
              </div>
              <div className="text-right">
                <span className="text-[10px] text-slate-400 block font-mono">STATUS</span>
                <span className="font-semibold text-emerald-400">ACTIVE COVENANT</span>
              </div>
            </div>
          </div>

          {/* QR Code & Door Scanning instructions */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 flex flex-col items-center justify-center text-center space-y-3">
            <div className="p-3 bg-white rounded-2xl border-2 border-slate-900 dark:border-indigo-600 shadow-md">
              <svg viewBox="0 0 100 100" className="w-36 h-36">
                <rect width="100" height="100" fill="white" />
                <rect x="10" y="10" width="24" height="24" fill="black" />
                <rect x="14" y="14" width="16" height="16" fill="white" />
                <rect x="18" y="18" width="8" height="8" fill="black" />
                <rect x="66" y="10" width="24" height="24" fill="black" />
                <rect x="70" y="14" width="16" height="16" fill="white" />
                <rect x="74" y="18" width="8" height="8" fill="black" />
                <rect x="10" y="66" width="24" height="24" fill="black" />
                <rect x="14" y="70" width="16" height="16" fill="white" />
                <rect x="18" y="74" width="8" height="8" fill="black" />
                <rect x="44" y="16" width="6" height="6" fill="black" />
                <rect x="52" y="24" width="6" height="8" fill="black" />
                <rect x="40" y="40" width="20" height="20" fill="black" />
                <rect x="44" y="44" width="12" height="12" fill="white" />
                <rect x="48" y="48" width="4" height="4" fill="black" />
                <rect x="68" y="48" width="8" height="8" fill="black" />
                <rect x="44" y="72" width="8" height="12" fill="black" />
                <rect x="70" y="70" width="14" height="14" fill="black" />
              </svg>
            </div>
            <div className="space-y-1">
              <h4 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                Touchless Check-in QR
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs">
                Scan at any sanctuary gate, kids check-in station, or conference registration point for instant family check-in.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Family Hub */}
      {activeTab === 'family' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-8 space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Family Covenant Roster · {family?.familyName || 'Household'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Link spouses, children, and dependents for integrated Sunday School check-ins and joint tax reporting.
              </p>
            </div>
            <button
              onClick={() => alert('Family linking request sent to church admin')}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-700 transition-colors"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Link Family Member</span>
            </button>
          </div>

          <div className="space-y-3">
            {family?.members.map((fm) => (
              <div
                key={fm.memberId}
                className="flex items-center justify-between p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 font-bold text-sm flex items-center justify-center">
                    {fm.name[0]}
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-slate-900 dark:text-white">
                      {fm.name}
                    </h4>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                      Relationship: <strong>{fm.relationship}</strong> · ID: {fm.memberId}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-1 rounded bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 text-xs font-medium">
                    Verified Linked
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 3: Giving Statements */}
      {activeTab === 'giving' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl bg-indigo-50/60 dark:bg-indigo-950/30 border border-indigo-100 dark:border-indigo-900/40">
            <div>
              <span className="text-xs text-indigo-700 dark:text-indigo-300 font-medium uppercase tracking-wider block">
                Year-To-Date Charitable Total (2026)
              </span>
              <h3 className="text-2xl font-bold text-slate-900 dark:text-white font-mono mt-0.5">
                {formatMoney(totalGivenYTD > 0 ? totalGivenYTD : currentUser.givingYTD)}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                All donations are 100% tax-deductible under IRS Section 501(c)(3).
              </p>
            </div>

            <button
              onClick={handleDownloadAnnualStatement}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm transition-colors whitespace-nowrap self-start sm:self-center"
            >
              <Download className="w-4 h-4" />
              <span>Download Annual Tax Statement (PDF)</span>
            </button>
          </div>

          {/* Transactions List */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Contribution History &amp; Official Receipts
            </h4>

            {userTransactions.length === 0 ? (
              <p className="text-xs text-slate-400 py-6 text-center">
                No past transactions recorded under this profile.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
                {userTransactions.map((tx) => (
                  <div
                    key={tx.id}
                    className="p-4 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-slate-900 dark:text-white">
                          {tx.category.replace('_', ' ')}
                        </span>
                        <span className="text-[10px] font-mono text-indigo-600 dark:text-indigo-400">
                          {tx.taxReceiptNumber}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {new Date(tx.createdAt).toLocaleDateString()} · Gateway: {tx.paymentGateway}
                      </div>
                    </div>

                    <div className="flex items-center gap-4">
                      <span className="font-mono text-xs font-bold text-slate-900 dark:text-white">
                        {formatMoney(tx.amount, tx.currency)}
                      </span>
                      <button
                        onClick={() => setActiveTaxReceipt(tx)}
                        className="flex items-center gap-1 px-2.5 py-1 rounded bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-300 text-xs font-medium"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        <span>Receipt</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab 4: Spiritual Growth Stage Pipeline */}
      {activeTab === 'growth' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-8 space-y-6">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Spiritual Growth Milestone Ladder
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Track your discipleship pathway from new birth to ordained global leadership.
            </p>
          </div>

          <div className="relative pl-6 space-y-8 before:absolute before:left-2.5 before:top-3 before:bottom-3 before:w-0.5 before:bg-slate-200 dark:before:bg-slate-800">
            {stages.map((stage, idx) => {
              const isDone = idx <= currentStageIndex;
              const isCurrent = idx === currentStageIndex;
              return (
                <div key={stage} className="relative flex items-start gap-4">
                  <div
                    className={`absolute -left-6 top-0.5 w-5 h-5 rounded-full flex items-center justify-center text-white ${
                      isDone ? 'bg-emerald-600' : 'bg-slate-300 dark:bg-slate-700'
                    }`}
                  >
                    {isDone ? <CheckCircle2 className="w-3.5 h-3.5" /> : <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                  </div>

                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <h4 className={`text-xs font-bold ${isCurrent ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-900 dark:text-white'}`}>
                        {stage}
                      </h4>
                      {isCurrent && (
                        <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-600 bg-indigo-50 dark:bg-indigo-950/60 px-2 py-0.5 rounded">
                          Current Stage
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {stage === 'New Believer' && 'Accepted salvation in Christ and began reading the Word.'}
                      {stage === 'Foundation Class' && 'Completed 8-week apostolic spiritual doctrine course.'}
                      {stage === 'Water Baptized' && `Full immersion baptism by water (${currentUser.baptismStatus.isBaptized ? 'Completed' : 'Pending'}).`}
                      {stage === 'Discipleship Worker' && 'Active mobilization with the 300,000 Evangelism force.'}
                      {stage === 'Ordained Leader' && 'Apostolic leadership over cell groups, campus hubs, and squads.'}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
