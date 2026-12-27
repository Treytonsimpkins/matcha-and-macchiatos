export type NavTab = 'discover' | 'study' | 'matcher' | 'passport' | 'announcements';

export type PostCategory = 'Study Spots' | 'Coffee Corner' | 'Meal Hacks' | 'Weekly Prompt';

export type PostCampus = 'Main Campus' | 'Downtown Campus' | 'Off-Campus';

export type ProfileCampus = 'Main Campus' | 'Downtown Campus' | 'Both Campuses';

export type CharacterKey =
  | 'capy'
  | 'baby-capy'
  | 'latte-duck'
  | 'fox'
  | 'espresso-frog'
  | 'owl'
  | 'chai-panda'
  | 'bunny'
  | 'boba-bear'
  | 'pumpkin-hedgehog'
  | 'yuzu-shiba'
  | 'cat'
  | 'miku'
  | 'matcha-otter'
  | 'pancake-hamster'
  | 'acorn-squirrel'
  | 'espresso-penguin'
  | 'study-axolotl'
  | 'yeti-mug';

export type AvatarKey =
  | CharacterKey
  | 'matcha'
  | 'espresso'
  | 'leaf'
  | 'book'
  | 'croissant'
  | 'spark';

export type StickerPosition = 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left';

export interface CharacterUnlockStats {
  stampCount: number;
  triedCount: number;
  mysteryCount: number;
}

export interface CharacterMeta {
  key: CharacterKey;
  name: string;
  tagline: string;
  image: string;
  stampsRequired: number;
  triedRequired?: number;
  mysteryRequired?: number;
  unlockLabel: string;
  accentBg: string;
  accentBorder: string;
  accentText: string;
  stampTint: string;
}

export type DrinkMood = 'all' | 'beginner' | 'sweet' | 'strong' | 'pumpkin' | 'iced';

export type SpotStatusKind = 'quiet' | 'moderate' | 'packed' | 'outlets';

export interface WeeklyStreakState {
  currentWeeks: number;
  bestWeeks: number;
  lastActiveWeekKey: string | null;
  activeThisWeek: boolean;
  freeSkipAvailable: boolean;
  freeSkipUsedWeekKey: string | null;
  savedBySkipThisWeek: boolean;
}

export interface StudentUser {
  id: string;
  username: string;
  email?: string;
  campus: ProfileCampus;
  major: string;
  battleTeam: string;
  bio: string;
  avatar: AvatarKey;
  createdAt: string;
}

export interface PostComment {
  id: string;
  authorId: string;
  author: string;
  authorAvatar: AvatarKey;
  text: string;
  createdAt: string;
}

export interface SpotCheckIn {
  id: string;
  spotKey: string;
  location: string;
  campus: PostCampus;
  status: SpotStatusKind;
  userId: string;
  username: string;
  createdAt: string;
}

export interface SpotStatusSummary {
  spotKey: string;
  location: string;
  campus: PostCampus;
  latestCrowd: 'quiet' | 'moderate' | 'packed' | null;
  outletsOpen: boolean;
  lastUpdated: string;
  lastReporter: string;
  todayCount: number;
}

export interface CommunityPost {
  id: string;
  authorId: string;
  author: string;
  authorAvatar: AvatarKey;
  authorCampus: string;
  category: PostCategory;
  campus: PostCampus;
  location: string;
  mapUrl: string;
  image: string;
  characterSticker?: CharacterKey | null;
  stickerPosition?: StickerPosition;
  content: string;
  likes: number;
  likedByMe: boolean;
  comments: PostComment[];
  createdAt: string;
  updatedAt?: string;
  isWeeklyPrompt?: boolean;
  weekKey?: string;
  spotStatus?: SpotStatusSummary | null;
}

export interface SavedDrinkEntry {
  drinkId: string;
  savedAt: string;
  tried: boolean;
  rating: number | null;
  note: string;
  triedAt: string | null;
}

export interface DailyDeckState {
  dateKey: string;
  drinkIds: string[];
  mysteryId: string | null;
  mysteryRevealed: boolean;
  swipedIds: string[];
  likedIds: string[];
  discoveredMysteryIds?: string[];
  tomorrowTeaserHint?: string;
}

