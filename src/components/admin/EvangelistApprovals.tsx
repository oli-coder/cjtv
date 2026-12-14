import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { AppointCoordinatorModal } from '../modals/AppointCoordinatorModal';
import {
  Flame,
  Shield,
  CheckCircle,
  XCircle,
  Clock,
  UserCheck,
  UserPlus,
  MapPin,
  Calendar,
  Sparkles,
  Search,
  Filter,
} from 'lucide-react';

export const EvangelistApprovals: React.FC = () => {
  const {
    members,
    evangelistApplications,
    approveEvangelist,
    rejectEvangelist,
    currentUser,
    squads,
    hasClaim,
    activeClaimRole,
  } = useApp();

  const [isAppointCoordinatorOpen, setIsAppointCoordinatorOpen] = useState(false);
  const [selectedSquadForApproval, setSelectedSquadForApproval] = useState<Record<string, string>>({});
  const [activeTab, setActiveTab] = useState<'pending' | 'approved' | 'coordinators'>('pending');
  const [rejectionModalId, setRejectionModalId] = useState<string | null>(null);
  const [rejectionReason, setRejectionReason] = useState('Requires additional foundational classes before field deployment.');
  const [actionError, setActionError] = useState('');

  // Filter 300k Workers
  const pendingApplicants = evangelistApplications.filter(
    (m) => m.membershipType === '300K_WORKER' && m.workerApprovalStatus === 'PENDING_APPROVAL'
  );

  const approvedWorkers = evangelistApplications.filter(
    (m) => m.membershipType === '300K_WORKER' && m.workerApprovalStatus === 'APPROVED'
  );

  const globalCoordinators = members.filter(
    (m) => m.membershipType === 'STAFF' && m.appointedBy
  );

  const isSuperAdmin = hasClaim('SUPER_ADMIN');

  const handleApprove = async (memberId: string) => {
    if (!isSuperAdmin) {
      alert('Security policy violation: Only SUPER_ADMIN claims holder can commission 300k evangelists.');
      return;
    }
    setActionError('');
    try {
      await approveEvangelist(memberId, selectedSquadForApproval[memberId] || undefined);
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Unable to approve this application.');
    }
  };

  const handleConfirmReject = async (memberId: string) => {
    if (!isSuperAdmin) {
      alert('Security policy violation: Only SUPER_ADMIN claims holder can reject evangelists.');
      return;
    }
    setActionError('');
    try {
      await rejectEvangelist(memberId, rejectionReason);
      setRejectionModalId(null);
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Unable to reject this application.');
    }
  };

  return (
    <div className="space-y-6">
      {actionError && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-200">{actionError}</p>}
      {/* Header with Appoint Coordinator Button */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs uppercase font-semibold text-rose-600 dark:text-rose-400 tracking-wider flex items-center gap-1.5">
            <Flame className="w-4 h-4 fill-rose-500" />
            Super Admin Apostolic Commissioning Console
          </span>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white mt-0.5">
            300,000 Evangelist Approvals &amp; Coordinator Directorate
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Sole apostolic authority to vet and approve applicants for the 300k field army and credential Global Coordinators.
          </p>
        </div>

        {/* Action: Appoint Global Coordinator (Super Admin Only) */}
        <div className="flex items-center gap-2">
          {isSuperAdmin ? (
            <button
              onClick={() => setIsAppointCoordinatorOpen(true)}
              className="flex items-center gap-1.5 px-4 py-2.5 text-xs font-bold rounded-xl bg-amber-600 hover:bg-amber-700 text-white shadow-sm transition-colors"
            >
              <Shield className="w-4 h-4" />
              <span>Appoint Global Coordinator</span>
            </button>
          ) : (
            <div className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-[11px] text-slate-500 flex items-center gap-1.5">
              <Shield className="w-3.5 h-3.5" />
              <span>Coordinator Appointment Restricted to Super Admin</span>
            </div>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-2">
        <button
          onClick={() => setActiveTab('pending')}
          className={`flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl transition-all ${
            activeTab === 'pending'
              ? 'bg-rose-600 text-white shadow-sm'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <Clock className="w-3.5 h-3.5" />
          <span>Pending Approvals ({pendingApplicants.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('approved')}
          className={`flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl transition-all ${
            activeTab === 'approved'
              ? 'bg-indigo-600 text-white shadow-sm'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <CheckCircle className="w-3.5 h-3.5" />
          <span>Commissioned Evangelists ({approvedWorkers.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('coordinators')}
          className={`flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl transition-all ${
            activeTab === 'coordinators'
              ? 'bg-amber-600 text-white shadow-sm'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <Shield className="w-3.5 h-3.5" />
          <span>Appointed Global Coordinators ({globalCoordinators.length})</span>
        </button>
      </div>

      {/* TAB 1: PENDING 300K APPLICANTS QUEUE */}
      {activeTab === 'pending' && (
        <div className="space-y-4">
          {pendingApplicants.length === 0 ? (
            <div className="p-12 text-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl space-y-2">
              <CheckCircle className="w-8 h-8 text-emerald-500 mx-auto" />
              <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                All Evangelist Applications Vetted!
              </h4>
              <p className="text-xs text-slate-400 max-w-sm mx-auto">
                No applicants currently waiting in the apostolic approval queue. Prospective workers can apply from the public member app.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {pendingApplicants.map((applicant) => {
                const app = applicant.evangelistApplication;
                return (
                  <div
                    key={applicant.memberId}
                    className="bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-900/50 rounded-3xl p-6 shadow-sm space-y-4 flex flex-col justify-between"
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="text-base font-bold text-slate-900 dark:text-white">
                              {applicant.personalInfo.firstName} {applicant.personalInfo.lastName}
                            </h3>
                            <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 text-[10px] font-bold">
                              Awaiting Vetting
                            </span>
                          </div>
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                            {applicant.location.address}, {applicant.location.city}, {applicant.location.country}
                          </p>
                        </div>
                        <span className="text-[11px] font-mono text-slate-400">
                          {applicant.personalInfo.phone}
                        </span>
                      </div>

                      {/* Testimony and spiritual experience */}
                      {app && (
                        <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800 space-y-2 text-xs">
                          <div className="flex justify-between text-[11px] text-slate-400">
                            <span>Years in Faith: <strong>{app.yearsInFaith} Years</strong></span>
                            <span>Applied: {new Date(app.appliedAt).toLocaleDateString()}</span>
                          </div>
                          <div>
                            <span className="text-[10px] uppercase font-bold text-slate-400 block">
                              Salvation Testimony &amp; Burden:
                            </span>
                            <p className="text-slate-700 dark:text-slate-300 italic mt-0.5 leading-relaxed">
                              &ldquo;{app.testimony}&rdquo;
                            </p>
                          </div>
                        </div>
                      )}

                      {/* Squad Deployment Assignment */}
                      <div className="text-xs space-y-1">
                        <label className="text-slate-500 font-medium block">
                          Assign to Harvest Outpost Squad:
                        </label>
                        <select
                          value={selectedSquadForApproval[applicant.memberId] || ''}
                          onChange={(e) =>
                            setSelectedSquadForApproval({
                              ...selectedSquadForApproval,
                              [applicant.memberId]: e.target.value,
                            })
                          }
                          className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-medium"
                        >
                          <option value="">No squad assigned yet</option>
                          {squads.map((sq) => (
                            <option key={sq.id} value={sq.id}>
                              {sq.name} ({sq.country} · {sq.activeWorkers} active)
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {/* Super Admin Decision Controls */}
                    <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
                      {isSuperAdmin ? (
                        <>
                          <button
                            onClick={() => setRejectionModalId(applicant.memberId)}
                            className="px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-xl transition-colors"
                          >
                            Reject Application
                          </button>

                          <button
                            onClick={() => void handleApprove(applicant.memberId)}
                            className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl shadow-sm transition-colors"
                          >
                            <UserCheck className="w-4 h-4" />
                            <span>Approve &amp; Commission to 300k Army</span>
                          </button>
                        </>
                      ) : (
                        <div className="w-full p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-[11px] text-slate-500 text-center font-medium">
                          Commissioning authority restricted to Super Admin (Apostle Tamrat Tarekegn)
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: COMMISSIONED 300K WORKERS */}
      {activeTab === 'approved' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-400 uppercase tracking-wider text-[10px]">
                  <th className="py-3 px-3">Evangelist Name</th>
                  <th className="py-3 px-3">Phone &amp; Email</th>
                  <th className="py-3 px-3">Base Outpost</th>
                  <th className="py-3 px-3">Assigned Squad</th>
                  <th className="py-3 px-3">Approved By</th>
                  <th className="py-3 px-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {approvedWorkers.map((w) => {
                  const assignedSquad = squads.find((s) => s.id === w.assignedSquadId);
                  return (
                    <tr key={w.memberId} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="py-3 px-3 font-semibold text-slate-900 dark:text-white">
                        {w.personalInfo.firstName} {w.personalInfo.lastName}
                      </td>
                      <td className="py-3 px-3 text-slate-500 font-mono text-[11px]">
                        {w.personalInfo.phone} · {w.personalInfo.email}
                      </td>
                      <td className="py-3 px-3 text-slate-600 dark:text-slate-300">
                        {w.location.city}, {w.location.country}
                      </td>
                      <td className="py-3 px-3 font-medium text-indigo-600 dark:text-indigo-400">
                        {assignedSquad?.name || 'Not assigned'}
                      </td>
                      <td className="py-3 px-3 text-slate-500 text-[11px]">
                        {w.evangelistApplication?.approvedBy || 'Apostle Tamrat Tarekegn'}
                      </td>
                      <td className="py-3 px-3">
                        <span className="text-emerald-600 dark:text-emerald-400 font-bold text-[11px]">
                          ✓ Commissioned &amp; Deployed
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: APPOINTED GLOBAL COORDINATORS */}
      {activeTab === 'coordinators' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {globalCoordinators.map((c) => (
              <div
                key={c.memberId}
                className="bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-900/40 rounded-3xl p-6 shadow-sm space-y-3"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="w-10 h-10 rounded-2xl bg-amber-500/10 text-amber-600 flex items-center justify-center font-bold text-sm">
                      <Shield className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-slate-900 dark:text-white">
                        {c.personalInfo.firstName} {c.personalInfo.lastName}
                      </h3>
                      <span className="text-[10px] text-amber-600 font-semibold uppercase tracking-wider block">
                        Credentialed Global Coordinator
                      </span>
                    </div>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800 text-xs space-y-1">
                  <span className="text-[10px] text-slate-400 uppercase font-bold block">
                    Assigned Global Jurisdiction:
                  </span>
                  <p className="font-semibold text-slate-800 dark:text-slate-200">
                    {c.appointedTerritory }
                  </p>
                  <p className="text-[11px] text-slate-400 pt-1">
                    Directly appointed (Apostle Tamrat Tarekegn).
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Rejection Reason Modal */}
      {rejectionModalId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
          <div className="relative w-full max-w-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-2xl space-y-4 text-xs">
            <h4 className="text-sm font-bold text-slate-900 dark:text-white">
              Decline Evangelist Application
            </h4>
            <p className="text-slate-500">
              Provide pastoral feedback on why candidate cannot be commissioned at this time:
            </p>
            <textarea
              rows={3}
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
            />
            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setRejectionModalId(null)}
                className="px-3 py-1.5 text-slate-500 font-medium"
              >
                Cancel
              </button>
              <button
                onClick={() => void handleConfirmReject(rejectionModalId)}
                className="px-4 py-1.5 bg-rose-600 text-white font-bold rounded-xl"
              >
                Confirm Decline
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Appoint Coordinator Modal */}
      <AppointCoordinatorModal
        isOpen={isAppointCoordinatorOpen}
        onClose={() => setIsAppointCoordinatorOpen(false)}
      />
    </div>
  );
};
