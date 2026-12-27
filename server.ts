import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import type { Request, Response } from 'express';

type PostCategory = 'Study Spots' | 'Coffee Corner' | 'Meal Hacks' | 'Weekly Prompt';
type PostCampus = 'Main Campus' | 'Downtown Campus' | 'Off-Campus';
type ProfileCampus = 'Main Campus' | 'Downtown Campus' | 'Both Campuses';
type CharacterKey =
  | 'capy'
  | 'baby-capy'
  | 'latte-duck'
  | 'espresso-frog'
  | 'fox'
  | 'owl'
  | 'boba-bear'
  | 'chai-panda'
  | 'bunny'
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
type AvatarKey =
  | CharacterKey
  | 'matcha'
  | 'espresso'
  | 'leaf'
  | 'book'
  | 'croissant'
  | 'spark';
type StickerPosition = 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left';
type SpotStatusKind = 'quiet' | 'moderate' | 'packed' | 'outlets';

interface StoredWeeklyStreak {
  currentWeeks: number;
  bestWeeks: number;
  lastActiveWeekKey: string | null;
  freeSkipAvailable: boolean;
  freeSkipUsedWeekKey: string | null;
}

interface StoredSavedDrink {
  drinkId: string;
  savedAt: string;
  tried: boolean;
  rating: number | null;
  note: string;
  triedAt: string | null;
}

interface StoredDailyDeck {
  dateKey: string;
  drinkIds: string[];
  mysteryId: string | null;
  mysteryRevealed: boolean;
  swipedIds: string[];
  likedIds: string[];
}

interface StoredStamp {
  spotKey: string;
  visitCount: number;
  firstVisitedAt: string;
  lastVisitedAt: string;
  source: 'checkin' | 'drink' | 'manual';
  proofImage?: string;
  proofNote?: string;
}

interface StoredNotification {
  id: string;
  type: 'reply' | 'stamp' | 'prompt' | 'announcement';
  postId: string | null;
  actorName: string;
  message: string;
  read: boolean;
  createdAt: string;
}

type AnnouncementCategory = 'winner' | 'event' | 'update';

