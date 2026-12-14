import React from 'react';
import { useApp } from '../../context/AppContext';
import { LivestreamEventsView } from './LivestreamEventsView';
import { EventsCalendar } from './EventsCalendar';
import { BookstoreView } from './BookstoreView';
import { GivingPlatform } from './GivingPlatform';
import { FieldEvangelismLogger } from './FieldEvangelismLogger';
import { ProfileFamilyHub } from './ProfileFamilyHub';
import { EvangelistApplicationForm } from './EvangelistApplicationForm';
import { LocationsLearningPage } from '../LocationsLearningPage';
import { Tv, Calendar, BookOpen, User, Megaphone, GraduationCap } from 'lucide-react';

interface MemberAppProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
}

const navItems = [
  { id: 'services', label: 'Broadcast', icon: Tv },
  { id: 'events', label: 'Events', icon: Calendar },
  { id: 'bookstore', label: 'Bookstore', icon: BookOpen },
  { id: 'profile', label: 'Profile', icon: User },
  { id: 'growth', label: 'Growth', icon: GraduationCap },
  { id: 'evangelist', label: '300k Apply', icon: Megaphone },
];

export const MemberApp: React.FC<MemberAppProps> = ({ activeTab, setActiveTab }) => {
  const renderActiveView = () => {
    switch (activeTab) {
      case 'services':
        return <LivestreamEventsView />;
      case 'events':
        return <EventsCalendar />;
      case 'bookstore':
        return <BookstoreView />;
      case 'giving':
        return <GivingPlatform />;
      case 'logger':
        return <FieldEvangelismLogger />;
      case 'profile':
        return <ProfileFamilyHub />;
      case 'growth':
        return <LocationsLearningPage mode="member" />;
      case 'evangelist':
        return <EvangelistApplicationForm />;
      default:
        return <LivestreamEventsView />;
    }
  };

  return (
    <>
      <div className="mx-auto max-w-7xl px-4 py-5 pb-24 sm:px-6 md:pb-6">
        <nav aria-label="Member sections" className="mb-6 hidden gap-2 overflow-x-auto border-b border-slate-200 pb-3 dark:border-slate-800 md:flex">
          {navItems.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              aria-current={activeTab === id ? 'page' : undefined}
              className={`flex min-h-10 items-center gap-2 whitespace-nowrap rounded-xl px-4 text-xs font-semibold transition-colors ${
                activeTab === id
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
              }`}
            >
              <Icon className="h-4 w-4" />
              {label}
            </button>
          ))}
        </nav>

        {renderActiveView()}
      </div>

      <nav
        aria-label="Member sections"
        className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-6 border-t border-slate-200 bg-white/95 px-1 pb-[env(safe-area-inset-bottom)] backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/95 md:hidden"
      >
        {navItems.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setActiveTab(id)}
            aria-current={activeTab === id ? 'page' : undefined}
            className={`flex min-h-14 flex-col items-center justify-center gap-1 ${
              activeTab === id ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <Icon className="h-4 w-4" />
            <span className="max-w-full truncate text-[10px]">{label}</span>
          </button>
        ))}
      </nav>
    </>
  );
};
