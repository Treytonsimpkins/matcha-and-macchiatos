import { useState } from 'react';
import {
  BookOpen,
  Box,
  Check,
  Coffee,
  Compass,
  Copy,
  Croissant,
  Flame,
  Leaf,
  Lock,
  Pencil,
  Shield,
  Sparkles,
  Stamp,
  Trash2,
} from 'lucide-react';
import {
  KAWAII_CHARACTERS,
  getCharacterProgressText,
  isCharacterKey,
  isCharacterUnlocked,
} from '../catalog/characters';
import { MASCOT_IMAGE } from '../catalog/drinks';
import { PASSPORT_SPOTS } from '../catalog/spots';
import type {
  AvatarKey,
  CampusBattlesState,
  CharacterKey,
  CharacterUnlockStats,
  PassportSpotMeta,
  PassportStampEntry,
  SavedSpotOrder,
  StudentUser,
  WeeklyStreakState,
} from '../types';
import Avatar3DViewer from './Avatar3DViewer';
import CampusBattlesCard from './CampusBattlesCard';
import MediaImage from './MediaImage';

interface CoffeePassportViewProps {
  user: StudentUser | null;
  stamps: PassportStampEntry[];
  spotOrders: SavedSpotOrder[];
  unlockStats: CharacterUnlockStats;
  weeklyStreak: WeeklyStreakState;
  battles: CampusBattlesState | null;
  activeAvatar: AvatarKey | null;
  onStampSpot: (spotKey: string) => Promise<void>;
  onSaveSpotOrder: (spotKey: string, orderText: string) => Promise<void>;
  onDeleteSpotOrder: (spotKey: string) => Promise<void>;
  onEquipAvatar: (avatar: CharacterKey) => Promise<void>;
  onOpen3DViewer: (characterKey: CharacterKey) => void;
  onSelectBattleTeam: (team: string) => Promise<void>;
  onRequestAuth: () => void;
  onNotify: (message: string) => void;
}

const TILT_ANGLES = ['-rotate-6', 'rotate-3', '-rotate-3', 'rotate-6', '-rotate-2', 'rotate-4'];

function StampGlyph({ motif, color }: { motif: PassportSpotMeta['stampMotif']; color: string }) {
  switch (motif) {
    case 'library':
      return <BookOpen size={20} strokeWidth={1.7} style={{ color }} />;
    case 'espresso':
      return <Coffee size={20} strokeWidth={1.7} style={{ color }} />;
    case 'croissant':
      return <Croissant size={20} strokeWidth={1.7} style={{ color }} />;
    case 'leaf':
      return <Leaf size={20} strokeWidth={1.7} style={{ color }} />;
    case 'compass':
      return <Compass size={20} strokeWidth={1.7} style={{ color }} />;
    case 'matcha':
    default:
      return <Coffee size={20} strokeWidth={1.7} style={{ color }} />;
  }
}