interface StoredAnnouncement {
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

interface StoredPostReport {
  id: string;
  postId: string;
  postLocation: string;
  postAuthor: string;
  reporterId: string;
  reporterUsername: string;
  reason: string;
  createdAt: string;
}

interface StoredCheckIn {
  id: string;
  spotKey: string;
  location: string;
  campus: PostCampus;
  status: SpotStatusKind;
  userId: string;
  username: string;
  createdAt: string;
}

interface StoredSpotOrder {
  spotKey: string;
  orderText: string;
  updatedAt: string;
}

interface StoredUser {
  id: string;
  username: string;
  usernameLower: string;
  email: string;
  passwordSalt: string;
  passwordHash: string;
  authProvider?: 'local' | 'google';
  googleSub?: string;
  campus: ProfileCampus;
  major: string;
  battleTeam: string;
  bio: string;
  avatar: AvatarKey;
  matchedDrinkIds: string[]; // legacy migration field
  savedDrinks: StoredSavedDrink[];
  dailyDeck: StoredDailyDeck | null;
  discoveredMysteryIds: string[];
  weeklyStreak: StoredWeeklyStreak;
  passportStamps: StoredStamp[];
  spotOrders: StoredSpotOrder[];
  beans: number;
  lastSpinDateKey: string | null;
  lastSpinRewardLabel: string | null;
  lastQuestBonusDateKey: string | null;
  notifications: StoredNotification[];
  createdAt: string;
}

interface StoredComment {
  id: string;
  authorId: string;
  author: string;
  authorAvatar: AvatarKey;
  text: string;
  createdAt: string;
}

interface StoredPost {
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
  likedBy: string[];
  comments: StoredComment[];
  createdAt: string;
  updatedAt?: string;
  isWeeklyPrompt?: boolean;
  weekKey?: string;
}

interface AdminCredential {
  salt: string;
  hash: string;
  claimedAt: string;
}

interface StoredPasswordResetToken {
  id: string;
  userId: string;
  tokenHash: string;
  expiresAt: string;
  createdAt: string;
}

interface StoreData {
  users: StoredUser[];
  posts: StoredPost[];
  checkIns: StoredCheckIn[];
  dailyPollVotes: Record<string, Record<string, 'a' | 'b'>>;
  announcements: StoredAnnouncement[];
  reports: StoredPostReport[];
  passwordResetTokens: StoredPasswordResetToken[];
  adminCredential: AdminCredential | null;
}

interface SessionRecord {
  token: string;
  userId: string | null;
  isAdmin: boolean;
  expiresAt: number;
}

const VALID_CATEGORIES = new Set<PostCategory>([
  'Study Spots',
  'Coffee Corner',
  'Meal Hacks',
  'Weekly Prompt',
]);
const VALID_POST_CAMPUSES = new Set<PostCampus>(['Main Campus', 'Downtown Campus', 'Off-Campus']);
const VALID_PROFILE_CAMPUSES = new Set<ProfileCampus>([
  'Main Campus',
  'Downtown Campus',
  'Both Campuses',
]);
const CHARACTER_UNLOCK_RULES: Record<
  CharacterKey,
  { stamps: number; tried?: number; mystery?: number; label: string }
> = {
  capy: { stamps: 0, label: 'starter' },
  'baby-capy': { stamps: 1, label: '1 Coffee Passport stamp' },
  'latte-duck': { stamps: 0, mystery: 1, label: '1 revealed Mystery Card' },
  'espresso-frog': { stamps: 0, tried: 1, label: '1 tried & rated drink' },
  fox: { stamps: 2, label: '2 Coffee Passport stamps' },
  owl: { stamps: 3, label: '3 Coffee Passport stamps' },
  'boba-bear': { stamps: 0, tried: 2, label: '2 tried & rated drinks' },
  'chai-panda': { stamps: 4, label: '4 Coffee Passport stamps' },
  bunny: { stamps: 5, label: '5 Coffee Passport stamps' },
  'pumpkin-hedgehog': { stamps: 6, label: '6 Coffee Passport stamps' },
  'yuzu-shiba': { stamps: 6, label: '6 Coffee Passport stamps' },
  cat: { stamps: 6, label: '6 Coffee Passport stamps' },
  miku: { stamps: 0, label: 'starter' },
  'matcha-otter': { stamps: 1, label: '1 Coffee Passport stamp' },
  'pancake-hamster': { stamps: 0, tried: 1, label: '1 tried & rated drink' },
  'acorn-squirrel': { stamps: 2, label: '2 Coffee Passport stamps' },
  'espresso-penguin': { stamps: 3, label: '3 Coffee Passport stamps' },
  'study-axolotl': { stamps: 4, label: '4 Coffee Passport stamps' },
  'yeti-mug': { stamps: 5, label: '5 Coffee Passport stamps' },
};
const VALID_STICKER_POSITIONS = new Set<StickerPosition>([
  'bottom-right',
  'bottom-left',
  'top-right',
  'top-left',
]);
const VALID_AVATARS = new Set<AvatarKey>([
  'capy',
  'baby-capy',
  'latte-duck',
  'espresso-frog',
  'fox',
  'owl',
  'boba-bear',
  'chai-panda',
  'bunny',
  'pumpkin-hedgehog',
  'yuzu-shiba',
  'cat',
  'miku',
  'matcha-otter',
  'pancake-hamster',
  'acorn-squirrel',
  'espresso-penguin',
  'study-axolotl',
  'yeti-mug',
  'matcha',
  'espresso',
  'leaf',
  'book',
  'croissant',
  'spark',
]);
const VALID_STATUSES = new Set<SpotStatusKind>(['quiet', 'moderate', 'packed', 'outlets']);
const REGULAR_DRINK_IDS = [
  'd1',
  'd2',
  'd3',
  'd4',
  'd5',
  'd6',
  'd7',
  'd8',
  'd9',
  'd10',
  'd11',
  'd12',
  'd13',
];
const MYSTERY_DRINK_IDS = ['m1', 'm2', 'm3', 'm4'];
const ALL_DRINK_IDS = [...REGULAR_DRINK_IDS, ...MYSTERY_DRINK_IDS];
const VALID_DRINK_IDS = new Set(ALL_DRINK_IDS);
const VALID_MYSTERY_IDS = new Set(MYSTERY_DRINK_IDS);
const DRINK_TO_SPOT: Record<string, string> = {
  d1: 'java-hut-jpl',
  d2: 'starbucks-su',
  d3: 'starbucks-su',
  d4: 'starbucks-su',
  d5: 'einstein-bse',
  d6: 'einstein-bse',
  d7: 'einstein-bse',
  d8: 'java-hut-jpl',
  d9: 'java-hut-jpl',
  d10: 'starbucks-su',
  d11: 'buena-vista-cafe',
  d12: 'north-paseo',
  d13: 'buena-vista-cafe',
  m1: 'java-hut-jpl',
  m2: 'starbucks-su',
  m3: 'einstein-bse',
  m4: 'buena-vista-cafe',
};
const BATTLE_TEAMS: { name: string; category: 'Major'; color: string }[] = [
  { name: 'Computer Science', category: 'Major', color: '#3F5E3A' },
  { name: 'Engineering', category: 'Major', color: '#9C542B' },
  { name: 'Architecture', category: 'Major', color: '#2C4B52' },
  { name: 'Business', category: 'Major', color: '#6E5C1B' },
  { name: 'Biology & Pre-Med', category: 'Major', color: '#3D6A42' },
  { name: 'Design & Arts', category: 'Major', color: '#A05B67' },
  { name: 'Humanities', category: 'Major', color: '#5B4B7D' },
];
const VALID_BATTLE_TEAMS = new Set(BATTLE_TEAMS.map((t) => t.name));
const DAILY_POLLS: { question: string; optionA: string; optionB: string }[] = [
  { question: 'Iced or hot today?', optionA: 'Iced (always)', optionB: 'Warm & cozy' },
  { question: 'Study soundtrack?', optionA: 'Dead silence', optionB: 'Lo-fi cafe buzz' },
  { question: 'Go-to campus fuel?', optionA: 'Ceremonial matcha', optionB: 'Bold espresso' },
  { question: 'Milk of choice?', optionA: 'Oat milk', optionB: 'Whole / classic' },
  { question: 'Prime study hour?', optionA: 'Morning light', optionB: 'Late night owls' },
  { question: 'Sweetness level?', optionA: 'Barely sweet', optionB: 'Full syrup bliss' },
  { question: 'Best study seat?', optionA: 'Window corner', optionB: 'Big outlet table' },
];
const TOMORROW_TEASER_HINTS: string[] = [
  'Hint: An iced white chocolate mocha favorite inside the Student Union.',
  'Hint: Slow-steeped cold brew topped with velvet cream in the BSE building.',
  'Hint: A cinnamon-dusted shaken espresso waiting on the 1st floor of JPL.',
  'Hint: A smooth hazelnut latte at Java City inside Frio Street Building.',
  'Hint: A beginner-friendly blended cold brew shake for warm afternoons.',
];
const VALID_PASSPORT_SPOTS = new Set([
  'java-hut-jpl',
  'starbucks-su',
  'einstein-bse',
  'buena-vista-cafe',
  'north-paseo',
  'local-roastery',
]);
const WEEKLY_PROMPTS: { question: string; detail: string }[] = [
  {
    question: 'Best finals week drink on campus?',
    detail:
      'What actually keeps you awake and cozy during late study nights—iced matcha, shaken espresso, or a dining hall hack?',
  },
  {
    question: 'Quietest corner after 7 PM?',
    detail:
      'Share the floor, row, or courtyard table that still has open outlets when the library gets busy.',
  },
  {
    question: 'Most underrated meal trade combo?',
    detail:
      'Drop your go-to sandwich, side, and drink pairing that feels like a win on a busy class day.',
  },
  {
    question: 'Iced or hot when it drops below 55°F?',
    detail:
      'Are you loyal to iced oatmilk year-round or switching straight to spiced chai and cortados?',
  },
];

const BANNED_WORDS = ['hate', 'idiot', 'stupid', 'trash', 'shut up', 'ugly', 'dumb'];
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days

const sessions = new Map<string, SessionRecord>();

function getTodayDateKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getWeekKey(): { weekKey: string; promptIndex: number } {
  const now = new Date();
  const startOfYear = new Date(now.getFullYear(), 0, 1);
  const diffDays = Math.floor((now.getTime() - startOfYear.getTime()) / 86_400_000);
  const weekNum = Math.ceil((diffDays + startOfYear.getDay() + 1) / 7);
  return {
    weekKey: `${now.getFullYear()}-W${String(weekNum).padStart(2, '0')}`,
    promptIndex: (weekNum - 1) % WEEKLY_PROMPTS.length,
  };
}

function getWeekNumberFromKey(key: string): number {
  const match = /^(\d{4})-W(\d{2})$/.exec(key);
  if (!match) return 0;
  return Number(match[1]) * 53 + Number(match[2]);
}

function getMonthKey(date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

function getMonthLabel(date = new Date()): string {
  return date.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
}

function getDailyPollMeta(dateKey: string) {
  let seed = 0;
  for (let i = 0; i < dateKey.length; i++) {
    seed = (seed * 19 + dateKey.charCodeAt(i)) >>> 0;
  }
  return DAILY_POLLS[seed % DAILY_POLLS.length];
}

function getTomorrowTeaserHint(dateKey: string): string {
  let seed = 0;
  for (let i = 0; i < dateKey.length; i++) {
    seed = (seed * 23 + dateKey.charCodeAt(i)) >>> 0;
  }
  return TOMORROW_TEASER_HINTS[seed % TOMORROW_TEASER_HINTS.length];
}

function getDailyMysteryId(dateKey: string): string {
  let seed = 0;
  for (let i = 0; i < dateKey.length; i++) {
    seed = (seed * 17 + dateKey.charCodeAt(i)) >>> 0;
  }
  return MYSTERY_DRINK_IDS[seed % MYSTERY_DRINK_IDS.length];
}

function getDailyDrinkIds(dateKey: string, count = 4): string[] {
  let seed = 0;
  for (let i = 0; i < dateKey.length; i++) {
    seed = (seed * 31 + dateKey.charCodeAt(i)) >>> 0;
  }
  const pool = [...REGULAR_DRINK_IDS];
  for (let i = pool.length - 1; i > 0; i--) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const j = seed % (i + 1);
    const tmp = pool[i];
    pool[i] = pool[j];
    pool[j] = tmp;
  }
  return pool.slice(0, Math.min(count, pool.length));
}

function defaultWeeklyStreak(): StoredWeeklyStreak {
  return {
    currentWeeks: 0,
    bestWeeks: 0,
    lastActiveWeekKey: null,
    freeSkipAvailable: true,
    freeSkipUsedWeekKey: null,
  };
}

function checkCharacterUnlock(
  user: StoredUser,
  key: CharacterKey
): { ok: boolean; reason: string } {
  const rule = CHARACTER_UNLOCK_RULES[key];
  const triedCount = user.savedDrinks.filter((d) => d.tried).length;
  const mysteryCount = user.discoveredMysteryIds.length;
  if (rule.mystery && mysteryCount < rule.mystery) {
    return { ok: false, reason: `Reveal ${rule.label} to unlock this character.` };
  }
  if (rule.tried && triedCount < rule.tried) {
    return { ok: false, reason: `Log ${rule.label} to unlock this character.` };
  }
  if (rule.stamps > 0 && user.passportStamps.length < rule.stamps) {
    return { ok: false, reason: `Collect ${rule.label} to unlock this character.` };
  }
  return { ok: true, reason: '' };
}

function computeWeeklyStreakView(raw?: StoredWeeklyStreak | null) {
  const s = raw ?? defaultWeeklyStreak();
  const currentKey = getWeekKey().weekKey;
  if (!s.lastActiveWeekKey) {
    return {
      currentWeeks: 0,
      bestWeeks: s.bestWeeks,
      lastActiveWeekKey: null,
      activeThisWeek: false,
      freeSkipAvailable: s.freeSkipAvailable,
      freeSkipUsedWeekKey: s.freeSkipUsedWeekKey,
      savedBySkipThisWeek: false,
    };
  }
  const gap = getWeekNumberFromKey(currentKey) - getWeekNumberFromKey(s.lastActiveWeekKey);
  const stillAlive = gap <= 1 || (gap === 2 && s.freeSkipAvailable);
  return {
    currentWeeks: stillAlive ? s.currentWeeks : 0,
    bestWeeks: s.bestWeeks,
    lastActiveWeekKey: s.lastActiveWeekKey,
    activeThisWeek: s.lastActiveWeekKey === currentKey,
    freeSkipAvailable: s.freeSkipAvailable,
    freeSkipUsedWeekKey: s.freeSkipUsedWeekKey,
    savedBySkipThisWeek: s.freeSkipUsedWeekKey === currentKey,
  };
}

function recordWeeklyActivity(user: StoredUser) {
  const currentKey = getWeekKey().weekKey;
  const s = user.weeklyStreak || defaultWeeklyStreak();
  user.weeklyStreak = s;
  if (s.lastActiveWeekKey === currentKey) {
    return;
  }
  if (!s.lastActiveWeekKey) {
    s.currentWeeks = 1;
    s.bestWeeks = Math.max(s.bestWeeks, 1);
    s.lastActiveWeekKey = currentKey;
    s.freeSkipAvailable = true;
    return;
  }
  const gap = getWeekNumberFromKey(currentKey) - getWeekNumberFromKey(s.lastActiveWeekKey);
  if (gap === 1) {
    s.currentWeeks += 1;
  } else if (gap === 2 && s.freeSkipAvailable) {
    // 1 free skip protects the user's weekly streak automatically
    s.currentWeeks += 1;
    s.freeSkipAvailable = false;
    s.freeSkipUsedWeekKey = currentKey;
  } else if (gap > 1) {
    s.currentWeeks = 1;
    s.freeSkipAvailable = true;
    s.freeSkipUsedWeekKey = null;
  }
  s.bestWeeks = Math.max(s.bestWeeks, s.currentWeeks);
  s.lastActiveWeekKey = currentKey;
}

function inferBattleTeamFromMajor(major: string): string {
  const lower = major.toLowerCase();
  if (lower.includes('computer') || lower === 'cs' || lower.includes('software')) return 'Computer Science';
  if (lower.includes('engineer')) return 'Engineering';
  if (lower.includes('arch')) return 'Architecture';
  if (lower.includes('bus') || lower.includes('fin') || lower.includes('market')) return 'Business';
  if (lower.includes('bio') || lower.includes('med') || lower.includes('chem') || lower.includes('nurs')) return 'Biology & Pre-Med';
  if (lower.includes('art') || lower.includes('design')) return 'Design & Arts';
  if (lower.includes('hist') || lower.includes('eng') || lower.includes('psych') || lower.includes('lit')) return 'Humanities';
  return 'Computer Science';
}

function buildCampusBattles(viewerUser: StoredUser | null) {
  const monthKey = getMonthKey();
  const counts = new Map<string, { spots: number; members: number }>();
  for (const t of BATTLE_TEAMS) {
    counts.set(t.name, { spots: 0, members: 0 });
  }
  for (const u of store.users) {
    const team = VALID_BATTLE_TEAMS.has(u.battleTeam) ? u.battleTeam : inferBattleTeamFromMajor(u.major);
    const bucket = counts.get(team);
    if (!bucket) continue;
    bucket.members += 1;
    const monthStamps = u.passportStamps.filter((s) => s.lastVisitedAt.startsWith(monthKey));
    const visits = monthStamps.reduce((sum, s) => sum + s.visitCount, 0);
    bucket.spots += visits;
  }
  const standings = BATTLE_TEAMS.map((t) => {
    const bucket = counts.get(t.name) || { spots: 0, members: 0 };
    return {
      team: t.name,
      category: t.category,
      spotsVisited: bucket.spots,
      members: bucket.members,
      color: t.color,
    };
  }).sort((a, b) => b.spotsVisited - a.spotsVisited || b.members - a.members || a.team.localeCompare(b.team));

  return {
    monthKey,
    monthLabel: getMonthLabel(),
    standings,
    userTeam: viewerUser ? viewerUser.battleTeam : null,
  };
}

function buildDailyPollState(voterKey: string | null) {
  const dateKey = getTodayDateKey();
  const meta = getDailyPollMeta(dateKey);
  const votesMap = store.dailyPollVotes[dateKey] || {};
  let votesA = 0;
  let votesB = 0;
  for (const choice of Object.values(votesMap)) {
    if (choice === 'a') votesA += 1;
    else if (choice === 'b') votesB += 1;
  }
  return {
    dateKey,
    question: meta.question,
    optionA: meta.optionA,
    optionB: meta.optionB,
    votesA,
    votesB,
    totalVotes: votesA + votesB,
    userVote: voterKey && votesMap[voterKey] ? votesMap[voterKey] : null,
  };
}

function normalizeSpotKey(location: string): string {
  const lower = location.toLowerCase();
  if (lower.includes('union perk') || lower.includes('java hut')) return 'java-hut-jpl';
  if (lower.includes('starbucks')) return 'starbucks-su';
  if (lower.includes('jpl') || lower.includes('john peace')) return 'jpl-3rd-floor';
  if (lower.includes('guadalupe') || lower.includes('north paseo') || lower.includes('npb')) {
    return 'north-paseo';
  }
  if (lower.includes('frio') || lower.includes('buena vista') || lower.includes('downtown')) {
    return 'buena-vista-cafe';
  }
  if (lower.includes('java city')) return 'north-paseo';
  if (lower.includes('einstein') || lower.includes('bse')) return 'einstein-bse';
  if (lower.includes('student union')) return 'java-hut-jpl';
  if (lower.includes('roastery') || lower.includes('off-campus')) return 'local-roastery';
  return lower.replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'campus-spot';
}

function ensureWeeklyPromptPost(data: StoreData): boolean {
  const { weekKey, promptIndex } = getWeekKey();
  const exists = data.posts.some((p) => p.isWeeklyPrompt && p.weekKey === weekKey);
  if (exists) return false;

  const prompt = WEEKLY_PROMPTS[promptIndex];
  const promptPost: StoredPost = {
    id: `weekly-prompt-${weekKey}`,
    authorId: 'matcha-capy-host',
    author: 'Matcha Capy',
    authorAvatar: 'capy',
    authorCampus: 'All Campuses',
    category: 'Weekly Prompt',
    campus: 'Main Campus',
    location: prompt.question,
    mapUrl: '',
    image: '',
    content: prompt.detail,
    likedBy: [],
    comments: [
      {
        id: `seed-wp-c-${weekKey}`,
        authorId: 'seed-user-1',
        author: 'MatchaCapyFan',
        authorAvatar: 'matcha',
        text: 'Iced brown sugar oatmilk shaken espresso with extra cinnamon—always gets me through late reading sessions.',
        createdAt: new Date(Date.now() - 1000 * 60 * 140).toISOString(),
      },
    ],
    createdAt: new Date().toISOString(),
    isWeeklyPrompt: true,
    weekKey,
  };

  data.posts.unshift(promptPost);
  return true;
}

function createSeedStore(): StoreData {
  const now = Date.now();
  const store: StoreData = {
    users: [],
    dailyPollVotes: {},
    announcements: [],
    reports: [],
    passwordResetTokens: [],
    adminCredential: null,
    checkIns: [
      {
        id: 'seed-chk-1',
        spotKey: 'jpl-3rd-floor',
        location: 'John Peace Library (JPL) 3rd Floor Quiet Zone',
        campus: 'Main Campus',
        status: 'quiet',
        userId: 'seed-user-1',
        username: 'MatchaCapyFan',
        createdAt: new Date(now - 1000 * 60 * 22).toISOString(),
      },
      {
        id: 'seed-chk-2',
        spotKey: 'jpl-3rd-floor',
        location: 'John Peace Library (JPL) 3rd Floor Quiet Zone',
        campus: 'Main Campus',
        status: 'outlets',
        userId: 'seed-user-4',
        username: 'StudyBuddy',
        createdAt: new Date(now - 1000 * 60 * 18).toISOString(),
      },
      {
        id: 'seed-chk-3',
        spotKey: 'buena-vista-cafe',
        location: 'Java City (Frio Street Building, Downtown)',
        campus: 'Downtown Campus',
        status: 'moderate',
        userId: 'seed-user-2',
        username: 'EspressoElly',
        createdAt: new Date(now - 1000 * 60 * 48).toISOString(),
      },
      {
        id: 'seed-chk-4',
        spotKey: 'java-hut-jpl',
        location: 'Union Perk (Student Union 1st Floor)',
        campus: 'Main Campus',
        status: 'moderate',
        userId: 'seed-user-3',
        username: 'MealTradeMaster',
        createdAt: new Date(now - 1000 * 60 * 35).toISOString(),
      },
    ],
    posts: [
      {
        id: 'seed-post-1',
        authorId: 'seed-user-1',
        author: 'MatchaCapyFan',
        authorAvatar: 'capy',
        authorCampus: 'Main Campus',
        category: 'Study Spots',
        campus: 'Main Campus',
        location: 'John Peace Library (JPL) 3rd Floor Quiet Zone',
        mapUrl: 'https://www.google.com/maps/search/?api=1&query=John+Peace+Library+UTSA',
        image: '',
        content:
          'Absolute best spot when you need zero distractions during midterms. Long tables by the windows with plenty of power outlets—upload your own desk setup pic next time you grab a seat.',
        likedBy: ['seed-a', 'seed-b', 'seed-c', 'seed-d', 'seed-e', 'seed-f'],
        comments: [
          {
            id: 'seed-c-1',
            authorId: 'seed-user-4',
            author: 'StudyBuddy',
            authorAvatar: 'book',
            text: 'Morning light through those tall windows is unbeatable before 10 AM.',
            createdAt: new Date(now - 1000 * 60 * 95).toISOString(),
          },
        ],
        createdAt: new Date(now - 1000 * 60 * 240).toISOString(),
      },
      {
        id: 'seed-post-2',
        authorId: 'seed-user-2',
        author: 'EspressoElly',
        authorAvatar: 'espresso',
        authorCampus: 'Main Campus',
        category: 'Coffee Corner',
        campus: 'Main Campus',
        location: 'Union Perk (Student Union 1st Floor)',
        mapUrl: 'https://www.google.com/maps/search/?api=1&query=UTSA+Student+Union+Union+Perk',
        image: '',
        content:
          'If you are new to coffee, try the Iced White Chocolate Mocha or Iced Caramel Macchiato at Union Perk (right by the Rowdy Campus Store). Sweet, creamy, and they also have matcha, boba, and conchas from El Folklor Bakery.',
        likedBy: ['seed-a', 'seed-b', 'seed-c', 'seed-d', 'seed-e', 'seed-f', 'seed-g', 'seed-h'],
        comments: [
          {
            id: 'seed-c-2',
            authorId: 'seed-user-5',
            author: 'CoffeeBean99',
            authorAvatar: 'leaf',
            text: 'Seconding the iced caramel macchiato—way smoother for beginners.',
            createdAt: new Date(now - 1000 * 60 * 60).toISOString(),
          },
        ],
        createdAt: new Date(now - 1000 * 60 * 180).toISOString(),
      },
      {
        id: 'seed-post-3',
        authorId: 'seed-user-3',
        author: 'MealTradeMaster',
        authorAvatar: 'croissant',
        authorCampus: 'Downtown Campus',
        category: 'Coffee Corner',
        campus: 'Downtown Campus',
        location: 'Java City (Frio Street Building, Downtown)',
        mapUrl: 'https://www.google.com/maps/search/?api=1&query=UTSA+Frio+Street+Building',
        image: '',
        content:
          'Quick Downtown coffee tip: Java City in the Frio Street Food Court has iced vanilla and hazelnut lattes plus brewed coffee combos right between classes. Drop a real photo of your order below.',
        likedBy: ['seed-a', 'seed-b', 'seed-c', 'seed-d', 'seed-e', 'seed-f', 'seed-g', 'seed-h', 'seed-i'],
        comments: [],
        createdAt: new Date(now - 1000 * 60 * 90).toISOString(),
      },
    ],
  };
  ensureWeeklyPromptPost(store);
  return store;
}

function hydrateUser(raw: Partial<StoredUser>): StoredUser {
  const legacyIds = Array.isArray(raw.matchedDrinkIds) ? raw.matchedDrinkIds : [];
  const savedDrinks: StoredSavedDrink[] = Array.isArray(raw.savedDrinks)
    ? raw.savedDrinks
    : legacyIds.map((id) => ({
        drinkId: id,
        savedAt: raw.createdAt || new Date().toISOString(),
        tried: false,
        rating: null,
        note: '',
        triedAt: null,
      }));

  return {
    id: raw.id || `usr_${crypto.randomUUID()}`,
    username: raw.username || 'Student',
    usernameLower: (raw.usernameLower || raw.username || 'student').toLowerCase(),
    email: typeof raw.email === 'string' ? raw.email.trim().toLowerCase().slice(0, 120) : '',
    passwordSalt: raw.passwordSalt || '',
    passwordHash: raw.passwordHash || '',
    ...(raw.authProvider === 'google' || raw.authProvider === 'local'
      ? { authProvider: raw.authProvider }
      : {}),
    ...(typeof raw.googleSub === 'string' && raw.googleSub.trim()
      ? { googleSub: raw.googleSub.trim() }
      : {}),
    campus: (VALID_PROFILE_CAMPUSES.has(raw.campus as ProfileCampus)
      ? raw.campus
      : 'Main Campus') as ProfileCampus,
    major: typeof raw.major === 'string' ? raw.major : '',
    battleTeam: VALID_BATTLE_TEAMS.has(raw.battleTeam || '')
      ? (raw.battleTeam as string)
      : inferBattleTeamFromMajor(typeof raw.major === 'string' ? raw.major : ''),
    bio: typeof raw.bio === 'string' ? raw.bio : '',
    avatar: (VALID_AVATARS.has(raw.avatar as AvatarKey) ? raw.avatar : 'capy') as AvatarKey,
    matchedDrinkIds: savedDrinks.map((d) => d.drinkId),
    savedDrinks,
    dailyDeck: raw.dailyDeck || null,
    discoveredMysteryIds: Array.isArray(raw.discoveredMysteryIds) ? raw.discoveredMysteryIds : [],
    weeklyStreak: raw.weeklyStreak ? { ...defaultWeeklyStreak(), ...raw.weeklyStreak } : defaultWeeklyStreak(),
    passportStamps: Array.isArray(raw.passportStamps) ? raw.passportStamps : [],
    spotOrders: Array.isArray(raw.spotOrders) ? raw.spotOrders : [],
    beans: typeof raw.beans === 'number' && Number.isFinite(raw.beans) ? Math.max(0, Math.floor(raw.beans)) : 0,
    lastSpinDateKey: typeof raw.lastSpinDateKey === 'string' ? raw.lastSpinDateKey : null,
    lastSpinRewardLabel: typeof raw.lastSpinRewardLabel === 'string' ? raw.lastSpinRewardLabel : null,
    lastQuestBonusDateKey: typeof raw.lastQuestBonusDateKey === 'string' ? raw.lastQuestBonusDateKey : null,
    notifications: Array.isArray(raw.notifications) ? raw.notifications : [],
    createdAt: raw.createdAt || new Date().toISOString(),
  };
}

function getSupabaseConfig(): { url: string; key: string } | null {
  const url = (process.env.SUPABASE_URL || '').trim();
  const key = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  return url && key ? { url: url.replace(/\/$/, ''), key } : null;
}

async function loadStore(): Promise<StoreData> {
  const seed = createSeedStore();
  const config = getSupabaseConfig();

  if (config) {
    try {
      const response = await fetch(
        `${config.url}/rest/v1/app_store?select=data&id=eq.singleton`,
        {
          headers: {
            apikey: config.key,
            Authorization: `Bearer ${config.key}`,
          },
        },
      );
      if (response.ok) {
        const rows = await response.json() as Array<{ data?: Partial<StoreData> }>;
        if (rows[0]?.data) {
          const parsed = rows[0].data;
          const data: StoreData = {
            users: Array.isArray(parsed.users) ? parsed.users.map(hydrateUser) : [],
            posts: Array.isArray(parsed.posts) ? parsed.posts : seed.posts,
            checkIns: Array.isArray(parsed.checkIns) ? parsed.checkIns : seed.checkIns,
            dailyPollVotes:
              parsed.dailyPollVotes && typeof parsed.dailyPollVotes === 'object'
                ? parsed.dailyPollVotes
                : {},
            announcements: Array.isArray(parsed.announcements) ? parsed.announcements : [],
            reports: Array.isArray(parsed.reports) ? parsed.reports : [],
            passwordResetTokens: Array.isArray(parsed.passwordResetTokens)
              ? parsed.passwordResetTokens.filter(
                  (t) =>
                    t &&
                    typeof t.tokenHash === 'string' &&
                    typeof t.userId === 'string' &&
                    typeof t.expiresAt === 'string' &&
                    new Date(t.expiresAt).getTime() > Date.now(),
                )
              : [],
            adminCredential: parsed.adminCredential ?? null,
          };
          if (ensureWeeklyPromptPost(data)) {
            saveStore(data);
          }
          return data;
        }
        // Only seed Supabase when the table is reachable and truly empty.
        saveStore(seed);
        return seed;
      } else {
        const bodyText = await response.text();
        console.error(`Supabase load failed: ${response.status} ${bodyText}`);
        if (response.status === 403 && bodyText.includes('42501')) {
          console.error(
            'Run supabase/migrations/20261227190000_grant_app_store_service_role.sql in the Supabase SQL Editor to grant service_role access to public.app_store.',
          );
        }
        return seed;
      }
    } catch (error) {
      console.error('Supabase load failed; using in-memory seed data without overwriting Supabase.', error);
      return seed;
    }
  }

  return seed;
}

function saveStore(data: StoreData): void {
  const config = getSupabaseConfig();
  if (!config) {
    console.warn('SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are not configured.');
    return;
  }

  void fetch(`${config.url}/rest/v1/app_store`, {
    method: 'POST',
    headers: {
      apikey: config.key,
      Authorization: `Bearer ${config.key}`,
      'Content-Type': 'application/json',
      Prefer: 'resolution=merge-duplicates',
    },
    body: JSON.stringify([{ id: 'singleton', data }]),
  }).then(async (response) => {
    if (!response.ok) {
      const bodyText = await response.text();
      console.error(`Supabase save failed: ${response.status} ${bodyText}`);
      if (response.status === 403 && bodyText.includes('42501')) {
        console.error(
          'Run supabase/migrations/20261227190000_grant_app_store_service_role.sql in the Supabase SQL Editor to grant service_role access to public.app_store.',
        );
      }
    }
  }).catch((error) => {
    console.error('Supabase save failed.', error);
  });
}

let store: StoreData = createSeedStore();

function hashPassword(password: string): { salt: string; hash: string } {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, hash: derived };
}

