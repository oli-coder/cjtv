export type UserRole = 'SUPER_ADMIN' | 'GLOBAL_COORDINATOR' | 'FIELD_EVANGELIST' | 'MEMBER';

export type AppViewMode = 'ADMIN_PORTAL' | 'MEMBER_APP';

export type MembershipType = 'MEMBER' | 'VISITOR' | 'STAFF' | '300K_WORKER';

export type AccountType = 'CHURCH_MEMBER' | 'HARVEST_PARTICIPANT';

export type MemberStatus = 'ACTIVE' | 'NEEDS_FOLLOW_UP' | 'FIRST_TIME_VISITOR' | 'EVANGELIST_CAPTAIN' | 'PENDING_APPROVAL';

export type GrowthStage = 'New Believer' | 'Foundation Class' | 'Water Baptized' | 'Discipleship Worker' | 'Ordained Leader';

export type WorkerApprovalStatus = 'APPROVED' | 'PENDING_APPROVAL' | 'REJECTED';

export interface EvangelistApplication {
  testimony: string;
  churchBranch: string;
  zoneOrSubCity: string;
  yearsInFaith: number;
  assignedSquadPreference: string;
  appliedAt: string;
  approvedAt?: string;
  approvedBy?: string;
  rejectionReason?: string;
}

export interface MemberPersonalInfo {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  gender: 'MALE' | 'FEMALE' | 'PREFER_NOT_TO_SAY';
  dob: string;
  avatarUrl?: string;
}

export interface MemberLocation {
  address: string;
  city: string;
  state: string;
  country: string;
  zipCode: string;
}

export interface BaptismStatus {
  isBaptized: boolean;
  date?: string;
  baptizedBy?: string;
}

export interface FamilyUnit {
  familyId: string;
  familyName: string;
  headOfHouseholdId: string;
  members: {
    memberId: string;
    relationship: 'HEAD' | 'SPOUSE' | 'CHILD' | 'DEPENDENT';
    name: string;
  }[];
}

export interface Member {
  memberId: string;
  personalInfo: MemberPersonalInfo;
  location: MemberLocation;
  membershipType: MembershipType;
  accountType?: AccountType;
  status: MemberStatus;
  growthStage: GrowthStage;
  familyId: string;
  familyRole?: 'HEAD' | 'SPOUSE' | 'CHILD';
  ministryGroups: string[];
  baptismStatus: BaptismStatus;
  givingYTD: number;
  currency: string;
  assignedSquadId?: string;
  notes?: string;
  createdAt: string;
  // 300,000 Evangelist & Coordinator Authorization
  workerApprovalStatus?: WorkerApprovalStatus;
  appointedBy?: string; // Appointed by Super Admin (required for Global Coordinator)
  appointedTerritory?: string;
  appointedTerritoryId?: string;
  appointedTerritories?: { id: string; name: string }[];
  createdByUid?: string;
  createdTerritory?: string;
  createdTerritoryId?: string;
  createdByCoordinatorUid?: string;
  evangelistApplication?: EvangelistApplication;
}

export type EventLocationType = 'PHYSICAL' | 'ONLINE' | 'HYBRID';

export interface ChurchEvent {
  id: string;
  title: string;
  description: string;
  category: 'SERVICE' | 'CONFERENCE' | 'BIBLE_STUDY' | 'OUTREACH' | 'PRAYER';
  startTime: string;
  endTime: string;
  locationType: EventLocationType;
  locationName: string;
  streamUrl?: string;
  speaker: string;
  rsvpCount: number;
  userRsvpd: boolean;
  capacity?: number;
  bannerImage?: string;
}

export type ProductType = 'PHYSICAL_BOOK' | 'DIGITAL_EBOOK' | 'AUDIO_SERMON' | 'APPAREL';

