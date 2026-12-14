import React, { useMemo, useState } from 'react';
import { useApp } from '../context/AppContext';
import {
  BibleStudyMembershipRequest,
  BibleStudyChangeRequest,
  LocationApplication,
  LearningCourseLesson,
} from '../types';
import {
  BookOpen,
  CheckCircle2,
  GraduationCap,
  MapPin,
  Plus,
  RefreshCw,
  Users,
} from 'lucide-react';

interface LocationsLearningPageProps {
  mode: 'admin' | 'leader' | 'member';
}

interface LessonDraft {
  title: string;
  content: string;
  resourceUrl: string;
}

const inputClass = 'mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white';
const buttonClass = 'min-h-10 rounded-xl bg-indigo-600 px-4 text-xs font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50';

export const LocationsLearningPage: React.FC<LocationsLearningPageProps> = ({ mode }) => {
  const {
    activeClaimRole,
    currentUser,
    firebaseUser,
    members,
    locations,
    locationApplications,
    bibleStudyRequests,
    bibleStudyMemberships,
    bibleStudyChangeRequests,
    adminNotifications,
    learningCourses,
    courseEnrollments,
    locationLearningError,
    refreshLocationLearning,
    createChurchLocation,
    assignLocationLeader,
    updateChurchLocationDetails,
    applyToChurchLocation,
    reviewLocationApplication,
    requestBibleStudyMembership,
    reviewBibleStudyRequest,
    requestBibleStudyGroupChange,
    reviewBibleStudyGroupChange,
    createLearningCourse,
    enrollInLearningCourse,
    setCourseLessonCompleted,
    openAuthModal,
  } = useApp();
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [busyAction, setBusyAction] = useState('');
  const [locationSearch, setLocationSearch] = useState('');
  const [courseLocationId, setCourseLocationId] = useState('');
  const [locationEdits, setLocationEdits] = useState<Record<string, {
    address: string;
    city: string;
    country: string;
    description: string;
    meetingSchedule: string;
    contactPhone: string;
  }>>({});
  const [locationForm, setLocationForm] = useState({
    name: '',
    address: '',
    city: '',
    country: '',
    description: '',
  });
  const [courseTitle, setCourseTitle] = useState('');
  const [courseDescription, setCourseDescription] = useState('');
  const [changeTargetId, setChangeTargetId] = useState('');
  const [changeReason, setChangeReason] = useState('');
  const [lessonDrafts, setLessonDrafts] = useState<LessonDraft[]>([
    { title: '', content: '', resourceUrl: '' },
  ]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const assignedLocations = useMemo(() => locations.filter((location) =>
    location.leaderUid === firebaseUser?.uid ||
    location.leaderEmail?.toLowerCase() === firebaseUser?.email?.toLowerCase()
  ), [firebaseUser, locations]);
  const myLocationApplications = locationApplications.filter(
    (application) => application.memberUid === firebaseUser?.uid
  );
  const myStudyRequests = bibleStudyRequests.filter(
    (request) => request.memberUid === firebaseUser?.uid
  );
  const isAdmin = activeClaimRole === 'SUPER_ADMIN';
  const normalizedCity = currentUser.location.city.trim().toLocaleLowerCase();
  const normalizedCountry = currentUser.location.country.trim().toLocaleLowerCase();
  const filteredLocations = useMemo(() => {
    const search = locationSearch.trim().toLocaleLowerCase();
    return [...locations]
      .filter((location) => !search || [
        location.name,
        location.address,
        location.city,
        location.country,
        location.description,
        location.meetingSchedule,
      ].some((value) => value?.toLocaleLowerCase().includes(search)))
      .sort((a, b) => {
        const score = (location: typeof a) =>
          Number(Boolean(normalizedCity) && location.city.trim().toLocaleLowerCase() === normalizedCity) * 2 +
          Number(Boolean(normalizedCountry) && location.country.trim().toLocaleLowerCase() === normalizedCountry);
        return score(b) - score(a) || a.name.localeCompare(b.name);
      });
  }, [locationSearch, locations, normalizedCity, normalizedCountry]);
  const myMembership = bibleStudyMemberships.find(
    (membership) => membership.memberUid === firebaseUser?.uid
  );
  const myChangeRequests = bibleStudyChangeRequests.filter(
    (request) => request.memberUid === firebaseUser?.uid
  );
  const pendingMyChangeRequest = myChangeRequests.find((request) => request.status === 'PENDING');
  const hasApprovedStudyMembership = Boolean(myMembership);

  const runAction = async (actionId: string, action: () => Promise<void>, successMessage: string) => {
    setError('');
    setNotice('');
    setBusyAction(actionId);
    try {
      await action();
      setNotice(successMessage);
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : 'Unable to complete this action.');
    } finally {
      setBusyAction('');
    }
  };

  const handleCreateLocation = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    setNotice('');
    setIsSubmitting(true);
    try {
      await createChurchLocation(locationForm);
      setLocationForm({ name: '', address: '', city: '', country: '', description: '' });
      setNotice('Location created. Assign a member as its leader to accept applications.');
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : 'Unable to create the location.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCreateCourse = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    setNotice('');
    setIsSubmitting(true);
    try {
      const lessons: LearningCourseLesson[] = lessonDrafts.map((lesson) => ({
        id: crypto.randomUUID(),
        title: lesson.title,
        content: lesson.content,
        ...(lesson.resourceUrl.trim() ? { resourceUrl: lesson.resourceUrl } : {}),
      }));
      await createLearningCourse({
        locationId: courseLocationId,
        title: courseTitle,
        description: courseDescription,
        lessons,
      });
      setCourseTitle('');
      setCourseDescription('');
      setCourseLocationId('');
      setLessonDrafts([{ title: '', content: '', resourceUrl: '' }]);
      setNotice('Course published for members.');
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : 'Unable to create the course.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!firebaseUser) {
    return (
      <section className="mx-auto max-w-2xl rounded-3xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">Locations &amp; learning</h2>
        <p className="mt-2 text-sm text-slate-500">Sign in to apply to locations, join Bible study, and follow courses.</p>
        <button type="button" onClick={openAuthModal} className={`${buttonClass} mt-5`}>Sign in</button>
      </section>
    );
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
            {mode === 'admin' ? 'Church administration' : mode === 'leader' ? 'Location leadership' : 'Member growth'}
          </p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">
            {mode === 'admin' ? 'Locations & LMS' : mode === 'leader' ? 'Bible Study Members' : 'Locations, Bible Study & LMS Courses'}
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-500">
            {mode === 'admin'
              ? 'Create locations, appoint leaders, review member requests, and publish courses.'
              : mode === 'leader'
                ? 'Review location applications and Bible study membership requests for your assigned locations.'
                : 'Apply to a church location, request Bible study membership, and track your course progress.'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => void runAction('refresh', refreshLocationLearning, 'Information refreshed.')}
          disabled={busyAction === 'refresh'}
          className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-slate-200 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${busyAction === 'refresh' ? 'animate-spin' : ''}`} /> Refresh
        </button>
      </header>

      {(locationLearningError || error || notice) && (
        <p
          role={locationLearningError || error ? 'alert' : 'status'}
          className={`rounded-xl border p-3 text-sm ${
            locationLearningError || error
              ? 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-200'
              : 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-200'
          }`}
        >
          {locationLearningError || error || notice}
        </p>
      )}

      {mode === 'admin' && isAdmin ? (
        <>
          <section className="grid gap-6 lg:grid-cols-2">
            <form onSubmit={(event) => void handleCreateLocation(event)} className="space-y-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center gap-2">
                <MapPin className="h-5 w-5 text-indigo-600" />
                <h2 className="font-bold text-slate-900 dark:text-white">Add a location</h2>
              </div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">Location name
                <input required maxLength={100} value={locationForm.name} onChange={(event) => setLocationForm({ ...locationForm, name: event.target.value })} className={inputClass} />
              </label>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">Street / address
                <input maxLength={200} value={locationForm.address} onChange={(event) => setLocationForm({ ...locationForm, address: event.target.value })} className={inputClass} />
              </label>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">City
                  <input required maxLength={100} value={locationForm.city} onChange={(event) => setLocationForm({ ...locationForm, city: event.target.value })} className={inputClass} />
                </label>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">Country
                  <input required maxLength={100} value={locationForm.country} onChange={(event) => setLocationForm({ ...locationForm, country: event.target.value })} className={inputClass} />
                </label>
              </div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">Description
                <textarea rows={2} maxLength={500} value={locationForm.description} onChange={(event) => setLocationForm({ ...locationForm, description: event.target.value })} className={inputClass} />
              </label>
              <button type="submit" disabled={isSubmitting} className={buttonClass}>{isSubmitting ? 'Saving…' : 'Add location'}</button>
            </form>

            <section className="space-y-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center gap-2">
                <Users className="h-5 w-5 text-indigo-600" />
                <h2 className="font-bold text-slate-900 dark:text-white">Locations &amp; leaders</h2>
              </div>
              {locations.length === 0 ? (
                <p className="text-sm text-slate-500">No locations have been created yet.</p>
              ) : locations.map((location) => (
                <article key={location.id} className="space-y-3 rounded-2xl border border-slate-100 p-4 dark:border-slate-800">
                  <div>
                    <h3 className="font-semibold text-slate-900 dark:text-white">{location.name}</h3>
                    <p className="text-xs text-slate-500">{[location.address, location.city, location.country].filter(Boolean).join(', ')}</p>
                    {location.description && <p className="mt-1 text-xs text-slate-500">{location.description}</p>}
                  </div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">Assigned leader
                    <select
                      value={location.leaderUid || ''}
                      onChange={(event) => event.target.value && void runAction(
                        `leader-${location.id}`,
                        () => assignLocationLeader(location.id, event.target.value),
                        `Leader assigned to ${location.name}.`,
                      )}
                      className={inputClass}
                    >
                      <option value="">Select a member</option>
                      {members.map((member) => (
                        <option key={member.memberId} value={member.memberId}>
                          {member.personalInfo.firstName} {member.personalInfo.lastName} · {member.personalInfo.email}
                        </option>
                      ))}
                    </select>
                  </label>
                  <p className="text-xs text-slate-500">
                    {location.leaderName ? `Leader: ${location.leaderName} (${location.leaderEmail})` : 'A leader must be assigned before members can apply.'}
                  </p>
                </article>
              ))}
            </section>
          </section>

          <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-4 flex items-center gap-2">
              <Users className="h-5 w-5 text-amber-600" />
              <h2 className="font-bold text-slate-900 dark:text-white">Location applications</h2>
            </div>
            <RequestList
              requests={locationApplications}
              review={reviewLocationApplication}
              busyAction={busyAction}
              runAction={runAction}
              canReview={false}
              emptyText="There are no location applications yet."
            />
          </section>
          <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-4 flex items-center gap-2">
              <BookOpen className="h-5 w-5 text-emerald-600" />
              <h2 className="font-bold text-slate-900 dark:text-white">Bible study requests</h2>
            </div>
            <RequestList
              requests={bibleStudyRequests}
              review={reviewBibleStudyRequest}
              busyAction={busyAction}
              runAction={runAction}
              canReview={false}
              emptyText="There are no Bible study requests yet."
            />
          </section>
          <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-4 flex items-center gap-2">
              <RefreshCw className="h-5 w-5 text-amber-600" />
              <h2 className="font-bold text-slate-900 dark:text-white">Bible study group change requests</h2>
              {adminNotifications.filter((item) => item.status === 'UNREAD').length > 0 && (
                <span className="rounded-full bg-rose-600 px-2 py-0.5 text-[10px] font-bold text-white">
                  {adminNotifications.filter((item) => item.status === 'UNREAD').length} unread
                </span>
              )}
            </div>
            <ChangeRequestList
              requests={bibleStudyChangeRequests}
              review={reviewBibleStudyGroupChange}
              busyAction={busyAction}
              runAction={runAction}
              canReview
              emptyText="There are no Bible study group change requests yet."
            />
          </section>
          <section className="grid gap-6 lg:grid-cols-2">
            <form onSubmit={(event) => void handleCreateCourse(event)} className="space-y-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center gap-2">
                <GraduationCap className="h-5 w-5 text-indigo-600" />
                <h2 className="font-bold text-slate-900 dark:text-white">Publish a course</h2>
              </div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">Course title
                <input required maxLength={120} value={courseTitle} onChange={(event) => setCourseTitle(event.target.value)} className={inputClass} />
              </label>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">Description
                <textarea rows={2} maxLength={1000} value={courseDescription} onChange={(event) => setCourseDescription(event.target.value)} className={inputClass} />
              </label>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">Location
                <select required value={courseLocationId} onChange={(event) => setCourseLocationId(event.target.value)} className={inputClass}>
                  <option value="">Select a location</option>
                  {locations.map((location) => <option key={location.id} value={location.id}>{location.name} · {location.city}</option>)}
                </select>
                <span className="mt-1 block text-[11px] text-slate-500">Only members approved for this location’s Bible study can open its courses.</span>
              </label>
              {lessonDrafts.map((lesson, index) => (
                <fieldset key={index} className="space-y-3 rounded-2xl border border-slate-100 p-4 dark:border-slate-800">
                  <legend className="px-1 text-xs font-semibold text-slate-700 dark:text-slate-200">Lesson {index + 1}</legend>
                  <input required maxLength={120} aria-label={`Lesson ${index + 1} title`} placeholder="Lesson title" value={lesson.title} onChange={(event) => setLessonDrafts((previous) => previous.map((item, itemIndex) => itemIndex === index ? { ...item, title: event.target.value } : item))} className={inputClass} />
                  <textarea required rows={3} maxLength={5000} aria-label={`Lesson ${index + 1} content`} placeholder="Lesson text / notes" value={lesson.content} onChange={(event) => setLessonDrafts((previous) => previous.map((item, itemIndex) => itemIndex === index ? { ...item, content: event.target.value } : item))} className={inputClass} />
                  <input type="url" aria-label={`Lesson ${index + 1} resource link`} placeholder="Optional video or resource link (https://…)" value={lesson.resourceUrl} onChange={(event) => setLessonDrafts((previous) => previous.map((item, itemIndex) => itemIndex === index ? { ...item, resourceUrl: event.target.value } : item))} className={inputClass} />
                </fieldset>
              ))}
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => setLessonDrafts((previous) => [...previous, { title: '', content: '', resourceUrl: '' }])} className="inline-flex min-h-10 items-center gap-1 rounded-xl border border-slate-200 px-3 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200">
                  <Plus className="h-3.5 w-3.5" /> Add lesson
                </button>
                <button type="submit" disabled={isSubmitting} className={buttonClass}>{isSubmitting ? 'Publishing…' : 'Publish course'}</button>
              </div>
            </form>
            <div className="space-y-3 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <h2 className="font-bold text-slate-900 dark:text-white">Published courses ({learningCourses.length})</h2>
              {learningCourses.length === 0
                ? <p className="text-sm text-slate-500">Courses you publish will appear here for members.</p>
                : learningCourses.map((course) => (
                  <article key={course.id} className="rounded-2xl border border-slate-100 p-4 dark:border-slate-800">
                    <h3 className="font-semibold text-slate-900 dark:text-white">{course.title}</h3>
                    <p className="mt-1 text-xs text-slate-500">{locations.find((location) => location.id === course.locationId)?.name || 'Location'} · {course.lessons.length} lessons · {course.description}</p>
                  </article>
                ))}
            </div>
          </section>
        </>
      ) : mode === 'leader' ? (
        assignedLocations.length > 0 ? (
          <section className="space-y-5 rounded-3xl border border-indigo-200 bg-indigo-50/50 p-5 dark:border-indigo-900 dark:bg-indigo-950/20">
            {assignedLocations.map((location) => (
              <div key={location.id} className="space-y-4">
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">{location.name}</h2>
                <div className="grid gap-4 lg:grid-cols-2">
                  <div className="space-y-2">
                    <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-200">Location applications</h3>
                    <RequestList
                      requests={locationApplications.filter((application) => application.locationId === location.id)}
                      review={reviewLocationApplication}
                      busyAction={busyAction}
                      runAction={runAction}
                      canReview
                      emptyText="No members have applied to this location."
                    />
                  </div>
                  <div className="space-y-2">
                    <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-200">Bible study membership requests</h3>
                    <RequestList
                      requests={bibleStudyRequests.filter((request) => request.locationId === location.id)}
                      review={reviewBibleStudyRequest}
                      busyAction={busyAction}
                      runAction={runAction}
                      canReview
                      emptyText="No members have requested Bible study membership."
                    />
                  </div>
                </div>
                <div className="space-y-2 border-t border-indigo-100 pt-4 dark:border-indigo-900">
                  <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-200">Bible study group change requests</h3>
                  <ChangeRequestList
                    requests={bibleStudyChangeRequests.filter((request) => request.toLocationId === location.id)}
                    review={reviewBibleStudyGroupChange}
                    busyAction={busyAction}
                    runAction={runAction}
                    canReview
                    emptyText="No members have requested a change to this group."
                  />
                </div>
              </div>
            ))}
          </section>
        ) : (
          <section className="rounded-3xl border border-slate-200 bg-white p-6 text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">
            No locations are assigned to your account as leader. Ask a super admin to assign your registered member account to a location.
          </section>
        )
      ) : (
        <>
          <section className="space-y-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <MapPin className="h-5 w-5 text-indigo-600" />
                <h2 className="font-bold text-slate-900 dark:text-white">Church locations</h2>
              </div>
              <label className="block w-full sm:max-w-sm">
                <span className="sr-only">Search locations</span>
                <input
                  type="search"
                  value={locationSearch}
                  onChange={(event) => setLocationSearch(event.target.value)}
                  placeholder="Search by location, city, or country"
                  className={inputClass}
                />
              </label>
            </div>
            {normalizedCity || normalizedCountry ? (
              <p className="text-xs text-indigo-700 dark:text-indigo-300">
                Recommended locations are prioritized using your registered city and country.
              </p>
            ) : (
              <p className="text-xs text-slate-500">Add your city and country to your profile for location recommendations.</p>
            )}
            {filteredLocations.length === 0 ? (
              <p className="text-sm text-slate-500">{locations.length ? 'No locations match your search.' : 'No locations are available yet.'}</p>
            ) : (
              <div className="grid gap-3 md:grid-cols-2">
                {filteredLocations.map((location) => {
                  const application = myLocationApplications.find((item) => item.locationId === location.id);
                  const studyRequest = myStudyRequests.find((item) => item.locationId === location.id);
                  const recommended = Boolean(
                    (normalizedCity && location.city.trim().toLocaleLowerCase() === normalizedCity) ||
                    (normalizedCountry && location.country.trim().toLocaleLowerCase() === normalizedCountry)
                  );
                  const canApply = activeClaimRole === 'MEMBER' &&
                    Boolean(location.leaderUid && location.leaderEmail) &&
                    !myMembership &&
                    (!application || application.status === 'REJECTED');
                  const canRequestStudy = application?.status === 'APPROVED' &&
                    (!studyRequest || studyRequest.status === 'REJECTED');
                  return (
                    <article key={location.id} className="space-y-3 rounded-2xl border border-slate-100 p-4 dark:border-slate-800">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-semibold text-slate-900 dark:text-white">{location.name}</h3>
                          {recommended && <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300">Recommended</span>}
                        </div>
                        <p className="mt-1 text-xs text-slate-500">{[location.address, location.city, location.country].filter(Boolean).join(', ')}</p>
                        {location.description && <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{location.description}</p>}
                        {location.meetingSchedule && <p className="mt-2 text-xs text-slate-600 dark:text-slate-300">Meeting: {location.meetingSchedule}</p>}
                        {location.contactPhone && <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">Contact: {location.contactPhone}</p>}
                        <p className="mt-2 text-xs text-slate-500">Leader: {location.leaderName || 'Not yet assigned'}</p>
                      </div>
                      {application && <StatusLine label="Location application" status={application.status} />}
                      {activeClaimRole === 'MEMBER' && (!location.leaderUid || !location.leaderEmail) && (
                        <p className="text-xs text-amber-700 dark:text-amber-300">A location leader must be assigned before applications open.</p>
                      )}
                      {myMembership?.locationId === location.id && (
                        <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">Joined: you are active in this Bible study group.</p>
                      )}
                      {myMembership && myMembership.locationId !== location.id && !pendingMyChangeRequest && (
                        changeTargetId === location.id ? (
                          <div className="space-y-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                              Reason for changing groups
                              <textarea
                                required
                                maxLength={1000}
                                rows={3}
                                value={changeReason}
                                onChange={(event) => setChangeReason(event.target.value)}
                                className={inputClass}
                              />
                            </label>
                            <div className="flex gap-2">
                              <button type="button" disabled={busyAction === `change-${location.id}`} onClick={() => void runAction(
                                `change-${location.id}`,
                                async () => {
                                  await requestBibleStudyGroupChange(location.id, changeReason);
                                  setChangeTargetId('');
                                  setChangeReason('');
                                },
                                'Group change request sent to the coordinator and super admin.',
                              )} className={buttonClass}>{busyAction === `change-${location.id}` ? 'Sending…' : 'Submit change request'}</button>
                              <button type="button" onClick={() => { setChangeTargetId(''); setChangeReason(''); }} className="min-h-10 rounded-xl border border-slate-200 px-3 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200">Cancel</button>
                            </div>
                          </div>
                        ) : (
                          <button type="button" onClick={() => { setChangeTargetId(location.id); setChangeReason(''); }} className="min-h-10 rounded-xl border border-indigo-200 px-3 text-xs font-semibold text-indigo-700 hover:bg-indigo-50 dark:border-indigo-800 dark:text-indigo-300 dark:hover:bg-indigo-950/30">Request change to this group</button>
                        )
                      )}
                      {pendingMyChangeRequest && pendingMyChangeRequest.toLocationId === location.id && (
                        <p className="text-xs font-semibold text-amber-700 dark:text-amber-300">Group change request pending coordinator review.</p>
                      )}
                      {canApply && (
                        <button type="button" disabled={busyAction === `apply-${location.id}`} onClick={() => void runAction(
                          `apply-${location.id}`,
                          () => applyToChurchLocation(location.id),
                          'Location application submitted for leader review.',
                        )} className={buttonClass}>
                          {busyAction === `apply-${location.id}` ? 'Applying…' : 'Apply to this location'}
                        </button>
                      )}
                      {application?.status === 'APPROVED' && (
                        <div className="space-y-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                          {studyRequest && <StatusLine label="Bible study request" status={studyRequest.status} />}
                          {canRequestStudy && (
                            <button type="button" disabled={busyAction === `study-${location.id}`} onClick={() => void runAction(
                              `study-${location.id}`,
                              () => requestBibleStudyMembership(location.id),
                              'Bible study request submitted to the location leader.',
                            )} className={buttonClass}>
                              {busyAction === `study-${location.id}` ? 'Requesting…' : 'Request Bible study membership'}
                            </button>
                          )}
                          {studyRequest?.status === 'APPROVED' && <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">You are approved for this location’s Bible study.</p>}
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          {assignedLocations.length > 0 && (
            <section className="space-y-5 rounded-3xl border border-indigo-200 bg-indigo-50/50 p-5 dark:border-indigo-900 dark:bg-indigo-950/20">
              <div>
                <h2 className="font-bold text-slate-900 dark:text-white">Leader workspace</h2>
                <p className="mt-1 text-xs text-slate-500">Review applications for your assigned locations.</p>
              </div>
              {assignedLocations.map((location) => {
                const details = locationEdits[location.id] || {
                  address: location.address,
                  city: location.city,
                  country: location.country,
                  description: location.description,
                  meetingSchedule: location.meetingSchedule || '',
                  contactPhone: location.contactPhone || '',
                };
                const updateDetails = (field: keyof typeof details, value: string) => {
                  setLocationEdits((previous) => ({
                    ...previous,
                    [location.id]: { ...details, [field]: value },
                  }));
                };
                return (
                <div key={location.id} className="space-y-4">
                  <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-200">{location.name}</h3>
                  <form
                    className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 sm:grid-cols-2"
                    onSubmit={(event) => {
                      event.preventDefault();
                      void runAction(
                        `location-details-${location.id}`,
                        () => updateChurchLocationDetails(location.id, details),
                        'Location details saved.',
                      );
                    }}
                  >
                    <label className="text-xs font-medium text-slate-600 dark:text-slate-300">Address
                      <input maxLength={200} value={details.address} onChange={(event) => updateDetails('address', event.target.value)} className={inputClass} />
                    </label>
                    <label className="text-xs font-medium text-slate-600 dark:text-slate-300">City
                      <input required maxLength={100} value={details.city} onChange={(event) => updateDetails('city', event.target.value)} className={inputClass} />
                    </label>
                    <label className="text-xs font-medium text-slate-600 dark:text-slate-300">Country
                      <input required maxLength={100} value={details.country} onChange={(event) => updateDetails('country', event.target.value)} className={inputClass} />
                    </label>
                    <label className="text-xs font-medium text-slate-600 dark:text-slate-300">Contact phone
                      <input maxLength={32} value={details.contactPhone} onChange={(event) => updateDetails('contactPhone', event.target.value)} className={inputClass} />
                    </label>
                    <label className="text-xs font-medium text-slate-600 dark:text-slate-300 sm:col-span-2">Meeting schedule / relevant information
                      <textarea rows={2} maxLength={300} value={details.meetingSchedule} onChange={(event) => updateDetails('meetingSchedule', event.target.value)} className={inputClass} />
                    </label>
                    <label className="text-xs font-medium text-slate-600 dark:text-slate-300 sm:col-span-2">Location description
                      <textarea rows={2} maxLength={500} value={details.description} onChange={(event) => updateDetails('description', event.target.value)} className={inputClass} />
                    </label>
                    <div className="sm:col-span-2">
                      <button type="submit" disabled={busyAction === `location-details-${location.id}`} className={buttonClass}>
                        {busyAction === `location-details-${location.id}` ? 'Saving…' : 'Save location details'}
                      </button>
                    </div>
                  </form>
                  <div className="grid gap-4 lg:grid-cols-2">
                    <div className="space-y-2">
                      <h4 className="text-xs font-semibold text-slate-700 dark:text-slate-200">Location applications</h4>
                      <RequestList
                        requests={locationApplications.filter((application) => application.locationId === location.id)}
                        review={reviewLocationApplication}
                        busyAction={busyAction}
                        runAction={runAction}
                        canReview
                        emptyText="No applications for this location."
                      />
                    </div>
                    <div className="space-y-2">
                      <h4 className="text-xs font-semibold text-slate-700 dark:text-slate-200">Bible study membership</h4>
                      <RequestList
                        requests={bibleStudyRequests.filter((request) => request.locationId === location.id)}
                        review={reviewBibleStudyRequest}
                        busyAction={busyAction}
                        runAction={runAction}
                        canReview
                        emptyText="No Bible study requests for this location."
                      />
                    </div>
                  </div>
                </div>
                );
              })}
            </section>
          )}

          <section className="space-y-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center gap-2">
              <GraduationCap className="h-5 w-5 text-indigo-600" />
              <h2 className="font-bold text-slate-900 dark:text-white">Courses</h2>
            </div>
            {!hasApprovedStudyMembership ? (
              <p className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-100">
                Course access is available after a location leader approves your Bible study membership request.
              </p>
            ) : learningCourses.length === 0 ? (
              <p className="text-sm text-slate-500">No courses have been published yet.</p>
            ) : (
              <div className="grid gap-4 lg:grid-cols-2">
                {learningCourses.map((course) => {
                  const enrollment = courseEnrollments.find((item) =>
                    item.courseId === course.id && item.memberUid === firebaseUser.uid
                  );
                  const completedCount = enrollment?.completedLessonIds.length || 0;
                  return (
                    <article key={course.id} className="space-y-4 rounded-2xl border border-slate-100 p-4 dark:border-slate-800">
                      <div>
                        <h3 className="font-semibold text-slate-900 dark:text-white">{course.title}</h3>
                        <p className="mt-1 text-sm text-slate-500">{course.description}</p>
                        {enrollment && <p className="mt-2 text-xs font-medium text-indigo-600 dark:text-indigo-400">{completedCount} of {course.lessons.length} lessons complete</p>}
                      </div>
                      {!enrollment ? (
                        <button type="button" disabled={busyAction === `enroll-${course.id}`} onClick={() => void runAction(
                          `enroll-${course.id}`,
                          () => enrollInLearningCourse(course.id),
                          `Enrolled in ${course.title}.`,
                        )} className={buttonClass}>
                          {busyAction === `enroll-${course.id}` ? 'Enrolling…' : 'Start course'}
                        </button>
                      ) : (
                        <div className="space-y-3">
                          {course.lessons.map((lesson, index) => {
                            const completed = enrollment.completedLessonIds.includes(lesson.id);
                            return (
                              <div key={lesson.id} className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
                                <label className="flex cursor-pointer items-start gap-2 text-sm font-medium text-slate-800 dark:text-slate-100">
                                  <input
                                    type="checkbox"
                                    checked={completed}
                                    onChange={(event) => void runAction(
                                      `lesson-${lesson.id}`,
                                      () => setCourseLessonCompleted(course.id, lesson.id, event.target.checked),
                                      event.target.checked ? 'Lesson marked complete.' : 'Lesson marked incomplete.',
                                    )}
                                    className="mt-0.5 accent-indigo-600"
                                  />
                                  <span>{index + 1}. {lesson.title}</span>
                                </label>
                                <p className="mt-2 whitespace-pre-wrap text-xs leading-relaxed text-slate-600 dark:text-slate-300">{lesson.content}</p>
                                {lesson.resourceUrl && (
                                  <a href={lesson.resourceUrl} target="_blank" rel="noreferrer" className="mt-2 inline-block text-xs font-semibold text-indigo-600 underline dark:text-indigo-400">
                                    Open lesson resource
                                  </a>
                                )}
                              </div>
                            );
                          })}
                          {completedCount === course.lessons.length && course.lessons.length > 0 && (
                            <p className="flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                              <CheckCircle2 className="h-4 w-4" /> Course completed
                            </p>
                          )}
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
};

const ChangeRequestList: React.FC<{
  requests: BibleStudyChangeRequest[];
  review: (id: string, status: 'APPROVED' | 'REJECTED') => Promise<void>;
  busyAction: string;
  runAction: (id: string, action: () => Promise<void>, successMessage: string) => Promise<void>;
  canReview?: boolean;
  emptyText: string;
}> = ({ requests, review, busyAction, runAction, canReview = true, emptyText }) => {
  const sortedRequests = [...requests].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  if (sortedRequests.length === 0) return <p className="text-sm text-slate-500">{emptyText}</p>;
  return (
    <div className="space-y-2">
      {sortedRequests.map((request) => (
        <article key={request.id} className="flex flex-wrap items-start justify-between gap-3 rounded-2xl border border-slate-100 p-3 dark:border-slate-800">
          <div className="min-w-0 max-w-xl">
            <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">{request.memberName}</p>
            <p className="text-xs text-slate-500">{request.memberEmail}</p>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">{request.fromLocationName} → {request.toLocationName}</p>
            <p className="mt-1 text-xs text-slate-500">Reason: {request.reason}</p>
            <p className="mt-1 text-[10px] text-slate-400">{new Date(request.createdAt).toLocaleDateString()}</p>
          </div>
          {request.status === 'PENDING' && canReview
            ? <div className="flex gap-2">
              <button type="button" disabled={busyAction === `change-review-${request.id}`} onClick={() => void runAction(
                `change-review-${request.id}`,
                () => review(request.id, 'APPROVED'),
                'Bible study group change approved.',
              )} className="min-h-9 rounded-lg bg-emerald-600 px-3 text-xs font-semibold text-white disabled:opacity-50">Approve</button>
              <button type="button" disabled={busyAction === `change-review-${request.id}`} onClick={() => void runAction(
                `change-review-${request.id}`,
                () => review(request.id, 'REJECTED'),
                'Bible study group change declined.',
              )} className="min-h-9 rounded-lg bg-slate-100 px-3 text-xs font-semibold text-slate-700 disabled:opacity-50 dark:bg-slate-800 dark:text-slate-200">Decline</button>
            </div>
            : <span className={`text-[10px] font-semibold uppercase ${
              request.status === 'APPROVED' ? 'text-emerald-700 dark:text-emerald-300'
                : request.status === 'REJECTED' ? 'text-rose-700 dark:text-rose-300'
                  : 'text-amber-700 dark:text-amber-300'
            }`}>{request.status === 'PENDING' ? 'Awaiting coordinator' : request.status}</span>}
        </article>
      ))}
    </div>
  );
};

type ReviewableRequest = LocationApplication | BibleStudyMembershipRequest;

const RequestList: React.FC<{
  requests: ReviewableRequest[];
  review: (id: string, status: 'APPROVED' | 'REJECTED') => Promise<void>;
  busyAction: string;
  runAction: (id: string, action: () => Promise<void>, successMessage: string) => Promise<void>;
  canReview?: boolean;
  emptyText: string;
}> = ({ requests, review, busyAction, runAction, canReview = true, emptyText }) => {
  const sortedRequests = [...requests].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  if (sortedRequests.length === 0) return <p className="text-sm text-slate-500">{emptyText}</p>;
  return (
    <div className="space-y-2">
      {sortedRequests.map((request) => (
        <article key={request.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-100 p-3 dark:border-slate-800">
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">{request.memberName}</p>
            <p className="truncate text-xs text-slate-500">{request.memberEmail} · {request.locationName}</p>
            <p className="mt-1 text-[10px] text-slate-400">{new Date(request.createdAt).toLocaleDateString()}</p>
          </div>
          {request.status === 'PENDING' && canReview
            ? <div className="flex gap-2">
              <button type="button" disabled={busyAction === `review-${request.id}`} onClick={() => void runAction(
                `review-${request.id}`,
                () => review(request.id, 'APPROVED'),
                'Request approved.',
              )} className="min-h-9 rounded-lg bg-emerald-600 px-3 text-xs font-semibold text-white disabled:opacity-50">Approve</button>
              <button type="button" disabled={busyAction === `review-${request.id}`} onClick={() => void runAction(
                `review-${request.id}`,
                () => review(request.id, 'REJECTED'),
                'Request declined.',
              )} className="min-h-9 rounded-lg bg-slate-100 px-3 text-xs font-semibold text-slate-700 disabled:opacity-50 dark:bg-slate-800 dark:text-slate-200">Decline</button>
            </div>
            : <span className={`text-[10px] font-semibold uppercase ${
              request.status === 'APPROVED' ? 'text-emerald-700 dark:text-emerald-300'
                : request.status === 'REJECTED' ? 'text-rose-700 dark:text-rose-300'
                  : 'text-amber-700 dark:text-amber-300'
            }`}>{request.status === 'PENDING' ? 'Awaiting leader' : request.status}</span>}
        </article>
      ))}
    </div>
  );
};

const StatusLine: React.FC<{ label: string; status: string }> = ({ label, status }) => (
  <p className="text-xs text-slate-500">
    {label}:{' '}
    <span className={`font-semibold ${
      status === 'APPROVED' ? 'text-emerald-700 dark:text-emerald-300'
        : status === 'REJECTED' ? 'text-rose-700 dark:text-rose-300'
          : 'text-amber-700 dark:text-amber-300'
    }`}>{status.charAt(0) + status.slice(1).toLowerCase()}</span>
  </p>
);