function verifyPassword(password: string, salt: string, expectedHash: string): boolean {
  const derived = crypto.scryptSync(password, salt, 64);
  const expectedBuf = Buffer.from(expectedHash, 'hex');
  if (derived.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(derived, expectedBuf);
}

function timingSafeTextEqual(a: string, b: string): boolean {
  const digestA = crypto.createHash('sha256').update(a).digest();
  const digestB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(digestA, digestB);
}

function containsBlockedContent(text: string): boolean {
  const lower = text.toLowerCase();
  return BANNED_WORDS.some((word) => lower.includes(word));
}

function isValidHttpUrl(raw: string): boolean {
  if (!raw) return true;
  if (raw.length > 500) return false;
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function isValidPostImage(raw: string): boolean {
  if (!raw) return true;
  if (
    raw.startsWith('/src/assets/images/') &&
    /^\/src\/assets\/images\/[a-zA-Z0-9_.-]+\.(jpg|jpeg|png|webp)$/.test(raw)
  ) {
    return true;
  }
  if (raw.length > 720_000) return false;
  return /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(raw);
}

function getSpotStatusSummary(spotKey: string) {
  const now = Date.now();
  const sixHoursAgo = now - 1000 * 60 * 60 * 6;
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);

  const matching = store.checkIns
    .filter((c) => c.spotKey === spotKey)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  if (matching.length === 0) return null;

  const recent = matching.filter((c) => new Date(c.createdAt).getTime() >= sixHoursAgo);
  const pool = recent.length > 0 ? recent : matching.slice(0, 1);
  const latestCrowdEntry = pool.find((c) => c.status !== 'outlets') || null;
  const outletsOpen = pool.some(
    (c) => c.status === 'outlets' && new Date(c.createdAt).getTime() >= now - 1000 * 60 * 60 * 4
  );
  const todayCount = matching.filter((c) => new Date(c.createdAt).getTime() >= startOfDay.getTime()).length;
  const latest = matching[0];

  return {
    spotKey,
    location: latest.location,
    campus: latest.campus,
    latestCrowd: latestCrowdEntry ? (latestCrowdEntry.status as 'quiet' | 'moderate' | 'packed') : null,
    outletsOpen,
    lastUpdated: latest.createdAt,
    lastReporter: latest.username,
    todayCount: Math.max(todayCount, pool.length),
  };
}

function getAllSpotStatuses() {
  const keys = Array.from(new Set(store.checkIns.map((c) => c.spotKey)));
  return keys
    .map((key) => getSpotStatusSummary(key))
    .filter((s): s is NonNullable<typeof s> => Boolean(s))
    .sort((a, b) => new Date(b.lastUpdated).getTime() - new Date(a.lastUpdated).getTime());
}

function addPassportStamp(
  user: StoredUser,
  spotKey: string,
  source: 'checkin' | 'drink' | 'manual',
  proofImage?: string,
  proofNote?: string
): { stamp: StoredStamp; isNew: boolean } {
  const nowIso = new Date().toISOString();
  const existing = user.passportStamps.find((s) => s.spotKey === spotKey);
  if (existing) {
    existing.visitCount += 1;
    existing.lastVisitedAt = nowIso;
    if (proofImage) existing.proofImage = proofImage;
    if (typeof proofNote === 'string') existing.proofNote = proofNote;
    return { stamp: existing, isNew: false };
  }
  const stamp: StoredStamp = {
    spotKey,
    visitCount: 1,
    firstVisitedAt: nowIso,
    lastVisitedAt: nowIso,
    source,
    ...(proofImage ? { proofImage } : {}),
    ...(proofNote ? { proofNote } : {}),
  };
  user.passportStamps.unshift(stamp);
  return { stamp, isNew: true };
}

function isValidProofImage(raw: unknown): raw is string {
  if (typeof raw !== 'string') return false;
  if (raw.length < 100 || raw.length > 900_000) return false;
  return /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(raw);
}

const VALID_ANNOUNCEMENT_CATEGORIES = new Set<AnnouncementCategory>([
  'winner',
  'event',
  'update',
]);

function getPublicAnnouncements() {
  return store.announcements
    .filter((a) => a.isPublic !== false && a.targetType === 'all')
    .sort((a, b) => {
      if (Boolean(a.pinned) !== Boolean(b.pinned)) return a.pinned ? -1 : 1;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    })
    .map((a) => ({
      id: a.id,
      title: a.title,
      message: a.message,
      category: (VALID_ANNOUNCEMENT_CATEGORIES.has(a.category as AnnouncementCategory)
        ? a.category
        : 'update') as AnnouncementCategory,
      eventDate: a.eventDate || '',
      eventLocation: a.eventLocation || '',
      image: a.image || '',
      pinned: Boolean(a.pinned),
      createdAt: a.createdAt,
    }));
}

function pushNotification(
  targetUser: StoredUser,
  payload: Omit<StoredNotification, 'id' | 'read' | 'createdAt'>
) {
  targetUser.notifications.unshift({
    id: `ntf_${crypto.randomUUID()}`,
    ...payload,
    read: false,
    createdAt: new Date().toISOString(),
  });
  if (targetUser.notifications.length > 30) {
    targetUser.notifications = targetUser.notifications.slice(0, 30);
  }
}

function ensureUserDailyDeck(user: StoredUser): StoredDailyDeck {
  const todayKey = getTodayDateKey();
  if (
    !user.dailyDeck ||
    user.dailyDeck.dateKey !== todayKey ||
    !('mysteryId' in user.dailyDeck)
  ) {
    const mysteryId = getDailyMysteryId(todayKey);
    const regularIds = getDailyDrinkIds(todayKey, 4);
    user.dailyDeck = {
      dateKey: todayKey,
      drinkIds: [...regularIds.slice(0, 2), mysteryId, ...regularIds.slice(2)],
      mysteryId,
      mysteryRevealed: false,
      swipedIds: [],
      likedIds: [],
    };
    saveStore(store);
  }
  return user.dailyDeck;
}

function normalizeRequiredEmail(raw: unknown): { ok: boolean; value: string } {
  if (typeof raw !== 'string') return { ok: false, value: '' };
  const trimmed = raw.trim().toLowerCase();
  if (!trimmed || trimmed.length > 120 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
    return { ok: false, value: '' };
  }
  return { ok: true, value: trimmed };
}

function sanitizeUser(u: StoredUser) {
  return {
    id: u.id,
    username: u.username,
    email: u.email || '',
    campus: u.campus,
    major: u.major,
    battleTeam: u.battleTeam,
    bio: u.bio,
    avatar: u.avatar,
    createdAt: u.createdAt,
  };
}

function sanitizePost(p: StoredPost, viewerUserId: string | null) {
  const spotKey = normalizeSpotKey(p.location);
  const spotStatus =
    p.category === 'Study Spots' || p.category === 'Coffee Corner'
      ? getSpotStatusSummary(spotKey)
      : null;

  return {
    id: p.id,
    authorId: p.authorId,
    author: p.author,
    authorAvatar: p.authorAvatar,
    authorCampus: p.authorCampus,
    category: p.category,
    campus: p.campus,
    location: p.location,
    mapUrl: p.mapUrl,
    image: p.image,
    characterSticker: p.characterSticker ?? null,
    stickerPosition: p.stickerPosition ?? 'bottom-right',
    content: p.content,
    likes: p.likedBy.length,
    likedByMe: viewerUserId ? p.likedBy.includes(viewerUserId) : false,
    comments: p.comments,
    createdAt: p.createdAt,
    updatedAt: p.updatedAt,
    isWeeklyPrompt: Boolean(p.isWeeklyPrompt),
    weekKey: p.weekKey,
    spotStatus,
  };
}

function getSessionFromRequest(req: Request): SessionRecord | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice('Bearer '.length).trim();
  if (!token) return null;
  const session = sessions.get(token);
  if (!session) return null;
  if (session.expiresAt < Date.now()) {
    sessions.delete(token);
    return null;
  }
  return session;
}

function issueSession(userId: string | null, isAdmin: boolean): SessionRecord {
  const token = crypto.randomBytes(32).toString('hex');
  const record: SessionRecord = {
    token,
    userId,
    isAdmin,
    expiresAt: Date.now() + SESSION_TTL_MS,
  };
  sessions.set(token, record);
  return record;
}

function getConfiguredAdminPasscode(): string {
  return (process.env.ADMIN_PASSCODE || '').trim();
}

function getAdminMode(): 'env' | 'claimed' | 'unclaimed' {
  if (getConfiguredAdminPasscode().length > 0) return 'env';
  if (store.adminCredential) return 'claimed';
  return 'unclaimed';
}

// ==========================================
// GOOGLE SIGN-IN & EMAIL PASSWORD RESET HELPERS
// ==========================================
function getGoogleClientId(): string {
  const fromEnv = (process.env.GOOGLE_CLIENT_ID || '').trim();
  if (fromEnv) return fromEnv;
  try {
    const configPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
    if (fs.existsSync(configPath)) {
      const raw = JSON.parse(fs.readFileSync(configPath, 'utf8')) as { oAuthClientId?: string };
      return typeof raw.oAuthClientId === 'string' ? raw.oAuthClientId.trim() : '';
    }
  } catch {
    // ignore missing or malformed config file
  }
  return '';
}

function getResendConfig(): { apiKey: string; from: string } | null {
  const apiKey = (process.env.RESEND_API_KEY || '').trim();
  if (!apiKey) return null;
  const from =
    (process.env.RESET_EMAIL_FROM || '').trim() ||
    'Matcha & Macchiatos <onboarding@resend.dev>';
  return { apiKey, from };
}

interface GoogleJwk {
  kid?: string;
  kty?: string;
  n?: string;
  e?: string;
  alg?: string;
}

let cachedGoogleJwks: { keys: GoogleJwk[]; expiresAt: number } | null = null;

async function getGoogleJwks(forceRefresh = false): Promise<GoogleJwk[]> {
  if (!forceRefresh && cachedGoogleJwks && cachedGoogleJwks.expiresAt > Date.now()) {
    return cachedGoogleJwks.keys;
  }
  const response = await fetch('https://www.googleapis.com/oauth2/v3/certs');
  if (!response.ok) {
    throw new Error('Could not reach Google verification keys.');
  }
  const cacheControl = response.headers.get('cache-control') || '';
  const maxAgeMatch = cacheControl.match(/max-age=(\d+)/i);
  const ttlMs = maxAgeMatch ? Math.max(60, Number(maxAgeMatch[1])) * 1000 : 3600_000;
  const data = (await response.json()) as { keys?: GoogleJwk[] };
  const keys = Array.isArray(data.keys) ? data.keys : [];
  cachedGoogleJwks = { keys, expiresAt: Date.now() + ttlMs };
  return keys;
}