export interface Product {
  id: string;
  title: string;
  author: string;
  type: ProductType;
  price: number;
  currency: string;
  stockQuantity: number;
  downloadUrl?: string;
  coverImage: string;
  rating: number;
  description: string;
  pagesOrDuration?: string;
  isbnOrSku: string;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export type TransactionType = 'DONATION' | 'STORE_PURCHASE';

export type GivingCategory = 'TITHE' | 'OFFERING' | 'MISSION_1B' | 'BUILDING_FUND' | 'BENEVOLENCE';

export type PaymentGateway = 'STRIPE' | 'PAYPAL' | 'FLUTTERWAVE' | 'MPESA' | 'TELEBIRR' | 'CBE_BIRR';

export type PaymentStatus = 'SUCCESS' | 'PENDING' | 'FAILED';

export interface Transaction {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  type: TransactionType;
  category: GivingCategory | 'BOOK_BUY';
  amount: number;
  currency: string;
  paymentGateway: PaymentGateway;
  status: PaymentStatus;
  createdAt: string;
  isRecurring?: boolean;
  recurringFrequency?: 'WEEKLY' | 'BIWEEKLY' | 'MONTHLY';
  taxReceiptNumber: string;
  orderDetails?: {
    items: { title: string; quantity: number; price: number }[];
    shippingAddress?: string;
  };
}

export interface SoulHarvestEntry {
  id: string;
  soulName: string;
  phone: string;
  email?: string;
  ageGroup: 'TEEN' | 'YOUNG_ADULT' | 'ADULT' | 'SENIOR';
  decisionType: 'FIRST_TIME_SALVATION' | 'REDEDICATION' | 'HOLY_SPIRIT_BAPTISM' | 'PRAYER_HEALING';
  city: string;
  country: string;
  workerId: string;
  workerName: string;
  coordinatorUid?: string;
  regionId?: string;
  regionName?: string;
  submittedByRole?: 'SUPER_ADMIN' | 'COORDINATOR' | 'FIELD_WORKER';
  gpsCoordinates?: { lat: number; lng: number };
  notes: string;
  photoUrl?: string;
  directoryChoice?: 'MEMBERS_DIRECTORY' | 'OTHER_INSTITUTION';
  institutionName?: string;
  status: 'VERIFIED' | 'FLAGGED_DUPLICATE' | 'PENDING_REVIEW';
  createdAt: string;
}

export interface FieldWorkerAssignment {
  uid: string;
  memberId: string;
  email: string;
  phone?: string;
  name: string;
  coordinatorUid: string;
  regionIds: string[];
  regionNames: string[];
  createdAt: string;
}

export type LocationRequestStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface ChurchLocation {
  id: string;
  name: string;
  address: string;
  city: string;
  country: string;
  description: string;
  meetingSchedule?: string;
  contactPhone?: string;
  leaderUid?: string;
  leaderName?: string;
  leaderEmail?: string;
  createdBy: string;
  createdAt: string;
}

export interface LocationApplication {
  id: string;
  locationId: string;
  locationName: string;
  memberUid: string;
  memberName: string;
  memberEmail: string;
  leaderUid?: string;
  leaderEmail?: string;
  status: LocationRequestStatus;
  createdAt: string;
  reviewedAt?: string;
  reviewedBy?: string;
}

export interface BibleStudyMembershipRequest {
  id: string;
  locationId: string;
  locationName: string;
  locationApplicationId: string;
  memberUid: string;
  memberName: string;
  memberEmail: string;
  leaderUid?: string;
  leaderEmail?: string;
  status: LocationRequestStatus;
  createdAt: string;
  reviewedAt?: string;
  reviewedBy?: string;
}

export interface BibleStudyMembership {
  id: string;
  locationId: string;
  memberUid: string;
  leaderUid: string;
  requestId: string;
  approvedAt: string;
  changeRequestId?: string;
}

export type BibleStudyChangeRequestStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface BibleStudyChangeRequest {
  id: string;
  memberUid: string;
  memberName: string;
  memberEmail: string;
  fromLocationId: string;
  fromLocationName: string;
  fromLeaderUid: string;
  toLocationId: string;
  toLocationName: string;
  toLeaderUid: string;
  toLeaderEmail: string;
  reason: string;
  status: BibleStudyChangeRequestStatus;
  createdAt: string;
  reviewedAt?: string;
  reviewedBy?: string;
}

export interface AdminNotification {
  id: string;
  type: 'BIBLE_STUDY_GROUP_CHANGE';
  title: string;
  message: string;
  memberUid: string;
  changeRequestId: string;
  toLeaderUid: string;
  status: 'UNREAD' | 'READ';
  createdAt: string;
}

export interface LearningCourseLesson {
  id: string;
  title: string;
  content: string;
  resourceUrl?: string;
}

export interface LearningCourse {
  id: string;
  locationId: string;
  title: string;
  description: string;
  lessons: LearningCourseLesson[];
  createdBy: string;
  createdAt: string;
}

export interface CourseEnrollment {
  id: string;
  courseId: string;
  locationId: string;
  memberUid: string;
  completedLessonIds: string[];
  enrolledAt: string;
  updatedAt: string;
}

export interface CoordinatorMessageThread {
  id: string;
  workerUid: string;
  workerName: string;
  coordinatorUid: string;
  coordinatorName: string;
  regionId: string;
  regionName: string;
  lastMessage: string;
  lastMessageId: string;
  lastMessageAt: string | { toDate: () => Date };
  createdAt: string | { toDate: () => Date };
}

export interface CoordinatorMessage {
  id: string;
  senderUid: string;
  senderRole: 'FIELD_WORKER' | 'COORDINATOR';
  body: string;
  createdAt: string | { toDate: () => Date };
}

export interface WorkerSquad {
  id: string;
  name: string;
  region: string;
  country: string;
  leaderName: string;
  activeWorkers: number;
  soulsWon: number;
  targetSouls: number;
  status: 'ACTIVE_DEPLOYMENT' | 'MOBILIZING' | 'REST_ROTATION';
  coordinates: { lat: number; lng: number };
}

export interface SermonNote {
  id: string;
  title: string;
  serviceDate: string;
  speaker: string;
  content: string;
  scriptures: string[];
}
