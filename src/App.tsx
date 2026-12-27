import { useCallback, useEffect, useMemo, useState } from 'react';
import { Plus, Rotate3d, Search, ShieldCheck, Timer } from 'lucide-react';
import AccountModal from './components/AccountModal';
import AnnouncementsView from './components/AnnouncementsView';
import Avatar3DModal from './components/Avatar3DModal';
import CapyParade from './components/CapyParade';
import CoffeePassportView from './components/CoffeePassportView';
import Crew3DShowcase from './components/Crew3DShowcase';
import DailySpinAndQuests, { WHEEL_SLICES } from './components/DailySpinAndQuests';
import LiveStatusBoard from './components/LiveStatusBoard';
import MatchaMatchView from './components/MatchaMatchView';
import MediaImage from './components/MediaImage';
import NotificationsStrip from './components/NotificationsStrip';
import PostCard from './components/PostCard';
import PostModal from './components/PostModal';
import StudyTimer from './components/StudyTimer';
import StudentProfileModal from './components/StudentProfileModal';
import ThisOrThatCard from './components/ThisOrThatCard';
import WeeklyPromptCard from './components/WeeklyPromptCard';
import { KAWAII_CHARACTERS, isCharacterKey } from './catalog/characters';
import { CAMPUS_DRINKS, HERO_IMAGE, MASCOT_IMAGE, MYSTERY_CARDS } from './catalog/drinks';
import {
  PASSPORT_SPOTS,
  TOMORROW_TEASER_HINTS,
  getDailyDrinkIds,
  getDailyMysteryId,
  getTodayDateKey,
} from './catalog/spots';
import {
  addPostComment,
  claimDailyQuestBonus,
  createAnnouncement,
  deleteAdminAnnouncement,
  deletePost,
  deletePostComment,
  deleteSpotOrder,
  fetchAdminStatus,
  fetchAnnouncements,
  fetchCafeProgress,
  fetchCampusBattles,
  fetchDailyDeck,
  fetchDailyPoll,
  fetchNotifications,
  fetchPassportStamps,
  fetchPosts,
  fetchSavedDrinks,
  fetchSession,
  fetchSpotOrders,
  fetchSpotStatuses,
  fetchWeeklyStreak,
  markAllNotificationsRead,
  markNotificationRead,
  rateSavedDrink,
  recordDailySwipe,
  removeDrinkMatch,
  reportPost,
  revealMysteryCard,
  saveDrinkMatch,
  saveSpotOrder,
  selectBattleTeam,
  spinDailyWheel,
  stampPassportSpot,
  submitSpotCheckIn,
  toggleAnnouncementPin,
  togglePostLike,
  updateStudentProfile,
  voteDailyPoll,
} from './lib/api';
import type {
  AdminStatus,
  AnnouncementCategory,
  CafeProgressState,
  CampusBattlesState,
  CharacterKey,
  CharacterUnlockStats,
  CommunityPost,
  DailyDeckState,
  DailyPollState,
  DailySpinResult,
  NavTab,
  PassportStampEntry,
  PostCampus,
  PostCategory,
  PublicAnnouncement,
  SavedDrinkEntry,
  SavedSpotOrder,
  SpotStatusKind,
  SpotStatusSummary,
  StudentUser,
  UserNotification,
  WeeklyStreakState,
} from './types';

const NAV_ITEMS: { id: NavTab; label: string }[] = [
  { id: 'discover', label: 'Discover' },
  { id: 'study', label: 'Study Spots' },
  { id: 'matcher', label: 'Matcha Match' },
  { id: 'passport', label: 'Passport' },
  { id: 'announcements', label: 'Announcements' },
];

const CATEGORY_FILTERS: { id: 'all' | Exclude<PostCategory, 'Weekly Prompt'>; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'Study Spots', label: 'Study Spots' },
  { id: 'Coffee Corner', label: 'Coffee Corner' },
  { id: 'Meal Hacks', label: 'Meal Hacks' },
];

const CAMPUS_FILTERS: { id: 'all' | PostCampus; label: string }[] = [
  { id: 'all', label: 'All Campuses' },
  { id: 'Main Campus', label: 'Main Campus' },
  { id: 'Downtown Campus', label: 'Downtown Campus' },
  { id: 'Off-Campus', label: 'Off-Campus' },
];

const GUEST_STORAGE = {
  DECK: 'matcha_guest_daily_deck_v1',
  WANT: 'matcha_guest_want_to_try_v1',
  MYSTERY: 'matcha_guest_mystery_ids_v1',
  VOTER: 'matcha_guest_voter_id_v1',
  ORDERS: 'matcha_guest_spot_orders_v1',
  PROGRESS: 'matcha_guest_cafe_progress_v1',
};

const DEFAULT_CAFE_PROGRESS: CafeProgressState = {
  beans: 0,
  lastSpinDateKey: null,
  lastSpinRewardLabel: null,
  lastQuestBonusDateKey: null,
};

const DEFAULT_WEEKLY_STREAK: WeeklyStreakState = {
  currentWeeks: 0,
  bestWeeks: 0,
  lastActiveWeekKey: null,
  activeThisWeek: false,
  freeSkipAvailable: true,
  freeSkipUsedWeekKey: null,
  savedBySkipThisWeek: false,
};

function getTeaserHintForDate(dateKey: string): string {
  const sum = dateKey.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  return TOMORROW_TEASER_HINTS[sum % TOMORROW_TEASER_HINTS.length];
}

function createDefaultDailyDeck(): DailyDeckState {
  const todayKey = getTodayDateKey();
  const regularIds = getDailyDrinkIds(
    CAMPUS_DRINKS.map((d) => d.id),
    todayKey,
    4
  );
  const mysteryId = getDailyMysteryId(
    MYSTERY_CARDS.map((m) => m.id),
    todayKey
  );
  const drinkIds = [...regularIds];
  drinkIds.splice(2, 0, mysteryId);
  return {
    dateKey: todayKey,
    drinkIds,
    swipedIds: [],
    likedIds: [],
    mysteryId,
    mysteryRevealed: false,
    tomorrowTeaserHint: getTeaserHintForDate(todayKey),
  };
}

function loadGuestDeck(): DailyDeckState {
  try {
    const raw = localStorage.getItem(GUEST_STORAGE.DECK);
    if (!raw) return createDefaultDailyDeck();
    const parsed = JSON.parse(raw) as DailyDeckState;
    if (parsed.dateKey !== getTodayDateKey() || !parsed.mysteryId) {
      return createDefaultDailyDeck();
    }
    return parsed;
  } catch {
    return createDefaultDailyDeck();
  }
}