export default function CoffeePassportView({
  user,
  stamps,
  spotOrders,
  unlockStats,
  weeklyStreak,
  battles,
  activeAvatar,
  onStampSpot,
  onSaveSpotOrder,
  onDeleteSpotOrder,
  onEquipAvatar,
  onOpen3DViewer,
  onSelectBattleTeam,
  onRequestAuth,
  onNotify,
}: CoffeePassportViewProps) {
  const [stampingKey, setStampingKey] = useState<string | null>(null);
  const [equippingKey, setEquippingKey] = useState<CharacterKey | null>(null);
  const [selected3DKey, setSelected3DKey] = useState<CharacterKey>(
    activeAvatar && isCharacterKey(activeAvatar) ? activeAvatar : 'capy'
  );
  const [campusFilter, setCampusFilter] = useState<
    'all' | 'saved' | 'Main Campus' | 'Downtown Campus' | 'Off-Campus'
  >('all');
  const [editingOrderKey, setEditingOrderKey] = useState<string | null>(null);
  const [orderDraft, setOrderDraft] = useState('');
  const [savingOrderKey, setSavingOrderKey] = useState<string | null>(null);

  const stampedMap = new Map(stamps.map((s) => [s.spotKey, s]));
  const ordersMap = new Map(spotOrders.map((o) => [o.spotKey, o]));
  const totalUnique = PASSPORT_SPOTS.filter((spot) => stampedMap.has(spot.spotKey)).length;
  const totalVisits = stamps.reduce((sum, s) => sum + s.visitCount, 0);
  const unlockedCharacters = KAWAII_CHARACTERS.filter((c) =>
    isCharacterUnlocked(c.key, unlockStats)
  );
  const visibleSpots = PASSPORT_SPOTS.filter((spot) => {
    if (campusFilter === 'saved') return ordersMap.has(spot.spotKey);
    return campusFilter === 'all' || spot.campus === campusFilter;
  });

  function startEditOrder(spotKey: string) {
    setEditingOrderKey(spotKey);
    setOrderDraft(ordersMap.get(spotKey)?.orderText ?? '');
  }

  async function submitOrder(spotKey: string) {
    setSavingOrderKey(spotKey);
    try {
      await onSaveSpotOrder(spotKey, orderDraft.trim());
      setEditingOrderKey(null);
      setOrderDraft('');
    } finally {
      setSavingOrderKey(null);
    }
  }

  async function copyOrder(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      onNotify('Copied your usual order to clipboard.');
    } catch {
      onNotify('Select the order text to copy.');
    }
  }

  async function handleStamp(spotKey: string) {
    if (!user) {
      onRequestAuth();
      return;
    }
    setStampingKey(spotKey);
    try {
      await onStampSpot(spotKey);
    } finally {
      setStampingKey(null);
    }
  }

  async function handleEquip(key: CharacterKey) {
    if (!user) {
      onRequestAuth();
      return;
    }
    setEquippingKey(key);
    try {
      await onEquipAvatar(key);
    } finally {
      setEquippingKey(null);
    }
  }

  const collectionPct = Math.min(
    100,
    Math.round((unlockedCharacters.length / KAWAII_CHARACTERS.length) * 100)
  );

  return (
    <section className="space-y-10">
      {/* Cute Kawaii Stitched Open Passport Booklet */}
      <div className="rounded-[28px] bg-[#DCE4D5] border-2 border-[#BFCBB5] p-2.5 sm:p-4 shadow-sm">
        <div className="rounded-[22px] bg-[#FFFDF8] border border-dashed border-[#C7BEA9] overflow-hidden grid grid-cols-1 lg:grid-cols-12 relative">
          <div
            aria-hidden="true"
            className="hidden lg:block absolute inset-y-0 left-1/2 -translate-x-1/2 w-8 pointer-events-none"
          >
            <div className="h-full w-full bg-gradient-to-r from-transparent via-[#E5DDD0]/60 to-transparent flex flex-col items-center justify-around py-6">
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <span key={i} className="w-2.5 h-0.5 rounded-full bg-[#B9AF9C]/80" />
              ))}
            </div>
          </div>

          {/* LEFT PAGE: Passport Cover + Weekly Streak */}
          <div className="lg:col-span-5 p-6 sm:p-8 flex flex-col justify-between gap-6 border-b lg:border-b-0 border-dashed border-[#D8D0C0]">
            <div className="space-y-5">
              <div className="flex items-center justify-between gap-3">
                <p className="text-[11px] font-semibold tracking-[0.14em] uppercase text-[#3F5E3A]">
                  Campus Coffee Passport
                </p>
                <span className="text-[11px] font-medium text-[#9C542B] tabular-nums">
                  No. {user ? user.username.slice(0, 3).toUpperCase() : 'NEW'}-026
                </span>
              </div>

              <div className="flex items-start gap-4">
                <button
                  type="button"
                  onClick={() =>
                    onOpen3DViewer(
                      activeAvatar && isCharacterKey(activeAvatar) ? activeAvatar : 'capy'
                    )
                  }
                  title="Spin avatar in 3D 360°"
                  className="group relative w-20 h-20 sm:w-24 sm:h-24 rounded-2xl overflow-hidden border-2 border-[#E5DEC9] bg-[#FAF6F0] p-1 shadow-xs shrink-0 -rotate-2 hover:rotate-0 transition-transform"
                >
                  <MediaImage
                    src={
                      user
                        ? (KAWAII_CHARACTERS.find((c) => c.key === activeAvatar)?.image ??
                          MASCOT_IMAGE)
                        : MASCOT_IMAGE
                    }
                    alt="Passport Mascot Seal"
                    fallbackTitle="Matcha Capy"
                    className="w-full h-full object-cover rounded-xl"
                  />
                  <span className="absolute bottom-1.5 right-1.5 bg-[#1F1A17]/80 text-white text-[9px] font-semibold px-1.5 py-0.5 rounded-md inline-flex items-center gap-0.5">
                    <Box size={9} />
                    3D
                  </span>
                </button>
                <div className="space-y-1.5 min-w-0">
                  <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#1F1A17] leading-tight">
                    {user ? `${user.username}'s Booklet` : 'Your cozy stamp booklet.'}
                  </h2>
                  <p className="text-xs sm:text-sm text-[#6B625B] leading-relaxed">
                    Try new campus spots, save your go-to orders, and spin all {KAWAII_CHARACTERS.length} cafe friends in
                    360° 3D.
                  </p>
                </div>
              </div>
            </div>

            {/* Weekly Streak with 1 Free Skip */}
            <div className="rounded-2xl bg-[#FCF9F2] border border-dashed border-[#D8D0C0] p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#9C542B]">
                  <Flame size={14} className="fill-[#9C542B]/20" />
                  <span className="tabular-nums">
                    {weeklyStreak.currentWeeks}{' '}
                    {weeklyStreak.currentWeeks === 1 ? 'week' : 'weeks'} streak
                  </span>
                </span>
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#3F5E3A]">
                  <Shield size={12} />
                  <span>
                    {weeklyStreak.savedBySkipThisWeek
                      ? 'Free skip saved you!'
                      : weeklyStreak.freeSkipAvailable
                        ? '1 free skip ready'
                        : 'Skip used'}
                  </span>
                </span>
              </div>
              <p className="text-[11px] text-[#6B625B] leading-relaxed">
                Streaks count <span className="font-semibold text-[#352E2A]">weeks</span>, not days.
                Missing a busy midterm week uses your free skip automatically so your progress stays
                intact.
                {weeklyStreak.bestWeeks > 0 ? ` Best: ${weeklyStreak.bestWeeks} wk.` : ''}
              </p>
            </div>

            {/* Booklet Counters & Collection Meter */}
            <div className="space-y-4 pt-2 border-t border-dashed border-[#DFD8CA]">
              <div className="grid grid-cols-3 gap-2.5 text-center">
                <div className="bg-[#F3F6F1] border border-[#DCE5D5] rounded-2xl py-2.5 px-2">
                  <p className="font-serif text-xl sm:text-2xl font-semibold text-[#2F482B] tabular-nums">
                    {totalUnique}
                    <span className="text-xs font-normal text-[#6B7D66]">
                      /{PASSPORT_SPOTS.length}
                    </span>
                  </p>
                  <p className="text-[10px] text-[#4E604A] mt-0.5">Spots stamped</p>
                </div>
                <div className="bg-[#FBF4EF] border border-[#EBD8C9] rounded-2xl py-2.5 px-2">
                  <p className="font-serif text-xl sm:text-2xl font-semibold text-[#9C542B] tabular-nums">
                    {unlockedCharacters.length}
                    <span className="text-xs font-normal text-[#B37C5B]">
                      /{KAWAII_CHARACTERS.length}
                    </span>
                  </p>
                  <p className="text-[10px] text-[#7D4B2D] mt-0.5">Friends found</p>
                </div>
                <div className="bg-[#F7F3EC] border border-[#E5DDD0] rounded-2xl py-2.5 px-2">
                  <p className="font-serif text-xl sm:text-2xl font-semibold text-[#1F1A17] tabular-nums">
                    {totalVisits}
                  </p>
                  <p className="text-[10px] text-[#6B625B] mt-0.5">Total visits</p>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-semibold text-[#352E2A] tabular-nums">
                    {unlockedCharacters.length} of {KAWAII_CHARACTERS.length} found
                  </span>
                  <span className="text-[#6B625B] tabular-nums">{collectionPct}%</span>
                </div>
                <div className="h-2.5 rounded-full bg-[#EFEBE2] overflow-hidden border border-[#E3DDD1]">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#7AA06E] to-[#3F5E3A] transition-all duration-300"
                    style={{ width: `${collectionPct}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT PAGE: 12 Collectible Kawaii Characters Shelf */}
          <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-4 bg-[#FCF9F2]/70">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
              <div className="space-y-1">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#9C542B]">
                  <Sparkles size={13} />
                  <span>Collectible Friends · {unlockedCharacters.length} of {KAWAII_CHARACTERS.length} found</span>
                </div>
                <h3 className="font-serif text-xl sm:text-2xl font-semibold text-[#1F1A17]">
                  Finish the whole cafe crew
                </h3>
              </div>
              <p className="text-[11px] text-[#6B625B] tabular-nums">
                {unlockStats.mysteryCount} mystery · {unlockStats.triedCount} drinks tried
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
              {KAWAII_CHARACTERS.map((char) => {
                const unlocked = isCharacterUnlocked(char.key, unlockStats);
                const isEquipped = activeAvatar === char.key;

                return (
                  <div
                    key={char.key}
                    className={`rounded-2xl p-2 flex flex-col justify-between gap-2 transition-all border ${
                      unlocked
                        ? `${char.accentBg} ${char.accentBorder} shadow-2xs`
                        : 'bg-[#F5F2EB] border-dashed border-[#D6CEC0]'
                    }`}
                  >
                    <div className="space-y-1.5 text-center">
                      <div className="relative mx-auto w-14 h-14 rounded-2xl overflow-hidden bg-white border-2 border-white shadow-xs">
                        <img
                          src={char.image}
                          alt={char.name}
                          referrerPolicy="no-referrer"
                          className={`w-full h-full object-cover transition-all ${
                            unlocked ? '' : 'grayscale opacity-40'
                          }`}
                        />
                        {!unlocked && (
                          <div className="absolute inset-0 flex items-center justify-center bg-[#1F1A17]/20">
                            <span className="w-6 h-6 rounded-full bg-white/95 border border-[#E5E2DC] flex items-center justify-center text-[#6B625B] shadow-xs">
                              <Lock size={11} />
                            </span>
                          </div>
                        )}
                      </div>

                      <div>
                        <p className="font-serif text-[11px] font-semibold text-[#1F1A17] leading-tight">
                          {char.name}
                        </p>
                        <p className="text-[9px] text-[#6B625B] mt-0.5 tabular-nums">
                          {unlocked
                            ? char.unlockLabel
                            : getCharacterProgressText(char, unlockStats)}
                        </p>
                      </div>
                    </div>

                      <div className="flex items-center gap-1">
                        {unlocked ? (
                          <button
                            type="button"
                            disabled={isEquipped || equippingKey === char.key}
                            onClick={() => handleEquip(char.key)}
                            className={`flex-1 py-1 px-1.5 rounded-lg text-[10px] font-semibold transition-colors inline-flex items-center justify-center gap-1 ${
                              isEquipped
                                ? 'bg-[#3F5E3A] text-white cursor-default'
                                : 'bg-white hover:bg-[#3F5E3A] text-[#1F1A17] hover:text-white border border-black/10'
                            }`}
                          >
                            {isEquipped ? (
                              <>
                                <Check size={10} />
                                <span>On</span>
                              </>
                            ) : equippingKey === char.key ? (
                              <span>...</span>
                            ) : (
                              <span>Equip</span>
                            )}
                          </button>
                        ) : (
                          <div className="flex-1 py-1 px-1.5 rounded-lg text-[9px] font-medium text-[#7C736A] bg-white/60 border border-dashed border-[#D6CEC0] text-center truncate">
                            {char.unlockLabel}
                          </div>
                        )}
                        <button
                          type="button"
                          onClick={() => setSelected3DKey(char.key)}
                          title={`Spin ${char.name} in 3D`}
                          aria-label={`Spin ${char.name} in 3D`}
                          className={`py-1 px-1.5 rounded-lg text-[9px] font-semibold border transition-colors ${
                            selected3DKey === char.key
                              ? 'bg-[#1F1A17] text-white border-[#1F1A17]'
                              : 'bg-white text-[#6B625B] border-black/10 hover:text-[#1F1A17]'
                          }`}
                        >
                          3D
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

      {/* Live 3D 360° Avatar Turntable Stage */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <p className="text-xs font-semibold text-[#9C542B] inline-flex items-center gap-1.5">
              <Box size={13} />
              <span>Interactive 3D 360° Figurine Stage</span>
            </p>
            <h3 className="font-serif text-2xl font-semibold text-[#1F1A17]">
              Inspect your avatar from every angle
            </h3>
          </div>
          <button
            type="button"
            onClick={() => onOpen3DViewer(selected3DKey)}
            className="text-xs font-medium text-[#3F5E3A] hover:underline underline-offset-4 self-start sm:self-auto"
          >
            Open full studio view
          </button>
        </div>

        <Avatar3DViewer
          characterKey={selected3DKey}
          onSelectCharacter={setSelected3DKey}
          unlockStats={unlockStats}
          activeAvatar={activeAvatar}
          onEquipAvatar={onEquipAvatar}
          compact
        />
      </div>

      {/* Campus Battles Monthly Leaderboard */}
      <CampusBattlesCard
        battles={battles}
        user={user}
        onSelectTeam={onSelectBattleTeam}
        onRequestAuth={onRequestAuth}
      />

      {/* Gentle Sign-In Banner */}
      {!user && (
        <div className="bg-[#FAF6F0] border border-dashed border-[#CFC9BF] rounded-2xl px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-xs sm:text-sm text-[#352E2A]">
            Create or sign into a student account to save your stamps, keep your weekly streak, and
            represent your major.
          </p>
          <button
            type="button"
            onClick={onRequestAuth}
            className="bg-[#3F5E3A] hover:bg-[#2F482B] text-white text-xs font-medium px-4 py-2 rounded-lg transition-colors self-start sm:self-auto whitespace-nowrap shrink-0"
          >
            Sign In / Join
          </button>
        </div>
      )}

      {/* Passport Stamp Pages & Saved Usual Orders Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h3 className="font-serif text-2xl sm:text-3xl font-semibold text-[#1F1A17]">
            Campus Spots &amp; My Usual Orders
          </h3>
          <p className="text-xs text-[#6B625B] mt-1 tabular-nums">
            {totalUnique === PASSPORT_SPOTS.length
              ? 'Every campus spot stamped — Starlight Cat is yours.'
              : `${PASSPORT_SPOTS.length - totalUnique} spots left to ink`}
            {spotOrders.length > 0
              ? ` · ${spotOrders.length} saved ${spotOrders.length === 1 ? 'order' : 'orders'}`
              : ''}
          </p>
        </div>

        <div
          className="flex items-center gap-1 p-1 bg-[#F3F1EC] rounded-lg overflow-x-auto max-w-full"
          role="tablist"
          aria-label="Filter passport spots by campus"
        >
          {(['all', 'saved', 'Main Campus', 'Downtown Campus', 'Off-Campus'] as const).map(
            (campus) => (
              <button
                key={campus}
                type="button"
                role="tab"
                aria-selected={campusFilter === campus}
                onClick={() => setCampusFilter(campus)}
                className={`px-3 py-2 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                  campusFilter === campus
                    ? 'bg-white text-[#1F1A17] shadow-xs'
                    : 'text-[#6B625B] hover:text-[#1F1A17]'
                }`}
              >
                {campus === 'all'
                  ? 'All Spots'
                  : campus === 'saved'
                    ? `My Orders (${spotOrders.length})`
                    : campus}
              </button>
            )
          )}
        </div>
      </div>

      {/* Cute Scalloped/Stitched Stamp Grid + My Usual Orders */}
      {visibleSpots.length === 0 ? (
        <div className="rounded-3xl bg-[#FAF9F6] border border-dashed border-[#CFC9BF] p-10 text-center space-y-2">
          <p className="font-serif text-lg font-semibold text-[#1F1A17]">
            No saved usual orders yet
          </p>
          <p className="text-xs text-[#6B625B]">
            Switch back to All Spots and tap &ldquo;Save my usual&rdquo; on any campus cafe or
            study spot to remember exactly what you order there.
          </p>
          <button
            type="button"
            onClick={() => setCampusFilter('all')}
            className="mt-2 inline-flex px-3.5 py-2 rounded-lg text-xs font-medium bg-[#3F5E3A] text-white hover:bg-[#2F482B]"
          >
            Browse All Spots
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {visibleSpots.map((spot, index) => {
            const entry = stampedMap.get(spot.spotKey);
            const savedOrder = ordersMap.get(spot.spotKey);
            const isStamped = Boolean(entry);
            const isEditingOrder = editingOrderKey === spot.spotKey;
            const tilt = TILT_ANGLES[index % TILT_ANGLES.length];

            return (
              <article
                key={spot.spotKey}
                className={`rounded-3xl p-5 flex flex-col justify-between gap-4 transition-all ${
                  isStamped
                    ? 'bg-[#FFFDF8] border border-[#D8D0C0] shadow-xs'
                    : 'bg-[#FAF9F6] border border-dashed border-[#CFC9BF]'
                }`}
              >
                <div className="space-y-3.5">
                  <div className="flex items-center justify-center py-1.5">
                    {isStamped && entry ? (
                      <div
                        className={`w-24 h-24 rounded-full border-2 border-dashed flex flex-col items-center justify-center text-center p-2 transform ${tilt} transition-transform hover:scale-105`}
                        style={{
                          borderColor: spot.stampColor,
                          backgroundColor: `${spot.stampColor}12`,
                        }}
                      >
                        <div
                          className="w-20 h-20 rounded-full border flex flex-col items-center justify-center gap-0.5 px-1.5"
                          style={{ borderColor: `${spot.stampColor}70` }}
                        >
                          <StampGlyph motif={spot.stampMotif} color={spot.stampColor} />
                          <span
                            className="font-serif text-[9px] font-semibold leading-tight line-clamp-2"
                            style={{ color: spot.stampColor }}
                          >
                            {spot.name}
                          </span>
                          <span
                            className="text-[8px] font-medium tabular-nums opacity-85"
                            style={{ color: spot.stampColor }}
                          >
                            {new Date(entry.lastVisitedAt).toLocaleDateString(undefined, {
                              month: 'short',
                              day: 'numeric',
                            })}
                          </span>
                        </div>
                      </div>
                    ) : (
                      <div className="w-24 h-24 rounded-full border border-dashed border-[#CFC9BF] bg-white/50 flex flex-col items-center justify-center text-center gap-1 text-[#9A918A]">
                        <Stamp size={20} strokeWidth={1.4} />
                        <span className="text-[10px] font-medium">Ink here</span>
                      </div>
                    )}
                  </div>

                  <div className="text-center space-y-1">
                    <p className="text-[11px] font-medium text-[#6B625B]">
                      {spot.campus} ·{' '}
                      {spot.kind === 'study' ? 'Study' : spot.kind === 'dining' ? 'Dining' : 'Cafe'}
                    </p>
                    <h4 className="font-serif text-base font-semibold text-[#1F1A17] leading-snug">
                      {spot.name}
                    </h4>
                    <p className="text-xs text-[#6B625B] leading-relaxed">
                      {isStamped && entry
                        ? `Visited ${entry.visitCount} ${entry.visitCount === 1 ? 'time' : 'times'}`
                        : spot.hint}
                    </p>
                  </div>

                  {/* My Usual Order Box */}
                  <div className="rounded-xl bg-[#FCF9F2] border border-[#E5DEC9] p-3 space-y-2 text-left">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-semibold uppercase tracking-wide text-[#9C542B]">
                        My Usual Order
                      </span>
                      {savedOrder && !isEditingOrder && (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => copyOrder(savedOrder.orderText)}
                            title="Copy order"
                            aria-label={`Copy usual order for ${spot.name}`}
                            className="p-1 rounded hover:bg-[#EFEBE2] text-[#6B625B] hover:text-[#1F1A17]"
                          >
                            <Copy size={11} />
                          </button>
                          <button
                            type="button"
                            onClick={() => startEditOrder(spot.spotKey)}
                            title="Edit order"
                            aria-label={`Edit usual order for ${spot.name}`}
                            className="p-1 rounded hover:bg-[#EFEBE2] text-[#6B625B] hover:text-[#1F1A17]"
                          >
                            <Pencil size={11} />
                          </button>
                        </div>
                      )}
                    </div>

                    {isEditingOrder ? (
                      <div className="space-y-2">
                        <textarea
                          rows={2}
                          maxLength={280}
                          value={orderDraft}
                          onChange={(e) => setOrderDraft(e.target.value)}
                          placeholder="e.g. Grande Iced Pistachio Shaken, light ice..."
                          className="w-full rounded-lg border border-[#D8D0C0] bg-white px-2.5 py-1.5 text-[11px] text-[#1F1A17] placeholder:text-[#9A918A] resize-none"
                        />
                        <div className="flex items-center justify-between gap-1.5">
                          {savedOrder ? (
                            <button
                              type="button"
                              onClick={async () => {
                                await onDeleteSpotOrder(spot.spotKey);
                                setEditingOrderKey(null);
                              }}
                              aria-label="Delete saved order"
                              className="p-1.5 rounded-lg text-[#9C542B] hover:bg-[#FBF4EF]"
                            >
                              <Trash2 size={12} />
                            </button>
                          ) : (
                            <span />
                          )}
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setEditingOrderKey(null)}
                              className="px-2 py-1 rounded-md text-[10px] font-medium text-[#6B625B] hover:text-[#1F1A17]"
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              disabled={savingOrderKey === spot.spotKey}
                              onClick={() => submitOrder(spot.spotKey)}
                              className="px-2.5 py-1 rounded-md text-[10px] font-semibold bg-[#3F5E3A] text-white hover:bg-[#2F482B] disabled:opacity-60"
                            >
                              {savingOrderKey === spot.spotKey ? 'Saving...' : 'Save'}
                            </button>
                          </div>
                        </div>
                      </div>
                    ) : savedOrder ? (
                      <p className="text-[11px] text-[#352E2A] leading-relaxed italic">
                        &ldquo;{savedOrder.orderText}&rdquo;
                      </p>
                    ) : (
                      <button
                        type="button"
                        onClick={() => startEditOrder(spot.spotKey)}
                        className="w-full text-left text-[11px] font-medium text-[#6B625B] hover:text-[#3F5E3A] transition-colors"
                      >
                        + Save what you usually get here
                      </button>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleStamp(spot.spotKey)}
                  disabled={stampingKey === spot.spotKey}
                  className={`w-full py-2.5 px-3 rounded-xl text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors ${
                    isStamped
                      ? 'bg-[#F3F6F1] hover:bg-[#E5ECE1] text-[#2F482B]'
                      : 'bg-white hover:bg-[#3F5E3A] text-[#1F1A17] hover:text-white border border-[#E5E2DC] hover:border-[#3F5E3A]'
                  }`}
                >
                  {isStamped ? <Check size={13} /> : <Stamp size={13} />}
                  <span>
                    {stampingKey === spot.spotKey
                      ? 'Inking stamp...'
                      : isStamped
                        ? 'Log Another Visit'
                        : 'Stamp This Visit'}
                  </span>
                </button>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
