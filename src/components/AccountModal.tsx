import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Bell, Box, CheckCheck, Lock, Megaphone, ShieldCheck, X } from 'lucide-react';
import {
  KAWAII_CHARACTERS,
  getCharacterProgressText,
  isCharacterKey,
  isCharacterUnlocked,
} from '../catalog/characters';
import { AVATAR_OPTIONS } from '../catalog/drinks';
import { BATTLE_TEAMS, formatRelativeTime } from '../catalog/spots';
import {
  claimAdminPassword,
  confirmPasswordReset,
  fetchAuthConfig,
  loginAdmin,
  loginStudent,
  logoutAdmin,
  logoutSession,
  requestPasswordReset,
  signInWithGoogle,
  signUpStudent,
  updateStudentProfile,
} from '../lib/api';
import type {
  AdminStatus,
  AuthConfig,
  AvatarKey,
  CharacterUnlockStats,
  PassportStampEntry,
  ProfileCampus,
  StudentUser,
  UserNotification,
  WeeklyStreakState,
} from '../types';
import AdminContactPanel from './AdminContactPanel';
import AvatarBadge, { AvatarIcon } from './AvatarBadge';
import GoogleSignInButton from './GoogleSignInButton';
import ProfilePassportCard from './ProfilePassportCard';

interface AccountModalProps {
  isOpen: boolean;
  initialView: 'account' | 'admin' | 'inbox';
  user: StudentUser | null;
  adminStatus: AdminStatus;
  userPostCount: number;
  savedDrinkCount: number;
  unlockStats: CharacterUnlockStats;
  stamps: PassportStampEntry[];
  weeklyStreak?: WeeklyStreakState;
  notifications: UserNotification[];
  onClose: () => void;
  onAuthChange: (user: StudentUser | null, isAdmin: boolean) => void;
  onAdminStatusChange: (status: AdminStatus) => void;
  onOpenNotification: (postId: string | null, notifId: string) => void;
  onMarkAllRead: () => void;
  onRefreshNotifications?: () => void;
  onOpen3DViewer: (key: import('../types').CharacterKey) => void;
  onOpenPassport: () => void;
  onNotify: (message: string) => void;
  resetToken?: string | null;
  onResetTokenHandled?: () => void;
}