function decodeBase64Url(input: string): Buffer {
  const normalized = input.replace(/-/g, '+').replace(/_/g, '/');
  const padded = normalized + '='.repeat((4 - (normalized.length % 4)) % 4);
  return Buffer.from(padded, 'base64');
}

interface VerifiedGoogleProfile {
  sub: string;
  email: string;
  name: string;
}

async function verifyGoogleIdToken(
  token: string,
  expectedClientId: string,
): Promise<VerifiedGoogleProfile | null> {
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [headerB64, payloadB64, sigB64] = parts;

  let header: { alg?: string; kid?: string };
  let payload: {
    iss?: string;
    aud?: string;
    exp?: number;
    sub?: string;
    email?: string;
    email_verified?: boolean | string;
    name?: string;
  };
  try {
    header = JSON.parse(decodeBase64Url(headerB64).toString('utf8'));
    payload = JSON.parse(decodeBase64Url(payloadB64).toString('utf8'));
  } catch {
    return null;
  }

  if (header.alg !== 'RS256' || typeof header.kid !== 'string' || !header.kid) {
    return null;
  }

  let keys = await getGoogleJwks(false);
  let jwk = keys.find((k) => k.kid === header.kid);
  if (!jwk) {
    keys = await getGoogleJwks(true);
    jwk = keys.find((k) => k.kid === header.kid);
  }
  if (!jwk) return null;

  try {
    const publicKey = crypto.createPublicKey({ key: jwk as crypto.JsonWebKey, format: 'jwk' });
    const signingInput = Buffer.from(`${headerB64}.${payloadB64}`, 'utf8');
    const signature = decodeBase64Url(sigB64);
    const verified = crypto.verify('RSA-SHA256', signingInput, publicKey, signature);
    if (!verified) return null;
  } catch {
    return null;
  }

  const validIssuer =
    payload.iss === 'https://accounts.google.com' || payload.iss === 'accounts.google.com';
  const nowSec = Math.floor(Date.now() / 1000);
  const validExp = typeof payload.exp === 'number' && payload.exp > nowSec - 30;
  const validAud = payload.aud === expectedClientId;
  const emailVerified = payload.email_verified === true || payload.email_verified === 'true';
  const emailCheck = normalizeRequiredEmail(payload.email);

  if (!validIssuer || !validExp || !validAud || !emailVerified || !emailCheck.ok) {
    return null;
  }
  if (typeof payload.sub !== 'string' || !payload.sub.trim()) {
    return null;
  }

  return {
    sub: payload.sub.trim(),
    email: emailCheck.value,
    name: typeof payload.name === 'string' ? payload.name.trim() : '',
  };
}

function createUniqueUsernameFromGoogle(name: string, email: string): string {
  const emailPrefix = email.split('@')[0] || 'Student';
  const source = name || emailPrefix;
  let base = source
    .replace(/[^A-Za-z0-9 _.-]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 18);
  if (base.length < 3 || containsBlockedContent(base)) {
    base = 'Roadrunner';
  }
  let candidate = base;
  let suffix = 2;
  while (store.users.some((u) => u.usernameLower === candidate.toLowerCase())) {
    candidate = `${base.slice(0, 18)} ${suffix}`.slice(0, 24);
    suffix += 1;
  }
  return candidate;
}

function hashResetToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function resolveAppBaseUrl(req: Request): string {
  const fromEnv = (process.env.APP_URL || '').trim().replace(/\/$/, '');
  if (fromEnv && /^https?:\/\//i.test(fromEnv)) return fromEnv;
  const protoHeader = String(req.headers['x-forwarded-proto'] || req.protocol || 'https')
    .split(',')[0]
    .trim();
  const protocol = protoHeader === 'http' ? 'http' : 'https';
  const host = String(req.headers['x-forwarded-host'] || req.headers.host || '')
    .split(',')[0]
    .trim();
  if (host && /^[a-zA-Z0-9.:-]+$/.test(host)) {
    return `${protocol}://${host}`;
  }
  return 'http://localhost:3000';
}

async function sendPasswordResetEmail(params: {
  to: string;
  username: string;
  resetUrl: string;
}): Promise<boolean> {
  const config = getResendConfig();
  if (!config) return false;
  const safeUser = escapeHtml(params.username);
  const safeUrl = escapeHtml(params.resetUrl);
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${config.apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: config.from,
      to: [params.to],
      subject: 'Reset your Matcha & Macchiatos password',
      text: `Hi ${params.username},\n\nUse this link to reset your Matcha & Macchiatos password (expires in 30 minutes):\n\n${params.resetUrl}\n\nIf you didn't request this, you can safely ignore this email.`,
      html: `
        <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; color: #1F1A17; max-width: 520px; margin: 0 auto; padding: 24px;">
          <h2 style="margin: 0 0 12px; color: #3F5E3A;">Matcha &amp; Macchiatos</h2>
          <p style="font-size: 14px; line-height: 1.5; margin: 0 0 16px;">Hi ${safeUser}, click the button below to choose a new password. This link expires in 30 minutes and can only be used once.</p>
          <p style="margin: 0 0 20px;">
            <a href="${safeUrl}" style="display: inline-block; background: #3F5E3A; color: #ffffff; text-decoration: none; font-weight: 600; font-size: 14px; padding: 12px 22px; border-radius: 8px;">Reset Password</a>
          </p>
          <p style="font-size: 12px; color: #6B625B; line-height: 1.5;">If the button doesn't work, paste this link into your browser:<br />${safeUrl}</p>
          <p style="font-size: 12px; color: #9A918A; margin-top: 20px;">If you didn't request a password reset, you can safely ignore this email.</p>
        </div>
      `,
    }),
  });
  if (!response.ok) {
    console.error(`Resend email failed: ${response.status} ${await response.text()}`);
    return false;
  }
  return true;
}

