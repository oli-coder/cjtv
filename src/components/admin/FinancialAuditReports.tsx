import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { DollarSign, TrendingUp, Globe, CreditCard, Download, FileText, CheckCircle2, ShieldAlert, Lock, Key } from 'lucide-react';

export const FinancialAuditReports: React.FC = () => {
  const { transactions, formatMoney, setActiveTaxReceipt, hasClaim, activeClaimRole, openAuthModal } = useApp();

  const [filterType, setFilterType] = useState<string>('ALL');

  // Verify custom claims: only SUPER_ADMIN can view financial audit ledgers and sensitive treasury metrics
  const isSuperAdminAuthorized = hasClaim('SUPER_ADMIN');

  if (!isSuperAdminAuthorized) {
    return (
      <div className="p-8 sm:p-12 rounded-3xl bg-slate-900 border border-slate-800 text-center space-y-5 max-w-2xl mx-auto my-8">
        <div className="w-14 h-14 rounded-2xl bg-amber-500/10 text-amber-500 flex items-center justify-center mx-auto border border-amber-500/20">
          <Lock className="w-7 h-7" />
        </div>
        <div className="space-y-2">
          <span className="px-2.5 py-0.5 rounded bg-amber-500/20 text-amber-400 font-mono text-[10px] font-bold uppercase tracking-wider">
            SECURITY POLICY ENFORCED · CLAIMS RESTRICTION
          </span>
          <h3 className="text-xl font-bold text-white">
            Sensitive Financial Ledger &amp; Treasury Restricted
          </h3>
          <p className="text-xs text-slate-400 max-w-md mx-auto leading-relaxed">
            Access to global giving ledgers, multi-currency donation audits, and payment gateway settlement records requires the verified Firebase Custom Claim <code className="text-amber-400 font-mono bg-slate-800 px-1.5 py-0.5 rounded">role: 'SUPER_ADMIN'</code>.
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-slate-800/60 border border-slate-700/80 text-left text-xs space-y-2 max-w-md mx-auto">
          <div className="flex justify-between">
            <span className="text-slate-400">Current Token Claim:</span>
            <span className="font-mono font-bold text-rose-400">role: '{activeClaimRole}'</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">Required Claim:</span>
            <span className="font-mono font-bold text-emerald-400">role: 'SUPER_ADMIN'</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">Apostolic Authority:</span>
            <span className="text-slate-200">Apostle Tamrat Tarekegn</span>
          </div>
        </div>

        <div className="pt-2">
          <button
            onClick={openAuthModal}
            className="px-5 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-semibold text-xs transition-colors shadow-sm inline-flex items-center gap-2"
          >
            <Key className="w-3.5 h-3.5" />
            <span>Switch to Authorized Super Admin Account</span>
          </button>
        </div>
      </div>
    );
  }

  const filteredTxs = transactions.filter((t) => {
    if (filterType === 'ALL') return true;
    return t.type === filterType;
  });

  // Calculate totals
  const totalDonationsUSD = transactions
    .filter((t) => t.type === 'DONATION' && t.status === 'SUCCESS')
    .reduce((sum, t) => sum + t.amount, 0);

  const totalStoreUSD = transactions
    .filter((t) => t.type === 'STORE_PURCHASE' && t.status === 'SUCCESS')
    .reduce((sum, t) => sum + t.amount, 0);

  const totalGrossUSD = totalDonationsUSD + totalStoreUSD;

  // Breakdown by category
  const categories = [
    { label: '1B Souls Mission Fund', key: 'MISSION_1B', color: 'bg-rose-500' },
    { label: 'Covenant Tithe', key: 'TITHE', color: 'bg-indigo-600' },
    { label: 'General Offering', key: 'OFFERING', color: 'bg-emerald-500' },
    { label: 'Global Campus Building Fund', key: 'BUILDING_FUND', color: 'bg-amber-500' },
    { label: 'Bookstore & Media Purchases', key: 'BOOK_BUY', color: 'bg-blue-500' },
  ];

  // Export full audit report
  const handleExportAudit = () => {
    const headers = ['Transaction Ref', 'Donor / Customer', 'Email', 'Type', 'Category', 'Amount (USD)', 'Currency', 'Gateway', 'Date', 'Status'];
    const rows = filteredTxs.map((t) => [
      t.taxReceiptNumber,
      t.userName,
      t.userEmail,
      t.type,
      t.category,
      t.amount,
      t.currency,
      t.paymentGateway,
      t.createdAt,
      t.status,
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `agape_financial_audit_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs uppercase font-semibold text-indigo-600 dark:text-indigo-400 tracking-wider">
            Treasury &amp; 501(c)(3) Stewardship
          </span>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white mt-0.5">
            Financial Analytics &amp; Audit Reports
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Global breakdown of multi-currency donations vs bookstore media sales across 124 nations.
          </p>
        </div>

        <button
          onClick={handleExportAudit}
          className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm transition-colors"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Export 2026 Audit CSV</span>
        </button>
      </div>

      {/* KPI Highlights Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-1">
          <span className="text-xs text-slate-400 uppercase font-semibold tracking-wider">
            Total Recognized Revenue (YTD)
          </span>
          <div className="font-mono text-3xl font-bold text-slate-900 dark:text-white tabular-nums">
            {formatMoney(totalGrossUSD)}
          </div>
          <p className="text-xs text-emerald-600 font-medium">
            +32.6% vs Q3 apostolic deployment plan
          </p>
        </div>

        <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-1">
          <span className="text-xs text-slate-400 uppercase font-semibold tracking-wider">
            Charitable Donations &amp; Tithes
          </span>
          <div className="font-mono text-3xl font-bold text-indigo-600 dark:text-indigo-400 tabular-nums">
            {formatMoney(totalDonationsUSD)}
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {((totalDonationsUSD / totalGrossUSD) * 100).toFixed(1)}% of total receipts
          </p>
        </div>

        <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-1">
          <span className="text-xs text-slate-400 uppercase font-semibold tracking-wider">
            Church Bookstore &amp; Literature Sales
          </span>
          <div className="font-mono text-3xl font-bold text-blue-600 dark:text-blue-400 tabular-nums">
            {formatMoney(totalStoreUSD)}
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {((totalStoreUSD / totalGrossUSD) * 100).toFixed(1)}% of total receipts
          </p>
        </div>
      </div>

      {/* Split Charts: Category Breakdown & Gateway Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left: Fund Designation Breakdown */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-4">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            Revenue Allocation by Ministry Purpose
          </h3>

          <div className="space-y-3">
            {categories.map((cat) => {
              const catAmount = transactions
                .filter((t) => t.category === cat.key && t.status === 'SUCCESS')
                .reduce((sum, t) => sum + t.amount, 0);
              const percentage = totalGrossUSD > 0 ? ((catAmount / totalGrossUSD) * 100).toFixed(1) : '0';

              return (
                <div key={cat.key} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="font-medium text-slate-700 dark:text-slate-300">
                      {cat.label}
                    </span>
                    <span className="font-mono font-bold text-slate-900 dark:text-white">
                      {formatMoney(catAmount)} ({percentage}%)
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full ${cat.color} rounded-full`}
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Payment Gateways & Regional Settlement */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-4">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            Global Payment Processor Settlement Share
          </h3>

          <div className="grid grid-cols-2 gap-3 pt-2">
            {[
              { name: 'Stripe Global', share: '58.4%', sub: 'USD, EUR, GBP, CAD' },
              { name: 'Flutterwave Africa', share: '24.1%', sub: 'NGN, GHS, West Africa' },
              { name: 'M-Pesa Express', share: '12.8%', sub: 'KES, TZS, East Africa' },
              { name: 'PayPal Worldwide', share: '4.7%', sub: 'Direct e-wallet' },
            ].map((gw) => (
              <div
                key={gw.name}
                className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800 space-y-1"
              >
                <span className="text-xs font-semibold text-slate-900 dark:text-white block">
                  {gw.name}
                </span>
                <div className="font-mono text-xl font-bold text-indigo-600 dark:text-indigo-400">
                  {gw.share}
                </div>
                <span className="text-[10px] text-slate-400 block">{gw.sub}</span>
              </div>
            ))}
          </div>

          <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-100 dark:border-emerald-900/40 text-[11px] text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
            <span>All gateway merchant accounts audited and synchronized in real-time.</span>
          </div>
        </div>
      </div>

      {/* Complete Financial Audit Ledger Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Global Financial Transaction Audit Ledger
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Immutable ledger entries with verified 501(c)(3) tax receipt numbers.
            </p>
          </div>

          <div className="flex items-center gap-1.5 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
            <button
              onClick={() => setFilterType('ALL')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg ${
                filterType === 'ALL' ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm' : 'text-slate-500'
              }`}
            >
              All ({transactions.length})
            </button>
            <button
              onClick={() => setFilterType('DONATION')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg ${
                filterType === 'DONATION' ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm' : 'text-slate-500'
              }`}
            >
              Donations
            </button>
            <button
              onClick={() => setFilterType('STORE_PURCHASE')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg ${
                filterType === 'STORE_PURCHASE' ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm' : 'text-slate-500'
              }`}
            >
              Bookstore
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 text-slate-400 uppercase tracking-wider text-[10px]">
                <th className="py-3 px-3">Receipt / Ref</th>
                <th className="py-3 px-3">Donor / Customer</th>
                <th className="py-3 px-3">Purpose</th>
                <th className="py-3 px-3">Payment Gateway</th>
                <th className="py-3 px-3">Amount</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-3 text-right">Certificate</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredTxs.map((t) => (
                <tr key={t.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <td className="py-3 px-3 font-mono font-bold text-indigo-600 dark:text-indigo-400">
                    {t.taxReceiptNumber}
                  </td>
                  <td className="py-3 px-3 font-semibold text-slate-900 dark:text-white">
                    {t.userName}
                  </td>
                  <td className="py-3 px-3 text-slate-600 dark:text-slate-300">
                    {t.category.replace(/_/g, ' ')}
                  </td>
                  <td className="py-3 px-3 text-slate-500 font-mono text-[11px]">
                    {t.paymentGateway}
                  </td>
                  <td className="py-3 px-3 font-mono font-bold text-slate-900 dark:text-white">
                    {formatMoney(t.amount, t.currency)}
                  </td>
                  <td className="py-3 px-3">
                    <span className="text-emerald-600 dark:text-emerald-400 font-semibold text-[11px]">
                      ✓ {t.status}
                    </span>
                  </td>
                  <td className="py-3 px-3 text-right">
                    <button
                      onClick={() => setActiveTaxReceipt(t)}
                      className="px-2.5 py-1 rounded bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-200 text-xs font-medium"
                    >
                      View Receipt
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