export default function AccountModal({
  isOpen,
  initialView,
  user,
  adminStatus,
  userPostCount,
  savedDrinkCount,
  unlockStats,
  stamps,
  weeklyStreak,
  notifications,
  onClose,
  onAuthChange,
  onAdminStatusChange,
  onOpenNotification,
  onMarkAllRead,
  onRefreshNotifications,
  onOpen3DViewer,
  onOpenPassport,
  onNotify,
  resetToken = null,
  onResetTokenHandled,
}: AccountModalProps) {
  const stampCount = unlockStats.stampCount;
  const zeroStats: CharacterUnlockStats = { stampCount: 0, triedCount: 0, mysteryCount: 0 };
  const [section, setSection] = useState<
    'signup' | 'login' | 'forgot' | 'reset' | 'profile' | 'inbox' | 'admin'
  >('signup');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [authConfig, setAuthConfig] = useState<AuthConfig>({
    googleEnabled: false,
    googleClientId: null,
    emailResetEnabled: false,
  });

  // Sign up fields
  const [signupUsername, setSignupUsername] = useState('');
  const [signupPassword, setSignupPassword] = useState('');
  const [signupEmail, setSignupEmail] = useState('');
  const [signupCampus, setSignupCampus] = useState<ProfileCampus>('Main Campus');
  const [signupMajor, setSignupMajor] = useState('');
  const [signupBattleTeam, setSignupBattleTeam] = useState('');
  const [signupBio, setSignupBio] = useState('');
  const [signupAvatar, setSignupAvatar] = useState<AvatarKey>('capy');

  // Login fields
  const [loginUsername, setLoginUsername] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Profile edit fields
  const [editEmail, setEditEmail] = useState('');
  const [editCampus, setEditCampus] = useState<ProfileCampus>('Main Campus');
  const [editMajor, setEditMajor] = useState('');
  const [editBattleTeam, setEditBattleTeam] = useState('');
  const [editBio, setEditBio] = useState('');
  const [editAvatar, setEditAvatar] = useState<AvatarKey>('capy');

  // Forgot / Reset password fields
  const [forgotEmail, setForgotEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');

  // Admin fields
  const [adminPassword, setAdminPassword] = useState('');
  const [adminConfirm, setAdminConfirm] = useState('');

  const unreadCount = notifications.filter((n) => !n.read).length;

  useEffect(() => {
    if (!isOpen) return;
    fetchAuthConfig()
      .then((cfg) => setAuthConfig(cfg))
      .catch(() => {});
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    setNotice('');
    setAdminPassword('');
    setAdminConfirm('');
    setNewPassword('');
    setConfirmNewPassword('');
    if (resetToken) {
      setSection('reset');
    } else if (initialView === 'admin') {
      setSection('admin');
    } else if (initialView === 'inbox' && user) {
      setSection('inbox');
    } else if (user) {
      setSection('profile');
      setEditEmail(user.email || '');
      setEditCampus(user.campus);
      setEditMajor(user.major);
      setEditBattleTeam(user.battleTeam || '');
      setEditBio(user.bio);
      setEditAvatar(user.avatar);
    } else {
      setSection('signup');
    }
  }, [isOpen, initialView, user, resetToken]);

  useEffect(() => {
    if (!isOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  async function handleSignUp(e: FormEvent) {
    e.preventDefault();
    setError('');
    const cleanedEmail = signupEmail.trim();
    if (!cleanedEmail) {
      setError('Please enter your email address.');
      return;
    }
    setBusy(true);
    try {
      const res = await signUpStudent({
        username: signupUsername,
        password: signupPassword,
        email: cleanedEmail,
        campus: signupCampus,
        major: signupMajor,
        battleTeam: signupBattleTeam || undefined,
        bio: signupBio,
        avatar: signupAvatar,
      });
      onAuthChange(res.user, res.isAdmin);
      onNotify(`Welcome to Matcha & Macchiatos, ${res.user.username}.`);
      setSignupUsername('');
      setSignupPassword('');
      setSignupEmail('');
      setSignupMajor('');
      setSignupBattleTeam('');
      setSignupBio('');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create account.');
    } finally {
      setBusy(false);
    }
  }

  async function handleLogin(e: FormEvent) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const res = await loginStudent({
        username: loginUsername,
        password: loginPassword,
      });
      onAuthChange(res.user, res.isAdmin);
      onNotify(`Signed in as ${res.user.username}.`);
      setLoginPassword('');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign-in failed.');
    } finally {
      setBusy(false);
    }
  }

  async function handleGoogleCredential(credential: string) {
    setError('');
    setNotice('');
    setBusy(true);
    try {
      const res = await signInWithGoogle(credential);
      onAuthChange(res.user, res.isAdmin);
      onNotify(
        res.isNewAccount
          ? `Welcome to Matcha & Macchiatos, ${res.user.username}!`
          : `Signed in as ${res.user.username}.`
      );
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google sign-in failed.');
    } finally {
      setBusy(false);
    }
  }

  async function handleForgotPassword(e: FormEvent) {
    e.preventDefault();
    setError('');
    setNotice('');
    setBusy(true);
    try {
      const res = await requestPasswordReset(forgotEmail.trim());
      setNotice(res.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send reset email.');
    } finally {
      setBusy(false);
    }
  }

  async function handleConfirmReset(e: FormEvent) {
    e.preventDefault();
    setError('');
    if (!resetToken) {
      setError('This reset link is missing or expired.');
      return;
    }
    if (newPassword.length < 6) {
      setError('New password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setError('Passwords do not match.');
      return;
    }
    setBusy(true);
    try {
      const res = await confirmPasswordReset({ token: resetToken, newPassword });
      onAuthChange(res.user, res.isAdmin);
      onResetTokenHandled?.();
      setNewPassword('');
      setConfirmNewPassword('');
      onNotify('Password updated—you are now signed in.');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not reset password.');
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveProfile(e: FormEvent) {
    e.preventDefault();
    setError('');
    const cleanedEditEmail = editEmail.trim();
    if (!cleanedEditEmail) {
      setError('Please enter your email address.');
      return;
    }
    setBusy(true);
    try {
      const res = await updateStudentProfile({
        email: cleanedEditEmail,
        campus: editCampus,
        major: editMajor,
        battleTeam: editBattleTeam || undefined,
        bio: editBio,
        avatar: editAvatar,
      });
      onAuthChange(res.user, adminStatus.isAdmin);
      onNotify('Profile updated.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update profile.');
    } finally {
      setBusy(false);
    }
  }

  async function handleSignOut() {
    setBusy(true);
    try {
      await logoutSession();
      onAuthChange(null, false);
      onAdminStatusChange({ ...adminStatus, isAdmin: false });
      onNotify('Signed out.');
      onClose();
    } finally {
      setBusy(false);
    }
  }

  async function handleAdminClaim(e: FormEvent) {
    e.preventDefault();
    setError('');
    if (adminPassword !== adminConfirm) {
      setError('Passwords do not match.');
      return;
    }
    setBusy(true);
    try {
      const res = await claimAdminPassword(adminPassword);
      onAdminStatusChange({ mode: 'claimed', isAdmin: res.isAdmin });
      onAuthChange(user, res.isAdmin);
      onNotify('Moderator password saved and unlocked.');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not claim moderator access.');
    } finally {
      setBusy(false);
    }
  }

  async function handleAdminSignIn(e: FormEvent) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const res = await loginAdmin(adminPassword);
      onAdminStatusChange({ ...adminStatus, isAdmin: res.isAdmin });
      onAuthChange(user, res.isAdmin);
      onNotify('Moderator tools unlocked.');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid moderator passcode.');
    } finally {
      setBusy(false);
    }
  }

  async function handleAdminSignOut() {
    setBusy(true);
    try {
      await logoutAdmin();
      onAdminStatusChange({ ...adminStatus, isAdmin: false });
      onAuthChange(user, false);
      onNotify('Exited moderator mode.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-[#1F1A17]/50 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-5 overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-labelledby="account-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`bg-white border border-[#E5E2DC] rounded-2xl w-full max-h-[90dvh] flex flex-col overflow-hidden shadow-xl transition-all ${
          section === 'admin' && adminStatus.isAdmin ? 'max-w-lg' : 'max-w-md'
        }`}
      >
        {/* Pinned Header + Tabs so X button is always visible */}
        <div className="shrink-0 px-5 sm:px-7 pt-5 sm:pt-6 pb-4 border-b border-[#EFECE6] bg-white space-y-4">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <h2 id="account-modal-title" className="font-serif text-2xl font-semibold text-[#1F1A17]">
                {section === 'admin'
                  ? 'Moderator Access'
                  : section === 'inbox'
                    ? 'Replies & Activity'
                    : section === 'forgot'
                      ? 'Reset Password'
                      : section === 'reset'
                        ? 'Set New Password'
                        : user
                          ? 'Student Profile'
                          : 'Student Account'}
              </h2>
              <p className="text-xs text-[#6B625B] mt-1">
                {section === 'admin'
                  ? 'Manage community posts and contact members directly.'
                  : section === 'inbox'
                    ? 'Announcements and replies from the community.'
                    : section === 'forgot'
                      ? 'Enter the email on your account and we will send a reset link.'
                      : section === 'reset'
                        ? 'Choose a new password for your account.'
                        : 'Sync your Daily 5, Want to Try list, and Coffee Passport stamps.'}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="w-9 h-9 rounded-lg border border-[#E5E2DC] flex items-center justify-center text-[#6B625B] hover:text-[#1F1A17] hover:bg-[#F3F1EC] transition-colors shrink-0"
            >
              <X size={18} />
            </button>
          </div>

          {/* Navigation Switcher */}
          <div className="flex items-center gap-1 p-1 bg-[#F3F1EC] rounded-lg">
            {user ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setError('');
                    setSection('profile');
                  }}
                  className={`flex-1 py-2 px-3 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                    section === 'profile'
                      ? 'bg-white text-[#1F1A17] shadow-xs'
                      : 'text-[#6B625B] hover:text-[#1F1A17]'
                  }`}
                >
                  Profile
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setError('');
                    setSection('inbox');
                  }}
                  className={`flex-1 py-2 px-3 rounded-md text-xs font-medium transition-colors whitespace-nowrap tabular-nums ${
                    section === 'inbox'
                      ? 'bg-white text-[#1F1A17] shadow-xs'
                      : 'text-[#6B625B] hover:text-[#1F1A17]'
                  }`}
                >
                  Inbox{unreadCount > 0 ? ` (${unreadCount})` : ''}
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setError('');
                    setSection('signup');
                  }}
                  className={`flex-1 py-2 px-3 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                    section === 'signup'
                      ? 'bg-white text-[#1F1A17] shadow-xs'
                      : 'text-[#6B625B] hover:text-[#1F1A17]'
                  }`}
                >
                  Create Account
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setError('');
                    setSection('login');
                  }}
                  className={`flex-1 py-2 px-3 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                    section === 'login'
                      ? 'bg-white text-[#1F1A17] shadow-xs'
                      : 'text-[#6B625B] hover:text-[#1F1A17]'
                  }`}
                >
                  Sign In
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => {
                setError('');
                setSection('admin');
              }}
              className={`py-2 px-3 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                section === 'admin'
                  ? 'bg-white text-[#1F1A17] shadow-xs'
                  : 'text-[#6B625B] hover:text-[#1F1A17]'
              }`}
            >
              Moderator
            </button>
          </div>
        </div>

        {/* Scrollable Modal Body */}
        <div className="flex-1 min-h-0 overflow-y-auto px-5 sm:px-7 py-5 space-y-5">
        {error && (
          <div className="p-3 rounded-lg bg-[#FBF4EF] border border-[#EBD1BF] text-xs font-medium text-[#7F411E]">
            {error}
          </div>
        )}
        {notice && (
          <div className="p-3 rounded-lg bg-[#F3F6F1] border border-[#CCD9C4] text-xs font-medium text-[#233720]">
            {notice}
          </div>
        )}

        {/* CREATE ACCOUNT */}
        {section === 'signup' && !user && (
          <form onSubmit={handleSignUp} className="space-y-4">
            {authConfig.googleEnabled && authConfig.googleClientId && (
              <div className="space-y-3">
                <GoogleSignInButton
                  clientId={authConfig.googleClientId}
                  context="signup"
                  disabled={busy}
                  onCredential={handleGoogleCredential}
                  onError={setError}
                />
                <div className="flex items-center gap-3">
                  <div className="h-px flex-1 bg-[#E5E2DC]" />
                  <span className="text-[11px] text-[#9A918A] uppercase tracking-wider">or</span>
                  <div className="h-px flex-1 bg-[#E5E2DC]" />
                </div>
              </div>
            )}
            <div>
              <label htmlFor="signup-username" className="block text-xs font-medium text-[#1F1A17] mb-1.5">
                Username
              </label>
              <input
                id="signup-username"
                type="text"
                required
                minLength={3}
                maxLength={24}
                value={signupUsername}
                onChange={(e) => setSignupUsername(e.target.value)}
                placeholder="e.g. RowdyMatchaFan"
                className="w-full bg-[#FAF9F6] border border-[#E5E2DC] rounded-lg px-3.5 py-2.5 text-sm text-[#1F1A17] placeholder:text-[#9A918A] focus:bg-white transition-colors"
              />
            </div>

            <div>
              <label htmlFor="signup-password" className="block text-xs font-medium text-[#1F1A17] mb-1.5">
                Password
              </label>
              <input
                id="signup-password"
                type="password"
                required
                minLength={6}
                maxLength={128}
                value={signupPassword}
                onChange={(e) => setSignupPassword(e.target.value)}
                placeholder="At least 6 characters"
                className="w-full bg-[#FAF9F6] border border-[#E5E2DC] rounded-lg px-3.5 py-2.5 text-sm text-[#1F1A17] placeholder:text-[#9A918A] focus:bg-white transition-colors"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="signup-campus" className="block text-xs font-medium text-[#1F1A17] mb-1.5">
                  Home Campus
                </label>
                <select
                  id="signup-campus"
                  value={signupCampus}
                  onChange={(e) => setSignupCampus(e.target.value as ProfileCampus)}
                  className="w-full bg-[#FAF9F6] border border-[#E5E2DC] rounded-lg px-3 py-2.5 text-sm text-[#1F1A17] focus:bg-white"
                >
                  <option value="Main Campus">Main Campus</option>
                  <option value="Downtown Campus">Downtown Campus</option>
                  <option value="Both Campuses">Both Campuses</option>
                </select>
              </div>
              <div>
                <label htmlFor="signup-major" className="block text-xs font-medium text-[#1F1A17] mb-1.5">
                  Major (Optional)
                </label>
                <input
                  id="signup-major"
                  type="text"
                  maxLength={60}
                  value={signupMajor}
                  onChange={(e) => setSignupMajor(e.target.value)}
                  placeholder="e.g. Architecture"
                  className="w-full bg-[#FAF9F6] border border-[#E5E2DC] rounded-lg px-3.5 py-2.5 text-sm text-[#1F1A17] placeholder:text-[#9A918A] focus:bg-white"
                />
              </div>
            </div>

            <div>
              <label htmlFor="signup-team" className="block text-xs font-medium text-[#1F1A17] mb-1.5">
                Campus Battle Team (Optional)
              </label>
              <select
                id="signup-team"
                value={signupBattleTeam}
                onChange={(e) => setSignupBattleTeam(e.target.value)}
                className="w-full bg-[#FAF9F6] border border-[#E5E2DC] rounded-lg px-3 py-2.5 text-sm text-[#1F1A17] focus:bg-white"
              >
                <option value="">Auto-pick from major</option>
                {BATTLE_TEAMS.map((team) => (
                  <option key={team.name} value={team.name}>
                    {team.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="signup-email" className="block text-xs font-medium text-[#1F1A17] mb-1.5">
                Email Address *
              </label>
              <input
                id="signup-email"
                type="email"
                required
                maxLength={120}
                value={signupEmail}
                onChange={(e) => setSignupEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full bg-[#FAF9F6] border border-[#E5E2DC] rounded-lg px-3.5 py-2.5 text-sm text-[#1F1A17] placeholder:text-[#9A918A] focus:bg-white"
              />
              <p className="text-[11px] text-[#6B625B] mt-1">
                Required for account &amp; giveaway updates. Any email works—only visible to moderators.
              </p>
            </div>

            <div className="space-y-2.5">
              <span className="block text-xs font-medium text-[#1F1A17]">
                Profile Character or Emblem
              </span>
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 max-h-56 overflow-y-auto pr-0.5">
                {KAWAII_CHARACTERS.map((char) => {
                  const unlocked = isCharacterUnlocked(char.key, zeroStats);
                  const selected = signupAvatar === char.key;
                  return (
                    <button
                      key={char.key}
                      type="button"
                      disabled={!unlocked}
                      onClick={() => setSignupAvatar(char.key)}
                      title={unlocked ? char.name : `Unlock: ${char.unlockLabel}`}
                      aria-label={char.name}
                      aria-pressed={selected}
                      className={`relative rounded-xl p-1.5 flex flex-col items-center gap-1 border transition-all ${
                        selected
                          ? `${char.accentBg} border-[#3F5E3A] ring-1 ring-[#3F5E3A]`
                          : unlocked
                            ? 'bg-[#FAF9F6] border-[#E5E2DC] hover:border-[#C5BFB6]'
                            : 'bg-[#F3F1EC] border-dashed border-[#D6CEC0] opacity-75 cursor-not-allowed'
                      }`}
                    >
                      <div className="relative w-11 h-11 rounded-lg overflow-hidden bg-white">
                        <img
                          src={char.image}
                          alt={char.name}
                          referrerPolicy="no-referrer"
                          className={`w-full h-full object-cover ${unlocked ? '' : 'grayscale opacity-45'}`}
                        />
                        {!unlocked && (
                          <span className="absolute inset-0 flex items-center justify-center bg-[#1F1A17]/20">
                            <Lock size={12} className="text-white drop-shadow-xs" />
                          </span>
                        )}
                      </div>
                      <span className="text-[10px] font-medium text-[#352E2A] leading-tight truncate w-full text-center">
                        {unlocked ? char.name.split(' ')[0] : char.unlockLabel}
                      </span>
                    </button>
                  );
                })}
              </div>
              <div className="grid grid-cols-6 gap-1.5">
                {AVATAR_OPTIONS.filter(
                  (opt) => !KAWAII_CHARACTERS.some((c) => c.key === opt.key)
                ).map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setSignupAvatar(opt.key)}
                    title={opt.label}
                    aria-label={opt.label}
                    aria-pressed={signupAvatar === opt.key}
                    className={`h-9 rounded-lg flex items-center justify-center border transition-colors ${
                      signupAvatar === opt.key
                        ? `${opt.bg} ${opt.text} border-[#3F5E3A] ring-1 ring-[#3F5E3A]`
                        : 'bg-[#FAF9F6] text-[#6B625B] border-[#E5E2DC] hover:border-[#C5BFB6]'
                    }`}
                  >
                    <AvatarIcon avatar={opt.key} size={16} />
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label htmlFor="signup-bio" className="block text-xs font-medium text-[#1F1A17] mb-1.5">
                Short Bio (Optional)
              </label>
              <input
                id="signup-bio"
                type="text"
                maxLength={160}
                value={signupBio}
                onChange={(e) => setSignupBio(e.target.value)}
                placeholder="Favorite study floor or go-to espresso order"
                className="w-full bg-[#FAF9F6] border border-[#E5E2DC] rounded-lg px-3.5 py-2.5 text-sm text-[#1F1A17] placeholder:text-[#9A918A] focus:bg-white"
              />
            </div>

            <button
              type="submit"
              disabled={busy}
              className="w-full bg-[#3F5E3A] hover:bg-[#2F482B] disabled:opacity-60 text-white font-medium py-2.5 px-4 rounded-lg text-sm transition-colors"
            >
              {busy ? 'Creating Account...' : 'Create Account'}
            </button>
          </form>
        )}

        {/* SIGN IN */}
        {section === 'login' && !user && (
          <form onSubmit={handleLogin} className="space-y-4">
            {authConfig.googleEnabled && authConfig.googleClientId && (
              <div className="space-y-3">
                <GoogleSignInButton
                  clientId={authConfig.googleClientId}
                  context="signin"
                  disabled={busy}
                  onCredential={handleGoogleCredential}
                  onError={setError}
                />
                <div className="flex items-center gap-3">
                  <div className="h-px flex-1 bg-[#E5E2DC]" />
                  <span className="text-[11px] text-[#9A918A] uppercase tracking-wider">or</span>
                  <div className="h-px flex-1 bg-[#E5E2DC]" />
                </div>
              </div>
            )}
            <div>
              <label htmlFor="login-username" className="block text-xs font-medium text-[#1F1A17] mb-1.5">
                Username or Email
              </label>
              <input
                id="login-username"
                type="text"
                required
                value={loginUsername}
                onChange={(e) => setLoginUsername(e.target.value)}
                placeholder="Your username or email"
                className="w-full bg-[#FAF9F6] border border-[#E5E2DC] rounded-lg px-3.5 py-2.5 text-sm text-[#1F1A17] placeholder:text-[#9A918A] focus:bg-white"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="login-password" className="block text-xs font-medium text-[#1F1A17]">
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setError('');
                    setNotice('');
                    setForgotEmail(loginUsername.includes('@') ? loginUsername : '');
                    setSection('forgot');
                  }}
                  className="text-xs font-medium text-[#3F5E3A] hover:underline"
                >
                  Forgot password?
                </button>
              </div>
              <input
                id="login-password"
                type="password"
                required
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                placeholder="Your password"
                className="w-full bg-[#FAF9F6] border border-[#E5E2DC] rounded-lg px-3.5 py-2.5 text-sm text-[#1F1A17] placeholder:text-[#9A918A] focus:bg-white"
              />
            </div>

            <button
              type="submit"
              disabled={busy}
              className="w-full bg-[#3F5E3A] hover:bg-[#2F482B] disabled:opacity-60 text-white font-medium py-2.5 px-4 rounded-lg text-sm transition-colors"
            >
              {busy ? 'Signing In...' : 'Sign In'}
            </button>
          </form>
        )}

        {/* FORGOT PASSWORD */}
        {section === 'forgot' && !user && (
          <form onSubmit={handleForgotPassword} className="space-y-4">
            {!authConfig.emailResetEnabled && (
              <div className="p-3 rounded-lg bg-[#FCF6E8] border border-[#E8D6B0] text-xs text-[#6E4D14] leading-relaxed">
                Email reset delivery isn&apos;t switched on yet. Please ask a moderator to set a
                temporary password for your account under <strong>Manage &rarr; Directory</strong>.
              </div>
            )}
            <div>
              <label htmlFor="forgot-email" className="block text-xs font-medium text-[#1F1A17] mb-1.5">
                Account Email
              </label>
              <input
                id="forgot-email"
                type="email"
                required
                value={forgotEmail}
                onChange={(e) => setForgotEmail(e.target.value)}
                placeholder="you@gmail.com"
                className="w-full bg-[#FAF9F6] border border-[#E5E2DC] rounded-lg px-3.5 py-2.5 text-sm text-[#1F1A17] placeholder:text-[#9A918A] focus:bg-white"
              />
            </div>
            <button
              type="submit"
              disabled={busy || !authConfig.emailResetEnabled}
              className="w-full bg-[#3F5E3A] hover:bg-[#2F482B] disabled:opacity-60 text-white font-medium py-2.5 px-4 rounded-lg text-sm transition-colors"
            >
              {busy ? 'Sending Reset Link...' : 'Send Reset Link'}
            </button>
            <button
              type="button"
              onClick={() => {
                setError('');
                setNotice('');
                setSection('login');
              }}
              className="w-full py-2 text-xs font-medium text-[#6B625B] hover:text-[#1F1A17]"
            >
              Back to Sign In
            </button>
          </form>
        )}

        {/* RESET PASSWORD FROM EMAIL LINK */}
        {section === 'reset' && (
          <form onSubmit={handleConfirmReset} className="space-y-4">
            <div>
              <label htmlFor="reset-new-pw" className="block text-xs font-medium text-[#1F1A17] mb-1.5">
                New Password
              </label>
              <input
                id="reset-new-pw"
                type="password"
                required
                minLength={6}
                maxLength={128}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="At least 6 characters"
                className="w-full bg-[#FAF9F6] border border-[#E5E2DC] rounded-lg px-3.5 py-2.5 text-sm text-[#1F1A17] placeholder:text-[#9A918A] focus:bg-white"
              />
            </div>
            <div>
              <label htmlFor="reset-confirm-pw" className="block text-xs font-medium text-[#1F1A17] mb-1.5">
                Confirm New Password
              </label>
              <input
                id="reset-confirm-pw"
                type="password"
                required
                minLength={6}
                maxLength={128}
                value={confirmNewPassword}
                onChange={(e) => setConfirmNewPassword(e.target.value)}
                placeholder="Re-enter your new password"
                className="w-full bg-[#FAF9F6] border border-[#E5E2DC] rounded-lg px-3.5 py-2.5 text-sm text-[#1F1A17] placeholder:text-[#9A918A] focus:bg-white"
              />
            </div>
            <button
              type="submit"
              disabled={busy}
              className="w-full bg-[#3F5E3A] hover:bg-[#2F482B] disabled:opacity-60 text-white font-medium py-2.5 px-4 rounded-lg text-sm transition-colors"
            >
              {busy ? 'Updating Password...' : 'Save New Password'}
            </button>
          </form>
        )}

        {/* INBOX / REPLY NOTIFICATIONS */}
        {section === 'inbox' && user && (
          <div className="space-y-4">
            {unreadCount > 0 && (
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[#3F5E3A] tabular-nums">
                  {unreadCount} unread {unreadCount === 1 ? 'reply' : 'replies'}
                </span>
                <button
                  type="button"
                  onClick={onMarkAllRead}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#6B625B] hover:text-[#1F1A17]"
                >
                  <CheckCheck size={13} />
                  <span>Mark all read</span>
                </button>
              </div>
            )}

            {notifications.length === 0 ? (
              <div className="py-10 text-center space-y-2">
                <Bell size={22} className="mx-auto text-[#9A918A]" />
                <p className="text-sm font-medium text-[#1F1A17]">All caught up</p>
                <p className="text-xs text-[#6B625B]">
                  When someone replies to your study spot or weekly prompt comment, it shows up
                  here.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-[#E5E2DC] max-h-[320px] overflow-y-auto pr-1">
                {notifications.map((notif) => {
                  const isAnnouncement = notif.type === 'announcement';
                  return (
                    <li key={notif.id} className="py-3 first:pt-0 last:pb-0">
                      <button
                        type="button"
                        onClick={() => {
                          onOpenNotification(notif.postId, notif.id);
                          if (notif.postId) onClose();
                        }}
                        className={`w-full text-left rounded-lg p-2.5 transition-colors hover:bg-[#F3F1EC] ${
                          isAnnouncement
                            ? notif.read
                              ? 'bg-[#FCF6E8]/40 opacity-85 border border-[#EDE0C6]'
                              : 'bg-[#FCF6E8] border border-[#E8D6B0]'
                            : notif.read
                              ? 'opacity-75'
                              : 'bg-[#F3F6F1]/70'
                        }`}
                      >
                        <p className="text-xs text-[#1F1A17] leading-relaxed font-medium flex items-start gap-1.5">
                          {isAnnouncement && (
                            <Megaphone size={13} className="text-[#9C542B] shrink-0 mt-0.5" />
                          )}
                          <span>{notif.message}</span>
                        </p>
                        <p className="text-[11px] text-[#6B625B] mt-1 tabular-nums">
                          {isAnnouncement ? 'From Moderator' : notif.read ? 'Read' : 'New'} ·{' '}
                          {formatRelativeTime(notif.createdAt)}
                        </p>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        )}

        {/* PROFILE MANAGEMENT */}
        {section === 'profile' && user && (
          <div className="space-y-5">
            <div className="flex items-center justify-between gap-3 pb-5 border-b border-[#E5E2DC]">
              <div className="flex items-center gap-4 min-w-0">
                <AvatarBadge avatar={editAvatar} size="lg" />
                <div className="min-w-0">
                  <h3 className="font-serif text-xl font-semibold text-[#1F1A17] truncate">
                    {user.username}
                  </h3>
                  <p className="text-xs text-[#6B625B] mt-0.5">
                    {user.campus}
                    {user.major ? ` · ${user.major}` : ''}
                  </p>
                  <p className="text-xs text-[#6B625B] mt-1 tabular-nums">
                    {userPostCount} {userPostCount === 1 ? 'post' : 'posts'} · {savedDrinkCount}{' '}
                    {savedDrinkCount === 1 ? 'drink' : 'drinks'} · {stampCount}{' '}
                    {stampCount === 1 ? 'stamp' : 'stamps'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() =>
                  onOpen3DViewer(isCharacterKey(editAvatar) ? editAvatar : 'capy')
                }
                className="shrink-0 px-2.5 py-2 rounded-xl bg-[#FCF9F2] hover:bg-[#F3F6F1] border border-[#E5DEC9] text-[11px] font-semibold text-[#2F482B] inline-flex items-center gap-1.5 transition-colors"
              >
                <Box size={13} />
                <span>3D 360°</span>
              </button>
            </div>

            <ProfilePassportCard
              stamps={stamps}
              unlockStats={unlockStats}
              weeklyStreak={weeklyStreak}
              onOpenPassport={onOpenPassport}
            />

            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="edit-campus" className="block text-xs font-medium text-[#1F1A17] mb-1.5">
                    Home Campus
                  </label>
                  <select
                    id="edit-campus"
                    value={editCampus}
                    onChange={(e) => setEditCampus(e.target.value as ProfileCampus)}
                    className="w-full bg-[#FAF9F6] border border-[#E5E2DC] rounded-lg px-3 py-2 text-sm text-[#1F1A17]"
                  >
                    <option value="Main Campus">Main Campus</option>
                    <option value="Downtown Campus">Downtown Campus</option>
                    <option value="Both Campuses">Both Campuses</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="edit-major" className="block text-xs font-medium text-[#1F1A17] mb-1.5">
                    Major
                  </label>
                  <input
                    id="edit-major"
                    type="text"
                    maxLength={60}
                    value={editMajor}
                    onChange={(e) => setEditMajor(e.target.value)}
                    placeholder="Add your major"
                    className="w-full bg-[#FAF9F6] border border-[#E5E2DC] rounded-lg px-3 py-2 text-sm text-[#1F1A17]"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="edit-team" className="block text-xs font-medium text-[#1F1A17] mb-1.5">
                  Campus Battle Team
                </label>
                <select
                  id="edit-team"
                  value={editBattleTeam}
                  onChange={(e) => setEditBattleTeam(e.target.value)}
                  className="w-full bg-[#FAF9F6] border border-[#E5E2DC] rounded-lg px-3 py-2 text-sm text-[#1F1A17]"
                >
                  <option value="">Auto-pick from major</option>
                  {BATTLE_TEAMS.map((team) => (
                    <option key={team.name} value={team.name}>
                      {team.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="edit-email" className="block text-xs font-medium text-[#1F1A17] mb-1.5">
                  Email Address *
                </label>
                <input
                  id="edit-email"
                  type="email"
                  required
                  maxLength={120}
                  value={editEmail}
                  onChange={(e) => setEditEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full bg-[#FAF9F6] border border-[#E5E2DC] rounded-lg px-3.5 py-2 text-sm text-[#1F1A17]"
                />
                <p className="text-[11px] text-[#6B625B] mt-1">
                  Any regular email works. Private—only community moderators can see this.
                </p>
              </div>

              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-[#1F1A17]">
                    Profile Character or Emblem
                  </span>
                  <span className="text-[11px] text-[#6B625B] tabular-nums">
                    {
                      KAWAII_CHARACTERS.filter((c) => isCharacterUnlocked(c.key, unlockStats)).length
                    }{' '}
                    of {KAWAII_CHARACTERS.length} found
                  </span>
                </div>
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 max-h-56 overflow-y-auto pr-0.5">
                  {KAWAII_CHARACTERS.map((char) => {
                    const unlocked = isCharacterUnlocked(char.key, unlockStats);
                    const selected = editAvatar === char.key;
                    return (
                      <button
                        key={char.key}
                        type="button"
                        disabled={!unlocked}
                        onClick={() => setEditAvatar(char.key)}
                        title={unlocked ? char.name : `Unlock: ${char.unlockLabel}`}
                        aria-label={char.name}
                        aria-pressed={selected}
                        className={`relative rounded-xl p-1.5 flex flex-col items-center gap-1 border transition-all ${
                          selected
                            ? `${char.accentBg} border-[#3F5E3A] ring-1 ring-[#3F5E3A]`
                            : unlocked
                              ? 'bg-[#FAF9F6] border-[#E5E2DC] hover:border-[#C5BFB6]'
                              : 'bg-[#F3F1EC] border-dashed border-[#D6CEC0] opacity-75 cursor-not-allowed'
                        }`}
                      >
                        <div className="relative w-11 h-11 rounded-lg overflow-hidden bg-white">
                          <img
                            src={char.image}
                            alt={char.name}
                            referrerPolicy="no-referrer"
                            className={`w-full h-full object-cover ${unlocked ? '' : 'grayscale opacity-45'}`}
                          />
                          {!unlocked && (
                            <span className="absolute inset-0 flex items-center justify-center bg-[#1F1A17]/20">
                              <Lock size={12} className="text-white drop-shadow-xs" />
                            </span>
                          )}
                        </div>
                        <span className="text-[10px] font-medium text-[#352E2A] leading-tight truncate w-full text-center">
                          {unlocked
                            ? char.name.split(' ')[0]
                            : getCharacterProgressText(char, unlockStats)}
                        </span>
                      </button>
                    );
                  })}
                </div>
                <div className="grid grid-cols-6 gap-1.5">
                  {AVATAR_OPTIONS.filter(
                    (opt) => !KAWAII_CHARACTERS.some((c) => c.key === opt.key)
                  ).map((opt) => (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => setEditAvatar(opt.key)}
                      title={opt.label}
                      aria-label={opt.label}
                      aria-pressed={editAvatar === opt.key}
                      className={`h-9 rounded-lg flex items-center justify-center border transition-colors ${
                        editAvatar === opt.key
                          ? `${opt.bg} ${opt.text} border-[#3F5E3A] ring-1 ring-[#3F5E3A]`
                          : 'bg-[#FAF9F6] text-[#6B625B] border-[#E5E2DC] hover:border-[#C5BFB6]'
                      }`}
                    >
                      <AvatarIcon avatar={opt.key} size={16} />
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor="edit-bio" className="block text-xs font-medium text-[#1F1A17] mb-1.5">
                  Bio
                </label>
                <input
                  id="edit-bio"
                  type="text"
                  maxLength={160}
                  value={editBio}
                  onChange={(e) => setEditBio(e.target.value)}
                  placeholder="Favorite study nook or go-to campus brew"
                  className="w-full bg-[#FAF9F6] border border-[#E5E2DC] rounded-lg px-3.5 py-2 text-sm text-[#1F1A17]"
                />
              </div>

              <div className="flex items-center gap-3 pt-1">
                <button
                  type="submit"
                  disabled={busy}
                  className="flex-1 bg-[#3F5E3A] hover:bg-[#2F482B] disabled:opacity-60 text-white font-medium py-2.5 px-4 rounded-lg text-sm transition-colors"
                >
                  {busy ? 'Saving...' : 'Save Changes'}
                </button>
                <button
                  type="button"
                  onClick={handleSignOut}
                  disabled={busy}
                  className="py-2.5 px-4 rounded-lg border border-[#E5E2DC] text-sm font-medium text-[#6B625B] hover:text-[#7F411E] hover:border-[#EBD1BF] hover:bg-[#FBF4EF] transition-colors whitespace-nowrap"
                >
                  Sign Out
                </button>
              </div>
            </form>
          </div>
        )}

        {/* MODERATOR ACCESS */}
        {section === 'admin' && (
          <div className="space-y-4">
            {adminStatus.isAdmin ? (
              <div className="space-y-5">
                <div className="p-3.5 rounded-xl bg-[#F3F6F1] border border-[#CCD9C4] flex items-start justify-between gap-3">
                  <div className="flex items-start gap-2.5">
                    <ShieldCheck size={18} className="text-[#3F5E3A] shrink-0 mt-0.5" />
                    <div className="text-xs text-[#233720] space-y-0.5">
                      <p className="font-semibold">Moderator tools are active</p>
                      <p className="text-[#3F5E3A]">
                        Send giveaway announcements, message members, or moderate posts.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleAdminSignOut}
                    disabled={busy}
                    className="shrink-0 py-1.5 px-2.5 rounded-lg border border-[#CCD9C4] bg-white text-[11px] font-medium text-[#233720] hover:bg-[#FAF9F6] transition-colors"
                  >
                    Exit
                  </button>
                </div>

                <AdminContactPanel
                  onSent={onRefreshNotifications}
                  onNotify={onNotify}
                />
              </div>
            ) : adminStatus.mode === 'unclaimed' ? (
              <form onSubmit={handleAdminClaim} className="space-y-4">
                <p className="text-xs text-[#6B625B] leading-relaxed">
                  First-run setup: choose a moderator password to claim admin tools for this
                  community. This locks automatically once set (or whenever{' '}
                  <code className="font-mono text-[#1F1A17]">ADMIN_PASSCODE</code> is configured in
                  Secrets).
                </p>
                <div>
                  <label htmlFor="claim-admin-pass" className="block text-xs font-medium text-[#1F1A17] mb-1.5">
                    New Moderator Password
                  </label>
                  <input
                    id="claim-admin-pass"
                    type="password"
                    required
                    minLength={6}
                    value={adminPassword}
                    onChange={(e) => setAdminPassword(e.target.value)}
                    placeholder="At least 6 characters"
                    className="w-full bg-[#FAF9F6] border border-[#E5E2DC] rounded-lg px-3.5 py-2.5 text-sm text-[#1F1A17]"
                  />
                </div>
                <div>
                  <label htmlFor="claim-admin-confirm" className="block text-xs font-medium text-[#1F1A17] mb-1.5">
                    Confirm Password
                  </label>
                  <input
                    id="claim-admin-confirm"
                    type="password"
                    required
                    minLength={6}
                    value={adminConfirm}
                    onChange={(e) => setAdminConfirm(e.target.value)}
                    placeholder="Re-enter password"
                    className="w-full bg-[#FAF9F6] border border-[#E5E2DC] rounded-lg px-3.5 py-2.5 text-sm text-[#1F1A17]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={busy}
                  className="w-full bg-[#1F1A17] hover:bg-[#342C27] disabled:opacity-60 text-white font-medium py-2.5 px-4 rounded-lg text-sm transition-colors"
                >
                  {busy ? 'Setting Password...' : 'Set Moderator Password'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleAdminSignIn} className="space-y-4">
                <p className="text-xs text-[#6B625B] leading-relaxed">
                  Enter the community moderator passcode to manage posts and comments.
                </p>
                <div>
                  <label htmlFor="admin-passcode" className="block text-xs font-medium text-[#1F1A17] mb-1.5">
                    Moderator Passcode
                  </label>
                  <input
                    id="admin-passcode"
                    type="password"
                    required
                    value={adminPassword}
                    onChange={(e) => setAdminPassword(e.target.value)}
                    placeholder="Enter passcode"
                    className="w-full bg-[#FAF9F6] border border-[#E5E2DC] rounded-lg px-3.5 py-2.5 text-sm text-[#1F1A17]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={busy}
                  className="w-full bg-[#1F1A17] hover:bg-[#342C27] disabled:opacity-60 text-white font-medium py-2.5 px-4 rounded-lg text-sm transition-colors"
                >
                  {busy ? 'Verifying...' : 'Unlock Moderator Tools'}
                </button>
              </form>
            )}
          </div>
        )}
        </div>
      </div>
    </div>
  );
}
