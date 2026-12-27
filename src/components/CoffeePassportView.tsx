import { useEffect, useRef, useState } from 'react';
import type { ChangeEvent, CSSProperties, FormEvent } from 'react';
import {
  BookOpen,
  Box,
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  Coffee,
  Compass,
  Copy,
  Croissant,
  Flame,
  ImagePlus,
  Leaf,
  Lock,
  Pencil,
  Shield,
  Sparkles,
  Stamp,
  Trash2,
  X,
} from 'lucide-react';
import {
  KAWAII_CHARACTERS,
  getCharacterProgressText,
  isCharacterKey,
  isCharacterUnlocked,
} from '../catalog/characters';
import { MASCOT_IMAGE } from '../catalog/drinks';
import { PASSPORT_SPOTS } from '../catalog/spots';
import { compressImageFile } from '../lib/api';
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
  onStampSpot: (spotKey: string, proofImage: string, proofNote?: string) => Promise<void>;
  onSaveSpotOrder: (spotKey: string, orderText: string) => Promise<void>;
  onDeleteSpotOrder: (spotKey: string) => Promise<void>;
  onEquipAvatar: (avatar: CharacterKey) => Promise<void>;
  onOpen3DViewer: (characterKey: CharacterKey) => void;
  onSelectBattleTeam: (team: string) => Promise<void>;
  onRequestAuth: () => void;
  onNotify: (message: string) => void;
}

