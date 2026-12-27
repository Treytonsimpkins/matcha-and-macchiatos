import type {
  AdminAnnouncementRecord,
  AdminMemberSummary,
  AdminStampProofRecord,
  AdminStatus,
  AnnouncementCategory,
  AuthConfig,
  AvatarKey,
  CafeProgressState,
  CampusBattlesState,
  CharacterKey,
  CommunityPost,
  DailyDeckState,
  DailyPollState,
  DailySpinResult,
  PassportStampEntry,
  PostCampus,
  PostCategory,
  PostReportRecord,
  ProfileCampus,
  PublicAnnouncement,
  PublicStudentProfile,
  SavedDrinkEntry,
  SavedSpotOrder,
  SpotStatusKind,
  SpotStatusSummary,
  StickerPosition,
  StudentUser,
  UserNotification,
  WeeklyStreakState,
} from '../types';

// Keep auth token strictly in JS memory (never localStorage or sessionStorage)
let authToken: string | null = null;

export function setAuthToken(token: string | null) {
  authToken = token;
}

export function getAuthToken(): string | null {
  return authToken;
}

async function apiRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };

  if (authToken) {
    headers['Authorization'] = `Bearer ${authToken}`;
  }

  const res = await fetch(path, {
    ...options,
    headers,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message =
      typeof data?.error === 'string' ? data.error : 'Request failed. Please try again.';
    throw new Error(message);
  }
  return data as T;
}

export async function fetchSession(): Promise<{ user: StudentUser | null; isAdmin: boolean }> {
  return apiRequest('/api/auth/me');
}

export async function signUpStudent(payload: {
  username: string;
  password: string;
  email?: string;
  campus: ProfileCampus;
  major: string;
  battleTeam?: string;
  bio: string;
  avatar: AvatarKey;
}): Promise<{ token: string; user: StudentUser; isAdmin: boolean }> {
  const result = await apiRequest<{ token: string; user: StudentUser; isAdmin: boolean }>(
    '/api/auth/signup',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    }
  );
  setAuthToken(result.token);
  return result;
}

export async function loginStudent(payload: {
  username: string;
  password: string;
}): Promise<{ token: string; user: StudentUser; isAdmin: boolean }> {
  const result = await apiRequest<{ token: string; user: StudentUser; isAdmin: boolean }>(
    '/api/auth/login',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    }
  );
  setAuthToken(result.token);
  return result;
}

export async function logoutSession(): Promise<void> {
  try {
    await apiRequest('/api/auth/logout', { method: 'POST' });
  } finally {
    setAuthToken(null);
  }
}

export async function fetchAuthConfig(): Promise<AuthConfig> {
  return apiRequest('/api/auth/config');
}

export async function signInWithGoogle(
  credential: string
): Promise<{ token: string; user: StudentUser; isAdmin: boolean; isNewAccount?: boolean }> {
  const result = await apiRequest<{
    token: string;
    user: StudentUser;
    isAdmin: boolean;
    isNewAccount?: boolean;
  }>('/api/auth/google', {
    method: 'POST',
    body: JSON.stringify({ credential }),
  });
  setAuthToken(result.token);
  return result;
}

export async function requestPasswordReset(
  email: string
): Promise<{ ok: boolean; message: string }> {
  return apiRequest('/api/auth/forgot-password', {
    method: 'POST',
    body: JSON.stringify({ email }),
  });
}

export async function confirmPasswordReset(payload: {
  token: string;
  newPassword: string;
}): Promise<{ token: string; user: StudentUser; isAdmin: boolean }> {
  const result = await apiRequest<{ token: string; user: StudentUser; isAdmin: boolean }>(
    '/api/auth/reset-password',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    }
  );
  setAuthToken(result.token);
  return result;
}

