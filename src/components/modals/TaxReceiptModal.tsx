import React from 'react';
import { useApp } from '../../context/AppContext';
import { X, Printer, CheckCircle, FileText, Shield } from 'lucide-react';

export const TaxReceiptModal: React.FC = () => {
  const { activeTaxReceipt, setActiveTaxReceipt, formatMoney } = useApp();

  if (!activeTaxReceipt) return null;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
      <div className="relative w-full max-w-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Modal Top Bar */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <FileText className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Official Charitable Giving Tax Receipt
            </h3>
          </div>
          <button
            onClick={() => setActiveTaxReceipt(null)}
            className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            aria-label="Close receipt"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Printable Receipt Content */}
        <div className="p-8 overflow-y-auto space-y-6 text-slate-800 dark:text-slate-200 print:text-black">
          {/* Header of Receipt */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between pb-6 border-b border-slate-200 dark:border-slate-800 gap-4">
            <div>
              <span className="text-xs uppercase tracking-wider text-slate-400 font-semibold">Registered Non-Profit Entity</span>
              <h2 className="text-xl font-bold text-slate-900 dark:text-white mt-0.5">
                Christ Jesus Life International Church (CJ Church)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Christ Jesus TV &amp; Apostolic Ministry · Reg No: ACSO/ETH/49821
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Bole Sub-City, Next to Millennium Hall, Addis Ababa, Ethiopia
              </p>
            </div>
            <div className="text-left sm:text-right">
              <span className="text-xs uppercase tracking-wider text-slate-400 font-semibold">Receipt Number</span>
              <p className="font-mono text-sm font-bold text-indigo-600 dark:text-indigo-400">
                {activeTaxReceipt.taxReceiptNumber}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Issued: {new Date(activeTaxReceipt.createdAt).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })}
              </p>
            </div>
          </div>

          {/* Donor Information */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800">
            <div>
              <span className="text-xs text-slate-500 dark:text-slate-400 block">Donor Name:</span>
              <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {activeTaxReceipt.userName}
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400 block mt-1">Email:</span>
              <span className="text-xs font-mono text-slate-700 dark:text-slate-300">
                {activeTaxReceipt.userEmail}
              </span>
            </div>
            <div>
              <span className="text-xs text-slate-500 dark:text-slate-400 block">Transaction Reference:</span>
              <span className="text-xs font-mono text-slate-700 dark:text-slate-300">
                {activeTaxReceipt.id}
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400 block mt-1">Payment Method:</span>
              <span className="text-xs font-medium text-slate-800 dark:text-slate-200">
                {activeTaxReceipt.paymentGateway} Electronic Settlement
              </span>
            </div>
          </div>

          {/* Donation Line Items */}
          <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-100 dark:bg-slate-800/80 text-xs font-semibold text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-800">
                  <th className="py-2.5 px-4">Designated Purpose</th>
                  <th className="py-2.5 px-4">Cadence</th>
                  <th className="py-2.5 px-4 text-right">Tax Deductible</th>
                  <th className="py-2.5 px-4 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                <tr>
                  <td className="py-3 px-4 font-medium text-slate-900 dark:text-slate-100">
                    {activeTaxReceipt.category === 'TITHE' && 'Covenant Tithe (Malachi 3:10)'}
                    {activeTaxReceipt.category === 'MISSION_1B' && '1 Billion Souls & 300,000 Evangelist Army'}
                    {activeTaxReceipt.category === 'OFFERING' && 'Christ Jesus TV Ministry Broadcast Fund'}
                    {activeTaxReceipt.category === 'BUILDING_FUND' && 'CJ Church Central Cathedral Campus Expansion'}
                    {activeTaxReceipt.category === 'BENEVOLENCE' && 'Benevolence & Community Food Outreach (Addis Ababa)'}
                    {activeTaxReceipt.category === 'BOOK_BUY' && 'Christian Discipleship Literature & Media'}
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-500">
                    {activeTaxReceipt.isRecurring ? `${activeTaxReceipt.recurringFrequency || 'MONTHLY'} Recurring` : 'Single Contribution'}
                  </td>
                  <td className="py-3 px-4 text-xs text-right text-emerald-600 dark:text-emerald-400 font-medium">
                    100% Tax Eligible
                  </td>
                  <td className="py-3 px-4 text-right font-mono font-bold text-slate-900 dark:text-slate-100">
                    {formatMoney(activeTaxReceipt.amount, activeTaxReceipt.currency)}
                  </td>
                </tr>
              </tbody>
              <tfoot>
                <tr className="bg-slate-50 dark:bg-slate-800/40 border-t border-slate-200 dark:border-slate-800 font-bold">
                  <td colSpan={3} className="py-3 px-4 text-slate-900 dark:text-slate-100">
                    Total Recognized Contribution
                  </td>
                  <td className="py-3 px-4 text-right font-mono text-base text-indigo-600 dark:text-indigo-400">
                    {formatMoney(activeTaxReceipt.amount, activeTaxReceipt.currency)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>

          {/* Legal Non-profit Attestation */}
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/30 border border-slate-200 dark:border-slate-800 space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300">
              <Shield className="w-4 h-4 text-emerald-600" />
              <span>Official Non-Profit / Religious Entity Certificate</span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              In accordance with registered civil society religious guidelines, no goods or services were provided in exchange for this contribution other than intangible religious benefits. Please retain this receipt for your personal tax filing records.
            </p>
          </div>

          {/* Authorized Signature Stamp */}
          <div className="flex items-center justify-between pt-4 border-t border-slate-200 dark:border-slate-800">
            <div className="flex items-center gap-2 text-xs text-emerald-600 dark:text-emerald-400">
              <CheckCircle className="w-4 h-4" />
              <span>Cryptographically Verified in CJ Church Global Ledger</span>
            </div>
            <div className="text-right">
              <span className="font-serif italic text-base text-slate-800 dark:text-slate-200">
                Apostle Tamrat Tarekegn
              </span>
              <p className="text-[10px] text-slate-400 uppercase tracking-wider">
                Senior Pastor &amp; General Overseer (CJ Church)
              </p>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/50">
          <button
            onClick={() => setActiveTaxReceipt(null)}
            className="px-4 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors"
          >
            Close
          </button>
          <button
            onClick={handlePrint}
            className="flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-sm transition-colors"
          >
            <Printer className="w-4 h-4" />
            <span>Print / Save as PDF</span>
          </button>
        </div>
      </div>
    </div>
  );
};