const TILT_ANGLES = ['-rotate-6', 'rotate-3', '-rotate-3', 'rotate-6', '-rotate-2', 'rotate-4'];
const TILT_DEGS = ['-6deg', '3deg', '-3deg', '6deg', '-2deg', '4deg'];
const INK_PARTICLES: { ix: string; iy: string; size: string; delay: string }[] = [
  { ix: '-58px', iy: '-26px', size: '6px', delay: '220ms' },
  { ix: '56px', iy: '-32px', size: '5px', delay: '240ms' },
  { ix: '-48px', iy: '38px', size: '5px', delay: '260ms' },
  { ix: '52px', iy: '34px', size: '6px', delay: '210ms' },
  { ix: '0px', iy: '-56px', size: '4px', delay: '250ms' },
  { ix: '4px', iy: '56px', size: '4px', delay: '270ms' },
  { ix: '-64px', iy: '6px', size: '4px', delay: '230ms' },
  { ix: '64px', iy: '4px', size: '4px', delay: '250ms' },
];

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
  const [proofSpotKey, setProofSpotKey] = useState<string | null>(null);
  const [proofImage, setProofImage] = useState('');
  const [proofNote, setProofNote] = useState('');
  const [compressingProof, setCompressingProof] = useState(false);
  const [proofError, setProofError] = useState('');
  const [isBookOpen, setIsBookOpen] = useState(true);
  const [activeSpread, setActiveSpread] = useState<'stamps' | 'crew'>('stamps');
  const [flipAnim, setFlipAnim] = useState<'next' | 'prev' | null>(null);
  const [recentlyStampedKey, setRecentlyStampedKey] = useState<string | null>(null);
  const flipTimerRef = useRef<number | null>(null);
  const flipEndTimerRef = useRef<number | null>(null);
  const stampBurstTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (flipTimerRef.current) window.clearTimeout(flipTimerRef.current);
      if (flipEndTimerRef.current) window.clearTimeout(flipEndTimerRef.current);
      if (stampBurstTimerRef.current) window.clearTimeout(stampBurstTimerRef.current);
    };
  }, []);

  function flipToSpread(target: 'stamps' | 'crew') {
    if (target === activeSpread || flipAnim) return;
    const direction = target === 'crew' ? 'next' : 'prev';
    setFlipAnim(direction);
    flipTimerRef.current = window.setTimeout(() => {
      setActiveSpread(target);
    }, 300);
    flipEndTimerRef.current = window.setTimeout(() => {
      setFlipAnim(null);
    }, 640);
  }

  function triggerStampBurst(spotKey: string) {
    setIsBookOpen(true);
    setActiveSpread('stamps');
    setRecentlyStampedKey(spotKey);
    if (stampBurstTimerRef.current) window.clearTimeout(stampBurstTimerRef.current);
    stampBurstTimerRef.current = window.setTimeout(() => {
      setRecentlyStampedKey(null);
    }, 1500);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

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

  function openStampModal(spotKey: string) {
    if (!user) {
      onRequestAuth();
      return;
    }
    setProofSpotKey(spotKey);
    setProofImage('');
    setProofNote('');
    setProofError('');
  }

  function closeStampModal() {
    if (stampingKey) return;
    setProofSpotKey(null);
    setProofImage('');
    setProofNote('');
    setProofError('');
  }

  async function handleProofFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setProofError('');
    setCompressingProof(true);
    try {
      const compressed = await compressImageFile(file);
      setProofImage(compressed);
    } catch (err) {
      setProofError(err instanceof Error ? err.message : 'Could not process that photo.');
    } finally {
      setCompressingProof(false);
    }
  }

  async function handleConfirmStamp(event: FormEvent) {
    event.preventDefault();
    if (!proofSpotKey) return;
    if (!proofImage) {
      setProofError('Please upload a photo of what you got to earn this stamp.');
      return;
    }
    setProofError('');
    setStampingKey(proofSpotKey);
    try {
      const targetSpot = proofSpotKey;
      await onStampSpot(targetSpot, proofImage, proofNote.trim() || undefined);
      setProofSpotKey(null);
      setProofImage('');
      setProofNote('');
      triggerStampBurst(targetSpot);
    } catch (err) {
      setProofError(err instanceof Error ? err.message : 'Could not stamp passport.');
    } finally {
      setStampingKey(null);
    }
  }

  const activeProofSpot = proofSpotKey
    ? PASSPORT_SPOTS.find((s) => s.spotKey === proofSpotKey) ?? null
    : null;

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
      {/* Interactive Stitched & Animated Coffee Passport Booklet */}
      <div className="space-y-3">
        {/* Compact Booklet Controls Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#EFECE5] border border-[#E2DDD2]">
            <button
              type="button"
              onClick={() => {
                if (!isBookOpen) {
                  setIsBookOpen(true);
                  setActiveSpread('stamps');
                } else {
                  flipToSpread('stamps');
                }
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                isBookOpen && activeSpread === 'stamps'
                  ? 'bg-white text-[#1F1A17] shadow-2xs'
                  : 'text-[#6B625B] hover:text-[#1F1A17]'
              }`}
            >
              Stamp Pages ({totalUnique}/{PASSPORT_SPOTS.length})
            </button>
            <button
              type="button"
              onClick={() => {
                if (!isBookOpen) {
                  setIsBookOpen(true);
                  setActiveSpread('crew');
                } else {
                  flipToSpread('crew');
                }
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                isBookOpen && activeSpread === 'crew'
                  ? 'bg-white text-[#1F1A17] shadow-2xs'
                  : 'text-[#6B625B] hover:text-[#1F1A17]'
              }`}
            >
              Cafe Crew ({unlockedCharacters.length}/{KAWAII_CHARACTERS.length})
            </button>
          </div>

          <button
            type="button"
            onClick={() => setIsBookOpen((prev) => !prev)}
            className="px-3.5 py-1.5 rounded-xl bg-white hover:bg-[#F3F6F1] border border-[#DCD6CA] text-xs font-medium text-[#3F5E3A] inline-flex items-center gap-1.5 transition-colors"
          >
            <BookOpen size={13} />
            <span>{isBookOpen ? 'Close Cover' : 'Open Booklet'}</span>
          </button>
        </div>

        <div className="passport-perspective">
          {!isBookOpen ? (
            /* Tactile Closed Sage-Green Stitched Cover */
            <button
              type="button"
              onClick={() => setIsBookOpen(true)}
              className="group w-full max-w-md mx-auto block animate-passport-close focus-visible:outline-2 focus-visible:outline-[#3F5E3A] rounded-[28px]"
            >
              <div className="relative flex items-center justify-center py-4">
                {/* Fanned cream pages peeking out on the right */}
                <div
                  aria-hidden="true"
                  className="hidden sm:block absolute right-3 top-7 bottom-7 w-24 rounded-r-3xl bg-[#F2ECE0] border border-[#D8D0C0] shadow-md transition-transform duration-300 group-hover:translate-x-4 group-hover:rotate-[2deg]"
                >
                  <span className="absolute right-5 top-12 w-16 h-16 rounded-full border-2 border-dashed border-[#8C6820]/55" />
                  <span className="absolute right-4 bottom-12 w-14 h-14 rounded-full border border-dashed border-[#9C542B]/55" />
                </div>
                <div
                  aria-hidden="true"
                  className="hidden sm:block absolute right-8 top-5 bottom-5 w-24 rounded-r-3xl bg-[#FFFDF8] border border-[#DED6C6] shadow-md transition-transform duration-300 group-hover:translate-x-2.5 group-hover:rotate-[0.8deg]"
                >
                  <span className="absolute right-5 top-10 w-16 h-16 rounded-full border-2 border-dashed border-[#3F5E3A]/60" />
                  <span className="absolute right-6 bottom-12 w-14 h-14 rounded-full border-2 border-dashed border-[#6A4A33]/55" />
                </div>

                <div className="relative z-10 w-full sm:-translate-x-4 aspect-[4/5] max-w-[330px] rounded-l-lg rounded-r-[28px] bg-gradient-to-br from-[#84A07B] via-[#6B8863] to-[#536E4B] border-2 border-[#4A6443] shadow-xl p-3.5 transition-transform duration-300 group-hover:-rotate-[1deg] group-hover:-translate-x-6">
                  {/* Spine crease */}
                  <span
                    aria-hidden="true"
                    className="absolute inset-y-0 left-5 w-[2px] bg-black/15"
                  />
                  <div className="w-full h-full rounded-l-sm rounded-r-[20px] border-2 border-dashed border-[#DCE8D4]/55 flex flex-col items-center justify-between py-10 px-6 text-center">
                    <p className="text-[10px] font-semibold tracking-[0.22em] uppercase text-[#EBF2E6]/85">
                      UTSA Student Edition
                    </p>

                    <div className="space-y-3">
                      <div className="font-serif text-7xl font-semibold tracking-tight leading-none passport-gold-foil drop-shadow-[0_2px_2px_rgba(0,0,0,0.22)]">
                        M<span className="text-6xl -mx-1 align-bottom">M</span>
                      </div>
                      <div className="space-y-1">
                        <p className="font-serif text-xl font-semibold text-[#F6F9F3] tracking-tight">
                          Coffee Passport
                        </p>
                        <p className="text-[11px] text-[#E4EEE0]/90">
                          {user ? user.username : 'Tap cover to open booklet'}
                        </p>
                      </div>
                    </div>

                    <div className="space-y-2 w-full">
                      <div className="h-1.5 w-32 mx-auto rounded-full bg-black/15 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#F2D58C] transition-all duration-300"
                          style={{
                            width: `${Math.round((totalUnique / PASSPORT_SPOTS.length) * 100)}%`,
                          }}
                        />
                      </div>
                      <p className="text-[11px] font-semibold text-[#F7E7B8] tabular-nums">
                        {totalUnique} of {PASSPORT_SPOTS.length} Stamps · Tap to Open
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </button>
          ) : (
            /* Open Stitched Two-Page Passport Spread */
            <div className="animate-passport-open rounded-[28px] bg-gradient-to-br from-[#93AD8B] via-[#7F9A77] to-[#6B8663] border-2 border-[#5A7452] p-2.5 sm:p-4 shadow-lg">
              <div
                className={`passport-leaf rounded-[22px] bg-[#FFFDF8] border border-dashed border-[#C7BEA9] overflow-hidden grid grid-cols-1 lg:grid-cols-12 relative min-h-[460px] ${
                  flipAnim === 'next'
                    ? 'animate-page-flip-next'
                    : flipAnim === 'prev'
                      ? 'animate-page-flip-prev'
                      : ''
                }`}
              >
                {/* Realistic Paper Turn Shadow Sweep during flip */}
                {flipAnim && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 right-0 w-full bg-gradient-to-l from-[#D9D0BE]/55 via-[#FFFDF8]/70 to-transparent z-30 animate-page-sweep"
                  />
                )}

                {/* Center Stitched Spine */}
                <div
                  aria-hidden="true"
                  className="hidden lg:block absolute inset-y-0 left-[41.666%] -translate-x-1/2 w-8 pointer-events-none z-10"
                >
                  <div className="h-full w-full bg-gradient-to-r from-transparent via-[#D8CEBC]/75 to-transparent flex flex-col items-center justify-around py-8">
                    {[0, 1, 2, 3, 4, 5, 6].map((i) => (
                      <span key={i} className="w-2.5 h-0.5 rounded-full bg-[#A89E8B]/85" />
                    ))}
                  </div>
                </div>

                {/* LEFT PAGE: Embossed Seal, Booklet Owner, Progress & Streak */}
                <div className="lg:col-span-5 p-6 sm:p-8 flex flex-col justify-between gap-5 border-b lg:border-b-0 border-dashed border-[#D8D0C0] bg-[#FFFDF8]">
                  <div className="space-y-4">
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
                        <div className="flex items-center gap-2">
                          <span
                            aria-hidden="true"
                            className="w-7 h-7 rounded-full passport-seal-foil flex items-center justify-center font-serif text-[10px] font-bold text-[#6E4D12] shrink-0"
                          >
                            M&amp;M
                          </span>
                          <span className="text-[10px] font-semibold uppercase tracking-wider text-[#9A742B]">
                            Official Booklet
                          </span>
                        </div>
                        <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#1F1A17] leading-tight">
                          {user ? `${user.username}'s Passport` : 'Your cozy stamp booklet.'}
                        </h2>
                        <p className="text-xs text-[#6B625B] leading-relaxed">
                          Upload a photo of what you got at each spot to slam a real ink stamp onto
                          your pages.
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Weekly Streak with 1 Free Skip */}
                  <div className="rounded-2xl bg-[#FCF9F2] border border-dashed border-[#D8D0C0] p-3.5 space-y-1.5">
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
                      Missing a busy midterm week uses your free skip automatically.
                      {weeklyStreak.bestWeeks > 0 ? ` Best: ${weeklyStreak.bestWeeks} wk.` : ''}
                    </p>
                  </div>

                  {/* Booklet Counters & Progress Bar */}
                  <div className="space-y-3 pt-2 border-t border-dashed border-[#DFD8CA]">
                    <div className="grid grid-cols-3 gap-2 text-center">
                      <div className="bg-[#F3F6F1] border border-[#DCE5D5] rounded-2xl py-2 px-2">
                        <p className="font-serif text-xl font-semibold text-[#2F482B] tabular-nums">
                          {totalUnique}
                          <span className="text-xs font-normal text-[#6B7D66]">
                            /{PASSPORT_SPOTS.length}
                          </span>
                        </p>
                        <p className="text-[10px] text-[#4E604A]">Stamps</p>
                      </div>
                      <div className="bg-[#FBF4EF] border border-[#EBD8C9] rounded-2xl py-2 px-2">
                        <p className="font-serif text-xl font-semibold text-[#9C542B] tabular-nums">
                          {unlockedCharacters.length}
                          <span className="text-xs font-normal text-[#B37C5B]">
                            /{KAWAII_CHARACTERS.length}
                          </span>
                        </p>
                        <p className="text-[10px] text-[#7D4B2D]">Friends</p>
                      </div>
                      <div className="bg-[#F7F3EC] border border-[#E5DDD0] rounded-2xl py-2 px-2">
                        <p className="font-serif text-xl font-semibold text-[#1F1A17] tabular-nums">
                          {totalVisits}
                        </p>
                        <p className="text-[10px] text-[#6B625B]">Visits</p>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-semibold text-[#352E2A] tabular-nums">
                          {activeSpread === 'stamps'
                            ? `${totalUnique} of ${PASSPORT_SPOTS.length} spots stamped`
                            : `${unlockedCharacters.length} of ${KAWAII_CHARACTERS.length} friends found`}
                        </span>
                        <span className="text-[#6B625B] tabular-nums">
                          {activeSpread === 'stamps'
                            ? Math.round((totalUnique / PASSPORT_SPOTS.length) * 100)
                            : collectionPct}
                          %
                        </span>
                      </div>
                      <div className="h-2.5 rounded-full bg-[#EFEBE2] overflow-hidden border border-[#E3DDD1]">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-[#7AA06E] to-[#3F5E3A] transition-all duration-500"
                          style={{
                            width: `${
                              activeSpread === 'stamps'
                                ? Math.round((totalUnique / PASSPORT_SPOTS.length) * 100)
                                : collectionPct
                            }%`,
                          }}
                        />
                      </div>
                    </div>

                    {/* Flip Spread Footer */}
                    <div className="flex items-center justify-between pt-1">
                      <span className="text-[10px] font-medium text-[#8C8277] uppercase tracking-wider">
                        Page {activeSpread === 'stamps' ? '1' : '2'} of 2
                      </span>
                      {activeSpread === 'stamps' ? (
                        <button
                          type="button"
                          onClick={() => flipToSpread('crew')}
                          disabled={Boolean(flipAnim)}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#3F5E3A] hover:text-[#2F482B] transition-colors disabled:opacity-50"
                        >
                          <span>Flip to Cafe Crew</span>
                          <ChevronRight size={15} />
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => flipToSpread('stamps')}
                          disabled={Boolean(flipAnim)}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#3F5E3A] hover:text-[#2F482B] transition-colors disabled:opacity-50"
                        >
                          <ChevronLeft size={15} />
                          <span>Flip to Stamp Pages</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* RIGHT PAGE: Spread 1 (Stamp Ink Grid + Mini Polaroids) OR Spread 2 (Cafe Crew) */}
                {activeSpread === 'stamps' ? (
                  <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-5 bg-[#FCF9F2]/80 relative">
                    <div className="flex items-end justify-between gap-2">
                      <div className="space-y-0.5">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#9C542B] inline-flex items-center gap-1.5">
                          <Stamp size={13} />
                          <span>Stamp Visas · Tap any circle to stamp</span>
                        </p>
                        <h3 className="font-serif text-xl sm:text-2xl font-semibold text-[#1F1A17]">
                          Ink your campus coffee journey
                        </h3>
                      </div>
                      <button
                        type="button"
                        onClick={() => flipToSpread('crew')}
                        disabled={Boolean(flipAnim)}
                        className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-[#E2DACB] text-[11px] font-medium text-[#574F49] hover:text-[#1F1A17] hover:border-[#C5BCAC] transition-colors shrink-0"
                      >
                        <span>Crew</span>
                        <ChevronRight size={13} />
                      </button>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-6 py-2">
                      {PASSPORT_SPOTS.map((spot, index) => {
                        const entry = stampedMap.get(spot.spotKey);
                        const isStamped = Boolean(entry);
                        const isFresh = recentlyStampedKey === spot.spotKey;
                        const tiltDeg = TILT_DEGS[index % TILT_DEGS.length];

                        return (
                          <button
                            key={spot.spotKey}
                            type="button"
                            onClick={() => openStampModal(spot.spotKey)}
                            className="group relative flex flex-col items-center gap-2 focus-visible:outline-2 focus-visible:outline-[#3F5E3A] rounded-2xl p-2 hover:bg-white/60 transition-colors"
                          >
                            <div className="relative w-24 h-24 sm:w-28 sm:h-28 flex items-center justify-center">
                              {/* Expanding ink-press ring & particle puff when newly stamped */}
                              {isFresh && (
                                <>
                                  <span
                                    aria-hidden="true"
                                    className="pointer-events-none absolute inset-0 rounded-full border-2 animate-ink-ring"
                                    style={{ borderColor: spot.stampColor }}
                                  />
                                  {INK_PARTICLES.map((p, pIdx) => (
                                    <span
                                      key={pIdx}
                                      aria-hidden="true"
                                      className="pointer-events-none absolute left-1/2 top-1/2 rounded-full animate-ink-puff"
                                      style={
                                        {
                                          width: p.size,
                                          height: p.size,
                                          backgroundColor: spot.stampColor,
                                          animationDelay: p.delay,
                                          '--ix': p.ix,
                                          '--iy': p.iy,
                                        } as CSSProperties
                                      }
                                    />
                                  ))}
                                </>
                              )}

                              {isStamped && entry ? (
                                <div
                                  className={`relative w-24 h-24 rounded-full border-2 border-dashed flex items-center justify-center p-1.5 transition-transform group-hover:scale-105 ${
                                    isFresh ? 'animate-stamp-slam' : ''
                                  }`}
                                  style={
                                    {
                                      borderColor: spot.stampColor,
                                      backgroundColor: `${spot.stampColor}14`,
                                      transform: `rotate(${tiltDeg})`,
                                      '--stamp-tilt': tiltDeg,
                                    } as CSSProperties
                                  }
                                >
                                  <div
                                    className="w-full h-full rounded-full border flex flex-col items-center justify-center text-center gap-0.5 px-1"
                                    style={{ borderColor: `${spot.stampColor}80` }}
                                  >
                                    <StampGlyph motif={spot.stampMotif} color={spot.stampColor} />
                                    <span
                                      className="font-serif text-[8.5px] font-bold uppercase tracking-wide leading-tight line-clamp-2"
                                      style={{ color: spot.stampColor }}
                                    >
                                      {spot.name}
                                    </span>
                                    <span
                                      className="text-[7.5px] font-semibold tabular-nums opacity-90"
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
                                <div className="w-24 h-24 rounded-full border-2 border-dashed border-[#CFC7B8] group-hover:border-[#3F5E3A] bg-white/50 flex flex-col items-center justify-center text-center gap-1 text-[#9A918A] group-hover:text-[#3F5E3A] transition-colors">
                                  <Camera size={18} strokeWidth={1.6} />
                                  <span className="text-[9px] font-semibold">Add photo</span>
                                </div>
                              )}

                              {/* Taped mini polaroid proof thumbnail */}
                              {isStamped && entry?.proofImage && (
                                <div
                                  className={`absolute -bottom-1 -right-2 w-11 h-12 bg-white p-0.5 pb-2 rounded-[3px] border border-[#DDD4C4] shadow-md transform transition-transform group-hover:scale-110 ${
                                    index % 2 === 0 ? 'rotate-6' : '-rotate-6'
                                  }`}
                                >
                                  {/* Tiny washi tape strip */}
                                  <span
                                    aria-hidden="true"
                                    className="absolute -top-1.5 left-1/2 -translate-x-1/2 w-5 h-2 rounded-[1px] bg-[#E8D9B5]/85 border border-[#D4C091]/40"
                                  />
                                  <img
                                    src={entry.proofImage}
                                    alt={entry.proofNote || `${spot.name} visit photo`}
                                    className="w-full h-full object-cover rounded-[1px]"
                                  />
                                </div>
                              )}
                            </div>

                            <span className="text-[11px] font-medium text-[#352E2A] text-center leading-tight line-clamp-1 max-w-[120px]">
                              {spot.name}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    <p className="text-[11px] text-[#6B625B] text-center pt-2 border-t border-dashed border-[#E2DACB]">
                      Tip: Upload a photo of your drink at any spot to trigger your ink stamp &amp;
                      pin a mini polaroid here.
                    </p>
                  </div>
                ) : (
                  <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-4 bg-[#FCF9F2]/70">
                    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
                      <div className="space-y-1">
                        <div className="flex items-center gap-1.5 text-xs font-semibold text-[#9C542B]">
                          <Sparkles size={13} />
                          <span>
                            Collectible Friends · {unlockedCharacters.length} of{' '}
                            {KAWAII_CHARACTERS.length} found
                          </span>
                        </div>
                        <h3 className="font-serif text-xl sm:text-2xl font-semibold text-[#1F1A17]">
                          Finish the whole cafe crew
                        </h3>
                      </div>
                      <p className="text-[11px] text-[#6B625B] tabular-nums">
                        {unlockStats.mysteryCount} mystery · {unlockStats.triedCount} drinks tried
                      </p>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5 max-h-[370px] overflow-y-auto pr-1">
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
                )}
              </div>
            </div>
          )}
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
              : `Upload a photo of what you got · ${PASSPORT_SPOTS.length - totalUnique} spots left to ink`}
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

                  {/* Latest Photo Proof Thumbnail */}
                  {isStamped && entry?.proofImage && (
                    <div className="rounded-xl overflow-hidden border border-[#E5DEC9] bg-white">
                      <img
                        src={entry.proofImage}
                        alt={entry.proofNote || `Photo proof from ${spot.name}`}
                        className="w-full h-24 object-cover"
                      />
                      {entry.proofNote && (
                        <p className="px-2.5 py-1.5 text-[10px] text-[#574F49] italic line-clamp-2">
                          &ldquo;{entry.proofNote}&rdquo;
                        </p>
                      )}
                    </div>
                  )}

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
                  onClick={() => openStampModal(spot.spotKey)}
                  disabled={stampingKey === spot.spotKey}
                  className={`w-full py-2.5 px-3 rounded-xl text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors ${
                    isStamped
                      ? 'bg-[#F3F6F1] hover:bg-[#E5ECE1] text-[#2F482B]'
                      : 'bg-white hover:bg-[#3F5E3A] text-[#1F1A17] hover:text-white border border-[#E5E2DC] hover:border-[#3F5E3A]'
                  }`}
                >
                  {isStamped ? <Camera size={13} /> : <ImagePlus size={13} />}
                  <span>{isStamped ? 'Add Visit Photo' : 'Stamp With Photo'}</span>
                </button>
              </article>
            );
          })}
        </div>
      )}

      {/* Photo-Proof Stamp Modal */}
      {activeProofSpot && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F1A17]/55 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="stamp-photo-modal-title"
          onClick={closeStampModal}
        >
          <div
            className="w-full max-w-md rounded-3xl bg-[#FFFDF8] border border-[#E5DEC9] shadow-xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-[#EFEBE2] flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[#3F5E3A]">
                  Photo Proof Required
                </p>
                <h4
                  id="stamp-photo-modal-title"
                  className="font-serif text-xl font-semibold text-[#1F1A17] truncate"
                >
                  {activeProofSpot.name}
                </h4>
              </div>
              <button
                type="button"
                onClick={closeStampModal}
                aria-label="Close stamp modal"
                className="p-1.5 rounded-lg text-[#6B625B] hover:text-[#1F1A17] hover:bg-[#F3F1EC]"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleConfirmStamp} className="p-6 space-y-4">
              <p className="text-xs text-[#6B625B] leading-relaxed">
                Snap or upload a quick photo of your drink, pastry, or order from{' '}
                <span className="font-semibold text-[#352E2A]">{activeProofSpot.name}</span> to earn
                your Passport stamp.
              </p>

              {proofImage ? (
                <div className="relative rounded-2xl overflow-hidden border border-[#E5DEC9] bg-[#F3F1EC]">
                  <img
                    src={proofImage}
                    alt="Uploaded stamp proof preview"
                    className="w-full max-h-60 object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => setProofImage('')}
                    aria-label="Remove photo"
                    className="absolute top-2.5 right-2.5 w-8 h-8 rounded-full bg-[#1F1A17]/80 text-white flex items-center justify-center hover:bg-[#1F1A17]"
                  >
                    <X size={14} />
                  </button>
                </div>
              ) : (
                <label className="flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-[#CFC9BF] bg-[#FAF9F6] hover:bg-[#F3F6F1] hover:border-[#3F5E3A] px-4 py-8 cursor-pointer transition-colors text-center">
                  <div className="w-11 h-11 rounded-full bg-white border border-[#E5E2DC] flex items-center justify-center text-[#3F5E3A] shadow-2xs">
                    <Camera size={20} />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-[#1F1A17]">
                      {compressingProof ? 'Compressing photo...' : 'Tap to upload or take a photo'}
                    </p>
                    <p className="text-[11px] text-[#6B625B] mt-0.5">
                      JPG, PNG, or WebP · auto-compressed
                    </p>
                  </div>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleProofFileChange}
                    disabled={compressingProof}
                    className="sr-only"
                  />
                </label>
              )}

              <div className="space-y-1.5">
                <label
                  htmlFor="stamp-proof-note"
                  className="text-xs font-medium text-[#352E2A] block"
                >
                  What did you get? <span className="text-[#9A918A] font-normal">(optional)</span>
                </label>
                <input
                  id="stamp-proof-note"
                  type="text"
                  maxLength={140}
                  value={proofNote}
                  onChange={(e) => setProofNote(e.target.value)}
                  placeholder="e.g. Iced oat matcha latte + croissant"
                  className="w-full rounded-xl border border-[#E5DEC9] bg-white px-3.5 py-2.5 text-xs text-[#1F1A17] placeholder:text-[#9A918A] focus:border-[#3F5E3A] focus:outline-none"
                />
              </div>

              {proofError && (
                <p className="text-xs font-medium text-[#9C542B] bg-[#FBF4EF] border border-[#EBD8C9] rounded-xl px-3 py-2">
                  {proofError}
                </p>
              )}

              <div className="flex items-center justify-end gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={closeStampModal}
                  disabled={Boolean(stampingKey)}
                  className="px-4 py-2.5 rounded-xl text-xs font-medium text-[#6B625B] hover:text-[#1F1A17] hover:bg-[#F3F1EC]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!proofImage || compressingProof || Boolean(stampingKey)}
                  className="px-4 py-2.5 rounded-xl text-xs font-semibold bg-[#3F5E3A] hover:bg-[#2F482B] text-white disabled:opacity-50 disabled:cursor-not-allowed inline-flex items-center gap-1.5 transition-colors"
                >
                  <Stamp size={13} />
                  <span>{stampingKey ? 'Inking stamp...' : 'Earn Stamp'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
