import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { Member, MembershipType, MemberStatus, GrowthStage } from '../../types';
import { AddMemberModal } from '../modals/AddMemberModal';
import {
  Search,
  Filter,
  Download,
  UserPlus,
  MoreVertical,
  CheckCircle,
  Clock,
  Flame,
  X,
  Mail,
  Phone,
  MapPin,
  Calendar,
  Heart,
  FileSpreadsheet,
} from 'lucide-react';

export const MemberDirectoryCRM: React.FC = () => {
  const {
    members,
    updateMemberStatus,
    updateMemberGrowthStage,
    formatMoney,
    activeClaimRole,
    activeCoordinatorTerritory,
    activeCoordinatorTerritories,
    firebaseUser,
  } = useApp();
  const isCoordinator = activeClaimRole === 'COORDINATOR';

  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [growthFilter, setGrowthFilter] = useState<string>('ALL');

  const [selectedMember, setSelectedMember] = useState<Member | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [actionError, setActionError] = useState('');

  const handleGrowthStageChange = async (member: Member, growthStage: GrowthStage) => {
    setActionError('');
    try {
      await updateMemberGrowthStage(member.memberId, growthStage);
      setSelectedMember({ ...member, growthStage });
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Unable to update the growth stage.');
    }
  };

  const handleStatusChange = async (member: Member, status: MemberStatus) => {
    setActionError('');
    try {
      await updateMemberStatus(member.memberId, status);
      setSelectedMember({ ...member, status });
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Unable to update the member status.');
    }
  };

  // Filtering
  const filteredMembers = members.filter((m) => {
    const matchesSearch =
      `${m.personalInfo.firstName} ${m.personalInfo.lastName}`.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.personalInfo.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.location.city.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.location.country.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesType = typeFilter === 'ALL' || m.membershipType === typeFilter;
    const matchesStatus = statusFilter === 'ALL' || m.status === statusFilter;
    const matchesGrowth = growthFilter === 'ALL' || m.growthStage === growthFilter;
    const coordinatorScope = !isCoordinator || (
      m.createdByUid === firebaseUser?.uid &&
      activeCoordinatorTerritories.some((territory) =>
        m.createdTerritory === territory.name && m.createdTerritoryId === territory.id
      ) &&
      (m.membershipType === 'STAFF' ||
        m.membershipType === '300K_WORKER' ||
        (m.membershipType === 'MEMBER' && m.growthStage === 'New Believer') ||
        m.growthStage === 'Discipleship Worker' ||
        m.growthStage === 'Ordained Leader')
    );

    return coordinatorScope && matchesSearch && matchesType && matchesStatus && matchesGrowth;
  });

  // Export to CSV
  const handleExportCSV = () => {
    const headers = [
      'Member ID',
      'First Name',
      'Last Name',
      'Email',
      'Phone',
      'Type',
      'Status',
      'Growth Stage',
      'Baptized',
      'City',
      'Country',
      ...(!isCoordinator ? ['Giving YTD'] : []),
    ];
    const rows = filteredMembers.map((m) => [
      m.memberId,
      m.personalInfo.firstName,
      m.personalInfo.lastName,
      m.personalInfo.email,
      m.personalInfo.phone,
      m.membershipType,
      m.status,
      m.growthStage,
      m.baptismStatus.isBaptized ? 'Yes' : 'No',
      m.location.city,
      m.location.country,
      ...(!isCoordinator ? [m.givingYTD] : []),
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `agape_members_export_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      {/* Top Header & Actions */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs uppercase font-semibold text-indigo-600 dark:text-indigo-400 tracking-wider">
            Church Operations &amp; Discipleship CRM
          </span>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white mt-0.5">
            {isCoordinator ? 'Territory Member Directory' : 'Global Member Directory'}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {isCoordinator
              ? 'View members you added in your assigned regions: staff, 300k workers, discipleship workers, and ordained leaders.'
              : 'Searchable member records, spiritual growth pipelines, baptism records, and family links.'}
          </p>
          {isCoordinator && (
            <p className="text-xs text-indigo-600 dark:text-indigo-400 mt-1">
              Assigned regions: {activeCoordinatorTerritories.map(({ name }) => name).join(', ') || activeCoordinatorTerritory || 'None'}
            </p>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleExportCSV}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
          <button
            onClick={() => setIsAddModalOpen(true)}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm transition-colors"
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>Add Member / Worker</span>
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm flex flex-col md:flex-row items-center justify-between gap-3 text-xs">
        {/* Search input */}
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by name, email, city..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/50 text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
        </div>

        {/* Dropdown Filters */}
        <div className="flex items-center gap-2 w-full md:w-auto overflow-x-auto">
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/50 text-slate-700 dark:text-slate-200 font-medium"
          >
            <option value="ALL">All Types</option>
            <option value="STAFF">Pastoral Staff</option>
            <option value="300K_WORKER">300k Missionary</option>
            {!isCoordinator && (
              <>
                <option value="MEMBER">Standard Member</option>
                <option value="VISITOR">First-Time Visitor</option>
              </>
            )}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/50 text-slate-700 dark:text-slate-200 font-medium"
          >
            <option value="ALL">All Statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="NEEDS_FOLLOW_UP">Needs Follow-Up</option>
            <option value="FIRST_TIME_VISITOR">First-Time Visitor</option>
            <option value="EVANGELIST_CAPTAIN">Evangelist Captain</option>
          </select>

          <select
            value={growthFilter}
            onChange={(e) => setGrowthFilter(e.target.value)}
            className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/50 text-slate-700 dark:text-slate-200 font-medium"
          >
            <option value="ALL">All Growth Stages</option>
            {!isCoordinator && (
              <>
                <option value="New Believer">New Believer</option>
                <option value="Foundation Class">Foundation Class</option>
                <option value="Water Baptized">Water Baptized</option>
              </>
            )}
            <option value="Discipleship Worker">Discipleship Worker</option>
            <option value="Ordained Leader">Ordained Leader</option>
          </select>
        </div>
      </div>

      {/* Main CRM Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 text-slate-400 uppercase tracking-wider text-[10px]">
                <th className="py-3 px-4">Member Name &amp; Contact</th>
                <th className="py-3 px-4">Role / Type</th>
                <th className="py-3 px-4">Growth Stage</th>
                <th className="py-3 px-4">Baptism Status</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Location</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredMembers.map((m) => (
                <tr
                  key={m.memberId}
                  onClick={() => setSelectedMember(m)}
                  className="hover:bg-slate-50 dark:hover:bg-slate-800/40 cursor-pointer transition-colors"
                >
                  <td className="py-3.5 px-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 font-bold flex items-center justify-center shrink-0">
                        {m.personalInfo.firstName[0]}
                      </div>
                      <div>
                        <span className="font-semibold text-slate-900 dark:text-white block">
                          {m.personalInfo.firstName} {m.personalInfo.lastName}
                        </span>
                        <span className="text-[11px] text-slate-400 font-mono">
                          {m.personalInfo.email}
                        </span>
                      </div>
                    </div>
                  </td>

                  <td className="py-3.5 px-4">
                    <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                      {m.membershipType.replace('_', ' ')}
                    </span>
                  </td>

                  <td className="py-3.5 px-4">
                    <span className="text-slate-700 dark:text-slate-300 font-medium">
                      {m.growthStage}
                    </span>
                  </td>

                  <td className="py-3.5 px-4">
                    {m.baptismStatus.isBaptized ? (
                      <span className="text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1 text-[11px]">
                        <CheckCircle className="w-3.5 h-3.5" />
                        <span>Baptized</span>
                      </span>
                    ) : (
                      <span className="text-slate-400 text-[11px]">Pending Class</span>
                    )}
                  </td>

                  <td className="py-3.5 px-4">
                    <span
                      className={`text-[11px] font-semibold ${
                        m.status === 'ACTIVE'
                          ? 'text-emerald-600'
                          : m.status === 'EVANGELIST_CAPTAIN'
                          ? 'text-indigo-600'
                          : 'text-amber-600'
                      }`}
                    >
                      {m.status.replace(/_/g, ' ')}
                    </span>
                  </td>

                  <td className="py-3.5 px-4 text-slate-500">
                    {m.location.city}, {m.location.country}
                  </td>

                  <td className="py-3.5 px-4 text-right">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedMember(m);
                      }}
                      className="px-2.5 py-1 rounded bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-200 text-xs font-medium"
                    >
                      Inspect Profile
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Member Details Inspector Drawer */}
      {selectedMember && (
        <div className="fixed inset-0 z-50 flex items-center justify-end bg-slate-900/60 backdrop-blur-sm animate-fade-in">
          <div className="relative w-full max-w-lg h-full bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 shadow-2xl p-6 overflow-y-auto space-y-6">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
              <div>
                <span className="text-[10px] text-slate-400 uppercase tracking-wider block font-bold">
                  Member Profile Dossier
                </span>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                  {selectedMember.personalInfo.firstName} {selectedMember.personalInfo.lastName}
                </h3>
              </div>
              <button
                onClick={() => setSelectedMember(null)}
                className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {actionError && (
              <p role="alert" className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/30 text-rose-700 dark:text-rose-300 text-xs">
                {actionError}
              </p>
            )}

            {/* Quick Status Modifiers */}
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <label className="text-slate-400 text-[10px] uppercase font-bold block mb-1">
                  Change Growth Stage
                </label>
                <select
                  value={selectedMember.growthStage}
                  onChange={(e) => void handleGrowthStageChange(selectedMember, e.target.value as GrowthStage)}
                  className="w-full p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                >
                  {!isCoordinator && (
                    <>
                      <option value="New Believer">New Believer</option>
                      <option value="Foundation Class">Foundation Class</option>
                      <option value="Water Baptized">Water Baptized</option>
                    </>
                  )}
                  <option value="Discipleship Worker">Discipleship Worker</option>
                  <option value="Ordained Leader">Ordained Leader</option>
                </select>
              </div>

              <div>
                <label className="text-slate-400 text-[10px] uppercase font-bold block mb-1">
                  Update Member Status
                </label>
                <select
                  value={selectedMember.status}
                  onChange={(e) => void handleStatusChange(selectedMember, e.target.value as MemberStatus)}
                  className="w-full p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                >
                  <option value="ACTIVE">Active</option>
                  <option value="NEEDS_FOLLOW_UP">Needs Follow-Up</option>
                  <option value="FIRST_TIME_VISITOR">First-Time Visitor</option>
                  <option value="EVANGELIST_CAPTAIN">Evangelist Captain</option>
                </select>
              </div>
            </div>

            {/* Contact Specs */}
            <div className="space-y-3 text-xs">
              <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                <Mail className="w-4 h-4 text-slate-400" />
                <span className="font-mono">{selectedMember.personalInfo.email}</span>
              </div>
              <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                <Phone className="w-4 h-4 text-slate-400" />
                <span className="font-mono">{selectedMember.personalInfo.phone}</span>
              </div>
              <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                <MapPin className="w-4 h-4 text-slate-400" />
                <span>
                  {selectedMember.location.address}, {selectedMember.location.city}, {selectedMember.location.country}
                </span>
              </div>
            </div>

            {/* Giving Ledger (Restricted Role Access) */}
            {!isCoordinator && (
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700 space-y-2">
                <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400 block">
                  Financial Giving (Leadership Restricted)
                </span>
                <div className="flex justify-between items-baseline">
                  <span className="text-xs text-slate-600 dark:text-slate-300">YTD Charitable Total:</span>
                  <span className="font-mono text-base font-bold text-slate-900 dark:text-white">
                    {formatMoney(selectedMember.givingYTD, selectedMember.currency)}
                  </span>
                </div>
              </div>
            )}

            {/* Ministry Groups */}
            <div className="space-y-2 text-xs">
              <span className="text-slate-400 text-[10px] uppercase font-bold block">
                Active Ministry Groups
              </span>
              <div className="flex flex-wrap gap-2">
                {selectedMember.ministryGroups.map((g, i) => (
                  <span
                    key={i}
                    className="px-2.5 py-1 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-medium"
                  >
                    {g}
                  </span>
                ))}
              </div>
            </div>

            {/* Pastoral Notes */}
            {selectedMember.notes && (
              <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200 space-y-1">
                <span className="font-bold block">Pastoral Care Notes:</span>
                <p>{selectedMember.notes}</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Add Member Modal */}
      <AddMemberModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
      />
    </div>
  );
};
