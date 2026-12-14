import React, { useEffect, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { AddressLocation, AddressLocationFields } from '../common/AddressLocationFields';
import { Member, MembershipType, MemberStatus, GrowthStage } from '../../types';
import { X, UserPlus, Check } from 'lucide-react';

interface AddMemberModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AddMemberModal: React.FC<AddMemberModalProps> = ({ isOpen, onClose }) => {
  const { addMember, activeClaimRole, activeCoordinatorTerritories } = useApp();
  const isCoordinator = activeClaimRole === 'COORDINATOR';

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [gender, setGender] = useState<'MALE' | 'FEMALE'>('MALE');
  const [dob, setDob] = useState('1995-05-15');
  const [address, setAddress] = useState<AddressLocation>({
    street: '',
    city: '',
    state: '',
    country: 'United States',
    postalCode: '',
  });
  const [membershipType, setMembershipType] = useState<MembershipType>('MEMBER');
  const [status, setStatus] = useState<MemberStatus>('ACTIVE');
  const [growthStage, setGrowthStage] = useState<GrowthStage>('New Believer');
  const [isBaptized, setIsBaptized] = useState(false);
  const [ministryGroupInput, setMinistryGroupInput] = useState('Worship & Media');
  const [notes, setNotes] = useState('');
  const [territoryId, setTerritoryId] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState('');

  useEffect(() => {
    if (isOpen && isCoordinator) {
      setMembershipType('300K_WORKER');
      setGrowthStage('Discipleship Worker');
      setTerritoryId(activeCoordinatorTerritories[0]?.id || '');
    }
    if (isOpen) setSaveError('');
  }, [activeCoordinatorTerritories, isCoordinator, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firstName || !lastName || !email) return;

    setIsSaving(true);
    setSaveError('');
    try {
      await addMember({
        personalInfo: {
          firstName,
          lastName,
          email,
          phone,
          gender,
          dob,
        },
        location: {
          address: address.street,
          city: address.city,
          state: address.state,
          country: address.country,
          zipCode: address.postalCode,
        },
        membershipType,
        status,
        growthStage,
        familyId: `fam_${Date.now()}`,
        familyRole: 'HEAD',
        ministryGroups: ministryGroupInput ? [ministryGroupInput] : [],
        baptismStatus: {
          isBaptized,
          date: isBaptized ? new Date().toISOString().split('T')[0] : undefined,
        },
        givingYTD: 0,
        currency: 'USD',
        notes,
        ...(isCoordinator ? {
          createdTerritoryId: territoryId,
          createdTerritory: activeCoordinatorTerritories.find(({ id }) => id === territoryId)?.name,
        } : {}),
      });
      onClose();
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : 'Unable to save this member record.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
      <div className="relative w-full max-w-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <UserPlus className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Register New Church Member / Missionary
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-lg"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-4 text-xs">
          {isCoordinator && (
            <div className="p-3 rounded-xl bg-indigo-50 dark:bg-indigo-950/30 text-indigo-800 dark:text-indigo-200">
              Select which assigned region to use for this directory record.
            </div>
          )}
          {saveError && (
            <p role="alert" className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/30 text-rose-700 dark:text-rose-300">
              {saveError}
            </p>
          )}
          <div className="grid grid-cols-2 gap-3">
            {isCoordinator && (
              <div className="col-span-2">
                <label className="font-medium text-slate-700 dark:text-slate-300 block mb-1">Assigned region *</label>
                <select
                  required
                  value={territoryId}
                  onChange={(event) => setTerritoryId(event.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white p-2.5 text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                >
                  {activeCoordinatorTerritories.map(({ id, name }) => (
                    <option key={id} value={id}>{name}</option>
                  ))}
                </select>
              </div>
            )}
            <div>
              <label className="font-medium text-slate-700 dark:text-slate-300 block mb-1">First Name *</label>
              <input
                required
                type="text"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                placeholder="e.g. Samuel"
                className="w-full p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="font-medium text-slate-700 dark:text-slate-300 block mb-1">Last Name *</label>
              <input
                required
                type="text"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                placeholder="e.g. Adebayo"
                className="w-full p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-medium text-slate-700 dark:text-slate-300 block mb-1">Email Address *</label>
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="samuel@example.com"
                className="w-full p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="font-medium text-slate-700 dark:text-slate-300 block mb-1">Phone Number</label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+1 (555) 000-0000"
                className="w-full p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="font-medium text-slate-700 dark:text-slate-300 block mb-1">Membership Type</label>
              <select
                value={membershipType}
                onChange={(e) => setMembershipType(e.target.value as MembershipType)}
                className="w-full p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              >
                <option value="STAFF">Church Staff</option>
                <option value="300K_WORKER">300k Missionary</option>
                {!isCoordinator && (
                  <>
                    <option value="MEMBER">Standard Member</option>
                    <option value="VISITOR">First-Time Visitor</option>
                  </>
                )}
              </select>
            </div>
            <div>
              <label className="font-medium text-slate-700 dark:text-slate-300 block mb-1">Growth Stage</label>
              <select
                value={growthStage}
                onChange={(e) => setGrowthStage(e.target.value as GrowthStage)}
                className="w-full p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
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
              <label className="font-medium text-slate-700 dark:text-slate-300 block mb-1">Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as MemberStatus)}
                className="w-full p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              >
                <option value="ACTIVE">Active</option>
                <option value="NEEDS_FOLLOW_UP">Needs Follow-Up</option>
                <option value="FIRST_TIME_VISITOR">First Time Visitor</option>
                <option value="EVANGELIST_CAPTAIN">Evangelist Captain</option>
              </select>
            </div>
          </div>

          <AddressLocationFields
            value={address}
            onChange={setAddress}
            labelClassName="block font-medium text-slate-700 dark:text-slate-300"
            inputClassName="mt-1 w-full rounded-lg border border-slate-200 bg-white p-2.5 text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />

          <div className="flex items-center gap-2 pt-1">
            <input
              type="checkbox"
              id="baptized"
              checked={isBaptized}
              onChange={(e) => setIsBaptized(e.target.checked)}
              className="w-4 h-4 text-indigo-600 rounded"
            />
            <label htmlFor="baptized" className="text-slate-700 dark:text-slate-300 font-medium cursor-pointer">
              Candidate is Water Baptized
            </label>
          </div>

          <div>
            <label className="font-medium text-slate-700 dark:text-slate-300 block mb-1">Assigned Ministry / Department</label>
            <input
              type="text"
              value={ministryGroupInput}
              onChange={(e) => setMinistryGroupInput(e.target.value)}
              placeholder="e.g. Ushers, Youth Vanguard, 300k Evangelism Squad"
              className="w-full p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
            />
          </div>

          <div>
            <label className="font-medium text-slate-700 dark:text-slate-300 block mb-1">Pastoral Notes</label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
              placeholder="Spiritual background, prayer requests, or squad mobilization notes..."
              className="w-full p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving || (isCoordinator && !territoryId)}
              className="flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg shadow-sm"
            >
              <Check className="w-4 h-4" />
              <span>{isSaving ? 'Saving...' : 'Save Member Record'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