function loadGuestSavedDrinks(): SavedDrinkEntry[] {
  try {
    const raw = localStorage.getItem(GUEST_STORAGE.WANT);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function loadGuestMysteryIds(): string[] {
  try {
    const raw = localStorage.getItem(GUEST_STORAGE.MYSTERY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function loadGuestSpotOrders(): SavedSpotOrder[] {
  try {
    const raw = localStorage.getItem(GUEST_STORAGE.ORDERS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function loadGuestCafeProgress(): CafeProgressState {
  try {
    const raw = localStorage.getItem(GUEST_STORAGE.PROGRESS);
    if (!raw) return DEFAULT_CAFE_PROGRESS;
    const parsed = JSON.parse(raw) as Partial<CafeProgressState>;
    return {
      beans: typeof parsed.beans === 'number' ? parsed.beans : 0,
      lastSpinDateKey: typeof parsed.lastSpinDateKey === 'string' ? parsed.lastSpinDateKey : null,
      lastSpinRewardLabel:
        typeof parsed.lastSpinRewardLabel === 'string' ? parsed.lastSpinRewardLabel : null,
      lastQuestBonusDateKey:
        typeof parsed.lastQuestBonusDateKey === 'string' ? parsed.lastQuestBonusDateKey : null,
    };
  } catch {
    return DEFAULT_CAFE_PROGRESS;
  }
}

function getOrCreateGuestVoterId(): string {
  try {
    const existing = localStorage.getItem(GUEST_STORAGE.VOTER);
    if (existing && existing.length >= 8) return existing;
    const generated =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID().replace(/-/g, '')
        : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 12)}`;
    localStorage.setItem(GUEST_STORAGE.VOTER, generated);
    return generated;
  } catch {
    return 'guestvoter01';
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('discover');
  const [categoryFilter, setCategoryFilter] = useState<'all' | Exclude<PostCategory, 'Weekly Prompt'>>('all');
  const [campusFilter, setCampusFilter] = useState<'all' | PostCampus>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'newest' | 'popular'>('newest');

  const [user, setUser] = useState<StudentUser | null>(null);
  const [adminStatus, setAdminStatus] = useState<AdminStatus>({
    mode: 'unclaimed',
    isAdmin: false,
  });

  const [guestVoterId] = useState<string>(() => getOrCreateGuestVoterId());
  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [spotStatuses, setSpotStatuses] = useState<SpotStatusSummary[]>([]);
  const [dailyDeck, setDailyDeck] = useState<DailyDeckState>(() => loadGuestDeck());
  const [savedDrinks, setSavedDrinks] = useState<SavedDrinkEntry[]>(() => loadGuestSavedDrinks());
  const [discoveredMysteryIds, setDiscoveredMysteryIds] = useState<string[]>(() =>
    loadGuestMysteryIds()
  );
  const [passportStamps, setPassportStamps] = useState<PassportStampEntry[]>([]);
  const [spotOrders, setSpotOrders] = useState<SavedSpotOrder[]>(() => loadGuestSpotOrders());
  const [cafeProgress, setCafeProgress] = useState<CafeProgressState>(() =>
    loadGuestCafeProgress()
  );
  const [weeklyStreak, setWeeklyStreak] = useState<WeeklyStreakState>(DEFAULT_WEEKLY_STREAK);
  const [dailyPoll, setDailyPoll] = useState<DailyPollState | null>(null);
  const [battles, setBattles] = useState<CampusBattlesState | null>(null);
  const [notifications, setNotifications] = useState<UserNotification[]>([]);
  const [announcements, setAnnouncements] = useState<PublicAnnouncement[]>([]);

  const [loadingPosts, setLoadingPosts] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [accountModalOpen, setAccountModalOpen] = useState(false);
  const [accountModalView, setAccountModalView] = useState<'account' | 'admin' | 'inbox'>('account');
  const [postModalOpen, setPostModalOpen] = useState(false);
  const [editingPost, setEditingPost] = useState<CommunityPost | null>(null);
  const [studyTimerOpen, setStudyTimerOpen] = useState(false);
  const [avatar3DModalOpen, setAvatar3DModalOpen] = useState(false);
  const [avatar3DKey, setAvatar3DKey] = useState<CharacterKey>('capy');
  const [viewingUsername, setViewingUsername] = useState<string | null>(null);
  const [passwordResetToken, setPasswordResetToken] = useState<string | null>(null);

  const [toastMessage, setToastMessage] = useState('');

  const notify = useCallback((message: string) => {
    setToastMessage(message);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(''), 3400);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  // Persist guest deck & Want to Try list locally
  useEffect(() => {
    if (user) return;
    try {
      localStorage.setItem(GUEST_STORAGE.DECK, JSON.stringify(dailyDeck));
    } catch {
      // ignore storage quota errors
    }
  }, [dailyDeck, user]);

  useEffect(() => {
    if (user) return;
    try {
      localStorage.setItem(GUEST_STORAGE.WANT, JSON.stringify(savedDrinks));
    } catch {
      // ignore storage quota errors
    }
  }, [savedDrinks, user]);

  useEffect(() => {
    if (user) return;
    try {
      localStorage.setItem(GUEST_STORAGE.MYSTERY, JSON.stringify(discoveredMysteryIds));
    } catch {
      // ignore storage quota errors
    }
  }, [discoveredMysteryIds, user]);

  useEffect(() => {
    if (user) return;
    try {
      localStorage.setItem(GUEST_STORAGE.ORDERS, JSON.stringify(spotOrders));
    } catch {
      // ignore storage quota errors
    }
  }, [spotOrders, user]);

  useEffect(() => {
    if (user) return;
    try {
      localStorage.setItem(GUEST_STORAGE.PROGRESS, JSON.stringify(cafeProgress));
    } catch {
      // ignore storage quota errors
    }
  }, [cafeProgress, user]);

  const reloadFeed = useCallback(async () => {
    try {
      setLoadError('');
      const [postsRes, statusesRes] = await Promise.all([
        fetchPosts(),
        fetchSpotStatuses(),
      ]);
      setPosts(postsRes.posts);
      setSpotStatuses(statusesRes.statuses);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Unable to load community posts.');
    } finally {
      setLoadingPosts(false);
    }
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const token = params.get('resetToken');
    if (token && token.length >= 32) {
      setPasswordResetToken(token);
      setAccountModalView('account');
      setAccountModalOpen(true);
      params.delete('resetToken');
      const nextSearch = params.toString();
      const cleanUrl = `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ''}${window.location.hash}`;
      window.history.replaceState({}, '', cleanUrl);
    }
  }, []);

  useEffect(() => {
    let active = true;
    async function hydrate() {
      try {
        const [sessionRes, adminRes, postsRes, statusesRes, battlesRes, announcementsRes] =
          await Promise.all([
            fetchSession(),
            fetchAdminStatus(),
            fetchPosts(),
            fetchSpotStatuses(),
            fetchCampusBattles(),
            fetchAnnouncements(),
          ]);
        if (!active) return;
        setUser(sessionRes.user);
        setAdminStatus({ mode: adminRes.mode, isAdmin: sessionRes.isAdmin || adminRes.isAdmin });
        setPosts(postsRes.posts);
        setSpotStatuses(statusesRes.statuses);
        setBattles(battlesRes.battles);
        setAnnouncements(announcementsRes.announcements);

        const pollRes = await fetchDailyPoll(sessionRes.user ? undefined : guestVoterId);
        if (!active) return;
        setDailyPoll(pollRes.poll);

        if (sessionRes.user) {
          const [deckRes, savedRes, stampsRes, ordersRes, notifRes, streakRes, progressRes] =
            await Promise.all([
              fetchDailyDeck(),
              fetchSavedDrinks(),
              fetchPassportStamps(),
              fetchSpotOrders(),
              fetchNotifications(),
              fetchWeeklyStreak(),
              fetchCafeProgress(),
            ]);
          if (!active) return;
          setDailyDeck(deckRes.deck);
          setDiscoveredMysteryIds(
            deckRes.discoveredMysteryIds ?? stampsRes.discoveredMysteryIds ?? []
          );
          setSavedDrinks(savedRes.savedDrinks);
          setPassportStamps(stampsRes.stamps);
          setSpotOrders(ordersRes.orders);
          setCafeProgress(progressRes.progress);
          setWeeklyStreak(streakRes.streak);
          setNotifications(notifRes.notifications);
        }
      } catch (err) {
        if (active) {
          setLoadError(err instanceof Error ? err.message : 'Unable to reach the community server.');
        }
      } finally {
        if (active) setLoadingPosts(false);
      }
    }
    hydrate();
    return () => {
      active = false;
    };
  }, [guestVoterId]);

  async function handleAuthChange(nextUser: StudentUser | null, nextIsAdmin: boolean) {
    setUser(nextUser);
    setAdminStatus((prev) => ({ ...prev, isAdmin: nextIsAdmin }));
    await reloadFeed();

    if (nextUser) {
      try {
        const guestWantExtras = [...savedDrinks];
        const guestOrderExtras = [...spotOrders];
        const [
          deckRes,
          savedRes,
          stampsRes,
          ordersRes,
          notifRes,
          streakRes,
          pollRes,
          battlesRes,
          progressRes,
        ] = await Promise.all([
          fetchDailyDeck(),
          fetchSavedDrinks(),
          fetchPassportStamps(),
          fetchSpotOrders(),
          fetchNotifications(),
          fetchWeeklyStreak(),
          fetchDailyPoll(),
          fetchCampusBattles(),
          fetchCafeProgress(),
        ]);

        // Merge any guest saved drinks into the signed-in account
        let latestSaved = savedRes.savedDrinks;
        for (const guestItem of guestWantExtras) {
          if (!latestSaved.some((s) => s.drinkId === guestItem.drinkId)) {
            const added = await saveDrinkMatch(guestItem.drinkId);
            latestSaved = added.savedDrinks;
          }
        }

        // Merge any guest usual orders into the signed-in account
        let latestOrders = ordersRes.orders;
        for (const guestOrder of guestOrderExtras) {
          if (!latestOrders.some((o) => o.spotKey === guestOrder.spotKey)) {
            const added = await saveSpotOrder(guestOrder.spotKey, guestOrder.orderText);
            latestOrders = added.orders;
          }
        }

        setDailyDeck(deckRes.deck);
        setDiscoveredMysteryIds(
          deckRes.discoveredMysteryIds ?? stampsRes.discoveredMysteryIds ?? []
        );
        setSavedDrinks(latestSaved);
        setPassportStamps(stampsRes.stamps);
        setSpotOrders(latestOrders);
        setCafeProgress(progressRes.progress);
        setWeeklyStreak(streakRes.streak);
        setDailyPoll(pollRes.poll);
        setBattles(battlesRes.battles);
        setNotifications(notifRes.notifications);
      } catch {
        // Keep UI responsive on transient sync issue
      }
    } else {
      setDailyDeck(loadGuestDeck());
      setSavedDrinks(loadGuestSavedDrinks());
      setDiscoveredMysteryIds(loadGuestMysteryIds());
      setPassportStamps([]);
      setSpotOrders(loadGuestSpotOrders());
      setCafeProgress(loadGuestCafeProgress());
      setWeeklyStreak(DEFAULT_WEEKLY_STREAK);
      setNotifications([]);
      fetchDailyPoll(guestVoterId)
        .then((res) => setDailyPoll(res.poll))
        .catch(() => undefined);
      fetchCampusBattles()
        .then((res) => setBattles(res.battles))
        .catch(() => undefined);
    }
  }

  function openAccountModal(view: 'account' | 'admin' | 'inbox' = 'account') {
    setAccountModalView(view);
    setAccountModalOpen(true);
  }

  function openCreatePostModal() {
    setEditingPost(null);
    setPostModalOpen(true);
  }

  function openEditPostModal(post: CommunityPost) {
    setEditingPost(post);
    setPostModalOpen(true);
  }

  function handlePostSaved(savedPost: CommunityPost, isEdit: boolean) {
    setPosts((prev) => {
      if (isEdit) {
        return prev.map((item) => (item.id === savedPost.id ? savedPost : item));
      }
      return [savedPost, ...prev];
    });
    if (!isEdit && (activeTab === 'matcher' || activeTab === 'passport')) {
      setActiveTab('discover');
    }
    notify(isEdit ? 'Post updated.' : 'Spot shared with the community.');
  }

  async function handleToggleLike(postId: string) {
    if (!user) {
      openAccountModal('account');
      notify('Sign in to like community posts.');
      return;
    }
    try {
      const res = await togglePostLike(postId);
      setPosts((prev) => prev.map((item) => (item.id === postId ? res.post : item)));
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not update like.');
    }
  }

  async function handleDeletePost(postId: string) {
    try {
      await deletePost(postId);
      setPosts((prev) => prev.filter((item) => item.id !== postId));
      notify('Post removed.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not delete post.');
    }
  }

  async function handleAddComment(postId: string, text: string) {
    try {
      const res = await addPostComment(postId, text);
      setPosts((prev) => prev.map((item) => (item.id === postId ? res.post : item)));
      notify('Reply posted.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not post comment.');
    }
  }

  async function handleDeleteComment(postId: string, commentId: string) {
    try {
      const res = await deletePostComment(postId, commentId);
      setPosts((prev) => prev.map((item) => (item.id === postId ? res.post : item)));
      notify('Comment removed.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not delete comment.');
    }
  }

  async function handleReportPost(postId: string, reason?: string) {
    try {
      const res = await reportPost(postId, reason);
      notify(
        res.alreadyReported
          ? 'You already flagged this post for moderators.'
          : 'Thanks—moderators will review this post.'
      );
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not submit report.');
    }
  }

  async function handleSpotCheckIn(payload: {
    location: string;
    campus: PostCampus;
    status: SpotStatusKind;
  }) {
    if (!user) {
      openAccountModal('account');
      notify('Sign in to post a live study spot check-in.');
      return;
    }
    try {
      const res = await submitSpotCheckIn(payload);
      setSpotStatuses(res.statuses);
      setPassportStamps(res.passportStamps);
      if (res.weeklyStreak) setWeeklyStreak(res.weeklyStreak);
      if (res.battles) setBattles(res.battles);
      await reloadFeed();

      notify(
        `Live status updated for ${payload.location} (${payload.status === 'outlets' ? 'Outlets open' : payload.status}).`
      );
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not save check-in.');
    }
  }

  async function handleDailySwipe(drinkId: string, direction: 'left' | 'right') {
    if (!user) {
      setDailyDeck((prev) => ({
        ...prev,
        swipedIds: prev.swipedIds.includes(drinkId) ? prev.swipedIds : [...prev.swipedIds, drinkId],
        likedIds:
          direction === 'right' && !prev.likedIds.includes(drinkId)
            ? [...prev.likedIds, drinkId]
            : prev.likedIds,
      }));
      if (direction === 'right') {
        setSavedDrinks((prev) =>
          prev.some((d) => d.drinkId === drinkId)
            ? prev
            : [
                {
                  drinkId,
                  savedAt: new Date().toISOString(),
                  tried: false,
                  rating: null,
                  note: '',
                  triedAt: null,
                },
                ...prev,
              ]
        );
      }
      return;
    }

    try {
      const res = await recordDailySwipe(drinkId, direction);
      setDailyDeck(res.deck);
      setSavedDrinks(res.savedDrinks);
      if (res.weeklyStreak) setWeeklyStreak(res.weeklyStreak);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not save swipe.');
    }
  }

  async function handleRevealMystery() {
    const previousCount = discoveredMysteryIds.length;
    if (!user) {
      const targetId = dailyDeck.mysteryId;
      setDailyDeck((prev) => ({ ...prev, mysteryRevealed: true }));
      if (targetId && !discoveredMysteryIds.includes(targetId)) {
        setDiscoveredMysteryIds((prev) => (prev.includes(targetId) ? prev : [...prev, targetId]));
        if (previousCount === 0) {
          notify('Mystery unwrapped · Latte Duck unlocked in your collection!');
          return;
        }
      }
      notify('Rare mystery card unwrapped.');
      return;
    }

    try {
      const res = await revealMysteryCard();
      setDailyDeck(res.deck);
      setDiscoveredMysteryIds(res.discoveredMysteryIds);
      if (previousCount === 0 && res.discoveredMysteryIds.length >= 1) {
        notify('Mystery unwrapped · Latte Duck unlocked for your profile & photos!');
      } else {
        notify('Rare mystery card unwrapped.');
      }
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not unwrap mystery card.');
    }
  }

  async function handleVotePoll(choice: 'a' | 'b') {
    try {
      const res = await voteDailyPoll(choice, user ? undefined : guestVoterId);
      setDailyPoll(res.poll);
      notify('Vote counted!');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not record vote.');
    }
  }

  async function handleSelectBattleTeam(team: string) {
    if (!user) {
      openAccountModal('account');
      return;
    }
    try {
      const res = await selectBattleTeam(team);
      setUser(res.user);
      setBattles(res.battles);
      notify(`Joined ${team} for this month’s Campus Battle.`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not update team.');
    }
  }

  async function handleDailySpin(): Promise<DailySpinResult | null> {
    const todayKey = getTodayDateKey();
    if (!user) {
      if (cafeProgress.lastSpinDateKey === todayKey) {
        notify('You already used today’s free spin. Come back tomorrow!');
        return null;
      }
      const prizeIndex = Math.floor(Math.random() * WHEEL_SLICES.length);
      const slice = WHEEL_SLICES[prizeIndex];
      const nextBeans = cafeProgress.beans + slice.beans;
      setCafeProgress((prev) => ({
        ...prev,
        beans: nextBeans,
        lastSpinDateKey: todayKey,
        lastSpinRewardLabel: slice.label,
      }));
      window.setTimeout(() => {
        notify(`You won ${slice.label}!`);
      }, 3250);
      return {
        prizeIndex,
        label: slice.label,
        beansAwarded: slice.beans,
        dare: slice.dare,
        beans: nextBeans,
        lastSpinDateKey: todayKey,
        lastSpinRewardLabel: slice.label,
      };
    }

    try {
      const res = await spinDailyWheel();
      setCafeProgress((prev) => ({
        ...prev,
        beans: res.beans,
        lastSpinDateKey: res.lastSpinDateKey,
        lastSpinRewardLabel: res.lastSpinRewardLabel,
      }));
      if (res.weeklyStreak) setWeeklyStreak(res.weeklyStreak);
      window.setTimeout(() => {
        notify(`You won ${res.label}!`);
      }, 3250);
      return res;
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not spin right now.');
      return null;
    }
  }

  async function handleClaimQuestBonus() {
    const todayKey = getTodayDateKey();
    if (!user) {
      if (cafeProgress.lastQuestBonusDateKey === todayKey) return;
      setCafeProgress((prev) => ({
        ...prev,
        beans: prev.beans + 50,
        lastQuestBonusDateKey: todayKey,
      }));
      notify('Claimed +50 bonus Matcha Beans!');
      return;
    }

    try {
      const res = await claimDailyQuestBonus();
      setCafeProgress(res.progress);
      notify(`Claimed +${res.beansAwarded} bonus Matcha Beans!`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not claim quest bonus.');
    }
  }

  async function handleSaveDrink(drinkId: string) {
    if (!user) {
      setSavedDrinks((prev) =>
        prev.some((d) => d.drinkId === drinkId)
          ? prev
          : [
              {
                drinkId,
                savedAt: new Date().toISOString(),
                tried: false,
                rating: null,
                note: '',
                triedAt: null,
              },
              ...prev,
            ]
      );
      return;
    }
    try {
      const res = await saveDrinkMatch(drinkId);
      setSavedDrinks(res.savedDrinks);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not save drink.');
    }
  }

  async function handleRateDrink(
    drinkId: string,
    payload: { tried: boolean; rating: number | null; note: string }
  ) {
    try {
      const res = await rateSavedDrink(drinkId, payload);
      setSavedDrinks(res.savedDrinks);
      setPassportStamps(res.passportStamps);
      if (res.weeklyStreak) setWeeklyStreak(res.weeklyStreak);
      if (res.battles) setBattles(res.battles);
      notify('Rating saved to Tried list.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not save rating.');
    }
  }

  async function handleRemoveDrink(drinkId: string) {
    if (!user) {
      setSavedDrinks((prev) => prev.filter((d) => d.drinkId !== drinkId));
      return;
    }
    try {
      const res = await removeDrinkMatch(drinkId);
      setSavedDrinks(res.savedDrinks);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not remove drink.');
    }
  }

  async function handleStampPassportSpot(
    spotKey: string,
    proofImage: string,
    proofNote?: string
  ) {
    const res = await stampPassportSpot(spotKey, proofImage, proofNote);
    setPassportStamps(res.stamps);
    if (res.weeklyStreak) setWeeklyStreak(res.weeklyStreak);
    if (res.battles) setBattles(res.battles);
    const meta = PASSPORT_SPOTS.find((p) => p.spotKey === spotKey);
    notify(
      res.isNew
        ? `New stamp earned: ${meta?.name || 'Campus spot'}!`
        : `Photo added · visit #${res.earnedStamp.visitCount} at ${meta?.name || 'this spot'}.`
    );
  }

  async function handleCreateAnnouncement(payload: {
    title: string;
    message: string;
    category: AnnouncementCategory;
    eventDate?: string;
    eventLocation?: string;
    image?: string;
    pinned?: boolean;
    notifyMembers?: boolean;
  }) {
    const res = await createAnnouncement(payload);
    setAnnouncements(res.announcements);
    notify(
      res.notifiedCount > 0
        ? `Announcement posted & sent to ${res.notifiedCount} member inboxes.`
        : 'Announcement posted.'
    );
  }

  async function handleToggleAnnouncementPin(id: string, pinned: boolean) {
    try {
      const res = await toggleAnnouncementPin(id, pinned);
      setAnnouncements(res.announcements);
      notify(pinned ? 'Announcement pinned to top.' : 'Announcement unpinned.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not update pin.');
    }
  }

  async function handleDeleteAnnouncement(id: string) {
    try {
      await deleteAdminAnnouncement(id);
      const refreshed = await fetchAnnouncements();
      setAnnouncements(refreshed.announcements);
      notify('Announcement removed.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not delete announcement.');
    }
  }

  async function handleSaveSpotOrder(spotKey: string, orderText: string) {
    if (!user) {
      setSpotOrders((prev) => {
        if (!orderText) return prev.filter((o) => o.spotKey !== spotKey);
        const nowIso = new Date().toISOString();
        const exists = prev.some((o) => o.spotKey === spotKey);
        return exists
          ? prev.map((o) => (o.spotKey === spotKey ? { spotKey, orderText, updatedAt: nowIso } : o))
          : [{ spotKey, orderText, updatedAt: nowIso }, ...prev];
      });
      notify(orderText ? 'Usual order saved locally on this device.' : 'Saved order removed.');
      return;
    }
    try {
      const res = await saveSpotOrder(spotKey, orderText);
      setSpotOrders(res.orders);
      notify(orderText ? 'Usual order saved to your account.' : 'Saved order removed.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not save order.');
    }
  }

  async function handleDeleteSpotOrder(spotKey: string) {
    if (!user) {
      setSpotOrders((prev) => prev.filter((o) => o.spotKey !== spotKey));
      notify('Saved order removed.');
      return;
    }
    try {
      const res = await deleteSpotOrder(spotKey);
      setSpotOrders(res.orders);
      notify('Saved order removed.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not remove order.');
    }
  }

  function open3DViewer(key: CharacterKey) {
    setAvatar3DKey(key);
    setAvatar3DModalOpen(true);
  }

  async function handleEquipAvatar(avatar: CharacterKey) {
    if (!user) {
      openAccountModal('account');
      return;
    }
    try {
      const res = await updateStudentProfile({
        campus: user.campus,
        major: user.major,
        bio: user.bio,
        avatar,
      });
      setUser(res.user);
      await reloadFeed();
      notify('New character avatar equipped across your profile and posts.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not equip avatar.');
    }
  }

  async function handleOpenNotification(postId: string | null, notifId: string) {
    if (user) {
      try {
        const res = await markNotificationRead(notifId);
        setNotifications(res.notifications);
      } catch {
        // ignore transient error
      }
    }
    if (postId) {
      setActiveTab('discover');
      setCategoryFilter('all');
      setCampusFilter('all');
      window.setTimeout(() => {
        document.getElementById(`post-${postId}`)?.scrollIntoView({
          behavior: 'smooth',
          block: 'center',
        });
      }, 120);
    } else if (user) {
      openAccountModal('inbox');
    }
  }

  async function handleMarkAllRead() {
    if (!user) return;
    try {
      const res = await markAllNotificationsRead();
      setNotifications(res.notifications);
      notify('All notifications marked read.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not update notifications.');
    }
  }

  const weeklyPromptPost = useMemo(
    () => posts.find((p) => p.isWeeklyPrompt) || null,
    [posts]
  );

  const filteredPosts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    const list = posts.filter((post) => {
      if (post.isWeeklyPrompt) return false;
      if (activeTab === 'study' && post.category !== 'Study Spots') return false;
      if (activeTab === 'discover' && categoryFilter !== 'all' && post.category !== categoryFilter) {
        return false;
      }
      if (campusFilter !== 'all' && post.campus !== campusFilter) return false;

      if (query) {
        const searchable =
          `${post.location} ${post.content} ${post.author} ${post.category} ${post.campus}`.toLowerCase();
        if (!searchable.includes(query)) return false;
      }
      return true;
    });

    if (sortBy === 'popular') {
      return [...list].sort((a, b) => b.likes - a.likes);
    }
    return [...list].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }, [posts, activeTab, categoryFilter, campusFilter, searchQuery, sortBy]);

  const userPostCount = useMemo(
    () => (user ? posts.filter((p) => p.authorId === user.id).length : 0),
    [posts, user]
  );

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const unlockStats = useMemo<CharacterUnlockStats>(
    () => ({
      stampCount: passportStamps.length,
      triedCount: savedDrinks.filter((d) => d.tried).length,
      mysteryCount: discoveredMysteryIds.length,
    }),
    [passportStamps, savedDrinks, discoveredMysteryIds]
  );

  const feedHeading =
    activeTab === 'study'
      ? 'Study Spots'
      : categoryFilter === 'all'
        ? 'Community Feed'
        : categoryFilter;

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F6] text-[#1F1A17]">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-40 bg-[#FAF9F6]/95 backdrop-blur-sm border-b border-[#E5E2DC]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark with Matcha Capy emblem */}
          <button
            type="button"
            onClick={() => setActiveTab('discover')}
            className="flex items-center gap-2.5 font-serif text-lg sm:text-xl font-semibold tracking-tight text-[#1F1A17] whitespace-nowrap shrink-0 text-left"
          >
            <img
              src={MASCOT_IMAGE}
              alt=""
              referrerPolicy="no-referrer"
              className="w-8 h-8 rounded-lg object-cover border border-[#E5E2DC] bg-[#FAF6F0] shrink-0"
            />
            <span>Matcha &amp; Macchiatos</span>
          </button>

          {/* Zone 2: Concise single-line text nav links */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-5 text-sm"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`py-1 font-medium transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                    isActive
                      ? 'text-[#1F1A17] border-[#3F5E3A]'
                      : 'text-[#6B625B] border-transparent hover:text-[#1F1A17]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single Primary Action (Account / Inbox Count) */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => openAccountModal(unreadCount > 0 ? 'inbox' : 'account')}
              className="px-4 py-2 rounded-lg text-xs sm:text-sm font-medium bg-[#3F5E3A] hover:bg-[#2F482B] text-white transition-colors whitespace-nowrap shrink-0 max-w-[180px] truncate tabular-nums"
            >
              {user
                ? `${user.username}${unreadCount > 0 ? ` (${unreadCount})` : ''}`
                : 'Sign In'}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Navigation Strip */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden border-b border-[#E5E2DC] bg-white px-4 py-2 overflow-x-auto"
      >
        <div className="flex items-center gap-5 text-xs">
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`py-1.5 font-medium whitespace-nowrap shrink-0 border-b-2 ${
                  isActive
                    ? 'text-[#1F1A17] border-[#3F5E3A]'
                    : 'text-[#6B625B] border-transparent'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </nav>

      {/* Unread Reply Notification Strip */}
      {user && (
        <NotificationsStrip
          notifications={notifications}
          onOpenPost={handleOpenNotification}
          onMarkAllRead={handleMarkAllRead}
        />
      )}

      {/* Active Moderator Strip */}
      {adminStatus.isAdmin && (
        <div className="bg-[#233720] text-[#E5ECE1] px-4 sm:px-6 py-2">
          <div className="max-w-6xl mx-auto flex items-center justify-between gap-4 text-xs">
            <span className="inline-flex items-center gap-2 font-medium">
              <ShieldCheck size={14} />
              Moderator mode active — edit and delete controls enabled across all posts.
            </span>
            <button
              type="button"
              onClick={() => openAccountModal('admin')}
              className="underline underline-offset-4 hover:text-white whitespace-nowrap shrink-0"
            >
              Manage
            </button>
          </div>
        </div>
      )}

      {/* Walking Matcha Capy & Baby Capys Parade */}
      <CapyParade />

      {/* Main Content Container */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-10">
        {activeTab === 'matcher' ? (
          <MatchaMatchView
            user={user}
            dailyDeck={dailyDeck}
            savedDrinks={savedDrinks}
            onDailySwipe={handleDailySwipe}
            onRevealMystery={handleRevealMystery}
            onSaveDrink={handleSaveDrink}
            onRateDrink={handleRateDrink}
            onRemoveDrink={handleRemoveDrink}
            onRequestAuth={() => openAccountModal('account')}
            onNotify={notify}
          />
        ) : activeTab === 'passport' ? (
          <CoffeePassportView
            user={user}
            stamps={passportStamps}
            spotOrders={spotOrders}
            unlockStats={unlockStats}
            weeklyStreak={weeklyStreak}
            battles={battles}
            activeAvatar={user?.avatar ?? null}
            onStampSpot={handleStampPassportSpot}
            onSaveSpotOrder={handleSaveSpotOrder}
            onDeleteSpotOrder={handleDeleteSpotOrder}
            onEquipAvatar={handleEquipAvatar}
            onOpen3DViewer={open3DViewer}
            onSelectBattleTeam={handleSelectBattleTeam}
            onRequestAuth={() => openAccountModal('account')}
            onNotify={notify}
          />
        ) : activeTab === 'announcements' ? (
          <AnnouncementsView
            announcements={announcements}
            isAdmin={adminStatus.isAdmin}
            onCreate={handleCreateAnnouncement}
            onTogglePin={handleToggleAnnouncementPin}
            onDelete={handleDeleteAnnouncement}
            onOpenAdminLogin={() => openAccountModal('admin')}
            onNotify={notify}
          />
        ) : (
          <>
            {/* Editorial Split Hero (Discover view) */}
            {activeTab === 'discover' && (
              <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch pb-10 border-b border-[#E5E2DC]">
                <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
                  <div className="flex items-center gap-4">
                    <div className="w-20 h-20 rounded-2xl overflow-hidden border border-[#E5E2DC] bg-[#FAF6F0] shrink-0 shadow-xs">
                      <MediaImage
                        src={MASCOT_IMAGE}
                        alt="Matcha Capy, our capybara mascot holding an iced matcha latte"
                        fallbackTitle="Matcha Capy"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="space-y-0.5">
                      <p className="text-xs font-semibold text-[#3F5E3A]">
                        Matcha Capy&apos;s January 2027 Edition
                      </p>
                      <p className="text-xs text-[#6B625B]">
                        Main Campus · Downtown · Off-Campus
                      </p>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <h1 className="font-serif text-4xl sm:text-5xl font-semibold text-[#1F1A17] leading-[1.1] tracking-tight">
                      Crisp Winter Mornings, Warm Lattes &amp; Quiet Study Hideouts.
                    </h1>
                    <p className="text-base text-[#6B625B] leading-relaxed max-w-prose">
                      Check live study spot crowding, explore the updated January 2027 campus coffee
                      menu, save your usual orders, and spin all {KAWAII_CHARACTERS.length} cafe
                      friends in 360° 3D.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-5 pt-1">
                    <button
                      type="button"
                      onClick={openCreatePostModal}
                      className="bg-[#3F5E3A] hover:bg-[#2F482B] text-white font-medium text-sm px-5 py-3 rounded-lg inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
                    >
                      <Plus size={16} />
                      <span>Share a Spot</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab('matcher')}
                      className="text-sm font-medium text-[#1F1A17] hover:text-[#3F5E3A] underline underline-offset-4 decoration-[#CFC9BF] hover:decoration-[#3F5E3A] transition-colors whitespace-nowrap shrink-0"
                    >
                      Play Daily 5
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        document
                          .getElementById('crew-3d-showcase')
                          ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                      }
                      className="inline-flex items-center gap-1.5 text-sm font-medium text-[#1F1A17] hover:text-[#3F5E3A] underline underline-offset-4 decoration-[#CFC9BF] hover:decoration-[#3F5E3A] transition-colors whitespace-nowrap shrink-0"
                    >
                      <Rotate3d size={15} />
                      <span>Spin 3D Crew</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setStudyTimerOpen((prev) => !prev)}
                      className="inline-flex items-center gap-1.5 text-sm font-medium text-[#6B625B] hover:text-[#1F1A17] transition-colors whitespace-nowrap shrink-0"
                    >
                      <Timer size={15} />
                      <span>Study Timer</span>
                    </button>
                  </div>
                </div>

                <div className="lg:col-span-6">
                  <div className="rounded-2xl overflow-hidden border border-[#E5E2DC] bg-[#F3F1EC] aspect-[16/10] lg:aspect-auto lg:h-full min-h-[260px]">
                    <MediaImage
                      src={HERO_IMAGE}
                      alt="Backlit sage-green matcha addict sign on a warm cream textured wall"
                      fallbackTitle="Matcha & Macchiatos — Winter Edition"
                      className="w-full h-full object-cover object-center"
                    />
                  </div>
                </div>
              </section>
            )}

            {/* Live Study Spot Status Board (Study Spots tab) */}
            {activeTab === 'study' && (
              <LiveStatusBoard statuses={spotStatuses} onCheckIn={handleSpotCheckIn} />
            )}

            {/* Interactive 3D 360° Crew Showcase, Daily Spin/Quests & Poll (Discover tab) */}
            {activeTab === 'discover' && (
              <div className="space-y-6">
                <Crew3DShowcase
                  initialKey={user && isCharacterKey(user.avatar) ? user.avatar : 'miku'}
                  unlockStats={unlockStats}
                  activeAvatar={user?.avatar ?? null}
                  onEquipAvatar={handleEquipAvatar}
                  onOpenFullStudio={open3DViewer}
                />
                <DailySpinAndQuests
                  progress={cafeProgress}
                  dailyDeck={dailyDeck}
                  dailyPoll={dailyPoll}
                  weeklyStreak={weeklyStreak}
                  isSignedIn={Boolean(user)}
                  onSpin={handleDailySpin}
                  onClaimQuestBonus={handleClaimQuestBonus}
                  onGoToMatcher={() => setActiveTab('matcher')}
                  onFocusPoll={() =>
                    document
                      .getElementById('daily-poll-section')
                      ?.scrollIntoView({ behavior: 'smooth', block: 'center' })
                  }
                />
                <div id="daily-poll-section">
                  <ThisOrThatCard poll={dailyPoll} onVote={handleVotePoll} />
                </div>
                {weeklyPromptPost && (
                  <WeeklyPromptCard
                    prompt={weeklyPromptPost}
                    currentUser={user}
                    onReply={handleAddComment}
                    onRequestAuth={() => openAccountModal('account')}
                  />
                )}
              </div>
            )}

            {/* Feed Controls & Grid */}
            <section className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div>
                  <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#1F1A17]">
                    {feedHeading}
                  </h2>
                  <p className="text-xs text-[#6B625B] mt-1 tabular-nums">
                    {loadingPosts
                      ? 'Loading posts...'
                      : `${filteredPosts.length} ${
                          filteredPosts.length === 1 ? 'entry' : 'entries'
                        } shown`}
                  </p>
                </div>

                {activeTab !== 'discover' && (
                  <button
                    type="button"
                    onClick={openCreatePostModal}
                    className="bg-[#3F5E3A] hover:bg-[#2F482B] text-white font-medium text-sm px-4 py-2.5 rounded-lg inline-flex items-center gap-2 transition-colors self-start sm:self-auto whitespace-nowrap shrink-0"
                  >
                    <Plus size={15} />
                    <span>Share a Spot</span>
                  </button>
                )}
              </div>

              {/* Category (Discover only) + Campus Filter + Search + Sort Bar */}
              <div className="flex flex-col gap-3 pb-2">
                {activeTab === 'discover' && (
                  <div
                    className="flex items-center gap-1 p-1 bg-[#F3F1EC] rounded-lg overflow-x-auto max-w-fit"
                    role="tablist"
                    aria-label="Filter posts by category"
                  >
                    {CATEGORY_FILTERS.map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        role="tab"
                        aria-selected={categoryFilter === cat.id}
                        onClick={() => setCategoryFilter(cat.id)}
                        className={`px-3.5 py-2 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                          categoryFilter === cat.id
                            ? 'bg-white text-[#1F1A17] shadow-xs'
                            : 'text-[#6B625B] hover:text-[#1F1A17]'
                        }`}
                      >
                        {cat.label}
                      </button>
                    ))}
                  </div>
                )}

                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div
                    className="flex items-center gap-1 p-1 bg-[#F3F1EC] rounded-lg overflow-x-auto max-w-full"
                    role="tablist"
                    aria-label="Filter posts by campus"
                  >
                    {CAMPUS_FILTERS.map((campus) => (
                      <button
                        key={campus.id}
                        type="button"
                        role="tab"
                        aria-selected={campusFilter === campus.id}
                        onClick={() => setCampusFilter(campus.id)}
                        className={`px-3.5 py-2 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                          campusFilter === campus.id
                            ? 'bg-white text-[#1F1A17] shadow-xs'
                            : 'text-[#6B625B] hover:text-[#1F1A17]'
                        }`}
                      >
                        {campus.label}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-2.5">
                    <div className="relative flex-1 sm:w-64">
                      <Search
                        size={15}
                        className="absolute left-3 top-1/2 -translate-y-1/2 text-[#6B625B] pointer-events-none"
                      />
                      <input
                        type="search"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search buildings, drinks, users..."
                        aria-label="Search posts"
                        className="w-full bg-white border border-[#E5E2DC] rounded-lg pl-9 pr-3 py-2 text-xs text-[#1F1A17] placeholder:text-[#9A918A] focus:border-[#3F5E3A]"
                      />
                    </div>

                    <select
                      aria-label="Sort posts"
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value as 'newest' | 'popular')}
                      className="bg-white border border-[#E5E2DC] rounded-lg px-3 py-2 text-xs font-medium text-[#1F1A17] shrink-0"
                    >
                      <option value="newest">Newest</option>
                      <option value="popular">Most Liked</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Error / Loading / Empty / Posts Grid */}
              {loadError ? (
                <div className="bg-white border border-[#EBD1BF] rounded-2xl p-8 text-center space-y-3">
                  <p className="text-sm font-medium text-[#7F411E]">{loadError}</p>
                  <button
                    type="button"
                    onClick={reloadFeed}
                    className="text-xs font-semibold text-[#3F5E3A] underline underline-offset-4"
                  >
                    Try Again
                  </button>
                </div>
              ) : loadingPosts ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {[0, 1].map((idx) => (
                    <div
                      key={idx}
                      className="bg-white border border-[#E5E2DC] rounded-2xl overflow-hidden h-[420px]"
                    >
                      <div className="h-56 bg-[#F3F1EC]" />
                      <div className="p-6 space-y-3">
                        <div className="h-3 w-1/3 bg-[#F3F1EC] rounded" />
                        <div className="h-6 w-2/3 bg-[#F3F1EC] rounded" />
                        <div className="h-4 w-full bg-[#F3F1EC] rounded" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : filteredPosts.length === 0 ? (
                <div className="bg-white border border-[#E5E2DC] rounded-2xl p-12 text-center space-y-4">
                  <div className="w-20 h-20 rounded-2xl overflow-hidden border border-[#E5E2DC] bg-[#FAF6F0] mx-auto">
                    <MediaImage
                      src={MASCOT_IMAGE}
                      alt="Matcha Capy mascot"
                      fallbackTitle="Matcha Capy"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <h3 className="font-serif text-2xl font-semibold text-[#1F1A17]">
                    No spots match this filter yet.
                  </h3>
                  <p className="text-sm text-[#6B625B] max-w-md mx-auto">
                    Try clearing your search filter, or be the first student to add a study table,
                    coffee bar, or meal trade tip here.
                  </p>
                  <div className="pt-2 flex items-center justify-center gap-4">
                    {(searchQuery || campusFilter !== 'all' || categoryFilter !== 'all') && (
                      <button
                        type="button"
                        onClick={() => {
                          setSearchQuery('');
                          setCampusFilter('all');
                          setCategoryFilter('all');
                        }}
                        className="text-sm font-medium text-[#6B625B] hover:text-[#1F1A17] underline underline-offset-4"
                      >
                        Reset Filters
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={openCreatePostModal}
                      className="bg-[#3F5E3A] hover:bg-[#2F482B] text-white font-medium text-sm px-4 py-2.5 rounded-lg transition-colors"
                    >
                      Share a Spot
                    </button>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {filteredPosts.map((post) => (
                    <PostCard
                      key={post.id}
                      post={post}
                      currentUser={user}
                      isAdmin={adminStatus.isAdmin}
                      onLike={handleToggleLike}
                      onEdit={openEditPostModal}
                      onDelete={handleDeletePost}
                      onAddComment={handleAddComment}
                      onDeleteComment={handleDeleteComment}
                      onCheckIn={handleSpotCheckIn}
                      onRequestAuth={() => openAccountModal('account')}
                      onViewProfile={setViewingUsername}
                      onReport={handleReportPost}
                    />
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </main>

      {/* Clean Editorial Footer */}
      <footer className="border-t border-[#E5E2DC] bg-white mt-12">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#6B625B]">
          <div className="flex flex-col sm:flex-row items-center gap-1.5 sm:gap-3 text-center sm:text-left">
            <span className="font-serif text-sm font-semibold text-[#1F1A17]">
              Matcha &amp; Macchiatos
            </span>
            <span className="hidden sm:inline" aria-hidden="true">
              ·
            </span>
            <span>Independent student study, coffee &amp; meal trade community.</span>
          </div>

          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={() => setStudyTimerOpen((prev) => !prev)}
              className="hover:text-[#1F1A17] transition-colors"
            >
              Study Timer
            </button>
            <button
              type="button"
              onClick={() => openAccountModal('account')}
              className="hover:text-[#1F1A17] transition-colors"
            >
              {user ? `Account (${user.username})` : 'Create Account'}
            </button>
            <button
              type="button"
              onClick={() => openAccountModal('admin')}
              className="hover:text-[#1F1A17] transition-colors"
            >
              Moderator Access
            </button>
          </div>
        </div>
      </footer>

      {/* Expandable Pomodoro Study Timer */}
      <StudyTimer
        isOpen={studyTimerOpen}
        onClose={() => setStudyTimerOpen(false)}
        onComplete={(label) => notify(`${label} complete — time for a matcha refill.`)}
      />

      {/* Modals */}
      <AccountModal
        isOpen={accountModalOpen}
        initialView={accountModalView}
        user={user}
        adminStatus={adminStatus}
        userPostCount={userPostCount}
        savedDrinkCount={savedDrinks.length}
        unlockStats={unlockStats}
        stamps={passportStamps}
        weeklyStreak={weeklyStreak}
        notifications={notifications}
        onClose={() => {
          setAccountModalOpen(false);
          setPasswordResetToken(null);
        }}
        onAuthChange={handleAuthChange}
        onAdminStatusChange={setAdminStatus}
        onOpenNotification={handleOpenNotification}
        onMarkAllRead={handleMarkAllRead}
        onRefreshNotifications={() => {
          if (user) {
            fetchNotifications()
              .then((res) => setNotifications(res.notifications))
              .catch(() => {});
          }
        }}
        onOpen3DViewer={open3DViewer}
        onOpenPassport={() => {
          setAccountModalOpen(false);
          setActiveTab('passport');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onNotify={notify}
        resetToken={passwordResetToken}
        onResetTokenHandled={() => setPasswordResetToken(null)}
      />

      <Avatar3DModal
        isOpen={avatar3DModalOpen}
        characterKey={avatar3DKey}
        unlockStats={unlockStats}
        activeAvatar={user?.avatar ?? null}
        onSelectCharacter={setAvatar3DKey}
        onEquipAvatar={handleEquipAvatar}
        onClose={() => setAvatar3DModalOpen(false)}
      />

      <PostModal
        isOpen={postModalOpen}
        user={user}
        unlockStats={unlockStats}
        editingPost={editingPost}
        onClose={() => {
          setPostModalOpen(false);
          setEditingPost(null);
        }}
        onSaved={handlePostSaved}
        onRequestAuth={() => openAccountModal('account')}
      />

      <StudentProfileModal
        username={viewingUsername}
        onClose={() => setViewingUsername(null)}
        onOpenPassportTab={() => {
          setActiveTab('passport');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />

      {/* Non-intrusive Toast */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 left-1/2 -translate-x-1/2 z-[60] bg-[#1F1A17] text-white text-xs font-medium px-4 py-2.5 rounded-lg shadow-lg border border-white/10"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