export interface PassportStampEntry {
  spotKey: string;
  visitCount: number;
  firstVisitedAt: string;
  lastVisitedAt: string;
  source: 'checkin' | 'drink' | 'manual';
  proofImage?: string;
  proofNote?: string;
}

export interface SavedSpotOrder {
  spotKey: string;
  orderText: string;
  updatedAt: string;
}

export interface PassportSpotMeta {
  spotKey: string;
  name: string;
  venue: string;
  campus: PostCampus;
  kind: 'cafe' | 'study' | 'dining';
  stampMotif: 'matcha' | 'espresso' | 'library' | 'leaf' | 'croissant' | 'compass';
  stampColor: string;
  hint: string;
}

export interface UserNotification {
  id: string;
  type: 'reply' | 'stamp' | 'prompt' | 'announcement';
  postId: string | null;
  actorName: string;
  message: string;
  read: boolean;
  createdAt: string;
}

export interface AdminMemberSummary {
  id: string;
  username: string;
  email: string;
  campus: ProfileCampus;
  battleTeam: string;
  avatar: AvatarKey;
  postCount: number;
  stampCount: number;
  createdAt: string;
}

export interface PublicStudentProfile {
  username: string;
  campus: ProfileCampus;
  major: string;
  battleTeam: string;
  bio: string;
  avatar: AvatarKey;
  postCount: number;
  stamps: PassportStampEntry[];
  unlockStats: CharacterUnlockStats;
  weeklyStreak: WeeklyStreakState;
  createdAt: string;
}

export interface AdminStampProofRecord {
  userId: string;
  username: string;
  userAvatar: AvatarKey;
  spotKey: string;
  visitCount: number;
  proofImage: string;
  proofNote: string;
  lastVisitedAt: string;
}

export interface PostReportRecord {
  id: string;
  postId: string;
  postLocation: string;
  postAuthor: string;
  reporterUsername: string;
  reason: string;
  createdAt: string;
}

export type AnnouncementCategory = 'winner' | 'event' | 'update';

export interface PublicAnnouncement {
  id: string;
  title: string;
  message: string;
  category: AnnouncementCategory;
  eventDate?: string;
  eventLocation?: string;
  image?: string;
  pinned?: boolean;
  createdAt: string;
}

export interface AdminAnnouncementRecord {
  id: string;
  title: string;
  message: string;
  targetType: 'all' | 'user';
  targetUsername: string | null;
  recipientCount: number;
  category?: AnnouncementCategory;
  eventDate?: string;
  eventLocation?: string;
  image?: string;
  pinned?: boolean;
  isPublic?: boolean;
  createdAt: string;
}

export interface CampusDrink {
  id: string;
  name: string;
  venue: string;
  spotKey: string;
  campus: PostCampus;
  moods: Exclude<DrinkMood, 'all'>[];
  image: string;
  ingredients: string[];
  orderScript: string;
  description: string;
  isMystery?: boolean;
  rarity?: 'Secret Menu' | 'Hidden Gem';
}

export interface DailyPollState {
  dateKey: string;
  question: string;
  optionA: string;
  optionB: string;
  votesA: number;
  votesB: number;
  totalVotes: number;
  userVote: 'a' | 'b' | null;
}

export interface BattleStanding {
  team: string;
  category: 'Major';
  spotsVisited: number;
  members: number;
  color: string;
}

export interface CampusBattlesState {
  monthKey: string;
  monthLabel: string;
  standings: BattleStanding[];
  userTeam: string | null;
}

export interface AdminStatus {
  mode: 'env' | 'claimed' | 'unclaimed';
  isAdmin: boolean;
}

export interface AuthConfig {
  googleEnabled: boolean;
  googleClientId: string | null;
  emailResetEnabled: boolean;
}

export interface DailySpinResult {
  prizeIndex: number;
  label: string;
  beansAwarded: number;
  dare: string | null;
  beans: number;
  lastSpinDateKey: string;
  lastSpinRewardLabel: string;
  weeklyStreak?: WeeklyStreakState;
}

export interface CafeProgressState {
  beans: number;
  lastSpinDateKey: string | null;
  lastSpinRewardLabel: string | null;
  lastQuestBonusDateKey: string | null;
}