async function startServer() {
  store = await loadStore();
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  // ==========================================
  // AUTH & STUDENT ACCOUNT ROUTES
  // ==========================================
  app.get('/api/auth/config', (_req: Request, res: Response) => {
    const googleClientId = getGoogleClientId();
    res.json({
      googleEnabled: Boolean(googleClientId),
      googleClientId: googleClientId || null,
      emailResetEnabled: Boolean(getResendConfig()),
    });
  });

  app.get('/api/auth/me', (req: Request, res: Response) => {
    const session = getSessionFromRequest(req);
    if (!session) {
      res.json({ user: null, isAdmin: false });
      return;
    }
    const user = session.userId ? store.users.find((u) => u.id === session.userId) || null : null;
    res.json({
      user: user ? sanitizeUser(user) : null,
      isAdmin: session.isAdmin,
    });
  });

  app.post('/api/auth/signup', (req: Request, res: Response) => {
    const username = typeof req.body?.username === 'string' ? req.body.username.trim() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const emailCheck = normalizeRequiredEmail(req.body?.email);
    const campus = (typeof req.body?.campus === 'string' ? req.body.campus : 'Main Campus') as ProfileCampus;
    const major = typeof req.body?.major === 'string' ? req.body.major.trim().slice(0, 60) : '';
    const bio = typeof req.body?.bio === 'string' ? req.body.bio.trim().slice(0, 160) : '';
    const avatar = (typeof req.body?.avatar === 'string' ? req.body.avatar : 'capy') as AvatarKey;

    if (!emailCheck.ok) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    if (username.length < 3 || username.length > 24 || !/^[A-Za-z0-9 _.-]+$/.test(username)) {
      res.status(400).json({
        error:
          'Username must be 3–24 characters using letters, numbers, spaces, dots, hyphens, or underscores.',
      });
      return;
    }
    if (containsBlockedContent(username) || containsBlockedContent(bio) || containsBlockedContent(major)) {
      res.status(400).json({ error: 'Please keep your username and profile warm and respectful.' });
      return;
    }
    if (password.length < 6 || password.length > 128) {
      res.status(400).json({ error: 'Password must be at least 6 characters long.' });
      return;
    }
    if (!VALID_PROFILE_CAMPUSES.has(campus)) {
      res.status(400).json({ error: 'Invalid home campus selection.' });
      return;
    }
    if (!VALID_AVATARS.has(avatar)) {
      res.status(400).json({ error: 'Invalid avatar selection.' });
      return;
    }
    if (
      avatar in CHARACTER_UNLOCK_RULES &&
      (CHARACTER_UNLOCK_RULES[avatar as CharacterKey].stamps > 0 ||
        CHARACTER_UNLOCK_RULES[avatar as CharacterKey].tried ||
        CHARACTER_UNLOCK_RULES[avatar as CharacterKey].mystery)
    ) {
      res.status(403).json({
        error: 'Collect Coffee Passport stamps, try drinks, or reveal a mystery card to unlock that character.',
      });
      return;
    }

    const battleTeamRaw = typeof req.body?.battleTeam === 'string' ? req.body.battleTeam.trim() : '';
    const battleTeam = VALID_BATTLE_TEAMS.has(battleTeamRaw)
      ? battleTeamRaw
      : inferBattleTeamFromMajor(major);

    const usernameLower = username.toLowerCase();
    if (store.users.some((u) => u.usernameLower === usernameLower)) {
      res.status(409).json({ error: 'That username is already taken. Try signing in instead.' });
      return;
    }
    if (store.users.some((u) => u.email && u.email.toLowerCase() === emailCheck.value)) {
      res.status(409).json({ error: 'An account with that email already exists. Try signing in instead.' });
      return;
    }

    const todayKey = getTodayDateKey();
    const mysteryId = getDailyMysteryId(todayKey);
    const regularIds = getDailyDrinkIds(todayKey, 4);
    const { salt, hash } = hashPassword(password);
    const newUser: StoredUser = {
      id: `usr_${crypto.randomUUID()}`,
      username,
      usernameLower,
      email: emailCheck.value,
      passwordSalt: salt,
      passwordHash: hash,
      campus,
      major,
      battleTeam,
      bio,
      avatar,
      matchedDrinkIds: [],
      savedDrinks: [],
      dailyDeck: {
        dateKey: todayKey,
        drinkIds: [...regularIds.slice(0, 2), mysteryId, ...regularIds.slice(2)],
        mysteryId,
        mysteryRevealed: false,
        swipedIds: [],
        likedIds: [],
      },
      discoveredMysteryIds: [],
      weeklyStreak: defaultWeeklyStreak(),
      passportStamps: [],
      spotOrders: [],
      beans: 25, // Welcome starter beans
      lastSpinDateKey: null,
      lastSpinRewardLabel: null,
      lastQuestBonusDateKey: null,
      notifications: [
        {
          id: `ntf_${crypto.randomUUID()}`,
          type: 'prompt',
          postId: `weekly-prompt-${getWeekKey().weekKey}`,
          actorName: 'Matcha Capy',
          message: `This week's prompt is live: "${WEEKLY_PROMPTS[getWeekKey().promptIndex].question}"`,
          read: false,
          createdAt: new Date().toISOString(),
        },
      ],
      createdAt: new Date().toISOString(),
    };

    store.users.push(newUser);
    saveStore(store);

    const existing = getSessionFromRequest(req);
    const session = issueSession(newUser.id, existing?.isAdmin ?? false);
    if (existing) sessions.delete(existing.token);

    res.status(201).json({
      token: session.token,
      user: sanitizeUser(newUser),
      isAdmin: session.isAdmin,
    });
  });

  app.post('/api/auth/login', (req: Request, res: Response) => {
    const identifier = typeof req.body?.username === 'string' ? req.body.username.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!identifier || !password) {
      res.status(400).json({ error: 'Enter both your username (or email) and password.' });
      return;
    }

    const user = store.users.find(
      (u) =>
        u.usernameLower === identifier ||
        (u.email && u.email.trim().toLowerCase() === identifier),
    );
    if (!user) {
      res.status(401).json({ error: 'Invalid username/email or password.' });
      return;
    }
    if (!user.passwordSalt || !user.passwordHash) {
      res.status(401).json({
        error: 'This account uses Google Sign-In. Click Continue with Google, or use Forgot Password to set a password.',
      });
      return;
    }
    if (!verifyPassword(password, user.passwordSalt, user.passwordHash)) {
      res.status(401).json({ error: 'Invalid username/email or password.' });
      return;
    }

    const existing = getSessionFromRequest(req);
    const session = issueSession(user.id, existing?.isAdmin ?? false);
    if (existing) sessions.delete(existing.token);

    res.json({
      token: session.token,
      user: sanitizeUser(user),
      isAdmin: session.isAdmin,
    });
  });

  app.post('/api/auth/google', async (req: Request, res: Response) => {
    const clientId = getGoogleClientId();
    if (!clientId) {
      res.status(503).json({ error: 'Google Sign-In is not configured on this server yet.' });
      return;
    }
    const credential = typeof req.body?.credential === 'string' ? req.body.credential.trim() : '';
    if (!credential || credential.length > 4096) {
      res.status(400).json({ error: 'Missing Google sign-in token.' });
      return;
    }

    let profile: VerifiedGoogleProfile | null = null;
    try {
      profile = await verifyGoogleIdToken(credential, clientId);
    } catch {
      res.status(502).json({ error: 'Could not verify Google sign-in right now. Please try again.' });
      return;
    }
    if (!profile) {
      res.status(401).json({ error: 'Invalid or expired Google sign-in token.' });
      return;
    }

    let user =
      store.users.find((u) => u.googleSub && u.googleSub === profile.sub) ||
      store.users.find((u) => u.email && u.email.trim().toLowerCase() === profile.email);
    let isNewAccount = false;

    if (user) {
      if (!user.googleSub) {
        user.googleSub = profile.sub;
        saveStore(store);
      }
    } else {
      isNewAccount = true;
      const username = createUniqueUsernameFromGoogle(profile.name, profile.email);
      const todayKey = getTodayDateKey();
      const mysteryId = getDailyMysteryId(todayKey);
      const regularIds = getDailyDrinkIds(todayKey, 4);
      user = {
        id: `usr_${crypto.randomUUID()}`,
        username,
        usernameLower: username.toLowerCase(),
        email: profile.email,
        passwordSalt: '',
        passwordHash: '',
        authProvider: 'google',
        googleSub: profile.sub,
        campus: 'Main Campus',
        major: '',
        battleTeam: 'Computer Science',
        bio: '',
        avatar: 'capy',
        matchedDrinkIds: [],
        savedDrinks: [],
        dailyDeck: {
          dateKey: todayKey,
          drinkIds: [...regularIds.slice(0, 2), mysteryId, ...regularIds.slice(2)],
          mysteryId,
          mysteryRevealed: false,
          swipedIds: [],
          likedIds: [],
        },
        discoveredMysteryIds: [],
        weeklyStreak: defaultWeeklyStreak(),
        passportStamps: [],
        spotOrders: [],
        beans: 25,
        lastSpinDateKey: null,
        lastSpinRewardLabel: null,
        lastQuestBonusDateKey: null,
        notifications: [
          {
            id: `ntf_${crypto.randomUUID()}`,
            type: 'prompt',
            postId: `weekly-prompt-${getWeekKey().weekKey}`,
            actorName: 'Matcha Capy',
            message: `This week's prompt is live: "${WEEKLY_PROMPTS[getWeekKey().promptIndex].question}"`,
            read: false,
            createdAt: new Date().toISOString(),
          },
        ],
        createdAt: new Date().toISOString(),
      };
      store.users.push(user);
      saveStore(store);
    }

    const existing = getSessionFromRequest(req);
    const session = issueSession(user.id, existing?.isAdmin ?? false);
    if (existing) sessions.delete(existing.token);

    res.status(isNewAccount ? 201 : 200).json({
      token: session.token,
      user: sanitizeUser(user),
      isAdmin: session.isAdmin,
      isNewAccount,
    });
  });

  app.post('/api/auth/forgot-password', async (req: Request, res: Response) => {
    if (!getResendConfig()) {
      res.status(503).json({
        error:
          'Email password resets are not switched on yet. Ask a moderator to set a temporary password for your account.',
      });
      return;
    }

    const emailCheck = normalizeRequiredEmail(req.body?.email);
    if (!emailCheck.ok) {
      res.status(400).json({ error: 'Enter a valid email address.' });
      return;
    }

    const genericMessage =
      'If an account matches that email, we sent a password reset link. Check your inbox and spam folder.';
    const now = Date.now();
    store.passwordResetTokens = store.passwordResetTokens.filter(
      (t) => new Date(t.expiresAt).getTime() > now,
    );

    const user = store.users.find(
      (u) => u.email && u.email.trim().toLowerCase() === emailCheck.value,
    );
    if (!user) {
      res.json({ ok: true, message: genericMessage });
      return;
    }

    const recent = store.passwordResetTokens.find(
      (t) => t.userId === user.id && now - new Date(t.createdAt).getTime() < 60_000,
    );
    if (recent) {
      res.json({ ok: true, message: genericMessage });
      return;
    }

    const rawToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = hashResetToken(rawToken);
    store.passwordResetTokens = store.passwordResetTokens.filter((t) => t.userId !== user.id);
    store.passwordResetTokens.push({
      id: `rst_${crypto.randomUUID()}`,
      userId: user.id,
      tokenHash,
      createdAt: new Date(now).toISOString(),
      expiresAt: new Date(now + 1000 * 60 * 30).toISOString(),
    });
    saveStore(store);

    const resetUrl = `${resolveAppBaseUrl(req)}/?resetToken=${encodeURIComponent(rawToken)}`;
    try {
      await sendPasswordResetEmail({
        to: user.email,
        username: user.username,
        resetUrl,
      });
    } catch (error) {
      console.error('Password reset email send error:', error);
    }

    res.json({ ok: true, message: genericMessage });
  });

  app.post('/api/auth/reset-password', (req: Request, res: Response) => {
    const rawToken = typeof req.body?.token === 'string' ? req.body.token.trim() : '';
    const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';

    if (rawToken.length < 32 || rawToken.length > 200) {
      res.status(400).json({ error: 'This password reset link is invalid or expired.' });
      return;
    }
    if (newPassword.length < 6 || newPassword.length > 128) {
      res.status(400).json({ error: 'New password must be at least 6 characters long.' });
      return;
    }

    const now = Date.now();
    store.passwordResetTokens = store.passwordResetTokens.filter(
      (t) => new Date(t.expiresAt).getTime() > now,
    );

    const submittedHash = Buffer.from(hashResetToken(rawToken), 'hex');
    const match = store.passwordResetTokens.find((t) => {
      const storedBuf = Buffer.from(t.tokenHash, 'hex');
      if (storedBuf.length !== submittedHash.length) return false;
      return crypto.timingSafeEqual(storedBuf, submittedHash);
    });

    if (!match) {
      res.status(400).json({ error: 'This password reset link is invalid or has expired.' });
      return;
    }

    const user = store.users.find((u) => u.id === match.userId);
    if (!user) {
      store.passwordResetTokens = store.passwordResetTokens.filter((t) => t.id !== match.id);
      saveStore(store);
      res.status(400).json({ error: 'Account not found for this reset link.' });
      return;
    }

    const { salt, hash } = hashPassword(newPassword);
    user.passwordSalt = salt;
    user.passwordHash = hash;
    store.passwordResetTokens = store.passwordResetTokens.filter((t) => t.userId !== user.id);

    for (const [token, rec] of sessions.entries()) {
      if (rec.userId === user.id && !rec.isAdmin) {
        sessions.delete(token);
      }
    }
    saveStore(store);

    const existing = getSessionFromRequest(req);
    const session = issueSession(user.id, existing?.isAdmin ?? false);
    if (existing) sessions.delete(existing.token);

    res.json({
      token: session.token,
      user: sanitizeUser(user),
      isAdmin: session.isAdmin,
    });
  });

  app.post('/api/auth/logout', (req: Request, res: Response) => {
    const session = getSessionFromRequest(req);
    if (session) sessions.delete(session.token);
    res.json({ ok: true });
  });

  app.patch('/api/auth/profile', (req: Request, res: Response) => {
    const session = getSessionFromRequest(req);
    if (!session?.userId) {
      res.status(401).json({ error: 'Sign in to update your student profile.' });
      return;
    }
    const user = store.users.find((u) => u.id === session.userId);
    if (!user) {
      res.status(401).json({ error: 'Account session expired. Please sign in again.' });
      return;
    }

    const campus = (typeof req.body?.campus === 'string' ? req.body.campus : user.campus) as ProfileCampus;
    const major = typeof req.body?.major === 'string' ? req.body.major.trim().slice(0, 60) : user.major;
    const battleTeamRaw = typeof req.body?.battleTeam === 'string' ? req.body.battleTeam.trim() : user.battleTeam;
    const bio = typeof req.body?.bio === 'string' ? req.body.bio.trim().slice(0, 160) : user.bio;
    const avatar = (typeof req.body?.avatar === 'string' ? req.body.avatar : user.avatar) as AvatarKey;

    if (!VALID_PROFILE_CAMPUSES.has(campus) || !VALID_AVATARS.has(avatar)) {
      res.status(400).json({ error: 'Invalid campus or avatar selection.' });
      return;
    }
    if (avatar in CHARACTER_UNLOCK_RULES) {
      const check = checkCharacterUnlock(user, avatar as CharacterKey);
      if (!check.ok) {
        res.status(403).json({ error: check.reason });
        return;
      }
    }
    if (containsBlockedContent(major) || containsBlockedContent(bio)) {
      res.status(400).json({ error: 'Please keep your profile copy warm and respectful.' });
      return;
    }

    const emailProvided = req.body !== null && typeof req.body === 'object' && 'email' in req.body;
    const emailCheck = emailProvided
      ? normalizeRequiredEmail(req.body.email)
      : { ok: true, value: user.email || '' };
    if (!emailCheck.ok) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    if (
      emailCheck.value &&
      store.users.some(
        (u) => u.id !== user.id && u.email && u.email.trim().toLowerCase() === emailCheck.value,
      )
    ) {
      res.status(409).json({ error: 'That email is already linked to another account.' });
      return;
    }

    user.email = emailCheck.value;
    user.campus = campus;
    user.major = major;
    user.battleTeam = VALID_BATTLE_TEAMS.has(battleTeamRaw) ? battleTeamRaw : user.battleTeam;
    user.bio = bio;
    user.avatar = avatar;

    for (const post of store.posts) {
      if (post.authorId === user.id) {
        post.authorAvatar = avatar;
        post.authorCampus = campus;
      }
      for (const comment of post.comments) {
        if (comment.authorId === user.id) comment.authorAvatar = avatar;
      }
    }

    saveStore(store);
    res.json({ user: sanitizeUser(user) });
  });

  // ==========================================
  // ADMIN MODERATION ROUTES
  // ==========================================
  app.get('/api/admin/status', (req: Request, res: Response) => {
    const session = getSessionFromRequest(req);
    res.json({
      mode: getAdminMode(),
      isAdmin: Boolean(session?.isAdmin),
    });
  });

  app.post('/api/admin/claim', (req: Request, res: Response) => {
    if (getAdminMode() !== 'unclaimed') {
      res.status(409).json({ error: 'Admin password is already configured.' });
      return;
    }
    const password = typeof req.body?.password === 'string' ? req.body.password.trim() : '';
    if (password.length < 6 || password.length > 128) {
      res.status(400).json({ error: 'Choose an admin password of at least 6 characters.' });
      return;
    }

    const { salt, hash } = hashPassword(password);
    store.adminCredential = { salt, hash, claimedAt: new Date().toISOString() };
    saveStore(store);

    const existing = getSessionFromRequest(req);
    const session = issueSession(existing?.userId ?? null, true);
    if (existing) sessions.delete(existing.token);

    res.status(201).json({ token: session.token, isAdmin: true });
  });

  app.post('/api/admin/login', (req: Request, res: Response) => {
    const password = typeof req.body?.password === 'string' ? req.body.password.trim() : '';
    if (!password) {
      res.status(400).json({ error: 'Enter the admin passcode.' });
      return;
    }

    const envPasscode = getConfiguredAdminPasscode();
    let authorized = false;

    if (envPasscode.length > 0) {
      authorized = timingSafeTextEqual(password, envPasscode);
    } else if (store.adminCredential) {
      authorized = verifyPassword(password, store.adminCredential.salt, store.adminCredential.hash);
    } else {
      res.status(409).json({ error: 'No admin password has been claimed yet.' });
      return;
    }

    if (!authorized) {
      res.status(401).json({ error: 'Incorrect moderator passcode.' });
      return;
    }

    const existing = getSessionFromRequest(req);
    const session = issueSession(existing?.userId ?? null, true);
    if (existing) sessions.delete(existing.token);

    res.json({ token: session.token, isAdmin: true });
  });

  app.post('/api/admin/logout', (req: Request, res: Response) => {
    const session = getSessionFromRequest(req);
    if (session) session.isAdmin = false;
    res.json({ isAdmin: false });
  });

  app.get('/api/admin/members', (req: Request, res: Response) => {
    const session = getSessionFromRequest(req);
    if (!session?.isAdmin) {
      res.status(403).json({ error: 'Moderator access required.' });
      return;
    }
    const postCounts = new Map<string, number>();
    for (const p of store.posts) {
      postCounts.set(p.authorId, (postCounts.get(p.authorId) ?? 0) + 1);
    }
    const members = [...store.users]
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .map((u) => ({
        id: u.id,
        username: u.username,
        email: u.email || '',
        campus: u.campus,
        battleTeam: u.battleTeam,
        avatar: u.avatar,
        postCount: postCounts.get(u.id) ?? 0,
        stampCount: u.passportStamps.length,
        createdAt: u.createdAt,
      }));
    res.json({
      members,
      announcements: store.announcements.slice(0, 20),
    });
  });

  app.post('/api/admin/message', (req: Request, res: Response) => {
    const session = getSessionFromRequest(req);
    if (!session?.isAdmin) {
      res.status(403).json({ error: 'Moderator access required.' });
      return;
    }

    const targetType = req.body?.targetType === 'user' ? 'user' : 'all';
    const targetUserId = typeof req.body?.targetUserId === 'string' ? req.body.targetUserId.trim() : '';
    const title = typeof req.body?.title === 'string' ? req.body.title.trim().slice(0, 60) : '';
    const message = typeof req.body?.message === 'string' ? req.body.message.trim().slice(0, 400) : '';

    if (message.length < 3) {
      res.status(400).json({ error: 'Write a short message (at least 3 characters).' });
      return;
    }
    if (containsBlockedContent(title) || containsBlockedContent(message)) {
      res.status(400).json({ error: 'Please keep announcements warm and respectful.' });
      return;
    }

    let recipients: StoredUser[] = [];
    let targetUsername: string | null = null;
    if (targetType === 'user') {
      const targetUser = store.users.find((u) => u.id === targetUserId);
      if (!targetUser) {
        res.status(404).json({ error: 'Member not found.' });
        return;
      }
      recipients = [targetUser];
      targetUsername = targetUser.username;
    } else {
      recipients = store.users;
      if (recipients.length === 0) {
        res.status(400).json({ error: 'No registered student accounts to message yet.' });
        return;
      }
    }

    const fullText = title ? `${title}: ${message}` : message;
    for (const recipient of recipients) {
      pushNotification(recipient, {
        type: 'announcement',
        postId: null,
        actorName: 'Moderator',
        message: fullText,
      });
    }

    const record: StoredAnnouncement = {
      id: `ann_${crypto.randomUUID()}`,
      title,
      message,
      targetType,
      targetUsername,
      recipientCount: recipients.length,
      createdAt: new Date().toISOString(),
    };
    store.announcements.unshift(record);
    if (store.announcements.length > 30) {
      store.announcements = store.announcements.slice(0, 30);
    }
    saveStore(store);

    res.status(201).json({
      announcement: record,
      recipientCount: recipients.length,
      announcements: store.announcements.slice(0, 20),
    });
  });

  app.delete('/api/admin/announcements/:id', (req: Request, res: Response) => {
    const session = getSessionFromRequest(req);
    if (!session?.isAdmin) {
      res.status(403).json({ error: 'Moderator access required.' });
      return;
    }
    const id = req.params.id;
    const before = store.announcements.length;
    store.announcements = store.announcements.filter((a) => a.id !== id);
    if (store.announcements.length === before) {
      res.status(404).json({ error: 'Announcement not found.' });
      return;
    }
    saveStore(store);
    res.json({ announcements: store.announcements.slice(0, 20) });
  });

  // ==========================================
  // PUBLIC ANNOUNCEMENTS & EVENTS
  // ==========================================
  app.get('/api/announcements', (_req: Request, res: Response) => {
    res.json({ announcements: getPublicAnnouncements() });
  });

  app.post('/api/announcements', (req: Request, res: Response) => {
    const session = getSessionFromRequest(req);
    if (!session?.isAdmin) {
      res.status(403).json({ error: 'Moderator access required.' });
      return;
    }

    const title = typeof req.body?.title === 'string' ? req.body.title.trim().slice(0, 80) : '';
    const message = typeof req.body?.message === 'string' ? req.body.message.trim().slice(0, 600) : '';
    const rawCategory = req.body?.category;
    const category: AnnouncementCategory = VALID_ANNOUNCEMENT_CATEGORIES.has(rawCategory)
      ? rawCategory
      : 'update';
    const eventDate =
      typeof req.body?.eventDate === 'string' ? req.body.eventDate.trim().slice(0, 60) : '';
    const eventLocation =
      typeof req.body?.eventLocation === 'string'
        ? req.body.eventLocation.trim().slice(0, 100)
        : '';
    const image = typeof req.body?.image === 'string' ? req.body.image.trim() : '';
    const pinned = Boolean(req.body?.pinned);
    const notifyMembers = req.body?.notifyMembers !== false;

    if (title.length < 2) {
      res.status(400).json({ error: 'Add a short title for the announcement.' });
      return;
    }
    if (message.length < 3) {
      res.status(400).json({ error: 'Write a brief announcement message.' });
      return;
    }
    if (
      containsBlockedContent(title) ||
      containsBlockedContent(message) ||
      containsBlockedContent(eventLocation)
    ) {
      res.status(400).json({ error: 'Please keep announcements warm and respectful.' });
      return;
    }
    if (image && !isValidPostImage(image)) {
      res.status(400).json({ error: 'Invalid announcement image.' });
      return;
    }

    let notifiedCount = 0;
    if (notifyMembers && store.users.length > 0) {
      for (const recipient of store.users) {
        pushNotification(recipient, {
          type: 'announcement',
          postId: null,
          actorName: 'Moderator',
          message: `${title}: ${message}`.slice(0, 220),
        });
        notifiedCount += 1;
      }
    }

    const record: StoredAnnouncement = {
      id: `ann_${crypto.randomUUID()}`,
      title,
      message,
      targetType: 'all',
      targetUsername: null,
      recipientCount: notifiedCount,
      category,
      eventDate,
      eventLocation,
      image,
      pinned,
      isPublic: true,
      createdAt: new Date().toISOString(),
    };
    store.announcements.unshift(record);
    if (store.announcements.length > 50) {
      store.announcements = store.announcements.slice(0, 50);
    }
    saveStore(store);

    const publicRecord = {
      id: record.id,
      title: record.title,
      message: record.message,
      category,
      eventDate,
      eventLocation,
      image,
      pinned,
      createdAt: record.createdAt,
    };

    res.status(201).json({
      announcement: publicRecord,
      announcements: getPublicAnnouncements(),
      notifiedCount,
    });
  });

  app.patch('/api/announcements/:id', (req: Request, res: Response) => {
    const session = getSessionFromRequest(req);
    if (!session?.isAdmin) {
      res.status(403).json({ error: 'Moderator access required.' });
      return;
    }
    const target = store.announcements.find((a) => a.id === req.params.id);
    if (!target) {
      res.status(404).json({ error: 'Announcement not found.' });
      return;
    }
    target.pinned = Boolean(req.body?.pinned);
    saveStore(store);
    res.json({ announcements: getPublicAnnouncements() });
  });

  // ==========================================
  // PUBLIC STUDENT PROFILES
  // ==========================================
  app.get('/api/users/:username/profile', (req: Request, res: Response) => {
    const usernameLower = String(req.params.username || '').trim().toLowerCase();
    const user = store.users.find((u) => u.usernameLower === usernameLower);
    if (!user) {
      res.status(404).json({ error: 'Student profile not found.' });
      return;
    }
    const postCount = store.posts.filter((p) => p.authorId === user.id).length;
    const stampCount = user.passportStamps.length;
    const triedCount = user.savedDrinks.filter((d) => d.tried).length;
    const mysteryCount = user.discoveredMysteryIds.length;
    res.json({
      profile: {
        username: user.username,
        campus: user.campus,
        major: user.major,
        battleTeam: user.battleTeam,
        bio: user.bio,
        avatar: user.avatar,
        postCount,
        stamps: user.passportStamps,
        unlockStats: { stampCount, triedCount, mysteryCount },
        weeklyStreak: computeWeeklyStreakView(user.weeklyStreak),
        createdAt: user.createdAt,
      },
    });
  });

  // ==========================================
  // MODERATOR: STAMP PROOFS, PASSWORD RESET & REPORTS
  // ==========================================
  app.get('/api/admin/stamps', (req: Request, res: Response) => {
    const session = getSessionFromRequest(req);
    if (!session?.isAdmin) {
      res.status(403).json({ error: 'Moderator access required.' });
      return;
    }
    const proofs = store.users
      .flatMap((u) =>
        u.passportStamps
          .filter((s) => typeof s.proofImage === 'string' && s.proofImage.length > 0)
          .map((s) => ({
            userId: u.id,
            username: u.username,
            userAvatar: u.avatar,
            spotKey: s.spotKey,
            visitCount: s.visitCount,
            proofImage: s.proofImage as string,
            proofNote: s.proofNote || '',
            lastVisitedAt: s.lastVisitedAt,
          }))
      )
      .sort((a, b) => new Date(b.lastVisitedAt).getTime() - new Date(a.lastVisitedAt).getTime());

    res.json({ proofs });
  });

  app.delete('/api/admin/stamps/:userId/:spotKey', (req: Request, res: Response) => {
    const session = getSessionFromRequest(req);
    if (!session?.isAdmin) {
      res.status(403).json({ error: 'Moderator access required.' });
      return;
    }
    const user = store.users.find((u) => u.id === req.params.userId);
    if (!user) {
      res.status(404).json({ error: 'Member not found.' });
      return;
    }
    const spotKey = String(req.params.spotKey || '').trim();
    const before = user.passportStamps.length;
    user.passportStamps = user.passportStamps.filter((s) => s.spotKey !== spotKey);
    if (user.passportStamps.length === before) {
      res.status(404).json({ error: 'Stamp not found.' });
      return;
    }
    saveStore(store);
    res.json({ removed: true });
  });

  app.post('/api/admin/users/:userId/reset-password', (req: Request, res: Response) => {
    const session = getSessionFromRequest(req);
    if (!session?.isAdmin) {
      res.status(403).json({ error: 'Moderator access required.' });
      return;
    }
    const user = store.users.find((u) => u.id === req.params.userId);
    if (!user) {
      res.status(404).json({ error: 'Member not found.' });
      return;
    }
    const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';
    if (newPassword.length < 6) {
      res.status(400).json({ error: 'Temporary password must be at least 6 characters.' });
      return;
    }
    const { salt, hash } = hashPassword(newPassword);
    user.passwordSalt = salt;
    user.passwordHash = hash;
    for (const [token, rec] of sessions.entries()) {
      if (rec.userId === user.id && !rec.isAdmin) {
        sessions.delete(token);
      }
    }
    saveStore(store);
    res.json({ ok: true, username: user.username });
  });

  app.post('/api/posts/:id/report', (req: Request, res: Response) => {
    const session = getSessionFromRequest(req);
    if (!session?.userId) {
      res.status(401).json({ error: 'Sign in to report a post.' });
      return;
    }
    const reporter = store.users.find((u) => u.id === session.userId);
    if (!reporter) {
      res.status(401).json({ error: 'Account session expired.' });
      return;
    }
    const post = store.posts.find((p) => p.id === req.params.id);
    if (!post) {
      res.status(404).json({ error: 'Post not found.' });
      return;
    }
    const duplicate = store.reports.find(
      (r) => r.postId === post.id && r.reporterId === reporter.id
    );
    if (duplicate) {
      res.json({ reportId: duplicate.id, alreadyReported: true });
      return;
    }
    const rawReason = typeof req.body?.reason === 'string' ? req.body.reason.trim().slice(0, 200) : '';
    const reason = rawReason || 'Flagged for moderator review';
    const report: StoredPostReport = {
      id: `rpt_${crypto.randomUUID()}`,
      postId: post.id,
      postLocation: post.location,
      postAuthor: post.author,
      reporterId: reporter.id,
      reporterUsername: reporter.username,
      reason,
      createdAt: new Date().toISOString(),
    };
    store.reports.unshift(report);
    if (store.reports.length > 100) {
      store.reports = store.reports.slice(0, 100);
    }
    saveStore(store);
    res.status(201).json({ reportId: report.id });
  });

  app.get('/api/admin/reports', (req: Request, res: Response) => {
    const session = getSessionFromRequest(req);
    if (!session?.isAdmin) {
      res.status(403).json({ error: 'Moderator access required.' });
      return;
    }
    res.json({
      reports: store.reports.map((r) => ({
        id: r.id,
        postId: r.postId,
        postLocation: r.postLocation,
        postAuthor: r.postAuthor,
        reporterUsername: r.reporterUsername,
        reason: r.reason,
        createdAt: r.createdAt,
      })),
    });
  });

  app.delete('/api/admin/reports/:id', (req: Request, res: Response) => {
    const session = getSessionFromRequest(req);
    if (!session?.isAdmin) {
      res.status(403).json({ error: 'Moderator access required.' });
      return;
    }
    const before = store.reports.length;
    store.reports = store.reports.filter((r) => r.id !== req.params.id);
    if (store.reports.length === before) {
      res.status(404).json({ error: 'Report not found.' });
      return;
    }
    saveStore(store);
    res.json({ removed: true });
  });

  // ==========================================
  // COMMUNITY POSTS, WEEKLY PROMPT & COMMENTS
  // ==========================================
  app.get('/api/posts', (req: Request, res: Response) => {
    if (ensureWeeklyPromptPost(store)) {
      saveStore(store);
    }
    const session = getSessionFromRequest(req);
    const viewerUserId = session?.userId ?? null;
    res.json({
      posts: store.posts.map((p) => sanitizePost(p, viewerUserId)),
    });
  });

  app.post('/api/posts', (req: Request, res: Response) => {
    const session = getSessionFromRequest(req);
    if (!session?.userId) {
      res.status(401).json({ error: 'Create or sign into a student account to share a spot.' });
      return;
    }
    const user = store.users.find((u) => u.id === session.userId);
    if (!user) {
      res.status(401).json({ error: 'Please sign in again to post.' });
      return;
    }

    const category = req.body?.category as PostCategory;
    const campus = req.body?.campus as PostCampus;
    const location = typeof req.body?.location === 'string' ? req.body.location.trim() : '';
    const mapUrl = typeof req.body?.mapUrl === 'string' ? req.body.mapUrl.trim() : '';
    const image = typeof req.body?.image === 'string' ? req.body.image.trim() : '';
    const content = typeof req.body?.content === 'string' ? req.body.content.trim() : '';

    if (!VALID_CATEGORIES.has(category) || category === 'Weekly Prompt') {
      res.status(400).json({ error: 'Select a valid category.' });
      return;
    }
    if (!VALID_POST_CAMPUSES.has(campus)) {
      res.status(400).json({ error: 'Select a valid campus area.' });
      return;
    }
    if (!location || location.length > 120) {
      res.status(400).json({ error: 'Building or spot name must be between 1 and 120 characters.' });
      return;
    }
    if (!content || content.length > 1200) {
      res.status(400).json({ error: 'Review must be between 1 and 1,200 characters.' });
      return;
    }
    if (containsBlockedContent(location) || containsBlockedContent(content)) {
      res.status(400).json({ error: 'Please keep reviews warm, helpful, and respectful.' });
      return;
    }
    if (!isValidHttpUrl(mapUrl)) {
      res.status(400).json({ error: 'Google Maps link must start with http:// or https://.' });
      return;
    }
    if (!isValidPostImage(image)) {
      res.status(400).json({ error: 'Uploaded photo must be a compressed JPEG, PNG, or WebP image.' });
      return;
    }

    const rawSticker = req.body?.characterSticker;
    let characterSticker: CharacterKey | null = null;
    if (typeof rawSticker === 'string' && rawSticker.trim() !== '') {
      const candidate = rawSticker.trim() as CharacterKey;
      if (!(candidate in CHARACTER_UNLOCK_RULES)) {
        res.status(400).json({ error: 'Invalid character sticker selection.' });
        return;
      }
      const check = checkCharacterUnlock(user, candidate);
      if (!check.ok) {
        res.status(403).json({ error: check.reason });
        return;
      }
      if (image) characterSticker = candidate;
    }

    const rawPosition =
      typeof req.body?.stickerPosition === 'string' ? req.body.stickerPosition : 'bottom-right';
    const stickerPosition: StickerPosition = VALID_STICKER_POSITIONS.has(rawPosition as StickerPosition)
      ? (rawPosition as StickerPosition)
      : 'bottom-right';

    const newPost: StoredPost = {
      id: `post_${crypto.randomUUID()}`,
      authorId: user.id,
      author: user.username,
      authorAvatar: user.avatar,
      authorCampus: user.campus,
      category,
      campus,
      location,
      mapUrl,
      image,
      characterSticker,
      stickerPosition,
      content,
      likedBy: [user.id],
      comments: [],
      createdAt: new Date().toISOString(),
    };

    store.posts.unshift(newPost);
    saveStore(store);

    res.status(201).json({ post: sanitizePost(newPost, user.id) });
  });

  app.patch('/api/posts/:id', (req: Request, res: Response) => {
    const session = getSessionFromRequest(req);
    if (!session || (!session.userId && !session.isAdmin)) {
      res.status(401).json({ error: 'Sign in to edit posts.' });
      return;
    }

    const post = store.posts.find((p) => p.id === req.params.id);
    if (!post) {
      res.status(404).json({ error: 'Post not found.' });
      return;
    }
    if (!session.isAdmin && post.authorId !== session.userId) {
      res.status(403).json({ error: 'You can only edit your own posts.' });
      return;
    }

    const category = (req.body?.category ?? post.category) as PostCategory;
    const campus = (req.body?.campus ?? post.campus) as PostCampus;
    const location = typeof req.body?.location === 'string' ? req.body.location.trim() : post.location;
    const mapUrl = typeof req.body?.mapUrl === 'string' ? req.body.mapUrl.trim() : post.mapUrl;
    const image = typeof req.body?.image === 'string' ? req.body.image.trim() : post.image;
    const content = typeof req.body?.content === 'string' ? req.body.content.trim() : post.content;

    if (!VALID_CATEGORIES.has(category) || !VALID_POST_CAMPUSES.has(campus)) {
      res.status(400).json({ error: 'Invalid category or campus area.' });
      return;
    }
    if (!location || location.length > 120 || !content || content.length > 1200) {
      res.status(400).json({ error: 'Location and review text cannot be empty or exceed limits.' });
      return;
    }
    if (containsBlockedContent(location) || containsBlockedContent(content)) {
      res.status(400).json({ error: 'Please keep reviews warm, helpful, and respectful.' });
      return;
    }
    if (!isValidHttpUrl(mapUrl) || !isValidPostImage(image)) {
      res.status(400).json({ error: 'Invalid Maps link or photo format.' });
      return;
    }

    let nextSticker: CharacterKey | null = post.characterSticker ?? null;
    if (req.body && 'characterSticker' in req.body) {
      const rawSticker = req.body.characterSticker;
      if (rawSticker === null || rawSticker === '') {
        nextSticker = null;
      } else if (typeof rawSticker === 'string' && rawSticker.trim() in CHARACTER_UNLOCK_RULES) {
        const candidate = rawSticker.trim() as CharacterKey;
        const unchanged = candidate === post.characterSticker;
        const actingUser = session.userId ? store.users.find((u) => u.id === session.userId) : null;
        if (!unchanged && !session.isAdmin && actingUser) {
          const check = checkCharacterUnlock(actingUser, candidate);
          if (!check.ok) {
            res.status(403).json({ error: check.reason });
            return;
          }
        } else if (!unchanged && !session.isAdmin) {
          res.status(403).json({ error: 'Sign in to use that character sticker.' });
          return;
        }
        nextSticker = image ? candidate : null;
      } else {
        res.status(400).json({ error: 'Invalid character sticker selection.' });
        return;
      }
    } else if (!image) {
      nextSticker = null;
    }

    const rawPos =
      typeof req.body?.stickerPosition === 'string'
        ? req.body.stickerPosition
        : (post.stickerPosition ?? 'bottom-right');
    const nextPosition: StickerPosition = VALID_STICKER_POSITIONS.has(rawPos as StickerPosition)
      ? (rawPos as StickerPosition)
      : 'bottom-right';

    post.category = category;
    post.campus = campus;
    post.location = location;
    post.mapUrl = mapUrl;
    post.image = image;
    post.characterSticker = nextSticker;
    post.stickerPosition = nextPosition;
    post.content = content;
    post.updatedAt = new Date().toISOString();

    saveStore(store);
    res.json({ post: sanitizePost(post, session.userId) });
  });

  app.delete('/api/posts/:id', (req: Request, res: Response) => {
    const session = getSessionFromRequest(req);
    if (!session || (!session.userId && !session.isAdmin)) {
      res.status(401).json({ error: 'Sign in to remove posts.' });
      return;
    }

    const index = store.posts.findIndex((p) => p.id === req.params.id);
    if (index === -1) {
      res.status(404).json({ error: 'Post not found.' });
      return;
    }
    const post = store.posts[index];
    if (!session.isAdmin && post.authorId !== session.userId) {
      res.status(403).json({ error: 'You can only delete your own posts.' });
      return;
    }

    store.posts.splice(index, 1);
    saveStore(store);
    res.json({ ok: true });
  });

  app.post('/api/posts/:id/like', (req: Request, res: Response) => {
    const session = getSessionFromRequest(req);
    if (!session?.userId) {
      res.status(401).json({ error: 'Sign in to like posts.' });
      return;
    }

    const post = store.posts.find((p) => p.id === req.params.id);
    if (!post) {
      res.status(404).json({ error: 'Post not found.' });
      return;
    }

    const idx = post.likedBy.indexOf(session.userId);
    if (idx === -1) post.likedBy.push(session.userId);
    else post.likedBy.splice(idx, 1);

    saveStore(store);
    res.json({ post: sanitizePost(post, session.userId) });
  });

  app.post('/api/posts/:id/comments', (req: Request, res: Response) => {
    const session = getSessionFromRequest(req);
    if (!session?.userId) {
      res.status(401).json({ error: 'Sign in to leave a comment.' });
      return;
    }
    const user = store.users.find((u) => u.id === session.userId);
    if (!user) {
      res.status(401).json({ error: 'Please sign in again.' });
      return;
    }

    const post = store.posts.find((p) => p.id === req.params.id);
    if (!post) {
      res.status(404).json({ error: 'Post not found.' });
      return;
    }

    const text = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
    if (!text || text.length > 500) {
      res.status(400).json({ error: 'Comment must be between 1 and 500 characters.' });
      return;
    }
    if (containsBlockedContent(text)) {
      res.status(400).json({ error: 'Please keep comments positive and respectful.' });
      return;
    }

    const existingParticipantIds = new Set(post.comments.map((c) => c.authorId));

    post.comments.push({
      id: `cmt_${crypto.randomUUID()}`,
      authorId: user.id,
      author: user.username,
      authorAvatar: user.avatar,
      text,
      createdAt: new Date().toISOString(),
    });

    // Notify post author & previous commenters in this thread
    const notifiedIds = new Set<string>();
    const snippet = text.length > 68 ? `${text.slice(0, 68)}…` : text;
    if (post.authorId !== user.id) {
      const owner = store.users.find((u) => u.id === post.authorId);
      if (owner) {
        pushNotification(owner, {
          type: 'reply',
          postId: post.id,
          actorName: user.username,
          message: `${user.username} replied on "${post.location}": ${snippet}`,
        });
        notifiedIds.add(owner.id);
      }
    }
    for (const participantId of existingParticipantIds) {
      if (participantId === user.id || notifiedIds.has(participantId)) continue;
      const participant = store.users.find((u) => u.id === participantId);
      if (participant) {
        pushNotification(participant, {
          type: 'reply',
          postId: post.id,
          actorName: user.username,
          message: `${user.username} also replied in "${post.location}": ${snippet}`,
        });
      }
    }

    saveStore(store);
    res.status(201).json({ post: sanitizePost(post, user.id) });
  });

  app.delete('/api/posts/:id/comments/:commentId', (req: Request, res: Response) => {
    const session = getSessionFromRequest(req);
    if (!session || (!session.userId && !session.isAdmin)) {
      res.status(401).json({ error: 'Sign in to delete comments.' });
      return;
    }

    const post = store.posts.find((p) => p.id === req.params.id);
    if (!post) {
      res.status(404).json({ error: 'Post not found.' });
      return;
    }

    const commentIndex = post.comments.findIndex((c) => c.id === req.params.commentId);
    if (commentIndex === -1) {
      res.status(404).json({ error: 'Comment not found.' });
      return;
    }

    const comment = post.comments[commentIndex];
    const canDelete =
      session.isAdmin || comment.authorId === session.userId || post.authorId === session.userId;

    if (!canDelete) {
      res.status(403).json({ error: 'You can only delete your own comments.' });
      return;
    }

    post.comments.splice(commentIndex, 1);
    saveStore(store);
    res.json({ post: sanitizePost(post, session.userId) });
  });

  // ==========================================
  // LIVE STUDY SPOT STATUS CHECK-INS
  // ==========================================
  app.get('/api/status', (_req: Request, res: Response) => {
    res.json({ statuses: getAllSpotStatuses() });
  });

  app.post('/api/status', (req: Request, res: Response) => {
    const session = getSessionFromRequest(req);
    if (!session?.userId) {
      res.status(401).json({ error: 'Sign in to check in and earn a passport stamp.' });
      return;
    }
    const user = store.users.find((u) => u.id === session.userId);
    if (!user) {
      res.status(401).json({ error: 'Account session expired.' });
      return;
    }

    const location = typeof req.body?.location === 'string' ? req.body.location.trim().slice(0, 120) : '';
    const campus = (req.body?.campus || 'Main Campus') as PostCampus;
    const status = req.body?.status as SpotStatusKind;

    if (!location) {
      res.status(400).json({ error: 'Spot name is required.' });
      return;
    }
    if (!VALID_POST_CAMPUSES.has(campus)) {
      res.status(400).json({ error: 'Invalid campus.' });
      return;
    }
    if (!VALID_STATUSES.has(status)) {
      res.status(400).json({ error: 'Invalid status value.' });
      return;
    }

    const spotKey = normalizeSpotKey(location);
    const checkIn: StoredCheckIn = {
      id: `chk_${crypto.randomUUID()}`,
      spotKey,
      location,
      campus,
      status,
      userId: user.id,
      username: user.username,
      createdAt: new Date().toISOString(),
    };
    store.checkIns.unshift(checkIn);
    if (store.checkIns.length > 300) {
      store.checkIns = store.checkIns.slice(0, 300);
    }

    const earnedStamp: StoredStamp | null = null;

    recordWeeklyActivity(user);
    saveStore(store);

    res.status(201).json({
      summary: getSpotStatusSummary(spotKey),
      statuses: getAllSpotStatuses(),
      passportStamps: user.passportStamps,
      earnedStamp,
      weeklyStreak: computeWeeklyStreakView(user.weeklyStreak),
      battles: buildCampusBattles(user),
    });
  });

  // ==========================================
  // DAILY DECK (4 REGULAR + 1 MYSTERY CARD / DAY)
  // ==========================================
  app.get('/api/daily-deck', (req: Request, res: Response) => {
    const todayKey = getTodayDateKey();
    const mysteryId = getDailyMysteryId(todayKey);
    const regularIds = getDailyDrinkIds(todayKey, 4);
    const guestDeck = {
      dateKey: todayKey,
      drinkIds: [...regularIds.slice(0, 2), mysteryId, ...regularIds.slice(2)],
      mysteryId,
      mysteryRevealed: false,
      swipedIds: [],
      likedIds: [],
      tomorrowTeaserHint: getTomorrowTeaserHint(todayKey),
    };
    const session = getSessionFromRequest(req);
    if (!session?.userId) {
      res.json({ deck: guestDeck, discoveredMysteryIds: [] });
      return;
    }
    const user = store.users.find((u) => u.id === session.userId);
    if (!user) {
      res.json({ deck: guestDeck, discoveredMysteryIds: [] });
      return;
    }
    const deck = ensureUserDailyDeck(user);
    res.json({
      deck: {
        ...deck,
        tomorrowTeaserHint: getTomorrowTeaserHint(todayKey),
      },
      discoveredMysteryIds: user.discoveredMysteryIds,
    });
  });

  app.post('/api/daily-deck/reveal', (req: Request, res: Response) => {
    const session = getSessionFromRequest(req);
    if (!session?.userId) {
      res.status(401).json({ error: 'Sign in to unwrap and save your rare mystery card.' });
      return;
    }
    const user = store.users.find((u) => u.id === session.userId);
    if (!user) {
      res.status(401).json({ error: 'Account session expired.' });
      return;
    }
    const deck = ensureUserDailyDeck(user);
    deck.mysteryRevealed = true;
    if (deck.mysteryId && VALID_MYSTERY_IDS.has(deck.mysteryId)) {
      if (!user.discoveredMysteryIds.includes(deck.mysteryId)) {
        user.discoveredMysteryIds.push(deck.mysteryId);
      }
    }
    recordWeeklyActivity(user);
    saveStore(store);
    res.json({
      deck: {
        ...deck,
        tomorrowTeaserHint: getTomorrowTeaserHint(deck.dateKey),
      },
      discoveredMysteryIds: user.discoveredMysteryIds,
    });
  });

  app.post('/api/daily-deck/swipe', (req: Request, res: Response) => {
    const session = getSessionFromRequest(req);
    if (!session?.userId) {
      res.status(401).json({ error: 'Sign in to save your daily deck progress.' });
      return;
    }
    const user = store.users.find((u) => u.id === session.userId);
    if (!user) {
      res.status(401).json({ error: 'Account session expired.' });
      return;
    }

    const drinkId = typeof req.body?.drinkId === 'string' ? req.body.drinkId.trim() : '';
    const direction = req.body?.direction === 'right' ? 'right' : 'left';
    if (!VALID_DRINK_IDS.has(drinkId)) {
      res.status(400).json({ error: 'Unknown drink.' });
      return;
    }

    const deck = ensureUserDailyDeck(user);
    if (drinkId === deck.mysteryId) {
      deck.mysteryRevealed = true;
      if (VALID_MYSTERY_IDS.has(drinkId) && !user.discoveredMysteryIds.includes(drinkId)) {
        user.discoveredMysteryIds.push(drinkId);
      }
    }
    if (!deck.swipedIds.includes(drinkId)) {
      deck.swipedIds.push(drinkId);
    }
    if (direction === 'right') {
      if (!deck.likedIds.includes(drinkId)) {
        deck.likedIds.push(drinkId);
      }
      if (!user.savedDrinks.some((d) => d.drinkId === drinkId)) {
        user.savedDrinks.unshift({
          drinkId,
          savedAt: new Date().toISOString(),
          tried: false,
          rating: null,
          note: '',
          triedAt: null,
        });
        user.matchedDrinkIds = user.savedDrinks.map((d) => d.drinkId);
      }
    }

    recordWeeklyActivity(user);
    saveStore(store);
    res.json({
      deck: {
        ...deck,
        tomorrowTeaserHint: getTomorrowTeaserHint(deck.dateKey),
      },
      savedDrinks: user.savedDrinks,
      weeklyStreak: computeWeeklyStreakView(user.weeklyStreak),
    });
  });

  // ==========================================
  // THIS OR THAT (DAILY 3-SECOND POLL)
  // ==========================================
  app.get('/api/daily-poll', (req: Request, res: Response) => {
    const session = getSessionFromRequest(req);
    const guestId =
      typeof req.query.voterId === 'string' && /^[A-Za-z0-9_-]{8,64}$/.test(req.query.voterId)
        ? `g:${req.query.voterId}`
        : null;
    const voterKey = session?.userId ? `u:${session.userId}` : guestId;
    res.json({ poll: buildDailyPollState(voterKey) });
  });

  app.post('/api/daily-poll/vote', (req: Request, res: Response) => {
    const session = getSessionFromRequest(req);
    const rawChoice = req.body?.choice;
    if (rawChoice !== 'a' && rawChoice !== 'b') {
      res.status(400).json({ error: 'Choose one of the two options.' });
      return;
    }
    const rawGuest =
      typeof req.body?.voterId === 'string' && /^[A-Za-z0-9_-]{8,64}$/.test(req.body.voterId)
        ? `g:${req.body.voterId}`
        : null;
    const voterKey = session?.userId ? `u:${session.userId}` : rawGuest;
    if (!voterKey) {
      res.status(400).json({ error: 'Unable to record vote. Please refresh and try again.' });
      return;
    }

    const dateKey = getTodayDateKey();
    if (!store.dailyPollVotes[dateKey]) {
      store.dailyPollVotes[dateKey] = {};
    }
    store.dailyPollVotes[dateKey][voterKey] = rawChoice;

    if (session?.userId) {
      const user = store.users.find((u) => u.id === session.userId);
      if (user) recordWeeklyActivity(user);
    }

    saveStore(store);
    res.json({ poll: buildDailyPollState(voterKey) });
  });

  // ==========================================
  // CAMPUS BATTLES & WEEKLY STREAK
  // ==========================================
  app.get('/api/battles', (req: Request, res: Response) => {
    const session = getSessionFromRequest(req);
    const viewerUser = session?.userId ? store.users.find((u) => u.id === session.userId) || null : null;
    res.json({ battles: buildCampusBattles(viewerUser) });
  });

  app.post('/api/battles/team', (req: Request, res: Response) => {
    const session = getSessionFromRequest(req);
    if (!session?.userId) {
      res.status(401).json({ error: 'Sign in to join a campus battle team.' });
      return;
    }
    const user = store.users.find((u) => u.id === session.userId);
    if (!user) {
      res.status(401).json({ error: 'Account session expired.' });
      return;
    }
    const team = typeof req.body?.battleTeam === 'string' ? req.body.battleTeam.trim() : '';
    if (!VALID_BATTLE_TEAMS.has(team)) {
      res.status(400).json({ error: 'Select a valid major team.' });
      return;
    }
    user.battleTeam = team;
    saveStore(store);
    res.json({
      user: sanitizeUser(user),
      battles: buildCampusBattles(user),
    });
  });

  app.get('/api/streak', (req: Request, res: Response) => {
    const session = getSessionFromRequest(req);
    if (!session?.userId) {
      res.json({ streak: computeWeeklyStreakView(null) });
      return;
    }
    const user = store.users.find((u) => u.id === session.userId);
    res.json({ streak: computeWeeklyStreakView(user ? user.weeklyStreak : null) });
  });

  // ==========================================
  // MATCHA BEANS, DAILY SPIN WHEEL & QUESTS
  // ==========================================
  const SPIN_PRIZES = [
    { label: '+25 Beans', beans: 25, dare: null },
    { label: '+50 Beans', beans: 50, dare: null },
    { label: '+75 Beans', beans: 75, dare: 'Order Dare: Try your next iced latte with oat milk!' },
    { label: '+40 Beans', beans: 40, dare: 'Study Dare: Grab a window seat at JPL for 25 min!' },
    { label: '+150 Jackpot!', beans: 150, dare: null },
    { label: '+60 Beans', beans: 60, dare: 'Menu Dare: Try the January Pistachio Shaken or Salted Maple!' },
  ];

  app.get('/api/progress', (req: Request, res: Response) => {
    const session = getSessionFromRequest(req);
    if (!session?.userId) {
      res.json({
        progress: {
          beans: 0,
          lastSpinDateKey: null,
          lastSpinRewardLabel: null,
          lastQuestBonusDateKey: null,
        },
      });
      return;
    }
    const user = store.users.find((u) => u.id === session.userId);
    if (!user) {
      res.status(401).json({ error: 'Account session expired.' });
      return;
    }
    res.json({
      progress: {
        beans: user.beans,
        lastSpinDateKey: user.lastSpinDateKey,
        lastSpinRewardLabel: user.lastSpinRewardLabel,
        lastQuestBonusDateKey: user.lastQuestBonusDateKey,
      },
    });
  });

  app.post('/api/daily-spin', (req: Request, res: Response) => {
    const session = getSessionFromRequest(req);
    if (!session?.userId) {
      res.status(401).json({ error: 'Sign in to spin and keep your Matcha Beans.' });
      return;
    }
    const user = store.users.find((u) => u.id === session.userId);
    if (!user) {
      res.status(401).json({ error: 'Account session expired.' });
      return;
    }

    const todayKey = getTodayDateKey();
    if (user.lastSpinDateKey === todayKey) {
      res.status(409).json({ error: 'You already used today’s free spin. Come back tomorrow!' });
      return;
    }

    const prizeIndex = crypto.randomInt(0, SPIN_PRIZES.length);
    const prize = SPIN_PRIZES[prizeIndex];
    user.beans += prize.beans;
    user.lastSpinDateKey = todayKey;
    user.lastSpinRewardLabel = prize.label;
    recordWeeklyActivity(user);
    saveStore(store);

    res.json({
      prizeIndex,
      label: prize.label,
      beansAwarded: prize.beans,
      dare: prize.dare,
      beans: user.beans,
      lastSpinDateKey: user.lastSpinDateKey,
      lastSpinRewardLabel: user.lastSpinRewardLabel,
      weeklyStreak: computeWeeklyStreakView(user.weeklyStreak),
    });
  });

  app.post('/api/quests/claim', (req: Request, res: Response) => {
    const session = getSessionFromRequest(req);
    if (!session?.userId) {
      res.status(401).json({ error: 'Sign in to claim your daily quest bonus.' });
      return;
    }
    const user = store.users.find((u) => u.id === session.userId);
    if (!user) {
      res.status(401).json({ error: 'Account session expired.' });
      return;
    }

    const todayKey = getTodayDateKey();
    if (user.lastQuestBonusDateKey === todayKey) {
      res.status(409).json({ error: 'Daily quest bonus already claimed today.' });
      return;
    }

    const deck = ensureUserDailyDeck(user);
    const pollVotes = store.dailyPollVotes[todayKey] || {};
    const swipedEnough = deck.swipedIds.length >= 3;
    const mysteryDone = Boolean(deck.mysteryRevealed);
    const pollDone = Boolean(pollVotes[`u:${user.id}`]);
    if (!swipedEnough || !mysteryDone || !pollDone) {
      res.status(400).json({ error: 'Complete all 3 daily quests first to claim your bonus.' });
      return;
    }

    user.beans += 50;
    user.lastQuestBonusDateKey = todayKey;
    recordWeeklyActivity(user);
    saveStore(store);
    res.json({
      progress: {
        beans: user.beans,
        lastSpinDateKey: user.lastSpinDateKey,
        lastSpinRewardLabel: user.lastSpinRewardLabel,
        lastQuestBonusDateKey: user.lastQuestBonusDateKey,
      },
      beansAwarded: 50,
    });
  });

  // ==========================================
  // WANT TO TRY LIST & RATINGS ("DID YOU TRY IT?")
  // ==========================================
  app.get('/api/matches', (req: Request, res: Response) => {
    const session = getSessionFromRequest(req);
    if (!session?.userId) {
      res.json({ savedDrinks: [] });
      return;
    }
    const user = store.users.find((u) => u.id === session.userId);
    res.json({ savedDrinks: user ? user.savedDrinks : [] });
  });

  app.post('/api/matches', (req: Request, res: Response) => {
    const session = getSessionFromRequest(req);
    if (!session?.userId) {
      res.status(401).json({ error: 'Sign in to save drinks to your Want to Try list.' });
      return;
    }
    const user = store.users.find((u) => u.id === session.userId);
    if (!user) {
      res.status(401).json({ error: 'Account session expired.' });
      return;
    }

    const drinkId = typeof req.body?.drinkId === 'string' ? req.body.drinkId.trim() : '';
    if (!VALID_DRINK_IDS.has(drinkId)) {
      res.status(400).json({ error: 'Unknown drink selection.' });
      return;
    }

    if (!user.savedDrinks.some((d) => d.drinkId === drinkId)) {
      user.savedDrinks.unshift({
        drinkId,
        savedAt: new Date().toISOString(),
        tried: false,
        rating: null,
        note: '',
        triedAt: null,
      });
      user.matchedDrinkIds = user.savedDrinks.map((d) => d.drinkId);
      saveStore(store);
    }

    res.json({ savedDrinks: user.savedDrinks });
  });

  app.patch('/api/matches/:drinkId', (req: Request, res: Response) => {
    const session = getSessionFromRequest(req);
    if (!session?.userId) {
      res.status(401).json({ error: 'Sign in to rate drinks.' });
      return;
    }
    const user = store.users.find((u) => u.id === session.userId);
    if (!user) {
      res.status(401).json({ error: 'Account session expired.' });
      return;
    }

    const drinkId = req.params.drinkId;
    if (!VALID_DRINK_IDS.has(drinkId)) {
      res.status(400).json({ error: 'Unknown drink.' });
      return;
    }

    let entry = user.savedDrinks.find((d) => d.drinkId === drinkId);
    if (!entry) {
      entry = {
        drinkId,
        savedAt: new Date().toISOString(),
        tried: false,
        rating: null,
        note: '',
        triedAt: null,
      };
      user.savedDrinks.unshift(entry);
    }

    const tried = Boolean(req.body?.tried);
    const rawRating = req.body?.rating;
    const rating =
      typeof rawRating === 'number' && Number.isInteger(rawRating) && rawRating >= 1 && rawRating <= 5
        ? rawRating
        : null;
    const note = typeof req.body?.note === 'string' ? req.body.note.trim().slice(0, 240) : entry.note;

    if (containsBlockedContent(note)) {
      res.status(400).json({ error: 'Please keep tasting notes positive and respectful.' });
      return;
    }

    entry.tried = tried;
    entry.rating = tried ? rating : null;
    entry.note = note;
    entry.triedAt = tried ? entry.triedAt || new Date().toISOString() : null;
    user.matchedDrinkIds = user.savedDrinks.map((d) => d.drinkId);

    const earnedStamp: StoredStamp | null = null;

    if (tried) {
      recordWeeklyActivity(user);
    }

    saveStore(store);
    res.json({
      savedDrinks: user.savedDrinks,
      passportStamps: user.passportStamps,
      earnedStamp,
      weeklyStreak: computeWeeklyStreakView(user.weeklyStreak),
      battles: buildCampusBattles(user),
    });
  });

  app.delete('/api/matches/:drinkId', (req: Request, res: Response) => {
    const session = getSessionFromRequest(req);
    if (!session?.userId) {
      res.status(401).json({ error: 'Sign in to manage saved drinks.' });
      return;
    }
    const user = store.users.find((u) => u.id === session.userId);
    if (!user) {
      res.status(401).json({ error: 'Account session expired.' });
      return;
    }

    user.savedDrinks = user.savedDrinks.filter((d) => d.drinkId !== req.params.drinkId);
    user.matchedDrinkIds = user.savedDrinks.map((d) => d.drinkId);
    saveStore(store);
    res.json({ savedDrinks: user.savedDrinks });
  });

  // ==========================================
  // COFFEE PASSPORT STAMPS
  // ==========================================
  app.get('/api/passport', (req: Request, res: Response) => {
    const session = getSessionFromRequest(req);
    if (!session?.userId) {
      res.json({
        stamps: [],
        discoveredMysteryIds: [],
        weeklyStreak: computeWeeklyStreakView(null),
      });
      return;
    }
    const user = store.users.find((u) => u.id === session.userId);
    res.json({
      stamps: user ? user.passportStamps : [],
      discoveredMysteryIds: user ? user.discoveredMysteryIds : [],
      weeklyStreak: computeWeeklyStreakView(user ? user.weeklyStreak : null),
    });
  });

  app.post('/api/passport/stamp', (req: Request, res: Response) => {
    const session = getSessionFromRequest(req);
    if (!session?.userId) {
      res.status(401).json({ error: 'Sign in to stamp your Coffee Passport.' });
      return;
    }
    const user = store.users.find((u) => u.id === session.userId);
    if (!user) {
      res.status(401).json({ error: 'Account session expired.' });
      return;
    }

    const spotKey = typeof req.body?.spotKey === 'string' ? req.body.spotKey.trim() : '';
    if (!VALID_PASSPORT_SPOTS.has(spotKey)) {
      res.status(400).json({ error: 'Unknown campus spot.' });
      return;
    }

    const proofImage = req.body?.proofImage;
    if (!isValidProofImage(proofImage)) {
      res.status(400).json({ error: 'Upload a photo of your drink or order to earn a stamp.' });
      return;
    }
    const proofNote =
      typeof req.body?.proofNote === 'string' ? req.body.proofNote.trim().slice(0, 140) : '';
    if (proofNote && containsBlockedContent(proofNote)) {
      res.status(400).json({ error: 'Please keep your stamp note friendly.' });
      return;
    }

    const { stamp, isNew } = addPassportStamp(user, spotKey, 'manual', proofImage, proofNote);
    recordWeeklyActivity(user);
    saveStore(store);
    res.status(201).json({
      stamps: user.passportStamps,
      earnedStamp: stamp,
      isNew,
      weeklyStreak: computeWeeklyStreakView(user.weeklyStreak),
      battles: buildCampusBattles(user),
    });
  });

  // ==========================================
  // SAVED "MY USUAL" SPOT ORDERS
  // ==========================================
  app.get('/api/spot-orders', (req: Request, res: Response) => {
    const session = getSessionFromRequest(req);
    if (!session?.userId) {
      res.json({ orders: [] });
      return;
    }
    const user = store.users.find((u) => u.id === session.userId);
    res.json({ orders: user ? user.spotOrders : [] });
  });

  app.put('/api/spot-orders/:spotKey', (req: Request, res: Response) => {
    const session = getSessionFromRequest(req);
    if (!session?.userId) {
      res.status(401).json({ error: 'Sign in to save your usual order.' });
      return;
    }
    const user = store.users.find((u) => u.id === session.userId);
    if (!user) {
      res.status(401).json({ error: 'Account session expired.' });
      return;
    }

    const spotKey = typeof req.params.spotKey === 'string' ? req.params.spotKey.trim() : '';
    if (!VALID_PASSPORT_SPOTS.has(spotKey)) {
      res.status(400).json({ error: 'Unknown campus spot.' });
      return;
    }

    const orderText = typeof req.body?.orderText === 'string' ? req.body.orderText.trim() : '';
    if (orderText.length > 280) {
      res.status(400).json({ error: 'Order note must be 280 characters or less.' });
      return;
    }
    if (orderText && containsBlockedContent(orderText)) {
      res.status(400).json({ error: 'Please keep your saved order note friendly.' });
      return;
    }

    if (!orderText) {
      user.spotOrders = user.spotOrders.filter((o) => o.spotKey !== spotKey);
    } else {
      const nowIso = new Date().toISOString();
      const existing = user.spotOrders.find((o) => o.spotKey === spotKey);
      if (existing) {
        existing.orderText = orderText;
        existing.updatedAt = nowIso;
      } else {
        user.spotOrders.unshift({ spotKey, orderText, updatedAt: nowIso });
      }
    }
    saveStore(store);
    res.json({ orders: user.spotOrders });
  });

  app.delete('/api/spot-orders/:spotKey', (req: Request, res: Response) => {
    const session = getSessionFromRequest(req);
    if (!session?.userId) {
      res.status(401).json({ error: 'Sign in to edit saved orders.' });
      return;
    }
    const user = store.users.find((u) => u.id === session.userId);
    if (!user) {
      res.status(401).json({ error: 'Account session expired.' });
      return;
    }
    const spotKey = typeof req.params.spotKey === 'string' ? req.params.spotKey.trim() : '';
    user.spotOrders = user.spotOrders.filter((o) => o.spotKey !== spotKey);
    saveStore(store);
    res.json({ orders: user.spotOrders });
  });

  // ==========================================
  // REPLY & ACTIVITY NOTIFICATIONS
  // ==========================================
  app.get('/api/notifications', (req: Request, res: Response) => {
    const session = getSessionFromRequest(req);
    if (!session?.userId) {
      res.json({ notifications: [] });
      return;
    }
    const user = store.users.find((u) => u.id === session.userId);
    res.json({ notifications: user ? user.notifications : [] });
  });

  app.post('/api/notifications/read-all', (req: Request, res: Response) => {
    const session = getSessionFromRequest(req);
    if (!session?.userId) {
      res.status(401).json({ error: 'Sign in to update notifications.' });
      return;
    }
    const user = store.users.find((u) => u.id === session.userId);
    if (!user) {
      res.status(401).json({ error: 'Account session expired.' });
      return;
    }

    for (const n of user.notifications) {
      n.read = true;
    }
    saveStore(store);
    res.json({ notifications: user.notifications });
  });

  app.post('/api/notifications/:id/read', (req: Request, res: Response) => {
    const session = getSessionFromRequest(req);
    if (!session?.userId) {
      res.status(401).json({ error: 'Sign in to update notifications.' });
      return;
    }
    const user = store.users.find((u) => u.id === session.userId);
    if (!user) {
      res.status(401).json({ error: 'Account session expired.' });
      return;
    }

    const notif = user.notifications.find((n) => n.id === req.params.id);
    if (notif) {
      notif.read = true;
      saveStore(store);
    }
    res.json({ notifications: user.notifications });
  });

  // Return JSON 404 for unknown API routes instead of falling through to SPA HTML
  app.all('/api/*', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  // ==========================================
  // VITE DEV MIDDLEWARE OR PRODUCTION STATIC
  // ==========================================
  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    if (process.env.DISABLE_HMR === undefined) {
      process.env.DISABLE_HMR = 'true';
    }
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false, ws: false },
      appType: 'spa',
    });
    if (process.env.DISABLE_HMR === 'true') {
      app.get('/@vite/client', (_req: Request, res: Response) => {
        res.type('application/javascript').send(`
const sheetsMap = new Map();
export function updateStyle(id, content) {
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    document.head.appendChild(style);
    sheetsMap.set(id, style);
  }
  style.textContent = content;
}
export function removeStyle(id) {
  const style = sheetsMap.get(id);
  if (style) {
    document.head.removeChild(style);
    sheetsMap.delete(id);
  }
}
export function createHotContext() {
  return {
    data: {},
    accept() {},
    acceptExports() {},
    dispose() {},
    prune() {},
    invalidate() {},
    on() {},
    off() {},
    send() {},
  };
}
export function injectQuery(url, queryToInject) {
  if (!url || (url[0] !== '.' && url[0] !== '/')) return url;
  const hashIdx = url.indexOf('#');
  const hash = hashIdx >= 0 ? url.slice(hashIdx) : '';
  const noHash = hashIdx >= 0 ? url.slice(0, hashIdx) : url;
  const qIdx = noHash.indexOf('?');
  const pathPart = qIdx >= 0 ? noHash.slice(0, qIdx) : noHash;
  const search = qIdx >= 0 ? noHash.slice(qIdx + 1) : '';
  const sep = search ? search + '&' : '';
  return pathPart + '?' + sep + queryToInject + hash;
}
export class ErrorOverlay extends HTMLElement {}
`);
      });
    }
    app.use(vite.middlewares);
  }

  const PORT = Number(process.env.PORT || 3000);
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Matcha & Macchiatos server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