export async function updateStudentProfile(payload: {
  email?: string;
  campus: ProfileCampus;
  major: string;
  battleTeam?: string;
  bio: string;
  avatar: AvatarKey;
}): Promise<{ user: StudentUser }> {
  return apiRequest('/api/auth/profile', {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export async function fetchAdminStatus(): Promise<AdminStatus> {
  return apiRequest('/api/admin/status');
}

export async function claimAdminPassword(password: string): Promise<{ token: string; isAdmin: boolean }> {
  const result = await apiRequest<{ token: string; isAdmin: boolean }>('/api/admin/claim', {
    method: 'POST',
    body: JSON.stringify({ password }),
  });
  setAuthToken(result.token);
  return result;
}

export async function loginAdmin(password: string): Promise<{ token: string; isAdmin: boolean }> {
  const result = await apiRequest<{ token: string; isAdmin: boolean }>('/api/admin/login', {
    method: 'POST',
    body: JSON.stringify({ password }),
  });
  setAuthToken(result.token);
  return result;
}

export async function logoutAdmin(): Promise<{ isAdmin: boolean }> {
  return apiRequest('/api/admin/logout', { method: 'POST' });
}

export async function fetchAdminMembers(): Promise<{
  members: AdminMemberSummary[];
  announcements: AdminAnnouncementRecord[];
}> {
  return apiRequest('/api/admin/members');
}

export async function sendAdminMessage(payload: {
  targetType: 'all' | 'user';
  targetUserId?: string;
  title?: string;
  message: string;
}): Promise<{
  announcement: AdminAnnouncementRecord;
  recipientCount: number;
  announcements: AdminAnnouncementRecord[];
}> {
  return apiRequest('/api/admin/message', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function deleteAdminAnnouncement(id: string): Promise<{
  announcements: AdminAnnouncementRecord[];
}> {
  return apiRequest(`/api/admin/announcements/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export async function fetchStudentProfile(
  username: string
): Promise<{ profile: PublicStudentProfile }> {
  return apiRequest(`/api/users/${encodeURIComponent(username)}/profile`);
}

export async function fetchAdminStampProofs(): Promise<{ proofs: AdminStampProofRecord[] }> {
  return apiRequest('/api/admin/stamps');
}

export async function deleteAdminStampProof(
  userId: string,
  spotKey: string
): Promise<{ removed: boolean }> {
  return apiRequest(
    `/api/admin/stamps/${encodeURIComponent(userId)}/${encodeURIComponent(spotKey)}`,
    { method: 'DELETE' }
  );
}

export async function resetMemberPassword(
  userId: string,
  newPassword: string
): Promise<{ ok: boolean; username: string }> {
  return apiRequest(`/api/admin/users/${encodeURIComponent(userId)}/reset-password`, {
    method: 'POST',
    body: JSON.stringify({ newPassword }),
  });
}

export async function reportPost(
  postId: string,
  reason?: string
): Promise<{ reportId?: string; alreadyReported?: boolean }> {
  return apiRequest(`/api/posts/${encodeURIComponent(postId)}/report`, {
    method: 'POST',
    body: JSON.stringify({ reason }),
  });
}

export async function fetchAdminReports(): Promise<{ reports: PostReportRecord[] }> {
  return apiRequest('/api/admin/reports');
}

export async function dismissAdminReport(id: string): Promise<{ removed: boolean }> {
  return apiRequest(`/api/admin/reports/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

// ==========================================
// PUBLIC ANNOUNCEMENTS & EVENTS
// ==========================================
export async function fetchAnnouncements(): Promise<{
  announcements: PublicAnnouncement[];
}> {
  return apiRequest('/api/announcements');
}

export async function createAnnouncement(payload: {
  title: string;
  message: string;
  category: AnnouncementCategory;
  eventDate?: string;
  eventLocation?: string;
  image?: string;
  pinned?: boolean;
  notifyMembers?: boolean;
}): Promise<{
  announcement: PublicAnnouncement;
  announcements: PublicAnnouncement[];
  notifiedCount: number;
}> {
  return apiRequest('/api/announcements', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function toggleAnnouncementPin(
  id: string,
  pinned: boolean
): Promise<{ announcements: PublicAnnouncement[] }> {
  return apiRequest(`/api/announcements/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify({ pinned }),
  });
}

export async function fetchPosts(): Promise<{ posts: CommunityPost[] }> {
  return apiRequest('/api/posts');
}

export async function createPost(payload: {
  category: Exclude<PostCategory, 'Weekly Prompt'>;
  campus: PostCampus;
  location: string;
  mapUrl: string;
  image: string;
  characterSticker?: CharacterKey | null;
  stickerPosition?: StickerPosition;
  content: string;
}): Promise<{ post: CommunityPost }> {
  return apiRequest('/api/posts', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function updatePost(
  postId: string,
  payload: {
    category: PostCategory;
    campus: PostCampus;
    location: string;
    mapUrl: string;
    image: string;
    characterSticker?: CharacterKey | null;
    stickerPosition?: StickerPosition;
    content: string;
  }
): Promise<{ post: CommunityPost }> {
  return apiRequest(`/api/posts/${encodeURIComponent(postId)}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export async function deletePost(postId: string): Promise<void> {
  await apiRequest(`/api/posts/${encodeURIComponent(postId)}`, {
    method: 'DELETE',
  });
}

export async function togglePostLike(postId: string): Promise<{ post: CommunityPost }> {
  return apiRequest(`/api/posts/${encodeURIComponent(postId)}/like`, {
    method: 'POST',
  });
}

export async function addPostComment(
  postId: string,
  text: string
): Promise<{ post: CommunityPost }> {
  return apiRequest(`/api/posts/${encodeURIComponent(postId)}/comments`, {
    method: 'POST',
    body: JSON.stringify({ text }),
  });
}

export async function deletePostComment(
  postId: string,
  commentId: string
): Promise<{ post: CommunityPost }> {
  return apiRequest(
    `/api/posts/${encodeURIComponent(postId)}/comments/${encodeURIComponent(commentId)}`,
    {
      method: 'DELETE',
    }
  );
}

// ==========================================
// LIVE STUDY SPOT STATUS CHECK-INS
// ==========================================
export async function fetchSpotStatuses(): Promise<{ statuses: SpotStatusSummary[] }> {
  return apiRequest('/api/status');
}

export async function submitSpotCheckIn(payload: {
  location: string;
  campus: PostCampus;
  status: SpotStatusKind;
}): Promise<{
  summary: SpotStatusSummary | null;
  statuses: SpotStatusSummary[];
  passportStamps: PassportStampEntry[];
  earnedStamp: PassportStampEntry | null;
  weeklyStreak?: WeeklyStreakState;
  battles?: CampusBattlesState;
}> {
  return apiRequest('/api/status', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

// ==========================================
// DAILY DECK (5 CARDS / DAY + MYSTERY CARD)
// ==========================================
export async function fetchDailyDeck(): Promise<{
  deck: DailyDeckState;
  discoveredMysteryIds: string[];
}> {
  return apiRequest('/api/daily-deck');
}

export async function revealMysteryCard(): Promise<{
  deck: DailyDeckState;
  discoveredMysteryIds: string[];
}> {
  return apiRequest('/api/daily-deck/reveal', {
    method: 'POST',
  });
}

export async function recordDailySwipe(
  drinkId: string,
  direction: 'left' | 'right'
): Promise<{
  deck: DailyDeckState;
  savedDrinks: SavedDrinkEntry[];
  weeklyStreak?: WeeklyStreakState;
}> {
  return apiRequest('/api/daily-deck/swipe', {
    method: 'POST',
    body: JSON.stringify({ drinkId, direction }),
  });
}

// ==========================================
// THIS OR THAT (DAILY POLL)
// ==========================================
export async function fetchDailyPoll(voterId?: string): Promise<{ poll: DailyPollState }> {
  const qs = voterId ? `?voterId=${encodeURIComponent(voterId)}` : '';
  return apiRequest(`/api/daily-poll${qs}`);
}

export async function voteDailyPoll(
  choice: 'a' | 'b',
  voterId?: string
): Promise<{ poll: DailyPollState }> {
  return apiRequest('/api/daily-poll/vote', {
    method: 'POST',
    body: JSON.stringify({ choice, voterId }),
  });
}

// ==========================================
// CAMPUS BATTLES & WEEKLY STREAK
// ==========================================
export async function fetchCampusBattles(): Promise<{ battles: CampusBattlesState }> {
  return apiRequest('/api/battles');
}

export async function selectBattleTeam(
  battleTeam: string
): Promise<{ user: StudentUser; battles: CampusBattlesState }> {
  return apiRequest('/api/battles/team', {
    method: 'POST',
    body: JSON.stringify({ battleTeam }),
  });
}

export async function fetchWeeklyStreak(): Promise<{ streak: WeeklyStreakState }> {
  return apiRequest('/api/streak');
}

export async function fetchCafeProgress(): Promise<{ progress: CafeProgressState }> {
  return apiRequest('/api/progress');
}

export async function spinDailyWheel(): Promise<DailySpinResult> {
  return apiRequest('/api/daily-spin', { method: 'POST' });
}

export async function claimDailyQuestBonus(): Promise<{
  progress: CafeProgressState;
  beansAwarded: number;
}> {
  return apiRequest('/api/quests/claim', { method: 'POST' });
}

// ==========================================
// WANT TO TRY & RATINGS
// ==========================================
export async function fetchSavedDrinks(): Promise<{ savedDrinks: SavedDrinkEntry[] }> {
  return apiRequest('/api/matches');
}

export async function saveDrinkMatch(
  drinkId: string
): Promise<{ savedDrinks: SavedDrinkEntry[] }> {
  return apiRequest('/api/matches', {
    method: 'POST',
    body: JSON.stringify({ drinkId }),
  });
}

export async function rateSavedDrink(
  drinkId: string,
  payload: { tried: boolean; rating: number | null; note: string }
): Promise<{
  savedDrinks: SavedDrinkEntry[];
  passportStamps: PassportStampEntry[];
  earnedStamp: PassportStampEntry | null;
  weeklyStreak?: WeeklyStreakState;
  battles?: CampusBattlesState;
}> {
  return apiRequest(`/api/matches/${encodeURIComponent(drinkId)}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export async function removeDrinkMatch(
  drinkId: string
): Promise<{ savedDrinks: SavedDrinkEntry[] }> {
  return apiRequest(`/api/matches/${encodeURIComponent(drinkId)}`, {
    method: 'DELETE',
  });
}

// ==========================================
// COFFEE PASSPORT STAMPS
// ==========================================
export async function fetchPassportStamps(): Promise<{
  stamps: PassportStampEntry[];
  discoveredMysteryIds?: string[];
  weeklyStreak?: WeeklyStreakState;
}> {
  return apiRequest('/api/passport');
}

export async function stampPassportSpot(
  spotKey: string,
  proofImage: string,
  proofNote?: string
): Promise<{
  stamps: PassportStampEntry[];
  earnedStamp: PassportStampEntry;
  isNew: boolean;
  weeklyStreak?: WeeklyStreakState;
  battles?: CampusBattlesState;
}> {
  return apiRequest('/api/passport/stamp', {
    method: 'POST',
    body: JSON.stringify({ spotKey, proofImage, proofNote }),
  });
}

// ==========================================
// SAVED "MY USUAL" SPOT ORDERS
// ==========================================
export async function fetchSpotOrders(): Promise<{ orders: SavedSpotOrder[] }> {
  return apiRequest('/api/spot-orders');
}

export async function saveSpotOrder(
  spotKey: string,
  orderText: string
): Promise<{ orders: SavedSpotOrder[] }> {
  return apiRequest(`/api/spot-orders/${encodeURIComponent(spotKey)}`, {
    method: 'PUT',
    body: JSON.stringify({ orderText }),
  });
}

export async function deleteSpotOrder(spotKey: string): Promise<{ orders: SavedSpotOrder[] }> {
  return apiRequest(`/api/spot-orders/${encodeURIComponent(spotKey)}`, {
    method: 'DELETE',
  });
}

// ==========================================
// NOTIFICATIONS
// ==========================================
export async function fetchNotifications(): Promise<{ notifications: UserNotification[] }> {
  return apiRequest('/api/notifications');
}

export async function markAllNotificationsRead(): Promise<{ notifications: UserNotification[] }> {
  return apiRequest('/api/notifications/read-all', { method: 'POST' });
}

export async function markNotificationRead(
  notificationId: string
): Promise<{ notifications: UserNotification[] }> {
  return apiRequest(`/api/notifications/${encodeURIComponent(notificationId)}/read`, {
    method: 'POST',
  });
}

export function isSafeHttpUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function compressImageFile(file: File, maxDim = 960, quality = 0.78): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('Please select a valid image file.'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected image.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Could not decode the selected image.'));
      img.onload = () => {
        let width = img.width;
        let height = img.height;
        if (width > maxDim || height > maxDim) {
          if (width > height) {
            height = Math.round(height * (maxDim / width));
            width = maxDim;
          } else {
            width = Math.round(width * (maxDim / height));
            height = maxDim;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas compression unavailable.'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        if (dataUrl.length > 650_000) {
          resolve(canvas.toDataURL('image/jpeg', 0.58));
        } else {
          resolve(dataUrl);
        }
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
