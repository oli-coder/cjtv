import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import {
  UserRole,
  AppViewMode,
  Member,
  ChurchEvent,
  Product,
  CartItem,
  Transaction,
  SoulHarvestEntry,
  WorkerSquad,
  SermonNote,
  GivingCategory,
  PaymentGateway,
  WorkerApprovalStatus,
  EvangelistApplication,
  FieldWorkerAssignment,
  AccountType,
  ChurchLocation,
  LocationApplication,
  BibleStudyMembershipRequest,
  BibleStudyMembership,
  BibleStudyChangeRequest,
  AdminNotification,
  LearningCourse,
  LearningCourseLesson,
  CourseEnrollment,
} from '../types';
import {
  INITIAL_EVENTS,
  INITIAL_PRODUCTS,
  INITIAL_SERMON_NOTES,
} from '../data/mockData';
import {
  auth,
  collection,
  db,
  doc,
  documentId,
  getDoc,
  getDocs,
  googleProvider,
  query,
  serverTimestamp,
  setDoc,
  signInWithEmailAndPassword,
  signInWithPopup,
  updateDoc,
  FirebaseClaimRole,
  fbSignOut,
  FbUser,
  where,
  writeBatch,
  onSnapshot,
  createUserWithEmailAndPassword,
} from '../lib/firebase';
import { deleteApp, initializeApp } from 'firebase/app';
import type { DocumentData, QuerySnapshot } from 'firebase/firestore';
import {
  deleteUser,
  getAuth,
  signOut as signOutSecondaryAuth,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

export const CURRENCY_RATES: Record<string, { symbol: string; rateFromUSD: number; name: string }> = {
  ETB: { symbol: 'Br', rateFromUSD: 125.0, name: 'Ethiopian Birr' },
  USD: { symbol: '$', rateFromUSD: 1.0, name: 'US Dollar' },
  EUR: { symbol: '€', rateFromUSD: 0.92, name: 'Euro' },
  GBP: { symbol: '£', rateFromUSD: 0.79, name: 'British Pound' },
  KES: { symbol: 'KSh', rateFromUSD: 130.0, name: 'Kenyan Shilling' },
  NGN: { symbol: '₦', rateFromUSD: 1450.0, name: 'Nigerian Naira' },
  ZAR: { symbol: 'R', rateFromUSD: 18.2, name: 'South African Rand' },
  CAD: { symbol: 'CA$', rateFromUSD: 1.38, name: 'Canadian Dollar' },
};

interface DuplicateCheckResult {
  isDuplicate: boolean;
  matchReason?: string;
  matchedRecord?: SoulHarvestEntry;
}

interface CoordinatorAccountInput {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  territoryIds: string[];
  notes?: string;
}

interface CoordinatorCreationOutcome {
  member: Member;
  temporaryPassword: string;
}

interface FieldWorkerInput {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  regionIds: string[];
}

interface FieldWorkerCreationOutcome {
  worker: FieldWorkerAssignment;
  temporaryPassword: string;
}

interface AccountSignupInput {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  accountType: AccountType;
  phone: string;
  street: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
}

interface AppContextType {
  // Navigation & View Mode
  viewMode: AppViewMode;
  setViewMode: (mode: AppViewMode) => void;
  activeRole: UserRole;
  setActiveRole: (role: UserRole) => void;
  currentUser: Member;
  setCurrentUser: (member: Member) => void;
  activeCoordinatorTerritory: string | null;
  activeCoordinatorTerritoryId: string | null;
  activeCoordinatorTerritories: { id: string; name: string }[];
  activeCurrency: string;
  setActiveCurrency: (currency: string) => void;

  // Super-admin-managed member roles
  activeClaimRole: FirebaseClaimRole;
  hasClaim: (roles: FirebaseClaimRole | FirebaseClaimRole[]) => boolean;
  getMemberRoleAssignments: (memberIds: string[]) => Promise<{
    memberId: string;
    role: FirebaseClaimRole;
    appointedTerritory?: string;
    appointedTerritoryId?: string;
    assignedTerritoryIds?: string[];
    assignedTerritories?: { id: string; name: string }[];
  }[]>;
  getCoordinatorTerritories: () => Promise<{ id: string; name: string }[]>;
  addCoordinatorTerritory: (name: string) => Promise<void>;
  removeCoordinatorTerritory: (territoryId: string) => Promise<void>;
  assignCoordinatorTerritories: (memberId: string, regionIds: string[]) => Promise<void>;
  createCoordinatorAccount: (data: CoordinatorAccountInput) => Promise<CoordinatorCreationOutcome>;
  createFieldWorker: (data: FieldWorkerInput) => Promise<FieldWorkerCreationOutcome>;
  fieldWorkers: FieldWorkerAssignment[];
  setMemberRole: (
    memberId: string,
    email: string,
    newRole: FirebaseClaimRole,
    territories?: { id: string; name: string }[]
  ) => Promise<void>;
  archiveMember: (memberId: string) => Promise<void>;
  getArchivedMembers: () => Promise<{
    member: Member;
    archivedAt: string;
    archivedBy: string;
    archivedRole?: FirebaseClaimRole;
    appointedTerritory?: string;
  }[]>;
  locations: ChurchLocation[];
  locationApplications: LocationApplication[];
  bibleStudyRequests: BibleStudyMembershipRequest[];
  bibleStudyMemberships: BibleStudyMembership[];
  bibleStudyChangeRequests: BibleStudyChangeRequest[];
  adminNotifications: AdminNotification[];
  learningCourses: LearningCourse[];
  courseEnrollments: CourseEnrollment[];
  locationLearningError: string | null;
  refreshLocationLearning: () => Promise<void>;
  createChurchLocation: (data: Omit<ChurchLocation, 'id' | 'leaderUid' | 'leaderName' | 'leaderEmail' | 'createdBy' | 'createdAt'>) => Promise<void>;
  assignLocationLeader: (locationId: string, leaderMemberId: string) => Promise<void>;
  updateChurchLocationDetails: (locationId: string, data: Pick<ChurchLocation, 'address' | 'city' | 'country' | 'description' | 'meetingSchedule' | 'contactPhone'>) => Promise<void>;
  applyToChurchLocation: (locationId: string) => Promise<void>;
  reviewLocationApplication: (applicationId: string, status: 'APPROVED' | 'REJECTED') => Promise<void>;
  requestBibleStudyMembership: (locationId: string) => Promise<void>;
  reviewBibleStudyRequest: (requestId: string, status: 'APPROVED' | 'REJECTED') => Promise<void>;
  requestBibleStudyGroupChange: (toLocationId: string, reason: string) => Promise<void>;
  reviewBibleStudyGroupChange: (requestId: string, status: 'APPROVED' | 'REJECTED') => Promise<void>;
  createLearningCourse: (data: Omit<LearningCourse, 'id' | 'createdBy' | 'createdAt'>) => Promise<void>;
  enrollInLearningCourse: (courseId: string) => Promise<void>;
  setCourseLessonCompleted: (courseId: string, lessonId: string, completed: boolean) => Promise<void>;
  firebaseUser: FbUser | null;
  createMemberAccount: (data: AccountSignupInput) => Promise<void>;
  signInWithEmailPasswordAuth: (email: string, password: string) => Promise<void>;
  signInWithGoogleAuth: (accountType: AccountType) => Promise<void>;
  signOutFirebaseAuth: () => Promise<void>;

  // Authentication & Workflows
  isAuthModalOpen: boolean;
  setIsAuthModalOpen: (open: boolean) => void;
  openAuthModal: () => void;
  loginUser: (email: string) => boolean;
  logoutUser: () => void;

  // 300,000 Evangelist Sign-Up & Super Admin Approval
  applyForEvangelist: (data: {
    testimony: string;
    yearsInFaith: number;
    assignedSquadPreference: string;
    zoneOrSubCity: string;
  }) => Promise<void>;
  evangelistApplications: Member[];
  approveEvangelist: (memberId: string, assignedSquadId?: string) => Promise<void>;
  rejectEvangelist: (memberId: string, reason: string) => Promise<void>;
  myEvangelistApplication: Member | null;

  // Members & CRM
  members: Member[];
  addMember: (member: Omit<Member, 'memberId' | 'createdAt'>) => Promise<void>;
  updateMemberStatus: (memberId: string, status: Member['status']) => Promise<void>;
  updateMemberGrowthStage: (memberId: string, stage: Member['growthStage']) => Promise<void>;

  // Events & Programs
  events: ChurchEvent[];
  toggleRsvp: (eventId: string) => void;

  // E-Commerce Store & Cart
  products: Product[];
  cart: CartItem[];
  addToCart: (product: Product, quantity?: number) => void;
  removeFromCart: (productId: string) => void;
  updateCartQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
  checkoutCart: (
    gateway: PaymentGateway,
    shippingAddress?: string
  ) => Promise<{ success: boolean; transaction: Transaction }>;

  // Giving & Donations
  transactions: Transaction[];
  processDonation: (params: {
    category: GivingCategory;
    amount: number;
    currency: string;
    gateway: PaymentGateway;
    isRecurring: boolean;
    recurringFrequency?: 'WEEKLY' | 'BIWEEKLY' | 'MONTHLY';
  }) => Promise<Transaction>;
  activeTaxReceipt: Transaction | null;
  setActiveTaxReceipt: (tx: Transaction | null) => void;

  // 1B Soul Harvest & 300k Workers Engine
  totalSoulsHarvested: number;
  squads: WorkerSquad[];
  soulLogs: SoulHarvestEntry[];
  harvestLoadError: string | null;
  checkDuplicateSoul: (params: { soulName: string; phone: string; city: string }) => DuplicateCheckResult;
  logNewSoul: (entry: Omit<SoulHarvestEntry, 'id' | 'createdAt' | 'status'> & { forceSave?: boolean }) => Promise<{
    savedEntry: SoulHarvestEntry;
    duplicateAlert: DuplicateCheckResult;
  }>;
  resolveDuplicate: (id: string, newStatus: 'VERIFIED' | 'FLAGGED_DUPLICATE') => Promise<void>;
  submitSoulReport: (
    entry: Omit<SoulHarvestEntry, 'id' | 'createdAt' | 'status' | 'workerId' | 'workerName' | 'coordinatorUid' | 'regionId' | 'regionName' | 'submittedByRole'>
      & { regionId: string; regionName: string }
  ) => Promise<SoulHarvestEntry>;

  // Media & Notes
  sermonNotes: SermonNote[];
  addSermonNote: (note: Omit<SermonNote, 'id'>) => void;
  activeDigitalReader: Product | null;
  setActiveDigitalReader: (prod: Product | null) => void;

  // Helper formatting
  formatMoney: (amountInUSD: number, targetCurrency?: string) => string;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

const GUEST_MEMBER: Member = {
  memberId: 'guest',
  personalInfo: {
    firstName: 'Guest',
    lastName: '',
    email: '',
    phone: '',
    gender: 'PREFER_NOT_TO_SAY',
    dob: '',
  },
  location: {
    address: '',
    city: '',
    state: '',
    country: '',
    zipCode: '',
  },
  membershipType: 'MEMBER',
  status: 'ACTIVE',
  growthStage: 'New Believer',
  familyId: 'guest',
  familyRole: 'HEAD',
  ministryGroups: [],
  baptismStatus: { isBaptized: false },
  givingYTD: 0,
  currency: 'ETB',
  createdAt: '',
};

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Navigation & View Mode
  const [viewMode, setViewMode] = useState<AppViewMode>('MEMBER_APP');
  const [activeRole, setActiveRole] = useState<UserRole>('MEMBER');
  const [activeCurrency, setActiveCurrency] = useState<string>('ETB');

  // Firebase Auth User & Custom Claims State
  const [firebaseUser, setFirebaseUser] = useState<FbUser | null>(null);
  const [activeClaimRole, setActiveClaimRole] = useState<FirebaseClaimRole>('MEMBER');
  const [activeCoordinatorTerritory, setActiveCoordinatorTerritory] = useState<string | null>(null);
  const [activeCoordinatorTerritoryId, setActiveCoordinatorTerritoryId] = useState<string | null>(null);
  const [activeCoordinatorTerritories, setActiveCoordinatorTerritories] = useState<{ id: string; name: string }[]>([]);
  const [fieldWorkers, setFieldWorkers] = useState<FieldWorkerAssignment[]>([]);
  const [locations, setLocations] = useState<ChurchLocation[]>([]);
  const [locationApplications, setLocationApplications] = useState<LocationApplication[]>([]);
  const [bibleStudyRequests, setBibleStudyRequests] = useState<BibleStudyMembershipRequest[]>([]);
  const [bibleStudyMemberships, setBibleStudyMemberships] = useState<BibleStudyMembership[]>([]);
  const [bibleStudyChangeRequests, setBibleStudyChangeRequests] = useState<BibleStudyChangeRequest[]>([]);
  const [adminNotifications, setAdminNotifications] = useState<AdminNotification[]>([]);
  const [learningCourses, setLearningCourses] = useState<LearningCourse[]>([]);
  const [courseEnrollments, setCourseEnrollments] = useState<CourseEnrollment[]>([]);
  const [locationLearningError, setLocationLearningError] = useState<string | null>(null);

  // Auth modal states
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);

  // Members
  const [members, setMembers] = useState<Member[]>(() => {
    return [];
  });
  const [evangelistApplications, setEvangelistApplications] = useState<Member[]>([]);
  const [myEvangelistApplication, setMyEvangelistApplication] = useState<Member | null>(null);

  const [currentUser, setCurrentUser] = useState<Member>(GUEST_MEMBER);
  const googleProfileSetup = useRef<Promise<void> | null>(null);

  useEffect(() => {
    let requestId = 0;
    const unsubscribe = auth.onIdTokenChanged((user) => {
      const currentRequestId = ++requestId;
      if (!user) {
        setActiveClaimRole('MEMBER');
        setActiveCoordinatorTerritory(null);
        setActiveCoordinatorTerritoryId(null);
        setActiveCoordinatorTerritories([]);
        setFieldWorkers([]);
        setMembers([]);
        setEvangelistApplications([]);
        setMyEvangelistApplication(null);
        return;
      }

      const resolveRole = async () => {
        const { claims } = await user.getIdTokenResult();
        const role = claims.role;
        const validRoles: FirebaseClaimRole[] = ['SUPER_ADMIN', 'COORDINATOR', 'FIELD_WORKER', 'STAFF', 'MEMBER'];
        const tokenRole = typeof role === 'string' && validRoles.includes(role as FirebaseClaimRole)
          ? role as FirebaseClaimRole
          : 'MEMBER';
        if (!user.email) return {
          role: tokenRole,
          territories: [] as { id: string; name: string }[],
          coordinatorUid: null as string | null,
        };

        const normalizedEmail = user.email.toLowerCase();
        const roleAssignment = await getDoc(doc(db, 'user_roles', normalizedEmail));
        let roleData = roleAssignment.data();
        let assignedRole: unknown = roleData?.role;
        if (!roleAssignment.exists()) {
          const directoryRoles = await getDocs(query(
            collection(db, 'member_roles'),
            where('email', '==', normalizedEmail)
          ));
          roleData = directoryRoles.docs[0]?.data();
          assignedRole = roleData?.role;
        }
        const resolvedRole = typeof assignedRole === 'string' &&
          validRoles.includes(assignedRole as FirebaseClaimRole)
          ? assignedRole as FirebaseClaimRole
          : tokenRole;
        const territoryIds = Array.isArray(roleData?.assignedTerritoryIds)
          ? roleData.assignedTerritoryIds.filter((id: unknown): id is string => typeof id === 'string')
          : typeof roleData?.appointedTerritoryId === 'string'
            ? [roleData.appointedTerritoryId]
            : [];
        const territories = await Promise.all(territoryIds.map(async (id: string) => {
          const territory = await getDoc(doc(db, 'coordinator_territories', id));
          const name = territory.data()?.name;
          return territory.exists() && typeof name === 'string' ? { id, name } : null;
        }));
        return {
          role: resolvedRole,
          territories: resolvedRole === 'COORDINATOR'
            ? territories.filter((region): region is { id: string; name: string } => region !== null)
            : [],
          coordinatorUid: resolvedRole === 'FIELD_WORKER' &&
            typeof roleData?.coordinatorUid === 'string'
            ? roleData.coordinatorUid
            : null,
        };
      };

      resolveRole()
        .then(async ({ role, territories, coordinatorUid }) => {
          if (currentRequestId !== requestId) return;
          setActiveClaimRole(role);
          setActiveCoordinatorTerritories(territories);
          setActiveCoordinatorTerritory(territories[0]?.name || null);
          setActiveCoordinatorTerritoryId(territories[0]?.id || null);

          if (role === 'COORDINATOR' && user.email) {
            try {
              await Promise.all(territories.map(({ id: regionId }) =>
                setDoc(
                  doc(db, 'coordinator_region_contacts', regionId, 'coordinators', user.uid),
                  {
                    uid: user.uid,
                    name: user.displayName || user.email!.split('@')[0],
                    email: user.email!.toLowerCase(),
                    regionId,
                    updatedAt: serverTimestamp(),
                  },
                  { merge: true },
                )
              ));
            } catch (error) {
              console.error('Unable to publish coordinator contact for assigned regions:', error);
            }
          }

          try {
            if (role === 'COORDINATOR') {
              setMembers([]);
              setFieldWorkers([]);
              if (!territories.length) return;
              const [coordinatorMembers, workerSnapshot] = await Promise.all([
                Promise.all(territories.map((territory) => getDocs(query(
                  collection(db, 'members'),
                  where('createdByUid', '==', user.uid),
                  where('createdTerritoryId', '==', territory.id),
                  where('createdTerritory', '==', territory.name),
                )))),
                getDocs(query(collection(db, 'field_workers'), where('coordinatorUid', '==', user.uid))),
              ]);
              if (currentRequestId === requestId) {
                const uniqueMembers = new Map(coordinatorMembers.flatMap((snapshot) =>
                  snapshot.docs.map((memberDocument) =>
                    [memberDocument.id, memberDocument.data() as Member] as const
                  )
                ));
                setMembers([...uniqueMembers.values()]);
                setFieldWorkers(workerSnapshot.docs.map((workerDocument) =>
                  workerDocument.data() as FieldWorkerAssignment
                ));
              }
              return;
            }

            if (role === 'FIELD_WORKER') {
              setMembers([]);
              const workerSnapshot = await getDoc(doc(db, 'field_workers', user.uid));
              if (currentRequestId === requestId && workerSnapshot.exists()) {
                setFieldWorkers([workerSnapshot.data() as FieldWorkerAssignment]);
              }
              return;
            }

            if (role === 'SUPER_ADMIN' || role === 'STAFF') {
              const [directoryMembers, workerSnapshot, applicationSnapshot, squadSnapshot] = await Promise.all([
                getDocs(collection(db, 'members')),
                role === 'SUPER_ADMIN'
                  ? getDocs(collection(db, 'field_workers'))
                  : Promise.resolve(null),
                role === 'SUPER_ADMIN'
                  ? getDocs(collection(db, 'evangelist_applications'))
                  : Promise.resolve(null),
                getDocs(collection(db, 'squads')),
              ]);
              if (currentRequestId === requestId) {
                if (applicationSnapshot) {
                  setEvangelistApplications(applicationSnapshot.docs.map((application) =>
                    application.data() as Member
                  ));
                }
                setFieldWorkers(workerSnapshot?.docs.map((workerDocument) =>
                  workerDocument.data() as FieldWorkerAssignment
                ) || []);
                setSquads(squadSnapshot.docs.map((squad) =>
                  ({ ...squad.data(), id: squad.id } as WorkerSquad)
                ));
                setMembers((previous) => {
                  const cloudMembers = directoryMembers.docs.map((memberDocument) =>
                    ({ ...memberDocument.data(), memberId: memberDocument.id } as Member)
                  );
                  return cloudMembers;
                });
              }
            } else {
              setMembers([]);
            }
          } catch (error) {
            console.error('Unable to load directory records for the signed-in role:', error);
          }
        })
        .catch((error: unknown) => {
          console.error('Unable to resolve the signed-in user role:', error);
          if (currentRequestId === requestId) {
            setActiveClaimRole('MEMBER');
            setActiveCoordinatorTerritory(null);
            setActiveCoordinatorTerritoryId(null);
            setActiveCoordinatorTerritories([]);
          }
        });
    });

    return () => {
      requestId += 1;
      unsubscribe();
    };
  }, []);

  const refreshLocationLearning = useCallback(async () => {
    const user = auth.currentUser;
    if (!user) {
      setLocations([]);
      setLocationApplications([]);
      setBibleStudyRequests([]);
      setBibleStudyMemberships([]);
      setBibleStudyChangeRequests([]);
      setAdminNotifications([]);
      setLearningCourses([]);
      setCourseEnrollments([]);
      setLocationLearningError(null);
      return;
    }

    try {
      const locationSnapshot = await getDocs(collection(db, 'church_locations'));
      const loadedLocations = locationSnapshot.docs.map((snapshot) =>
        ({ ...snapshot.data(), id: snapshot.id } as ChurchLocation)
      );
      const myLocations = loadedLocations.filter((location) =>
        location.leaderUid === user.uid ||
        location.leaderEmail?.toLowerCase() === user.email?.toLowerCase()
      );
      const isAdmin = activeClaimRole === 'SUPER_ADMIN';
      const [memberApplications, memberStudyRequests, memberStudyMemberships, memberChangeRequests, adminNotificationsSnapshot, courseEnrollmentsSnapshot] = await Promise.all([
        isAdmin
          ? getDocs(collection(db, 'location_applications'))
          : getDocs(query(collection(db, 'location_applications'), where('memberUid', '==', user.uid))),
        isAdmin
          ? getDocs(collection(db, 'bible_study_requests'))
          : getDocs(query(collection(db, 'bible_study_requests'), where('memberUid', '==', user.uid))),
        isAdmin
          ? Promise.resolve(null)
          : getDocs(query(collection(db, 'bible_study_memberships'), where('memberUid', '==', user.uid))),
        isAdmin
          ? getDocs(collection(db, 'bible_study_change_requests'))
          : getDocs(query(collection(db, 'bible_study_change_requests'), where('memberUid', '==', user.uid))),
        isAdmin
          ? getDocs(collection(db, 'admin_notifications'))
          : Promise.resolve(null),
        getDocs(query(collection(db, 'course_enrollments'), where('memberUid', '==', user.uid))),
      ]);
      const leaderEmail = user.email?.trim().toLowerCase();
      const leaderQueries = myLocations.length
        ? await Promise.all([
          Promise.all([
            getDocs(query(collection(db, 'location_applications'), where('leaderUid', '==', user.uid))),
            ...(leaderEmail ? [getDocs(query(collection(db, 'location_applications'), where('leaderEmail', '==', leaderEmail)))] : []),
          ]),
          Promise.all([
            getDocs(query(collection(db, 'bible_study_requests'), where('leaderUid', '==', user.uid))),
            ...(leaderEmail ? [getDocs(query(collection(db, 'bible_study_requests'), where('leaderEmail', '==', leaderEmail)))] : []),
          ]),
          Promise.all([
            getDocs(query(collection(db, 'bible_study_memberships'), where('leaderUid', '==', user.uid))),
          ]),
        ])
        : [[], [], []] as const;
      const [leaderApplications, leaderStudyRequests, leaderStudyMemberships] = leaderQueries;
      const leaderChangeRequests = myLocations.length
        ? await getDocs(query(collection(db, 'bible_study_change_requests'), where('toLeaderUid', '==', user.uid)))
        : null;
      const uniqueRecords = <T,>(snapshots: QuerySnapshot<DocumentData>[]) => {
        const records = new Map<string, T>();
        snapshots.forEach((snapshot) => snapshot.docs.forEach((record) =>
          records.set(record.id, { ...record.data(), id: record.id } as T)
        ));
        return [...records.values()];
      };
      const allApplicationSnapshots = [memberApplications, ...leaderApplications];
      const allStudyRequestSnapshots = [memberStudyRequests, ...leaderStudyRequests];
      const allStudyMembershipSnapshots = [
        ...(memberStudyMemberships ? [memberStudyMemberships] : []),
        ...leaderStudyMemberships,
      ];
      const accessibleCourseLocations = isAdmin
        ? loadedLocations
        : uniqueRecords<BibleStudyMembership>(memberStudyMemberships ? [memberStudyMemberships] : [])
          .map(({ locationId }) => loadedLocations.find((location) => location.id === locationId))
          .filter((location): location is ChurchLocation => Boolean(location));
      const courseSnapshots = await Promise.all(accessibleCourseLocations.map(({ id }) =>
        getDocs(collection(db, 'church_locations', id, 'learning_courses'))
      ));
      setLocations(loadedLocations);
      setLocationApplications(uniqueRecords<LocationApplication>(allApplicationSnapshots));
      setBibleStudyRequests(uniqueRecords<BibleStudyMembershipRequest>(allStudyRequestSnapshots));
      setBibleStudyMemberships(isAdmin
        ? await getDocs(collection(db, 'bible_study_memberships')).then((snapshot) => snapshot.docs.map((record) =>
          ({ ...record.data(), id: record.id } as BibleStudyMembership)
        ))
        : uniqueRecords<BibleStudyMembership>(allStudyMembershipSnapshots));
      const allChangeRequestRecords = leaderChangeRequests
        ? [memberChangeRequests, leaderChangeRequests]
        : [memberChangeRequests];
      setBibleStudyChangeRequests(uniqueRecords<BibleStudyChangeRequest>(allChangeRequestRecords));
      setAdminNotifications(adminNotificationsSnapshot
        ? adminNotificationsSnapshot.docs.map((record) => ({ ...record.data(), id: record.id } as AdminNotification))
        : []);
      setLearningCourses(courseSnapshots.flatMap((snapshot) =>
        snapshot.docs.map((course) => ({ ...course.data(), id: course.id } as LearningCourse))
      ));
      setCourseEnrollments(courseEnrollmentsSnapshot.docs.map((snapshot) =>
        ({ ...snapshot.data(), id: snapshot.id } as CourseEnrollment)
      ));
      setLocationLearningError(null);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unable to load locations and learning data.';
      setLocationLearningError(message);
      console.error('Unable to load location and learning records:', error);
    }
  }, [activeClaimRole]);

  useEffect(() => {
    void refreshLocationLearning();
  }, [firebaseUser, activeClaimRole, refreshLocationLearning]);

  const createChurchLocation = useCallback(async (
    data: Omit<ChurchLocation, 'id' | 'leaderUid' | 'leaderName' | 'leaderEmail' | 'createdBy' | 'createdAt'>
  ) => {
    if (activeClaimRole !== 'SUPER_ADMIN') throw new Error('Only a super admin can create locations.');
    const user = auth.currentUser;
    if (!user) throw new Error('Sign in before creating a location.');
    const name = data.name.trim();
    const address = data.address.trim();
    const city = data.city.trim();
    const country = data.country.trim();
    const description = data.description.trim();
    if (!name || !city || !country || name.length > 100 || address.length > 200 ||
      city.length > 100 || country.length > 100 || description.length > 500) {
      throw new Error('Enter a location name, city, and country within the allowed length limits.');
    }
    const locationRef = doc(collection(db, 'church_locations'));
    const location: ChurchLocation = {
      id: locationRef.id,
      name,
      address,
      city,
      country,
      description,
      createdBy: user.uid,
      createdAt: new Date().toISOString(),
      meetingSchedule: '',
      contactPhone: '',
    };
    await setDoc(locationRef, location);
    setLocations((previous) => [location, ...previous]);
  }, [activeClaimRole]);

  const updateChurchLocationDetails = useCallback(async (
    locationId: string,
    data: Pick<ChurchLocation, 'address' | 'city' | 'country' | 'description' | 'meetingSchedule' | 'contactPhone'>
  ) => {
    const user = auth.currentUser;
    const location = locations.find((candidate) => candidate.id === locationId);
    if (!user || !location) throw new Error('The location is no longer available.');
    const isAssignedLeader = location.leaderUid === user.uid ||
      location.leaderEmail?.toLowerCase() === user.email?.toLowerCase();
    if (activeClaimRole !== 'SUPER_ADMIN' && !isAssignedLeader) {
      throw new Error('Only the assigned location leader or a super admin can update location details.');
    }
    const details = {
      address: data.address.trim().slice(0, 200),
      city: data.city.trim().slice(0, 100),
      country: data.country.trim().slice(0, 100),
      description: data.description.trim().slice(0, 500),
      meetingSchedule: data.meetingSchedule?.trim().slice(0, 300) || '',
      contactPhone: data.contactPhone?.trim().slice(0, 32) || '',
    };
    if (!details.city || !details.country) throw new Error('City and country are required.');
    await updateDoc(doc(db, 'church_locations', locationId), details);
    setLocations((previous) => previous.map((candidate) =>
      candidate.id === locationId ? { ...candidate, ...details } : candidate
    ));
  }, [activeClaimRole, locations]);

  const assignLocationLeader = useCallback(async (locationId: string, leaderMemberId: string) => {
    if (activeClaimRole !== 'SUPER_ADMIN') throw new Error('Only a super admin can assign location leaders.');
    const leader = members.find((member) => member.memberId === leaderMemberId);
    if (!leader || !leader.personalInfo.email) throw new Error('Choose a member with a registered email address.');
    const leaderProfile = await getDoc(doc(db, 'user_profiles', leaderMemberId));
    if (!leaderProfile.exists()) {
      throw new Error('Choose a member who has registered an account and can sign in to review requests.');
    }
    const leaderEmail = leader.personalInfo.email.trim().toLowerCase();
    const leaderName = `${leader.personalInfo.firstName} ${leader.personalInfo.lastName}`.trim();
    await updateDoc(doc(db, 'church_locations', locationId), {
      leaderUid: leader.memberId,
      leaderName,
      leaderEmail,
    });
    setLocations((previous) => previous.map((location) => location.id === locationId
      ? { ...location, leaderUid: leader.memberId, leaderName, leaderEmail }
      : location
    ));
  }, [activeClaimRole, members]);

  const applyToChurchLocation = useCallback(async (locationId: string) => {
    const user = auth.currentUser;
    if (!user) throw new Error('Sign in before applying to a location.');
    if (activeClaimRole !== 'MEMBER') throw new Error('Only member accounts can apply to a location.');
    if (!user.email) throw new Error('Add an email address to your account before applying.');
    const location = locations.find((candidate) => candidate.id === locationId);
    if (!location) throw new Error('Choose an available location.');
    if (!location.leaderUid || !location.leaderEmail) {
      throw new Error('This location is not accepting applications until a leader is assigned.');
    }
    const activeMembership = bibleStudyMemberships.find((membership) => membership.memberUid === user.uid);
    if (activeMembership) {
      throw new Error('You are already joined to a Bible study group. Request a group change from your coordinator instead of applying again.');
    }
    const activeApplication = locationApplications.find((application) =>
      application.memberUid === user.uid && application.status !== 'REJECTED'
    );
    if (activeApplication) {
      throw new Error(activeApplication.locationId === locationId
        ? 'You already have an active application for this location.'
        : 'You already have an active location application. Wait for its review or decline the application before applying elsewhere.');
    }
    const id = doc(collection(db, 'location_applications')).id;
    const memberName = `${currentUser.personalInfo.firstName} ${currentUser.personalInfo.lastName}`.trim() ||
      user.displayName || user.email || 'Member';
    const application: LocationApplication = {
      id,
      locationId,
      locationName: location.name,
      memberUid: user.uid,
      memberName: memberName.slice(0, 120),
      memberEmail: user.email.trim().toLowerCase(),
      leaderUid: location.leaderUid,
      leaderEmail: location.leaderEmail,
      status: 'PENDING',
      createdAt: new Date().toISOString(),
    };
    await setDoc(doc(db, 'location_applications', id), application);
    setLocationApplications((previous) => [application, ...previous]);
  }, [activeClaimRole, bibleStudyMemberships, currentUser, locationApplications, locations]);

  const reviewLocationApplication = useCallback(async (
    applicationId: string,
    status: 'APPROVED' | 'REJECTED'
  ) => {
    const application = locationApplications.find((candidate) => candidate.id === applicationId);
    const user = auth.currentUser;
    if (!application || !user) throw new Error('The location application is no longer available.');
    const location = locations.find((candidate) => candidate.id === application.locationId);
    const isAssignedLeader = location?.leaderUid === user.uid ||
      location?.leaderEmail?.toLowerCase() === user.email?.toLowerCase();
    if (!isAssignedLeader) throw new Error('Only the assigned location leader can review applications.');
    const reviewedAt = new Date().toISOString();
    await updateDoc(doc(db, 'location_applications', applicationId), {
      status,
      reviewedAt,
      reviewedBy: user.uid,
    });
    setLocationApplications((previous) => previous.map((candidate) =>
      candidate.id === applicationId ? { ...candidate, status, reviewedAt, reviewedBy: user.uid } : candidate
    ));
  }, [locationApplications, locations]);

  const requestBibleStudyMembership = useCallback(async (locationId: string) => {
    const user = auth.currentUser;
    if (!user) throw new Error('Sign in before requesting Bible study membership.');
    if (activeClaimRole !== 'MEMBER') throw new Error('Only member accounts can request Bible study membership.');
    if (!user.email) throw new Error('Add an email address to your account before requesting membership.');
    const location = locations.find((candidate) => candidate.id === locationId);
    if (!location) throw new Error('Choose a location.');
    if (!location.leaderUid || !location.leaderEmail) {
      throw new Error('This location does not have an assigned leader.');
    }
    const locationApproval = locationApplications.find((application) =>
      application.locationId === locationId &&
      application.memberUid === user.uid &&
      application.status === 'APPROVED'
    );
    if (!locationApproval) throw new Error('Your location application must be approved before requesting Bible study membership.');
    const activeMembership = bibleStudyMemberships.find((membership) => membership.memberUid === user.uid);
    if (activeMembership) throw new Error('You are already joined to a Bible study group. Request a change instead.');
    const existingRequest = bibleStudyRequests.find((request) =>
      request.locationId === locationId &&
      request.memberUid === user.uid &&
      request.status !== 'REJECTED'
    );
    if (existingRequest) throw new Error('You already have an active Bible study request for this location.');
    const id = doc(collection(db, 'bible_study_requests')).id;
    const memberName = `${currentUser.personalInfo.firstName} ${currentUser.personalInfo.lastName}`.trim() ||
      user.displayName || user.email || 'Member';
    const request: BibleStudyMembershipRequest = {
      id,
      locationId,
      locationName: location.name,
      locationApplicationId: locationApproval.id,
      memberUid: user.uid,
      memberName: memberName.slice(0, 120),
      memberEmail: user.email.trim().toLowerCase(),
      leaderUid: location.leaderUid,
      leaderEmail: location.leaderEmail,
      status: 'PENDING',
      createdAt: new Date().toISOString(),
    };
    await setDoc(doc(db, 'bible_study_requests', id), request);
    setBibleStudyRequests((previous) => [request, ...previous]);
  }, [activeClaimRole, bibleStudyMemberships, bibleStudyRequests, currentUser, locationApplications, locations]);

  const reviewBibleStudyRequest = useCallback(async (
    requestId: string,
    status: 'APPROVED' | 'REJECTED'
  ) => {
    const request = bibleStudyRequests.find((candidate) => candidate.id === requestId);
    const user = auth.currentUser;
    if (!request || !user) throw new Error('The Bible study request is no longer available.');
    const location = locations.find((candidate) => candidate.id === request.locationId);
    const isAssignedLeader = location?.leaderUid === user.uid ||
      location?.leaderEmail?.toLowerCase() === user.email?.toLowerCase();
    if (!isAssignedLeader) throw new Error('Only the assigned location leader can review Bible study requests.');
    const reviewedAt = new Date().toISOString();
    const batch = writeBatch(db);
    let approvedMembership: BibleStudyMembership | null = null;
    batch.update(doc(db, 'bible_study_requests', requestId), {
      status,
      reviewedAt,
      reviewedBy: user.uid,
    });
    if (status === 'APPROVED') {
      const activeMembership = bibleStudyMemberships.find((membership) => membership.memberUid === request.memberUid);
      if (activeMembership) throw new Error('This member is already joined to a Bible study group.');
      const membershipId = `${request.locationId}_${request.memberUid}`;
      approvedMembership = {
        id: membershipId,
        locationId: request.locationId,
        memberUid: request.memberUid,
        leaderUid: user.uid,
        requestId,
        approvedAt: reviewedAt,
      };
      batch.set(doc(db, 'bible_study_memberships', membershipId), approvedMembership);
    }
    await batch.commit();
    if (approvedMembership) {
      const membership = approvedMembership;
      setBibleStudyMemberships((previous) => [
        membership,
        ...previous.filter((candidate) => candidate.id !== membership.id),
      ]);
    }
    setBibleStudyRequests((previous) => previous.map((candidate) =>
      candidate.id === requestId ? { ...candidate, status, reviewedAt, reviewedBy: user.uid } : candidate
    ));
  }, [bibleStudyMemberships, bibleStudyRequests, locations]);

  const requestBibleStudyGroupChange = useCallback(async (toLocationId: string, reason: string) => {
    const user = auth.currentUser;
    if (!user) throw new Error('Sign in before requesting a Bible study group change.');
    if (activeClaimRole !== 'MEMBER') throw new Error('Only member accounts can request a Bible study group change.');
    if (!user.email) throw new Error('Add an email address to your account before requesting a group change.');
    const cleanedReason = reason.trim();
    if (cleanedReason.length < 5) throw new Error('Enter a reason for your group change request.');

    const membership = bibleStudyMemberships.find((item) => item.memberUid === user.uid);
    if (!membership) throw new Error('You must be joined to a Bible study group before requesting a change.');
    const fromLocation = locations.find((location) => location.id === membership.locationId);
    const toLocation = locations.find((location) => location.id === toLocationId);
    if (!fromLocation || !toLocation) throw new Error('The selected Bible study location is no longer available.');
    if (toLocationId === membership.locationId) throw new Error('Choose a different Bible study group.');
    if (!toLocation.leaderUid || !toLocation.leaderEmail) throw new Error('The selected location does not have an assigned coordinator.');

    const pendingChange = bibleStudyChangeRequests.find((request) =>
      request.memberUid === user.uid && request.status === 'PENDING'
    );
    if (pendingChange) throw new Error('You already have a pending Bible study group change request.');

    const id = doc(collection(db, 'bible_study_change_requests')).id;
    const notificationId = doc(collection(db, 'admin_notifications')).id;
    const memberName = `${currentUser.personalInfo.firstName} ${currentUser.personalInfo.lastName}`.trim() ||
      user.displayName || user.email || 'Member';
    const createdAt = new Date().toISOString();
    const changeRequest: BibleStudyChangeRequest = {
      id,
      memberUid: user.uid,
      memberName: memberName.slice(0, 120),
      memberEmail: user.email.trim().toLowerCase(),
      fromLocationId: membership.locationId,
      fromLocationName: fromLocation.name,
      fromLeaderUid: membership.leaderUid,
      toLocationId,
      toLocationName: toLocation.name,
      toLeaderUid: toLocation.leaderUid,
      toLeaderEmail: toLocation.leaderEmail,
      reason: cleanedReason.slice(0, 1000),
      status: 'PENDING',
      createdAt,
    };
    const notification: AdminNotification = {
      id: notificationId,
      type: 'BIBLE_STUDY_GROUP_CHANGE',
      title: 'Bible study group change request',
      message: `${changeRequest.memberName} requested to move from ${fromLocation.name} to ${toLocation.name}.`,
      memberUid: user.uid,
      changeRequestId: id,
      toLeaderUid: toLocation.leaderUid,
      status: 'UNREAD',
      createdAt,
    };

    const batch = writeBatch(db);
    batch.set(doc(db, 'bible_study_change_requests', id), changeRequest);
    batch.set(doc(db, 'admin_notifications', notificationId), notification);
    await batch.commit();
    setBibleStudyChangeRequests((previous) => [changeRequest, ...previous]);
    setAdminNotifications((previous) => [notification, ...previous]);
  }, [activeClaimRole, bibleStudyChangeRequests, bibleStudyMemberships, currentUser, locations]);

  const reviewBibleStudyGroupChange = useCallback(async (
    requestId: string,
    status: 'APPROVED' | 'REJECTED'
  ) => {
    const user = auth.currentUser;
    if (!user) throw new Error('Sign in before reviewing a Bible study group change request.');
    const changeRequest = bibleStudyChangeRequests.find((request) => request.id === requestId);
    if (!changeRequest) throw new Error('The group change request is no longer available.');
    const targetLocation = locations.find((location) => location.id === changeRequest.toLocationId);
    const isTargetLeader = targetLocation?.leaderUid === user.uid ||
      targetLocation?.leaderEmail?.toLowerCase() === user.email?.toLowerCase();
    if (activeClaimRole !== 'SUPER_ADMIN' && !isTargetLeader) {
      throw new Error('Only the target location coordinator or a super admin can review this request.');
    }

    const reviewedAt = new Date().toISOString();
    const batch = writeBatch(db);
    batch.update(doc(db, 'bible_study_change_requests', requestId), {
      status,
      reviewedAt,
      reviewedBy: user.uid,
    });

    if (status === 'APPROVED') {
      const oldMembershipId = `${changeRequest.fromLocationId}_${changeRequest.memberUid}`;
      const newMembershipId = `${changeRequest.toLocationId}_${changeRequest.memberUid}`;
      batch.update(doc(db, 'bible_study_memberships', oldMembershipId), {
        changeRequestId: requestId,
      });
      batch.delete(doc(db, 'bible_study_memberships', oldMembershipId));
      batch.set(doc(db, 'bible_study_memberships', newMembershipId), {
        id: newMembershipId,
        locationId: changeRequest.toLocationId,
        memberUid: changeRequest.memberUid,
        leaderUid: changeRequest.toLeaderUid,
        requestId,
        approvedAt: reviewedAt,
      } satisfies BibleStudyMembership);
    }

    const notification = adminNotifications.find((item) => item.changeRequestId === requestId);
    if (notification) {
      batch.update(doc(db, 'admin_notifications', notification.id), { status: 'READ' });
    }

    await batch.commit();
    setBibleStudyChangeRequests((previous) => previous.map((request) =>
      request.id === requestId ? { ...request, status, reviewedAt, reviewedBy: user.uid } : request
    ));
    setBibleStudyMemberships((previous) => {
      const remaining = previous.filter((membership) => membership.memberUid !== changeRequest.memberUid);
      if (status !== 'APPROVED') return remaining;
      return [{
        id: `${changeRequest.toLocationId}_${changeRequest.memberUid}`,
        locationId: changeRequest.toLocationId,
        memberUid: changeRequest.memberUid,
        leaderUid: changeRequest.toLeaderUid,
        requestId,
        approvedAt: reviewedAt,
      }, ...remaining];
    });
    if (notification) {
      setAdminNotifications((previous) => previous.map((item) =>
        item.id === notification.id ? { ...item, status: 'READ' } : item
      ));
    }
  }, [activeClaimRole, adminNotifications, bibleStudyChangeRequests, locations]);

  const createLearningCourse = useCallback(async (
    data: Omit<LearningCourse, 'id' | 'createdBy' | 'createdAt'>
  ) => {
    if (activeClaimRole !== 'SUPER_ADMIN') throw new Error('Only a super admin can create courses.');
    const user = auth.currentUser;
    if (!user) throw new Error('Sign in before creating a course.');
    const title = data.title.trim();
    const description = data.description.trim();
    const lessons: LearningCourseLesson[] = data.lessons.map((lesson) => ({
      id: lesson.id,
      title: lesson.title.trim(),
      content: lesson.content.trim(),
      ...(lesson.resourceUrl?.trim() ? { resourceUrl: lesson.resourceUrl.trim() } : {}),
    }));
    if (!title || title.length > 120 || description.length > 1000 || lessons.length === 0 ||
      lessons.some((lesson) => !lesson.title || lesson.title.length > 120 || lesson.content.length > 5000)) {
      throw new Error('Enter a course title and description, and at least one valid lesson.');
    }
    if (lessons.some((lesson) => lesson.resourceUrl && !/^https?:\/\//i.test(lesson.resourceUrl))) {
      throw new Error('Lesson resource links must begin with http:// or https://.');
    }
    if (!locations.some((location) => location.id === data.locationId)) {
      throw new Error('Choose a valid location for this course.');
    }
    const courseRef = doc(collection(db, 'church_locations', data.locationId, 'learning_courses'));
    const course: LearningCourse = {
      id: courseRef.id,
      locationId: data.locationId,
      title,
      description,
      lessons,
      createdBy: user.uid,
      createdAt: new Date().toISOString(),
    };
    await setDoc(courseRef, course);
    setLearningCourses((previous) => [course, ...previous]);
  }, [activeClaimRole, locations]);

  const enrollInLearningCourse = useCallback(async (courseId: string) => {
    const user = auth.currentUser;
    if (!user) throw new Error('Sign in before enrolling in a course.');
    const course = learningCourses.find((candidate) => candidate.id === courseId);
    if (!course) throw new Error('This course is not available.');
    if (activeClaimRole !== 'SUPER_ADMIN' && !bibleStudyMemberships.some((membership) =>
      membership.locationId === course.locationId && membership.memberUid === user.uid
    )) {
      throw new Error('A location leader must approve your Bible study membership before you can access courses.');
    }
    const id = `${courseId}_${user.uid}`;
    if (courseEnrollments.some((enrollment) => enrollment.id === id)) return;
    const enrolledAt = new Date().toISOString();
    const enrollment: CourseEnrollment = {
      id,
      courseId,
      locationId: course.locationId,
      memberUid: user.uid,
      completedLessonIds: [],
      enrolledAt,
      updatedAt: enrolledAt,
    };
    await setDoc(doc(db, 'course_enrollments', id), enrollment);
    setCourseEnrollments((previous) => [...previous, enrollment]);
  }, [activeClaimRole, bibleStudyMemberships, courseEnrollments, learningCourses]);

  const setCourseLessonCompleted = useCallback(async (
    courseId: string,
    lessonId: string,
    completed: boolean
  ) => {
    const user = auth.currentUser;
    const course = learningCourses.find((candidate) => candidate.id === courseId);
    const enrollment = courseEnrollments.find((candidate) =>
      candidate.courseId === courseId && candidate.memberUid === user?.uid
    );
    const hasStudyAccess = activeClaimRole === 'SUPER_ADMIN' ||
      bibleStudyMemberships.some((membership) =>
        membership.locationId === course?.locationId && membership.memberUid === user?.uid
      );
    if (!user || !course || !enrollment || !hasStudyAccess ||
      !course.lessons.some((lesson) => lesson.id === lessonId)) {
      throw new Error('Enroll in the course before updating lesson progress.');
    }
    const completedLessonIds = completed
      ? [...new Set([...enrollment.completedLessonIds, lessonId])]
      : enrollment.completedLessonIds.filter((id) => id !== lessonId);
    const updatedAt = new Date().toISOString();
    await updateDoc(doc(db, 'course_enrollments', enrollment.id), { completedLessonIds, updatedAt });
    setCourseEnrollments((previous) => previous.map((candidate) =>
      candidate.id === enrollment.id ? { ...candidate, completedLessonIds, updatedAt } : candidate
    ));
  }, [activeClaimRole, bibleStudyMemberships, courseEnrollments, learningCourses]);

  // Permission Gate Checker
  const hasClaim = (roles: FirebaseClaimRole | FirebaseClaimRole[]): boolean => {
    const allowed = Array.isArray(roles) ? roles : [roles];
    if (activeClaimRole === 'SUPER_ADMIN') return true;
    if (activeClaimRole === 'COORDINATOR') {
      return allowed.includes('COORDINATOR') || allowed.includes('MEMBER');
    }
    if (activeClaimRole === 'STAFF') {
      return allowed.includes('STAFF') || allowed.includes('MEMBER');
    }
    if (activeClaimRole === 'FIELD_WORKER') {
      return allowed.includes('FIELD_WORKER') || allowed.includes('MEMBER');
    }
    if (activeClaimRole === 'MEMBER') {
      return allowed.includes('MEMBER');
    }
    return false;
  };

  // Member roles are stored by member ID; members do not need Firebase Auth accounts.
  const getMemberRoleAssignments = useCallback(async (memberIds: string[]) => {
    const roleCollection = collection(db, 'member_roles');
    const records: {
      memberId: string;
      email?: unknown;
      role: unknown;
      appointedTerritory?: unknown;
      appointedTerritoryId?: unknown;
      assignedTerritoryIds?: unknown;
      assignedTerritories?: unknown;
    }[] = [];
    for (let index = 0; index < memberIds.length; index += 30) {
      const memberIdBatch = memberIds.slice(index, index + 30);
      if (memberIdBatch.length === 0) continue;
      const snapshot = await getDocs(query(
        roleCollection,
        where(documentId(), 'in', memberIdBatch)
      ));
      records.push(...snapshot.docs.map((roleDocument) => ({
        memberId: roleDocument.id,
        email: roleDocument.data().email,
        role: roleDocument.data().role,
        appointedTerritory: roleDocument.data().appointedTerritory,
        appointedTerritoryId: roleDocument.data().appointedTerritoryId,
        assignedTerritoryIds: roleDocument.data().assignedTerritoryIds,
        assignedTerritories: roleDocument.data().assignedTerritories,
      })));
    }

    const operator = auth.currentUser;
    if (operator && records.length > 0) {
      const emailRecords = records.filter((record): record is typeof record & { email: string } =>
        typeof record.email === 'string' &&
        record.email.length <= 254 &&
        (record.role === 'SUPER_ADMIN' ||
          record.role === 'COORDINATOR' ||
          record.role === 'FIELD_WORKER' ||
          record.role === 'STAFF' ||
          record.role === 'MEMBER')
      );
      const missingUserRoleIds = new Set<string>();

      for (let index = 0; index < emailRecords.length; index += 30) {
        const emailBatch = emailRecords
          .slice(index, index + 30)
          .map((record) => record.email.toLowerCase());
        const existingUserRoles = await getDocs(query(
          collection(db, 'user_roles'),
          where(documentId(), 'in', [...new Set(emailBatch)])
        ));
        const existingEmails = new Set(existingUserRoles.docs.map((record) => record.id));
        emailBatch.forEach((email) => {
          if (!existingEmails.has(email)) missingUserRoleIds.add(email);
        });
      }

      const recordsToMigrate = emailRecords.filter((record) =>
        missingUserRoleIds.has(record.email.toLowerCase())
      );
      if (recordsToMigrate.length > 0) {
        const migrationBatch = writeBatch(db);
        recordsToMigrate.forEach((record) => {
          const email = record.email.toLowerCase();
          migrationBatch.set(doc(db, 'user_roles', email), {
            memberId: record.memberId,
            email,
            role: record.role,
            assignedBy: operator.uid,
            assignedAt: serverTimestamp(),
            ...(typeof record.appointedTerritory === 'string'
              ? { appointedTerritory: record.appointedTerritory }
              : {}),
            ...(typeof record.appointedTerritoryId === 'string'
              ? { appointedTerritoryId: record.appointedTerritoryId }
              : {}),
            ...(Array.isArray(record.assignedTerritoryIds)
              ? { assignedTerritoryIds: record.assignedTerritoryIds }
              : typeof record.appointedTerritoryId === 'string'
                ? { assignedTerritoryIds: [record.appointedTerritoryId] }
              : {}),
            ...(Array.isArray(record.assignedTerritories)
              ? { assignedTerritories: record.assignedTerritories }
              : typeof record.appointedTerritoryId === 'string' &&
                typeof record.appointedTerritory === 'string'
                ? { assignedTerritories: [{ id: record.appointedTerritoryId, name: record.appointedTerritory }] }
              : {}),
          });
        });
        await migrationBatch.commit();
      }
    }

    const assignmentsByMemberId = new Map(
      records.map((assignment) => [assignment.memberId, assignment])
    );
    return memberIds.map((memberId) => {
      const assignment = assignmentsByMemberId.get(memberId);
      const role = assignment?.role;
      const validRole: FirebaseClaimRole =
        role === 'SUPER_ADMIN' || role === 'COORDINATOR' || role === 'FIELD_WORKER' || role === 'STAFF' || role === 'MEMBER'
          ? role
          : 'MEMBER';
      const assignedTerritoryIds = Array.isArray(assignment?.assignedTerritoryIds)
        ? assignment.assignedTerritoryIds.filter((id): id is string => typeof id === 'string')
        : typeof assignment?.appointedTerritoryId === 'string'
          ? [assignment.appointedTerritoryId]
          : [];
      const assignedTerritories = Array.isArray(assignment?.assignedTerritories)
        ? assignment.assignedTerritories.filter((region): region is { id: string; name: string } =>
          !!region && typeof region.id === 'string' && typeof region.name === 'string'
        )
        : [];
      return {
        memberId,
        role: validRole,
        appointedTerritory: typeof assignment?.appointedTerritory === 'string'
          ? assignment.appointedTerritory
          : undefined,
        appointedTerritoryId: typeof assignment?.appointedTerritoryId === 'string'
          ? assignment.appointedTerritoryId
          : undefined,
        assignedTerritoryIds,
        assignedTerritories,
      };
    });
  }, []);

  const getCoordinatorTerritories = useCallback(async () => {
    if (activeClaimRole !== 'SUPER_ADMIN') {
      throw new Error('Only a super admin can manage coordinator territories.');
    }

    const snapshot = await getDocs(collection(db, 'coordinator_territories'));
    return snapshot.docs
      .map((territoryDocument) => ({
        id: territoryDocument.id,
        name: territoryDocument.data().name,
      }))
      .filter((territory): territory is { id: string; name: string } =>
        typeof territory.name === 'string'
      )
      .sort((first, second) => first.name.localeCompare(second.name));
  }, [activeClaimRole]);

  const addCoordinatorTerritory = useCallback(async (name: string) => {
    if (activeClaimRole !== 'SUPER_ADMIN') {
      throw new Error('Only a super admin can add coordinator territories.');
    }

    const operator = auth.currentUser;
    const normalizedName = name.trim().replace(/\s+/g, ' ');
    if (!operator) {
      throw new Error('Sign in as a super admin before adding territories.');
    }
    if (!normalizedName || normalizedName.length > 100) {
      throw new Error('Territory name must be between 1 and 100 characters.');
    }

    const territoryId = encodeURIComponent(normalizedName.toLowerCase());
    const territoryRef = doc(db, 'coordinator_territories', territoryId);
    if ((await getDoc(territoryRef)).exists()) {
      throw new Error('A territory with this name already exists.');
    }

    await setDoc(territoryRef, {
      name: normalizedName,
      createdBy: operator.uid,
      createdAt: serverTimestamp(),
    });
  }, [activeClaimRole]);

  const removeCoordinatorTerritory = useCallback(async (territoryId: string) => {
    if (activeClaimRole !== 'SUPER_ADMIN') {
      throw new Error('Only a super admin can remove coordinator territories.');
    }
    const operator = auth.currentUser;
    if (!operator) {
      throw new Error('Sign in as a super admin before removing territories.');
    }

    const territoryRef = doc(db, 'coordinator_territories', territoryId);
    if (!(await getDoc(territoryRef)).exists()) {
      throw new Error('The coordinator territory no longer exists.');
    }

    const [userRoleSnapshot, memberRoleSnapshot, workerSnapshot, memberSnapshot, coordinatorSnapshot] = await Promise.all([
      getDocs(collection(db, 'user_roles')),
      getDocs(collection(db, 'member_roles')),
      getDocs(collection(db, 'field_workers')),
      getDocs(collection(db, 'members')),
      getDocs(collection(db, 'coordinators')),
    ]);
    let batch = writeBatch(db);
    let writes = 0;
    const commitBatch = async () => {
      if (writes === 0) return;
      await batch.commit();
      writes = 0;
      batch = writeBatch(db);
    };
    const setInBatch = async (ref: ReturnType<typeof doc>, data: Record<string, unknown>) => {
      if (writes === 450) await commitBatch();
      batch.set(ref, data);
      writes += 1;
    };

    for (const roleDocument of [...userRoleSnapshot.docs, ...memberRoleSnapshot.docs]) {
      const data = roleDocument.data();
      const ids = Array.isArray(data.assignedTerritoryIds)
        ? data.assignedTerritoryIds.filter((id): id is string => typeof id === 'string')
        : typeof data.appointedTerritoryId === 'string' ? [data.appointedTerritoryId] : [];
      if (!ids.includes(territoryId)) continue;
      const territories = Array.isArray(data.assignedTerritories)
        ? data.assignedTerritories.filter((territory) =>
          !!territory && typeof territory.id === 'string' && territory.id !== territoryId
        )
        : [];
      const remainingIds = ids.filter((id) => id !== territoryId);
      await setInBatch(roleDocument.ref, {
        ...data,
        assignedBy: operator.uid,
        assignedAt: serverTimestamp(),
        assignedTerritoryIds: remainingIds,
        assignedTerritories: territories,
        appointedTerritory: territories[0]?.name || '',
        appointedTerritoryId: territories[0]?.id || '',
      });
    }

    for (const workerDocument of workerSnapshot.docs) {
      const worker = workerDocument.data();
      const regionIds = Array.isArray(worker.regionIds)
        ? worker.regionIds.filter((id): id is string => typeof id === 'string' && id !== territoryId)
        : [];
      if (regionIds.length === (Array.isArray(worker.regionIds) ? worker.regionIds.length : 0)) continue;
      const regions = Array.isArray(worker.regionNames) ? worker.regionNames : [];
      const regionNames = regions.filter((_, index) =>
        Array.isArray(worker.regionIds) && worker.regionIds[index] !== territoryId
      );
      await setInBatch(workerDocument.ref, { ...worker, regionIds, regionNames });
    }

    for (const coordinatorDocument of coordinatorSnapshot.docs) {
      const coordinator = coordinatorDocument.data();
      const ids = Array.isArray(coordinator.assignedTerritoryIds)
        ? coordinator.assignedTerritoryIds.filter((id): id is string => typeof id === 'string')
        : typeof coordinator.appointedTerritoryId === 'string' ? [coordinator.appointedTerritoryId] : [];
      if (!ids.includes(territoryId)) continue;
      const remainingIds = ids.filter((id) => id !== territoryId);
      const assigned = Array.isArray(coordinator.assignedTerritories)
        ? coordinator.assignedTerritories.filter((region) =>
          !!region && typeof region.id === 'string' && region.id !== territoryId
        )
        : [];
      await setInBatch(coordinatorDocument.ref, {
        ...coordinator,
        assignedTerritoryIds: remainingIds,
        assignedTerritories: assigned,
        appointedTerritory: assigned[0]?.name || '',
        appointedTerritoryId: assigned[0]?.id || '',
      });
    }

    for (const memberDocument of memberSnapshot.docs) {
      const member = memberDocument.data() as Member;
      const currentTerritories = member.appointedTerritories ||
        (member.appointedTerritoryId && member.appointedTerritory
          ? [{ id: member.appointedTerritoryId, name: member.appointedTerritory }]
          : []);
      if (!currentTerritories.some(({ id }) => id === territoryId)) continue;
      const remaining = currentTerritories.filter(({ id }) => id !== territoryId);
      await setInBatch(memberDocument.ref, {
        ...member,
        appointedTerritories: remaining,
        appointedTerritory: remaining[0]?.name || '',
        appointedTerritoryId: remaining[0]?.id || '',
      });
    }
    await commitBatch();
    const deleteBatch = writeBatch(db);
    deleteBatch.delete(territoryRef);
    await deleteBatch.commit();
    setFieldWorkers((previous) => previous.map((worker) => ({
      ...worker,
      regionIds: worker.regionIds.filter((id) => id !== territoryId),
      regionNames: worker.regionNames.filter((_, index) => worker.regionIds[index] !== territoryId),
    })));
    setMembers((previous) => previous.map((member) => {
      const current = member.appointedTerritories ||
        (member.appointedTerritoryId && member.appointedTerritory
          ? [{ id: member.appointedTerritoryId, name: member.appointedTerritory }]
          : []);
      if (!current.some(({ id }) => id === territoryId)) return member;
      const remaining = current.filter(({ id }) => id !== territoryId);
      return {
        ...member,
        appointedTerritories: remaining,
        appointedTerritory: remaining[0]?.name || '',
        appointedTerritoryId: remaining[0]?.id || '',
      };
    }));
  }, [activeClaimRole]);

  const createFieldWorker = useCallback(async (data: FieldWorkerInput) => {
    if (activeClaimRole !== 'SUPER_ADMIN' && activeClaimRole !== 'COORDINATOR') {
      throw new Error('Only a super admin or coordinator can create missionaries.');
    }
    const operator = auth.currentUser;
    if (!operator) {
      throw new Error('Sign in before creating a missionary account.');
    }
    const firstName = data.firstName.trim();
    const lastName = data.lastName.trim();
    const email = data.email.trim().toLowerCase();
    const requestedIds = [...new Set(data.regionIds.map((id) => id.trim()).filter(Boolean))];
    if (!firstName || !lastName || !email || requestedIds.length === 0) {
      throw new Error('Name, email, and at least one assigned region are required.');
    }
    if (activeClaimRole === 'SUPER_ADMIN' &&
      (await getDoc(doc(db, 'user_roles', email))).exists()) {
      throw new Error('This email already has a role assignment. Use Claims & RBAC to manage the existing account.');
    }
    if (activeClaimRole === 'COORDINATOR' &&
      requestedIds.some((id) => !activeCoordinatorTerritories.some((region) => region.id === id))) {
      throw new Error('Missionaries can only be assigned to your coordinator regions.');
    }
    const regions = await Promise.all(requestedIds.map(async (id) => {
      const snapshot = await getDoc(doc(db, 'coordinator_territories', id));
      const name = snapshot.data()?.name;
      return snapshot.exists() && typeof name === 'string' ? { id, name } : null;
    }));
    const assignedRegions = regions.filter(
      (region): region is { id: string; name: string } => region !== null
    );
    if (assignedRegions.length !== requestedIds.length) {
      throw new Error('One or more selected regions no longer exist.');
    }

    const passwordBytes = crypto.getRandomValues(new Uint8Array(24));
    const temporaryPassword = `Aa1!${btoa(String.fromCharCode(...passwordBytes))}`
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/g, '');
    const secondaryApp = initializeApp(firebaseConfig, `field-worker-${crypto.randomUUID()}`);
    const secondaryAuth = getAuth(secondaryApp);
    let createdUser: Awaited<ReturnType<typeof createUserWithEmailAndPassword>>['user'] | null = null;
    const memberId = `field_${crypto.randomUUID()}`;
    const coordinatorUid = operator.uid;

    try {
      const credential = await createUserWithEmailAndPassword(secondaryAuth, email, temporaryPassword);
      createdUser = credential.user;
      const worker: FieldWorkerAssignment = {
        uid: createdUser.uid,
        memberId,
        email,
        phone: data.phone.trim(),
        name: `${firstName} ${lastName}`,
        coordinatorUid: coordinatorUid || operator.uid,
        regionIds: requestedIds,
        regionNames: assignedRegions.map(({ name }) => name),
        createdAt: new Date().toISOString(),
      };
      const roleAssignment = {
        memberId,
        email,
        role: 'FIELD_WORKER',
        assignedBy: operator.uid,
        assignedAt: serverTimestamp(),
        coordinatorUid,
        assignedTerritoryIds: requestedIds,
        assignedTerritories: assignedRegions,
      };
      const batch = writeBatch(db);
      batch.set(doc(db, 'field_workers', createdUser.uid), worker);
      batch.set(doc(db, 'user_roles', email), roleAssignment);
      await batch.commit();
      setFieldWorkers((previous) => [
        worker,
        ...previous.filter((candidate) => candidate.uid !== worker.uid),
      ]);
      return { worker, temporaryPassword };
    } catch (error) {
      if (createdUser) {
        try {
          await deleteUser(createdUser);
        } catch (cleanupError) {
          console.error('Could not remove the unassigned field-worker auth account:', cleanupError);
        }
      }
      throw error;
    } finally {
      try {
        if (secondaryAuth.currentUser) await signOutSecondaryAuth(secondaryAuth);
      } catch (error) {
        console.error('Unable to sign out the temporary field-worker-auth session:', error);
      }
      await deleteApp(secondaryApp);
    }
  }, [activeClaimRole, activeCoordinatorTerritories]);

  const createCoordinatorAccount = useCallback(async (data: CoordinatorAccountInput) => {
    if (activeClaimRole !== 'SUPER_ADMIN') {
      throw new Error('Only a super admin can create coordinator accounts.');
    }
    const operator = auth.currentUser;
    if (!operator) {
      throw new Error('Sign in as a super admin before creating coordinator accounts.');
    }

    const firstName = data.firstName.trim();
    const lastName = data.lastName.trim();
    const email = data.email.trim().toLowerCase();
    const territoryIds = [...new Set(data.territoryIds.map((id) => id.trim()).filter(Boolean))];
    if (!firstName || !lastName || !email || territoryIds.length === 0) {
      throw new Error('First name, last name, email, and at least one territory are required.');
    }

    const territories = await Promise.all(territoryIds.map(async (id) => {
      const territorySnapshot = await getDoc(doc(db, 'coordinator_territories', id));
      const name = territorySnapshot.data()?.name;
      return territorySnapshot.exists() && typeof name === 'string' ? { id, name } : null;
    }));
    const assignedTerritories = territories.filter(
      (territory): territory is { id: string; name: string } => territory !== null
    );
    if (assignedTerritories.length !== territoryIds.length) {
      throw new Error('One or more selected coordinator territories no longer exist.');
    }
    const primaryTerritory = assignedTerritories[0];

    const passwordBytes = crypto.getRandomValues(new Uint8Array(24));
    const temporaryPassword = `Aa1!${btoa(String.fromCharCode(...passwordBytes))}`
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/g, '');
    const secondaryApp = initializeApp(firebaseConfig, `coordinator-${crypto.randomUUID()}`);
    const secondaryAuth = getAuth(secondaryApp);
    let createdUser: Awaited<ReturnType<typeof createUserWithEmailAndPassword>>['user'] | null = null;

    try {
      try {
        const credential = await createUserWithEmailAndPassword(
          secondaryAuth,
          email,
          temporaryPassword
        );
        createdUser = credential.user;
      } catch (error) {
        if (error && typeof error === 'object' &&
          'code' in error && error.code === 'auth/email-already-in-use') {
          throw new Error(
            'A Firebase account already exists for this email. Assign that existing user the COORDINATOR role in Claims & RBAC instead.'
          );
        }
        throw error;
      }

      const existingMembers = await getDocs(query(
        collection(db, 'members'),
        where('personalInfo.email', '==', email)
      ));
      const existingMemberDocument = existingMembers.docs[0];
      const memberRef = existingMemberDocument
        ? doc(db, 'members', existingMemberDocument.id)
        : doc(collection(db, 'members'));
      const existingMember = existingMemberDocument?.data() as Member | undefined;
      const member: Member = {
        ...(existingMember || {}),
        memberId: memberRef.id,
        personalInfo: {
          ...(existingMember?.personalInfo || {}),
          firstName,
          lastName,
          email,
          phone: data.phone.trim(),
          gender: existingMember?.personalInfo.gender || 'PREFER_NOT_TO_SAY',
          dob: existingMember?.personalInfo.dob || '1990-01-01',
        },
        location: existingMember?.location || {
          address: primaryTerritory.name,
          city: '',
          state: '',
          country: '',
          zipCode: '',
        },
        membershipType: 'STAFF',
        status: 'ACTIVE',
        growthStage: 'Ordained Leader',
        familyId: existingMember?.familyId || `family_${memberRef.id}`,
        familyRole: existingMember?.familyRole || 'HEAD',
        ministryGroups: ['Global Evangelism Directorate', '300k Field Operations'],
        baptismStatus: existingMember?.baptismStatus || { isBaptized: false },
        givingYTD: typeof existingMember?.givingYTD === 'number' ? existingMember.givingYTD : 0,
        currency: existingMember?.currency || 'ETB',
        createdAt: existingMember?.createdAt || new Date().toISOString(),
        workerApprovalStatus: 'APPROVED',
        appointedBy: operator.uid,
        appointedTerritory: primaryTerritory.name,
        appointedTerritoryId: primaryTerritory.id,
        appointedTerritories: assignedTerritories,
        ...(data.notes?.trim() ? { notes: data.notes.trim() } : {}),
      };
      const roleAssignment = {
        memberId: memberRef.id,
        email,
        role: 'COORDINATOR',
        assignedBy: operator.uid,
        assignedAt: serverTimestamp(),
        appointedTerritory: primaryTerritory.name,
        appointedTerritoryId: primaryTerritory.id,
        assignedTerritoryIds: territoryIds,
        assignedTerritories,
      };
      const batch = writeBatch(db);
      batch.set(memberRef, member);
      batch.set(doc(db, 'member_roles', memberRef.id), roleAssignment);
      batch.set(doc(db, 'user_roles', email), roleAssignment);
      batch.set(doc(db, 'coordinators', createdUser.uid), {
        uid: createdUser.uid,
        name: `${firstName} ${lastName}`,
        email,
        memberId: memberRef.id,
        role: 'COORDINATOR',
        appointedBy: operator.uid,
        appointedTerritory: primaryTerritory.name,
        appointedTerritoryId: primaryTerritory.id,
        assignedTerritoryIds: territoryIds,
        assignedTerritories,
      });
      await batch.commit();

      setMembers((previous) => [
        member,
        ...previous.filter((candidate) => candidate.memberId !== member.memberId),
      ]);
      return { member, temporaryPassword };
    } catch (error) {
      if (createdUser) {
        try {
          await deleteUser(createdUser);
        } catch (cleanupError) {
          console.error('Could not remove the unassigned coordinator auth account:', cleanupError);
        }
      }
      throw error;
    } finally {
      try {
        if (secondaryAuth.currentUser) await signOutSecondaryAuth(secondaryAuth);
      } catch (error) {
        console.error('Unable to sign out the temporary coordinator-auth session:', error);
      }
      await deleteApp(secondaryApp);
    }
  }, [activeClaimRole]);

  const setMemberRole = useCallback(async (
    memberId: string,
    email: string,
    newRole: FirebaseClaimRole,
    territories: { id: string; name: string }[] = []
  ) => {
    if (activeClaimRole !== 'SUPER_ADMIN') {
      throw new Error('Only a super admin can update member roles.');
    }
    const operator = auth.currentUser;
    if (!operator) {
      throw new Error('Sign in as a super admin before updating member roles.');
    }
    if (newRole === 'COORDINATOR' && territories.length === 0) {
      throw new Error('Choose at least one territory before assigning the coordinator role.');
    }
    const member = members.find((candidate) => candidate.memberId === memberId);
    if (!member) {
      throw new Error('The directory member could not be found.');
    }

    const batch = writeBatch(db);
    const updatedMember: Member = { ...member };
    const assignedTerritories = newRole === 'COORDINATOR'
      ? [...new Map(territories.map((territory) => [territory.id, territory])).values()]
      : [];
    if (newRole === 'COORDINATOR') {
      const currentTerritories = await Promise.all(assignedTerritories.map(async (territory) => {
        const snapshot = await getDoc(doc(db, 'coordinator_territories', territory.id));
        const name = snapshot.data()?.name;
        if (!snapshot.exists() || typeof name !== 'string') return null;
        return { id: territory.id, name };
      }));
      if (currentTerritories.some((territory) => territory === null)) {
        throw new Error('One or more selected coordinator territories no longer exist.');
      }
      assignedTerritories.splice(
        0,
        assignedTerritories.length,
        ...currentTerritories as { id: string; name: string }[]
      );
    }
    const primaryTerritory = assignedTerritories[0];
    if (newRole === 'COORDINATOR' && primaryTerritory) {
      updatedMember.membershipType = 'STAFF';
      updatedMember.appointedBy = operator.uid;
      updatedMember.appointedTerritory = primaryTerritory.name;
      updatedMember.appointedTerritoryId = primaryTerritory.id;
      updatedMember.appointedTerritories = assignedTerritories;
    } else {
      delete updatedMember.appointedBy;
      delete updatedMember.appointedTerritory;
      delete updatedMember.appointedTerritoryId;
      delete updatedMember.appointedTerritories;
    }
    const persistedMember = JSON.parse(JSON.stringify(updatedMember)) as Member;
    const roleAssignment = {
      memberId,
      email: email.trim().toLowerCase(),
      role: newRole,
      assignedBy: operator.uid,
      assignedAt: serverTimestamp(),
      ...(newRole === 'COORDINATOR' && primaryTerritory
        ? {
          appointedTerritory: primaryTerritory.name,
          appointedTerritoryId: primaryTerritory.id,
          assignedTerritoryIds: assignedTerritories.map(({ id }) => id),
          assignedTerritories,
        }
        : {}),
    };
    batch.set(doc(db, 'members', memberId), persistedMember);
    batch.set(doc(db, 'member_roles', memberId), roleAssignment);
    batch.set(doc(db, 'user_roles', roleAssignment.email), roleAssignment);
    const coordinatorProfiles = await getDocs(query(
      collection(db, 'coordinators'),
      where('email', '==', roleAssignment.email),
    ));
    coordinatorProfiles.docs.forEach((profile) => batch.set(profile.ref, {
      role: newRole,
      assignedTerritoryIds: newRole === 'COORDINATOR'
        ? assignedTerritories.map(({ id }) => id)
        : [],
      assignedTerritories: newRole === 'COORDINATOR' ? assignedTerritories : [],
    }, { merge: true }));
    await batch.commit();
    setMembers((previous) => previous.map((candidate) =>
      candidate.memberId === memberId ? persistedMember : candidate
    ));
  }, [activeClaimRole, members]);

  const assignCoordinatorTerritories = useCallback(async (memberId: string, regionIds: string[]) => {
    const member = members.find((candidate) => candidate.memberId === memberId);
    if (!member) throw new Error('The coordinator could not be found in the directory.');
    const assignments = await getMemberRoleAssignments([memberId]);
    if (assignments[0]?.role !== 'COORDINATOR') {
      throw new Error('Territories can only be changed for an existing coordinator.');
    }
    const regions = await Promise.all([...new Set(regionIds)].map(async (id) => {
      const snapshot = await getDoc(doc(db, 'coordinator_territories', id));
      const name = snapshot.data()?.name;
      return snapshot.exists() && typeof name === 'string' ? { id, name } : null;
    }));
    if (regions.some((region) => region === null)) {
      throw new Error('One or more selected regions no longer exist.');
    }
    await setMemberRole(
      memberId,
      member.personalInfo.email,
      'COORDINATOR',
      regions.filter((region): region is { id: string; name: string } => region !== null)
    );
  }, [getMemberRoleAssignments, members, setMemberRole]);

  const archiveMember = useCallback(async (memberId: string) => {
    if (activeClaimRole !== 'SUPER_ADMIN') {
      throw new Error('Only a super admin can archive members.');
    }

    const operator = auth.currentUser;
    if (!operator) {
      throw new Error('Sign in as a super admin before archiving members.');
    }

    const member = members.find((candidate) => candidate.memberId === memberId);
    if (!member) {
      throw new Error('This member is no longer in the active directory.');
    }
    if (operator.email?.toLowerCase() === member.personalInfo.email.trim().toLowerCase()) {
      throw new Error('You cannot archive your own super admin account.');
    }

    const roleRef = doc(db, 'member_roles', memberId);
    const userRoleRef = doc(db, 'user_roles', member.personalInfo.email.trim().toLowerCase());
    const roleSnapshot = await getDoc(roleRef);
    const roleData = roleSnapshot.data();
    const batch = writeBatch(db);
    batch.set(doc(db, 'member_archive', memberId), {
      memberId,
      member: JSON.parse(JSON.stringify(member)),
      archivedAt: new Date().toISOString(),
      archivedBy: operator.uid,
      ...(roleData?.role === 'SUPER_ADMIN' ||
      roleData?.role === 'COORDINATOR' ||
      roleData?.role === 'STAFF' ||
      roleData?.role === 'MEMBER'
        ? { archivedRole: roleData.role }
        : {}),
      ...(typeof roleData?.appointedTerritory === 'string'
        ? { appointedTerritory: roleData.appointedTerritory }
        : {}),
    });
    batch.delete(roleRef);
    batch.delete(userRoleRef);
    await batch.commit();
    setMembers((previous) => previous.filter((candidate) => candidate.memberId !== memberId));
  }, [activeClaimRole, members]);

  const getArchivedMembers = useCallback(async () => {
    if (activeClaimRole !== 'SUPER_ADMIN') {
      throw new Error('Only a super admin can view archived members.');
    }

    const snapshot = await getDocs(collection(db, 'member_archive'));
    return snapshot.docs.flatMap((archiveDocument) => {
      const data = archiveDocument.data();
      const archivedMember = data.member;
      if (
        typeof archivedMember !== 'object' ||
        archivedMember === null ||
        !('memberId' in archivedMember) ||
        archivedMember.memberId !== archiveDocument.id ||
        !('personalInfo' in archivedMember) ||
        typeof archivedMember.personalInfo !== 'object' ||
        archivedMember.personalInfo === null ||
        !('firstName' in archivedMember.personalInfo) ||
        typeof archivedMember.personalInfo.firstName !== 'string' ||
        !('lastName' in archivedMember.personalInfo) ||
        typeof archivedMember.personalInfo.lastName !== 'string' ||
        !('email' in archivedMember.personalInfo) ||
        typeof archivedMember.personalInfo.email !== 'string'
      ) {
        console.error(`Ignoring malformed archived member record ${archiveDocument.id}.`);
        return [];
      }

      return [{
        member: archivedMember as Member,
        archivedAt: typeof data.archivedAt === 'string' ? data.archivedAt : '',
        archivedBy: typeof data.archivedBy === 'string' ? data.archivedBy : '',
        archivedRole: data.archivedRole === 'SUPER_ADMIN' ||
          data.archivedRole === 'COORDINATOR' ||
          data.archivedRole === 'STAFF' ||
          data.archivedRole === 'MEMBER'
          ? data.archivedRole
          : undefined,
        appointedTerritory: typeof data.appointedTerritory === 'string'
          ? data.appointedTerritory
          : undefined,
      }];
    });
  }, [activeClaimRole]);

  // Listen to Firebase Auth state
  useEffect(() => {
    let requestId = 0;
    const unsubscribe = auth.onAuthStateChanged((user) => {
      const currentRequestId = ++requestId;
      setFirebaseUser(user);
      if (!user) {
        setCurrentUser(GUEST_MEMBER);
        setMyEvangelistApplication(null);
        return;
      }
      Promise.all([
        getDoc(doc(db, 'user_profiles', user.uid)),
        getDoc(doc(db, 'evangelist_applications', user.uid)),
      ]).then(async ([initialProfileSnapshot, applicationSnapshot]) => {
        if (currentRequestId !== requestId) return;
        let profileSnapshot = initialProfileSnapshot;
        if (!profileSnapshot.exists() && googleProfileSetup.current) {
          await googleProfileSetup.current;
          if (currentRequestId !== requestId) return;
          profileSnapshot = await getDoc(doc(db, 'user_profiles', user.uid));
        }
        if (currentRequestId !== requestId) return;
        const directoryMember = members.find((member) =>
          member.personalInfo.email.toLowerCase() === user.email?.toLowerCase()
        );
        if (profileSnapshot.exists()) {
          setCurrentUser({ ...profileSnapshot.data(), memberId: user.uid } as Member);
        } else if (directoryMember) {
          setCurrentUser(directoryMember);
        } else {
          const [firstName = 'Account', ...lastNameParts] = (user.displayName || '').split(' ');
          setCurrentUser({
            ...GUEST_MEMBER,
            memberId: user.uid,
            personalInfo: {
              ...GUEST_MEMBER.personalInfo,
              firstName,
              lastName: lastNameParts.join(' '),
              email: user.email || '',
              phone: user.phoneNumber || '',
              avatarUrl: user.photoURL || undefined,
            },
            createdAt: new Date().toISOString(),
          });
        }
        setMyEvangelistApplication(
          applicationSnapshot.exists()
            ? { ...applicationSnapshot.data(), memberId: user.uid } as Member
            : null
        );
      }).catch((error: unknown) => {
        console.error('Unable to load the signed-in user profile:', error);
      });
    });
    return () => {
      requestId += 1;
      unsubscribe();
    };
  }, [members]);

  const createMemberAccount = async (data: AccountSignupInput) => {
    const firstName = data.firstName.trim();
    const lastName = data.lastName.trim();
    const email = data.email.trim().toLowerCase();
    const phone = data.phone.trim();
    const street = data.street.trim();
    const city = data.city.trim();
    const state = data.state.trim();
    const postalCode = data.postalCode.trim();
    const country = data.country.trim();
    if (!firstName || !lastName || !email || !phone || !city || !country || data.password.length < 8) {
      throw new Error('Complete all required fields and use a password of at least 8 characters.');
    }

    const credential = await createUserWithEmailAndPassword(auth, email, data.password);
    const createdAt = new Date().toISOString();
    const member: Member = {
      memberId: credential.user.uid,
      accountType: data.accountType,
      personalInfo: {
        firstName,
        lastName,
        email,
        phone,
        gender: 'PREFER_NOT_TO_SAY',
        dob: '',
      },
      location: { address: street, city, state, country, zipCode: postalCode },
      membershipType: data.accountType === 'CHURCH_MEMBER' ? 'MEMBER' : 'VISITOR',
      status: 'ACTIVE',
      growthStage: 'New Believer',
      familyId: `family_${credential.user.uid}`,
      familyRole: 'HEAD',
      ministryGroups: data.accountType === 'CHURCH_MEMBER' ? ['General Assembly'] : [],
      baptismStatus: { isBaptized: false },
      givingYTD: 0,
      currency: 'ETB',
      createdAt,
    };
    try {
      const batch = writeBatch(db);
      batch.set(doc(db, 'user_profiles', credential.user.uid), member);
      if (data.accountType === 'CHURCH_MEMBER') {
        batch.set(doc(db, 'members', credential.user.uid), member);
      }
      await batch.commit();
      setCurrentUser(member);
      setIsAuthModalOpen(false);
    } catch (error) {
      console.error('Account created in Firebase Authentication but profile persistence failed:', error);
      throw new Error('Your login was created, but the profile could not be saved. Contact an administrator before signing up again.');
    }
  };

  const signInWithEmailPasswordAuth = async (email: string, password: string) => {
    await signInWithEmailAndPassword(auth, email, password);
    setIsAuthModalOpen(false);
  };

  const signInWithGoogleAuth = async (accountType: AccountType) => {
    let resolveProfileSetup: (() => void) | undefined;
    googleProfileSetup.current = new Promise<void>((resolve) => {
      resolveProfileSetup = resolve;
    });
    try {
      const credential = await signInWithPopup(auth, googleProvider);
      const profileRef = doc(db, 'user_profiles', credential.user.uid);
      const profileSnapshot = await getDoc(profileRef);
      if (!profileSnapshot.exists()) {
        const email = credential.user.email;
        if (!email) throw new Error('A Google account email is required to create a profile.');
        const [firstName = 'Google', ...lastNameParts] =
          (credential.user.displayName || 'Google User').trim().split(/\s+/);
        const profile: Member = {
          memberId: credential.user.uid,
          accountType,
          personalInfo: {
            firstName,
            lastName: lastNameParts.join(' '),
            email,
            phone: credential.user.phoneNumber || '',
            gender: 'PREFER_NOT_TO_SAY',
            dob: '',
            ...(credential.user.photoURL ? { avatarUrl: credential.user.photoURL } : {}),
          },
          location: { address: '', city: '', state: '', country: '', zipCode: '' },
          membershipType: accountType === 'CHURCH_MEMBER' ? 'MEMBER' : 'VISITOR',
          status: 'ACTIVE',
          growthStage: 'New Believer',
          familyId: `family_${credential.user.uid}`,
          familyRole: 'HEAD',
          ministryGroups: accountType === 'CHURCH_MEMBER' ? ['General Assembly'] : [],
          baptismStatus: { isBaptized: false },
          givingYTD: 0,
          currency: 'ETB',
          createdAt: new Date().toISOString(),
        };
        const batch = writeBatch(db);
        batch.set(profileRef, profile);
        if (accountType === 'CHURCH_MEMBER') {
          batch.set(doc(db, 'members', credential.user.uid), profile);
        }
        await batch.commit();
        setCurrentUser(profile);
      }
      setIsAuthModalOpen(false);
    } finally {
      resolveProfileSetup?.();
    }
  };

  const signOutFirebaseAuth = async () => {
    await fbSignOut(auth);
    setFirebaseUser(null);
    logoutUser();
  };

  // Events
  const [events, setEvents] = useState<ChurchEvent[]>(() => {
    const saved = localStorage.getItem('cj_events_v2');
    return saved ? JSON.parse(saved) : INITIAL_EVENTS;
  });

  // Products
  const [products] = useState<Product[]>(INITIAL_PRODUCTS);

  // Cart
  const [cart, setCart] = useState<CartItem[]>(() => {
    const saved = localStorage.getItem('cj_cart_v2');
    return saved ? JSON.parse(saved) : [];
  });
  const [isCartOpen, setIsCartOpen] = useState(false);

  // Transactions
  const [transactions, setTransactions] = useState<Transaction[]>([]);

  const [activeTaxReceipt, setActiveTaxReceipt] = useState<Transaction | null>(null);
  const [activeDigitalReader, setActiveDigitalReader] = useState<Product | null>(null);

  // Squads
  const [squads, setSquads] = useState<WorkerSquad[]>([]);

  // Soul Logs
  const [soulLogs, setSoulLogs] = useState<SoulHarvestEntry[]>([]);
  const [totalSoulsHarvested, setTotalSoulsHarvested] = useState<number>(0);
  const [harvestLoadError, setHarvestLoadError] = useState<string | null>(null);

  useEffect(() => {
    if (!firebaseUser || !['SUPER_ADMIN', 'COORDINATOR', 'FIELD_WORKER'].includes(activeClaimRole)) {
      setFieldWorkers([]);
      return;
    }

    const workerCollection = collection(db, 'field_workers');
    const workerQuery = activeClaimRole === 'SUPER_ADMIN'
      ? workerCollection
      : activeClaimRole === 'COORDINATOR'
        ? query(workerCollection, where('coordinatorUid', '==', firebaseUser.uid))
        : null;

    const unsubscribe = workerQuery
      ? onSnapshot(workerQuery, (snapshot) => {
        setFieldWorkers(snapshot.docs.map((workerDocument) =>
          workerDocument.data() as FieldWorkerAssignment
        ));
      }, (error) => {
        console.error('Unable to subscribe to Firestore missionary accounts:', error);
        setHarvestLoadError('Missionary accounts could not be loaded from Firestore.');
      })
      : onSnapshot(doc(db, 'field_workers', firebaseUser.uid), (snapshot) => {
        setFieldWorkers(snapshot.exists()
          ? [snapshot.data() as FieldWorkerAssignment]
          : []);
      }, (error) => {
        console.error('Unable to subscribe to the Firestore missionary profile:', error);
        setHarvestLoadError('Missionary account data could not be loaded from Firestore.');
      });

    return unsubscribe;
  }, [activeClaimRole, firebaseUser]);

  useEffect(() => {
    setHarvestLoadError(null);
    if (!firebaseUser || !['SUPER_ADMIN', 'COORDINATOR', 'FIELD_WORKER'].includes(activeClaimRole)) {
      setSoulLogs([]);
      setTotalSoulsHarvested(0);
      setSquads([]);
      return;
    }

    const reportQueries = activeClaimRole === 'SUPER_ADMIN'
      ? [query(collection(db, 'soul_harvests'))]
      : activeClaimRole === 'COORDINATOR'
        ? activeCoordinatorTerritories.map(({ id }) => query(
          collection(db, 'soul_harvests'),
          where('regionId', '==', id)
        ))
        : fieldWorkers.find((worker) => worker.uid === firebaseUser.uid)?.regionIds.map((regionId) =>
          query(
            collection(db, 'soul_harvests'),
            where('regionId', '==', regionId),
            where('workerId', '==', firebaseUser.uid)
          )
        ) || [];

    const snapshots = new Map<number, QuerySnapshot<DocumentData>>();
    const updateReports = () => {
      const entries = [...new Map([...snapshots.values()].flatMap((snapshot) =>
        snapshot.docs.map((record) => [
          record.id,
          { ...record.data(), id: record.id } as SoulHarvestEntry,
        ] as const)
      )).values()];
      setSoulLogs(entries.sort((first, second) => second.createdAt.localeCompare(first.createdAt)));
      setTotalSoulsHarvested(entries.filter((entry) => entry.status === 'VERIFIED').length);
    };
    const reportUnsubscribers = reportQueries.map((reportQuery, index) =>
      onSnapshot(reportQuery, (snapshot) => {
        snapshots.set(index, snapshot);
        updateReports();
      }, (error) => {
        console.error('Unable to subscribe to Firestore harvest reports:', error);
        setHarvestLoadError('Harvest reports could not be loaded. Check Firestore access and try again.');
      })
    );
    const squadsUnsubscribe = onSnapshot(collection(db, 'squads'), (snapshot) => {
      setSquads(snapshot.docs.map((squad) => ({
        ...squad.data(),
        id: squad.id,
      } as WorkerSquad)));
    }, (error) => {
      console.error('Unable to subscribe to Firestore harvest squads:', error);
      setHarvestLoadError('Harvest regions and squads could not be loaded from Firestore.');
    });

    return () => {
      reportUnsubscribers.forEach((unsubscribe) => unsubscribe());
      squadsUnsubscribe();
    };
  }, [activeClaimRole, activeCoordinatorTerritories, fieldWorkers, firebaseUser]);

  // Sermon Notes
  const [sermonNotes, setSermonNotes] = useState<SermonNote[]>(() => {
    const saved = localStorage.getItem('cj_sermon_notes_v2');
    return saved ? JSON.parse(saved) : INITIAL_SERMON_NOTES;
  });

  // Save changes to localStorage
  useEffect(() => {
    localStorage.setItem('cj_cart_v2', JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    localStorage.setItem('cj_transactions_v2', JSON.stringify(transactions));
  }, [transactions]);

  useEffect(() => {
    localStorage.setItem('cj_events_v2', JSON.stringify(events));
  }, [events]);

  useEffect(() => {
    localStorage.setItem('cj_sermon_notes_v2', JSON.stringify(sermonNotes));
  }, [sermonNotes]);

  // Helper currency formatter
  const formatMoney = (amountInUSD: number, targetCurrency: string = activeCurrency): string => {
    const rateInfo = CURRENCY_RATES[targetCurrency] || CURRENCY_RATES['USD'];
    const converted = amountInUSD * rateInfo.rateFromUSD;
    return `${rateInfo.symbol} ${converted.toLocaleString(undefined, {
      minimumFractionDigits: converted % 1 === 0 ? 0 : 2,
      maximumFractionDigits: 2,
    })}`;
  };

  // Auth helper
  const openAuthModal = () => setIsAuthModalOpen(true);

  const loginUser = (email: string): boolean => {
    if (!firebaseUser?.email || firebaseUser.email.toLowerCase() !== email.toLowerCase()) {
      return false;
    }

    const found = members.find((m) => m.personalInfo.email.toLowerCase() === email.toLowerCase());
    if (found) {
      setCurrentUser(found);
      if (found.memberId === 'mem_001') {
        setActiveRole('SUPER_ADMIN');
      } else if (found.membershipType === 'STAFF' && found.appointedBy) {
        setActiveRole('GLOBAL_COORDINATOR');
      } else if (found.membershipType === '300K_WORKER') {
        setActiveRole('FIELD_EVANGELIST');
      } else {
        setActiveRole('MEMBER');
      }
      setIsAuthModalOpen(false);
      return true;
    }
    return false;
  };

  const logoutUser = () => {
    setCurrentUser(GUEST_MEMBER);
    setActiveRole('MEMBER');
  };

  const applyForEvangelist = async (data: {
    zoneOrSubCity: string;
    testimony: string;
    yearsInFaith: number;
    assignedSquadPreference: string;
  }) => {
    const user = auth.currentUser;
    if (!user || !user.email) {
      throw new Error('Sign in before applying to the 300k evangelist program.');
    }
    if (
      !data.zoneOrSubCity.trim() ||
      !data.testimony.trim() ||
      data.testimony.trim().length > 2000 ||
      !Number.isInteger(data.yearsInFaith) ||
      data.yearsInFaith < 0 ||
      data.yearsInFaith > 100
    ) {
      throw new Error('Enter your location, testimony, and a valid number of years in faith.');
    }
    if (myEvangelistApplication?.workerApprovalStatus === 'PENDING_APPROVAL' ||
      myEvangelistApplication?.workerApprovalStatus === 'APPROVED') {
      throw new Error('You already have an active 300k evangelist application.');
    }
    const appliedAt = new Date().toISOString();
    const { avatarUrl, ...personalInfo } = currentUser.personalInfo;
    const application: Member = {
      ...currentUser,
      personalInfo: {
        ...personalInfo,
        ...(avatarUrl === undefined ? {} : { avatarUrl }),
      },
      memberId: user.uid,
      membershipType: '300K_WORKER',
      status: 'PENDING_APPROVAL',
      growthStage: 'Discipleship Worker',
      familyId: currentUser.familyId || `family_${user.uid}`,
      familyRole: 'HEAD',
      ministryGroups: ['300,000 Evangelist Army (Applicant)'],
      baptismStatus: currentUser.baptismStatus || { isBaptized: false },
      workerApprovalStatus: 'PENDING_APPROVAL',
      evangelistApplication: {
        testimony: data.testimony.trim(),
        churchBranch: 'Christ Jesus Life International Church (CJ Church)',
        zoneOrSubCity: data.zoneOrSubCity.trim(),
        yearsInFaith: data.yearsInFaith,
        assignedSquadPreference: data.assignedSquadPreference.trim(),
        appliedAt,
      },
    };
    await setDoc(doc(db, 'evangelist_applications', user.uid), application);
    setMyEvangelistApplication(application);
  };

  const approveEvangelist = async (memberId: string, assignedSquadId?: string) => {
    if (activeClaimRole !== 'SUPER_ADMIN') {
      throw new Error('Only a super admin can approve 300k applications.');
    }
    const application = evangelistApplications.find((candidate) => candidate.memberId === memberId);
    if (!application?.evangelistApplication) {
      throw new Error('The evangelist application could not be found.');
    }
    const approvedAt = new Date().toISOString();
    const approvedApplication: Member = {
      ...application,
      status: 'ACTIVE',
      workerApprovalStatus: 'APPROVED',
      ...(assignedSquadId ? { assignedSquadId } : {}),
      evangelistApplication: {
        ...application.evangelistApplication,
        approvedAt,
        approvedBy: auth.currentUser?.uid || 'SUPER_ADMIN',
      },
    };
    const batch = writeBatch(db);
    batch.set(doc(db, 'evangelist_applications', memberId), approvedApplication);
    batch.set(doc(db, 'members', memberId), approvedApplication);
    batch.set(doc(db, 'user_profiles', memberId), approvedApplication, { merge: true });
    await batch.commit();
    setEvangelistApplications((previous) =>
      previous.map((candidate) => candidate.memberId === memberId ? approvedApplication : candidate)
    );
    setMembers((previous) => [
      approvedApplication,
      ...previous.filter((candidate) => candidate.memberId !== memberId),
    ]);
    if (myEvangelistApplication?.memberId === memberId) {
      setMyEvangelistApplication(approvedApplication);
    }
    if (assignedSquadId) {
      const squadRef = doc(db, 'squads', assignedSquadId);
      const squadSnapshot = await getDoc(squadRef);
      if (squadSnapshot.exists()) {
        const activeWorkers = squadSnapshot.data().activeWorkers;
        if (typeof activeWorkers === 'number') {
          await updateDoc(squadRef, { activeWorkers: activeWorkers + 1 });
        }
      }
    }
  };

  const rejectEvangelist = async (memberId: string, reason: string) => {
    if (activeClaimRole !== 'SUPER_ADMIN') {
      throw new Error('Only a super admin can reject 300k applications.');
    }
    const application = evangelistApplications.find((candidate) => candidate.memberId === memberId);
    if (!application?.evangelistApplication) {
      throw new Error('The evangelist application could not be found.');
    }
    const rejectedApplication: Member = {
      ...application,
      status: 'NEEDS_FOLLOW_UP',
      workerApprovalStatus: 'REJECTED',
      evangelistApplication: {
        ...application.evangelistApplication,
        rejectionReason: reason.trim(),
      },
    };
    await setDoc(doc(db, 'evangelist_applications', memberId), rejectedApplication);
    setEvangelistApplications((previous) =>
      previous.map((candidate) => candidate.memberId === memberId ? rejectedApplication : candidate)
    );
    if (myEvangelistApplication?.memberId === memberId) {
      setMyEvangelistApplication(rejectedApplication);
    }
  };

  // Member CRUD
  const addMember = (newMemData: Omit<Member, 'memberId' | 'createdAt'>): Promise<void> => {
    const operator = auth.currentUser;
    if (!operator || !['SUPER_ADMIN', 'COORDINATOR', 'STAFF', 'FIELD_WORKER'].includes(activeClaimRole)) {
      throw new Error('You are not authorized to add directory members.');
    }
    const territory = activeClaimRole === 'COORDINATOR'
      ? activeCoordinatorTerritories.find((region) =>
        region.id === newMemData.createdTerritoryId
      ) || activeCoordinatorTerritories[0]
      : undefined;
    if (activeClaimRole === 'COORDINATOR' && !territory) {
      throw new Error('Your coordinator account does not have an assigned territory.');
    }

    const memberRef = doc(collection(db, 'members'));
    const newMember: Member = {
      ...newMemData,
      memberId: memberRef.id,
      createdAt: new Date().toISOString(),
      createdByUid: operator.uid,
      ...(activeClaimRole === 'COORDINATOR' && territory
        ? {
          createdTerritory: territory.name,
          createdTerritoryId: territory.id,
        }
        : {}),
    };
    return setDoc(memberRef, newMember).then(() => {
      setMembers((prev) => [newMember, ...prev]);
    });
  };

  const updateMemberStatus = async (memberId: string, status: Member['status']) => {
    const member = members.find((candidate) => candidate.memberId === memberId);
    if (!member) throw new Error('This member is no longer in the directory.');
    if (activeClaimRole === 'COORDINATOR' && (
      member.createdByUid !== auth.currentUser?.uid ||
      !activeCoordinatorTerritories.some((territory) =>
        territory.id === member.createdTerritoryId && territory.name === member.createdTerritory
      )
    )) {
      throw new Error('You can only update members you added in your assigned territory.');
    }
    if (member.createdByUid) {
      await updateDoc(doc(db, 'members', memberId), { status });
    }
    setMembers((prev) =>
      prev.map((m) => (m.memberId === memberId ? { ...m, status } : m))
    );
  };

  const updateMemberGrowthStage = async (memberId: string, growthStage: Member['growthStage']) => {
    const member = members.find((candidate) => candidate.memberId === memberId);
    if (!member) throw new Error('This member is no longer in the directory.');
    if (activeClaimRole === 'COORDINATOR' && (
      member.createdByUid !== auth.currentUser?.uid ||
      !activeCoordinatorTerritories.some((territory) =>
        territory.id === member.createdTerritoryId && territory.name === member.createdTerritory
      )
    )) {
      throw new Error('You can only update members you added in your assigned territory.');
    }
    if (member.createdByUid) {
      await updateDoc(doc(db, 'members', memberId), { growthStage });
    }
    setMembers((prev) =>
      prev.map((m) => (m.memberId === memberId ? { ...m, growthStage } : m))
    );
  };

  // Events RSVP
  const toggleRsvp = (eventId: string) => {
    setEvents((prev) =>
      prev.map((evt) => {
        if (evt.id === eventId) {
          const willRsvp = !evt.userRsvpd;
          return {
            ...evt,
            userRsvpd: willRsvp,
            rsvpCount: willRsvp ? evt.rsvpCount + 1 : Math.max(0, evt.rsvpCount - 1),
          };
        }
        return evt;
      })
    );
  };

  // Cart operations
  const addToCart = (product: Product, quantity = 1) => {
    setCart((prev) => {
      const existing = prev.find((item) => item.product.id === product.id);
      if (existing) {
        return prev.map((item) =>
          item.product.id === product.id
            ? { ...item, quantity: item.quantity + quantity }
            : item
        );
      }
      return [...prev, { product, quantity }];
    });
    setIsCartOpen(true);
  };

  const removeFromCart = (productId: string) => {
    setCart((prev) => prev.filter((item) => item.product.id !== productId));
  };

  const updateCartQuantity = (productId: string, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(productId);
      return;
    }
    setCart((prev) =>
      prev.map((item) =>
        item.product.id === productId ? { ...item, quantity } : item
      )
    );
  };

  const clearCart = () => setCart([]);

  const checkoutCart = async (
    gateway: PaymentGateway,
    shippingAddress?: string
  ): Promise<{ success: boolean; transaction: Transaction }> => {
    void gateway;
    void shippingAddress;
    throw new Error('Store checkout is unavailable until a payment provider is configured.');
  };

  // Giving & Donations
  const processDonation = async (params: {
    category: GivingCategory;
    amount: number;
    currency: string;
    gateway: PaymentGateway;
    isRecurring: boolean;
    recurringFrequency?: 'WEEKLY' | 'BIWEEKLY' | 'MONTHLY';
  }): Promise<Transaction> => {
    void params;
    throw new Error('Online giving is unavailable until a payment provider is configured.');
  };

  // Soul Harvest Duplicate Check Engine
  const checkDuplicateSoul = (params: {
    soulName: string;
    phone: string;
    city: string;
  }): DuplicateCheckResult => {
    const cleanPhone = params.phone.replace(/\D/g, '');
    const cleanName = params.soulName.trim().toLowerCase();

    for (const log of soulLogs) {
      const existingPhone = log.phone.replace(/\D/g, '');
      const existingName = log.soulName.trim().toLowerCase();

      // Check phone match (if phone has >= 7 digits)
      if (cleanPhone.length >= 7 && existingPhone.length >= 7 && cleanPhone === existingPhone) {
        return {
          isDuplicate: true,
          matchReason: `Phone number matches previous entry logged by ${log.workerName} in ${log.city}`,
          matchedRecord: log,
        };
      }

      // Check name match in same city
      if (cleanName === existingName && log.city.toLowerCase() === params.city.toLowerCase()) {
        return {
          isDuplicate: true,
          matchReason: `Exact name match found in ${params.city} recorded on ${new Date(log.createdAt).toLocaleDateString()}`,
          matchedRecord: log,
        };
      }
    }

    return { isDuplicate: false };
  };

  const persistSoulReport = async (
    entry: Omit<SoulHarvestEntry, 'id' | 'createdAt' | 'status'>,
    forceSave = false
  ): Promise<{ savedEntry: SoulHarvestEntry; duplicateAlert: DuplicateCheckResult }> => {
    const operator = auth.currentUser;
    if (!operator || !['SUPER_ADMIN', 'COORDINATOR', 'FIELD_WORKER'].includes(activeClaimRole)) {
      throw new Error('You are not authorized to register a soul-harvest report.');
    }
    if (
      !entry.soulName.trim() ||
      entry.soulName.length > 120 ||
      !entry.phone.trim() ||
      entry.phone.length > 40 ||
      !entry.city.trim() ||
      entry.city.length > 100 ||
      !entry.country.trim() ||
      entry.country.length > 100 ||
      entry.notes.length > 1000 ||
      (entry.email !== undefined && entry.email.length > 254)
    ) {
      throw new Error('Enter a name, phone, city, and country within the allowed length limits.');
    }
    if (!entry.regionId || !entry.regionName) {
      throw new Error('Select an assigned region before submitting the report.');
    }
    if (activeClaimRole === 'COORDINATOR' &&
      !activeCoordinatorTerritories.some((region) => region.id === entry.regionId)) {
      throw new Error('You can only submit reports for your assigned regions.');
    }
    let workerProfile = fieldWorkers.find((worker) => worker.uid === operator.uid);
    if (activeClaimRole === 'FIELD_WORKER' && !workerProfile) {
      const profileSnapshot = await getDoc(doc(db, 'field_workers', operator.uid));
      workerProfile = profileSnapshot.exists()
        ? profileSnapshot.data() as FieldWorkerAssignment
        : undefined;
    }
    if (activeClaimRole === 'FIELD_WORKER' &&
      !workerProfile?.regionIds.includes(entry.regionId)) {
      throw new Error('You can only submit reports for your assigned regions.');
    }
    const territory = await getDoc(doc(db, 'coordinator_territories', entry.regionId));
    if (!territory.exists() || territory.data()?.name !== entry.regionName) {
      throw new Error('The selected region no longer exists.');
    }

    const dupCheck = checkDuplicateSoul({
      soulName: entry.soulName,
      phone: entry.phone,
      city: entry.city,
    });

    const isDup = dupCheck.isDuplicate && !forceSave;
    const status = isDup
      ? 'FLAGGED_DUPLICATE'
      : activeClaimRole === 'FIELD_WORKER'
        ? 'PENDING_REVIEW'
        : 'VERIFIED';
    const workerName = activeClaimRole === 'FIELD_WORKER'
      ? workerProfile?.name || operator.displayName || operator.email || 'Missionary'
      : operator.displayName || operator.email || 'Harvest operator';
    const reportCoordinatorUid = workerProfile?.coordinatorUid ||
      (activeClaimRole === 'COORDINATOR' ? operator.uid : undefined);
    const reportFields = { ...entry };
    delete reportFields.email;
    delete reportFields.gpsCoordinates;
    delete reportFields.coordinatorUid;

    const newLog: SoulHarvestEntry = {
      ...reportFields,
      ...(entry.email ? { email: entry.email } : {}),
      ...(entry.gpsCoordinates ? { gpsCoordinates: entry.gpsCoordinates } : {}),
      workerId: operator.uid,
      workerName,
      ...(reportCoordinatorUid ? { coordinatorUid: reportCoordinatorUid } : {}),
      submittedByRole: activeClaimRole as 'SUPER_ADMIN' | 'COORDINATOR' | 'FIELD_WORKER',
      regionName: entry.regionName,
      id: doc(collection(db, 'soul_harvests')).id,
      status,
      createdAt: new Date().toISOString(),
    };

    await setDoc(doc(db, 'soul_harvests', newLog.id), newLog);
    setSoulLogs((previous) => [newLog, ...previous.filter((record) => record.id !== newLog.id)]);

    if (newLog.status === 'VERIFIED') {
      setTotalSoulsHarvested((prev) => prev + 1);
    }

    return { savedEntry: newLog, duplicateAlert: dupCheck };
  };

  const logNewSoul = async (
    entry: Omit<SoulHarvestEntry, 'id' | 'createdAt' | 'status'> & { forceSave?: boolean }
  ) => {
    const { forceSave, ...report } = entry;
    return persistSoulReport(report, forceSave);
  };

  const submitSoulReport = async (
    entry: Omit<SoulHarvestEntry, 'id' | 'createdAt' | 'status' | 'workerId' | 'workerName' | 'coordinatorUid' | 'regionId' | 'regionName' | 'submittedByRole'>
      & { regionId: string; regionName: string }
  ) => {
    if (entry.directoryChoice === 'MEMBERS_DIRECTORY') {
      if (!entry.email?.trim()) {
        throw new Error('Enter an email address before adding this soul to the members directory.');
      }
      const nameParts = entry.soulName.trim().split(/\s+/);
      const firstName = nameParts[0] || entry.soulName.trim();
      const lastName = nameParts.slice(1).join(' ') || firstName;
      await addMember({
        personalInfo: {
          firstName,
          lastName,
          email: entry.email || '',
          phone: entry.phone,
          gender: 'PREFER_NOT_TO_SAY',
          dob: '',
          ...(entry.photoUrl ? { avatarUrl: entry.photoUrl } : {}),
        },
        location: {
          address: '',
          city: entry.city,
          state: '',
          country: entry.country,
          zipCode: '',
        },
        membershipType: 'MEMBER',
        status: 'FIRST_TIME_VISITOR',
        growthStage: 'New Believer',
        familyId: `fam_${Date.now()}`,
        familyRole: 'HEAD',
        ministryGroups: [],
        baptismStatus: { isBaptized: false },
        givingYTD: 0,
        currency: 'USD',
        notes: entry.notes,
        ...(activeClaimRole === 'COORDINATOR' || activeClaimRole === 'FIELD_WORKER'
          ? {
            createdTerritoryId: entry.regionId,
            createdTerritory: entry.regionName,
          }
          : {}),
      });
    }
    const result = await persistSoulReport({
      ...entry,
      workerId: '',
      workerName: '',
      regionId: entry.regionId,
      regionName: entry.regionName,
      submittedByRole: activeClaimRole as 'SUPER_ADMIN' | 'COORDINATOR' | 'FIELD_WORKER',
    });
    return result.savedEntry;
  };

  const resolveDuplicate = async (id: string, newStatus: 'VERIFIED' | 'FLAGGED_DUPLICATE') => {
    if (activeClaimRole !== 'SUPER_ADMIN' && activeClaimRole !== 'COORDINATOR') {
      throw new Error('Only a super admin or coordinator can review harvest reports.');
    }
    const record = soulLogs.find((entry) => entry.id === id);
    if (!record) throw new Error('The harvest report could not be found.');
    if (activeClaimRole === 'COORDINATOR' &&
      !activeCoordinatorTerritories.some((region) => region.id === record.regionId)) {
      throw new Error('You can only review reports in your assigned regions.');
    }
    await updateDoc(doc(db, 'soul_harvests', id), { status: newStatus });
    setSoulLogs((prev) =>
      prev.map((log) => (log.id === id ? { ...log, status: newStatus } : log))
    );
    if (record.status !== 'VERIFIED' && newStatus === 'VERIFIED') {
      setTotalSoulsHarvested((previous) => previous + 1);
    } else if (record.status === 'VERIFIED' && newStatus !== 'VERIFIED') {
      setTotalSoulsHarvested((previous) => Math.max(0, previous - 1));
    }
  };

  // Sermon notes
  const addSermonNote = (note: Omit<SermonNote, 'id'>) => {
    const newNote: SermonNote = {
      ...note,
      id: `sn_${Date.now()}`,
    };
    setSermonNotes((prev) => [newNote, ...prev]);
  };

  return (
    <AppContext.Provider
      value={{
        viewMode,
        setViewMode,
        activeRole,
        setActiveRole,
        currentUser,
        setCurrentUser,
        activeCoordinatorTerritory,
        activeCoordinatorTerritoryId,
        activeCoordinatorTerritories,
        activeCurrency,
        setActiveCurrency,
        activeClaimRole,
        hasClaim,
        getMemberRoleAssignments,
        getCoordinatorTerritories,
        addCoordinatorTerritory,
        removeCoordinatorTerritory,
        assignCoordinatorTerritories,
        createCoordinatorAccount,
        createFieldWorker,
        fieldWorkers,
        setMemberRole,
        archiveMember,
        getArchivedMembers,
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
        firebaseUser,
        createMemberAccount,
        signInWithEmailPasswordAuth,
        signInWithGoogleAuth,
        signOutFirebaseAuth,
        isAuthModalOpen,
        setIsAuthModalOpen,
        openAuthModal,
        loginUser,
        logoutUser,
        applyForEvangelist,
        evangelistApplications,
        myEvangelistApplication,
        approveEvangelist,
        rejectEvangelist,
        members,
        addMember,
        updateMemberStatus,
        updateMemberGrowthStage,
        events,
        toggleRsvp,
        products,
        cart,
        addToCart,
        removeFromCart,
        updateCartQuantity,
        clearCart,
        isCartOpen,
        setIsCartOpen,
        checkoutCart,
        transactions,
        processDonation,
        activeTaxReceipt,
        setActiveTaxReceipt,
        totalSoulsHarvested,
        squads,
        soulLogs,
        harvestLoadError,
        checkDuplicateSoul,
        logNewSoul,
        submitSoulReport,
        resolveDuplicate,
        sermonNotes,
        addSermonNote,
        activeDigitalReader,
        setActiveDigitalReader,
        formatMoney,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
