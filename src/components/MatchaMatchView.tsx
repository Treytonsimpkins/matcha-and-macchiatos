import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties, FormEvent, PointerEvent } from 'react';
import {
  Check,
  Clock,
  Copy,
  Gift,
  Heart,
  Lock,
  RotateCcw,
  Sparkles,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { ALL_DRINKS, CAMPUS_DRINKS, MASCOT_IMAGE, MOOD_FILTERS, MYSTERY_CARDS, findDrinkById } from '../catalog/drinks';
import {
  formatRelativeTime,
  getDailyDrinkIds,
  getDailyMysteryId,
  getMsUntilNext8AM,
  getTodayDateKey,
} from '../catalog/spots';
import type {
  CampusDrink,
  DailyDeckState,
  DrinkMood,
  SavedDrinkEntry,
  StudentUser,
} from '../types';
import MediaImage from './MediaImage';

interface MatchaMatchViewProps {
  user: StudentUser | null;
  dailyDeck: DailyDeckState;
  savedDrinks: SavedDrinkEntry[];
  onDailySwipe: (drinkId: string, direction: 'left' | 'right') => void;
  onRevealMystery: () => Promise<void>;
  onSaveDrink: (drinkId: string) => void;
  onRateDrink: (
    drinkId: string,
    payload: { tried: boolean; rating: number | null; note: string }
  ) => Promise<void>;
  onRemoveDrink: (drinkId: string) => void;
  onRequestAuth: () => void;
  onNotify: (message: string) => void;
}

const TWO_DAYS_MS = 1000 * 60 * 60 * 24 * 2;

const HEART_BURST = [
  { tx: '-64px', ty: '-72px', rot: '-22deg', size: 18, color: '#9C542B' },
  { tx: '58px', ty: '-68px', rot: '18deg', size: 16, color: '#3F5E3A' },
  { tx: '-26px', ty: '-98px', rot: '-10deg', size: 22, color: '#C1625A' },
  { tx: '28px', ty: '-92px', rot: '14deg', size: 15, color: '#9C542B' },
  { tx: '0px', ty: '-112px', rot: '4deg', size: 20, color: '#3F5E3A' },
];

const STEAM_WISPS = [
  { left: '34%', drift: '-14px', delay: '0ms' },
  { left: '50%', drift: '8px', delay: '60ms' },
  { left: '66%', drift: '18px', delay: '120ms' },
];

function formatCountdown(ms: number): string {
  const totalSec = Math.floor(ms / 1000);
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export default function MatchaMatchView({
  user,
  dailyDeck,
  savedDrinks,
  onDailySwipe,
  onRevealMystery,
  onSaveDrink,
  onRateDrink,
  onRemoveDrink,
  onRequestAuth,
  onNotify,
}: MatchaMatchViewProps) {
  const [deckMode, setDeckMode] = useState<'daily' | 'explore'>('daily');
  const [mood, setMood] = useState<DrinkMood>('all');
  const [exploreDeck, setExploreDeck] = useState<CampusDrink[]>(() => [...CAMPUS_DRINKS]);
  const [dragOffset, setDragOffset] = useState(0);
  const [dragY, setDragY] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [exitDirection, setExitDirection] = useState<'left' | 'right' | null>(null);
  const [burstKey, setBurstKey] = useState(0);
  const [showBurst, setShowBurst] = useState(false);
  const [unwrapping, setUnwrapping] = useState(false);
  const [modalDrink, setModalDrink] = useState<CampusDrink | null>(null);
  const [copied, setCopied] = useState(false);

  // Want to try / Tried drawer state
  const [listFilter, setListFilter] = useState<'want' | 'tried'>('want');
  const [ratingDrinkId, setRatingDrinkId] = useState<string | null>(null);
  const [pendingRating, setPendingRating] = useState<number>(5);
  const [pendingNote, setPendingNote] = useState('');
  const [savingRating, setSavingRating] = useState(false);

  // Live countdown until tomorrow's 8:00 AM drop
  const [countdownMs, setCountdownMs] = useState(() => getMsUntilNext8AM());

  const startXRef = useRef(0);
  const startYRef = useRef(0);
  const isAnimatingRef = useRef(false);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setCountdownMs(getMsUntilNext8AM());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const todayIds = useMemo(() => {
    if (dailyDeck.drinkIds.length > 0) return dailyDeck.drinkIds;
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
    return [...regularIds.slice(0, 2), mysteryId, ...regularIds.slice(2)];
  }, [dailyDeck.drinkIds]);

  const dailyRemaining = useMemo(
    () =>
      todayIds
        .filter((id) => !dailyDeck.swipedIds.includes(id))
        .map((id) => findDrinkById(id))
        .filter((d): d is CampusDrink => Boolean(d)),
    [todayIds, dailyDeck.swipedIds]
  );

  const activeQueue = deckMode === 'daily' ? dailyRemaining : exploreDeck;

  const enrichedSaved = useMemo(
    () =>
      savedDrinks
        .map((entry) => {
          const drink = findDrinkById(entry.drinkId);
          return drink ? { entry, drink } : null;
        })
        .filter((item): item is { entry: SavedDrinkEntry; drink: CampusDrink } => Boolean(item)),
    [savedDrinks]
  );

  const wantToTryItems = useMemo(
    () => enrichedSaved.filter((item) => !item.entry.tried),
    [enrichedSaved]
  );
  const triedItems = useMemo(
    () => enrichedSaved.filter((item) => item.entry.tried),
    [enrichedSaved]
  );

  const followUpItem = useMemo(() => {
    const now = Date.now();
    return (
      wantToTryItems.find(
        (item) => now - new Date(item.entry.savedAt).getTime() >= TWO_DAYS_MS
      ) || null
    );
  }, [wantToTryItems]);

  const buildExploreDeck = useCallback((nextMood: DrinkMood) => {
    const pool = ALL_DRINKS.filter((d) => !d.isMystery);
    const filtered =
      nextMood === 'all'
        ? [...pool]
        : pool.filter((drink) => drink.moods.includes(nextMood));
    setExploreDeck(filtered);
    setDragOffset(0);
    setDragY(0);
    setExitDirection(null);
    isAnimatingRef.current = false;
  }, []);

  function handleMoodChange(nextMood: DrinkMood) {
    setMood(nextMood);
    buildExploreDeck(nextMood);
  }

  const currentDrink = activeQueue[0] ?? null;
  const nextDrink = activeQueue[1] ?? null;
  const isSealedMystery = Boolean(
    deckMode === 'daily' &&
      currentDrink &&
      (currentDrink.isMystery || currentDrink.id === dailyDeck.mysteryId) &&
      !dailyDeck.mysteryRevealed
  );

  const triggerSwipe = useCallback(
    (direction: 'left' | 'right') => {
      if (isAnimatingRef.current || activeQueue.length === 0 || isSealedMystery) return;
      isAnimatingRef.current = true;
      const topDrink = activeQueue[0];
      setExitDirection(direction);
      setIsDragging(false);

      if (direction === 'right') {
        setBurstKey((prev) => prev + 1);
        setShowBurst(true);
        window.setTimeout(() => setShowBurst(false), 950);
      }

      window.setTimeout(() => {
        if (deckMode === 'daily') {
          onDailySwipe(topDrink.id, direction);
        } else {
          setExploreDeck((prev) => prev.slice(1));
          if (direction === 'right') {
            onSaveDrink(topDrink.id);
          }
        }

        setDragOffset(0);
        setDragY(0);
        setExitDirection(null);
        isAnimatingRef.current = false;

        if (direction === 'right') {
          setModalDrink(topDrink);
          setCopied(false);
        }
      }, 240);
    },
    [activeQueue, deckMode, isSealedMystery, onDailySwipe, onSaveDrink]
  );

  async function handleUnwrapMystery() {
    if (unwrapping) return;
    setUnwrapping(true);
    try {
      await onRevealMystery();
      setBurstKey((prev) => prev + 1);
      setShowBurst(true);
      window.setTimeout(() => setShowBurst(false), 950);
    } finally {
      window.setTimeout(() => setUnwrapping(false), 420);
    }
  }

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (modalDrink) {
        if (e.key === 'Escape') setModalDrink(null);
        return;
      }
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')
      ) {
        return;
      }
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        triggerSwipe('left');
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        triggerSwipe('right');
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [modalDrink, triggerSwipe]);

  function handlePointerDown(e: PointerEvent<HTMLDivElement>) {
    if (isAnimatingRef.current || isSealedMystery) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    startXRef.current = e.clientX;
    startYRef.current = e.clientY;
    setIsDragging(true);
  }

  function handlePointerMove(e: PointerEvent<HTMLDivElement>) {
    if (!isDragging || isSealedMystery) return;
    setDragOffset(e.clientX - startXRef.current);
    setDragY((e.clientY - startYRef.current) * 0.25);
  }

  function handlePointerUp(e: PointerEvent<HTMLDivElement>) {
    if (!isDragging) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    setIsDragging(false);

    if (dragOffset > 90) {
      triggerSwipe('right');
    } else if (dragOffset < -90) {
      triggerSwipe('left');
    } else {
      setDragOffset(0);
      setDragY(0);
    }
  }

  async function handleCopyScript(script: string) {
    try {
      await navigator.clipboard.writeText(script);
      setCopied(true);
      onNotify('Order script copied to clipboard.');
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      onNotify('Highlight and copy the order script above.');
    }
  }

  async function handleCopyDailySummary() {
    const squares = todayIds
      .map((id) => {
        const isMyst = id === dailyDeck.mysteryId;
        if (dailyDeck.likedIds.includes(id)) return isMyst ? '✨' : '🟩';
        return isMyst ? '🎁' : '⬜';
      })
      .join('');
    const text = `Matcha & Macchiatos Daily 5 (${dailyDeck.dateKey || getTodayDateKey()})\n${squares}  Saved ${dailyDeck.likedIds.length}/5`;
    try {
      await navigator.clipboard.writeText(text);
      onNotify('Daily 5 result copied to clipboard.');
    } catch {
      onNotify(text);
    }
  }

  function openRatingForm(entry: SavedDrinkEntry) {
    setRatingDrinkId(entry.drinkId);
    setPendingRating(entry.rating ?? 5);
    setPendingNote(entry.note ?? '');
  }

  async function submitRating(e: FormEvent, drinkId: string) {
    e.preventDefault();
    if (!user) {
      onRequestAuth();
      return;
    }
    setSavingRating(true);
    try {
      await onRateDrink(drinkId, {
        tried: true,
        rating: pendingRating,
        note: pendingNote.trim(),
      });
      setRatingDrinkId(null);
      setPendingNote('');
      setListFilter('tried');
    } finally {
      setSavingRating(false);
    }
  }

  const displayedList = listFilter === 'want' ? wantToTryItems : triedItems;

  const translateX =
    exitDirection === 'right' ? 440 : exitDirection === 'left' ? -440 : dragOffset;
  const rotateDeg =
    exitDirection === 'right' ? 18 : exitDirection === 'left' ? -18 : dragOffset * 0.055;
  const cardScale = isDragging ? 1.015 : 1;
  const cardOpacity = exitDirection ? 0 : 1;
  const peekLift = Math.min(1, Math.abs(dragOffset) / 140);

  return (
    <section className="space-y-8">
      {/* Header & Mode Switcher */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6 border-b border-[#E5E2DC]">
        <div className="flex items-start gap-4 max-w-xl">
          <div className="w-16 h-16 rounded-2xl overflow-hidden border border-[#E5E2DC] bg-[#FAF6F0] shrink-0 hidden sm:block">
            <MediaImage
              src={MASCOT_IMAGE}
              alt="Matcha Capy holding an iced matcha latte"
              fallbackTitle="Matcha Capy"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="space-y-1.5">
            <p className="text-xs font-medium text-[#3F5E3A]">
              Coffee &amp; Matcha Match · Real UTSA Menus + 1 Daily Mystery Card
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#1F1A17] leading-tight">
              Your daily campus deck.
            </h2>
            <p className="text-sm text-[#6B625B] leading-relaxed">
              New to coffee, love bold espresso, or here for matcha? Swipe real orders from Union
              Perk, JPL Starbucks, Einstein Bros. (BSE), and Java City.
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:items-end gap-3">
          <div
            className="flex items-center gap-1 p-1 bg-[#F3F1EC] rounded-lg"
            role="tablist"
            aria-label="Deck mode"
          >
            <button
              type="button"
              role="tab"
              aria-selected={deckMode === 'daily'}
              onClick={() => setDeckMode('daily')}
              className={`px-3.5 py-2 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                deckMode === 'daily'
                  ? 'bg-white text-[#1F1A17] shadow-xs'
                  : 'text-[#6B625B] hover:text-[#1F1A17]'
              }`}
            >
              Daily 5 ({dailyRemaining.length} left)
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={deckMode === 'explore'}
              onClick={() => setDeckMode('explore')}
              className={`px-3.5 py-2 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                deckMode === 'explore'
                  ? 'bg-white text-[#1F1A17] shadow-xs'
                  : 'text-[#6B625B] hover:text-[#1F1A17]'
              }`}
            >
              Browse All
            </button>
          </div>

          {deckMode === 'explore' && (
            <div
              className="flex items-center gap-1 p-1 bg-[#F3F1EC] rounded-lg overflow-x-auto max-w-full"
              role="tablist"
              aria-label="Filter drinks by craving"
            >
              {MOOD_FILTERS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={mood === item.id}
                  onClick={() => handleMoodChange(item.id)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    mood === item.id
                      ? 'bg-white text-[#1F1A17] shadow-xs'
                      : 'text-[#6B625B] hover:text-[#1F1A17]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Main Split: Daily Swipe Deck + Want to Try List */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Swipeable Deck */}
        <div className="lg:col-span-7 flex flex-col items-center space-y-5">
          {deckMode === 'daily' && (
            <div className="w-full max-w-md flex items-center justify-between gap-4">
              <div className="flex items-center gap-1.5" aria-label="Daily 5 progress">
                {todayIds.map((id, idx) => {
                  const swiped = dailyDeck.swipedIds.includes(id);
                  const liked = dailyDeck.likedIds.includes(id);
                  const isMyst = id === dailyDeck.mysteryId;
                  return (
                    <span
                      key={id}
                      title={
                        isMyst
                          ? `Card ${idx + 1}: Rare Mystery Card`
                          : `Card ${idx + 1}: ${liked ? 'Saved' : swiped ? 'Passed' : 'Up next'}`
                      }
                      className={`h-2.5 rounded-full transition-all flex items-center justify-center ${
                        isMyst ? 'w-10' : 'w-8'
                      } ${
                        liked
                          ? 'bg-[#3F5E3A]'
                          : swiped
                            ? 'bg-[#D5CFC6]'
                            : isMyst
                              ? 'bg-gradient-to-r from-[#C89D54] to-[#9C542B]'
                              : idx === todayIds.length - dailyRemaining.length
                                ? 'bg-[#9C542B]'
                                : 'bg-[#ECE8E1]'
                      }`}
                    />
                  );
                })}
              </div>
              <span className="text-xs text-[#6B625B] tabular-nums inline-flex items-center gap-1">
                <Clock size={12} />
                <span>Next 5 at 8 AM ({formatCountdown(countdownMs)})</span>
              </span>
            </div>
          )}

          {/* Swipe Stage */}
          <div className="relative w-full max-w-md h-[510px] flex items-center justify-center">
            {/* Heart & Steam Burst Overlay on Match / Mystery Reveal */}
            {showBurst && (
              <div
                key={burstKey}
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center overflow-visible"
              >
                {HEART_BURST.map((p, i) => (
                  <Heart
                    key={`h-${i}`}
                    size={p.size}
                    className="absolute left-1/2 top-1/2 animate-burst-heart"
                    style={
                      {
                        '--tx': p.tx,
                        '--ty': p.ty,
                        '--rot': p.rot,
                        fill: p.color,
                        color: p.color,
                      } as CSSProperties
                    }
                  />
                ))}
                {STEAM_WISPS.map((s, i) => (
                  <span
                    key={`s-${i}`}
                    className="absolute bottom-1/3 w-7 h-7 rounded-full bg-white/80 blur-sm animate-steam-rise"
                    style={
                      {
                        left: s.left,
                        '--drift': s.drift,
                        animationDelay: s.delay,
                      } as CSSProperties
                    }
                  />
                ))}
              </div>
            )}

            {!currentDrink ? (
              deckMode === 'daily' ? (
                /* Tomorrow Teaser Cliffhanger Card */
                <div className="w-full h-full relative rounded-3xl overflow-hidden border border-[#E5E2DC] bg-white shadow-md flex flex-col justify-between">
                  {/* Blurred silhouette preview background */}
                  <div className="relative h-56 w-full overflow-hidden bg-[#ECE8E1]">
                    <img
                      src={CAMPUS_DRINKS[3].image}
                      alt=""
                      aria-hidden="true"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover blur-xl scale-110 opacity-75"
                    />
                    <div className="absolute inset-0 bg-[#1F1A17]/35 backdrop-blur-md flex flex-col items-center justify-center text-white text-center p-6 gap-2.5">
                      <span className="w-11 h-11 rounded-2xl bg-white/20 border border-white/30 flex items-center justify-center">
                        <Lock size={19} />
                      </span>
                      <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-white/90">
                        Tomorrow&apos;s Teaser · Unlocks at 8 AM
                      </p>
                      <p className="font-serif text-xl font-semibold leading-snug max-w-[260px]">
                        {dailyDeck.tomorrowTeaserHint ||
                          'Hint: An iced white chocolate mocha favorite inside the Student Union.'}
                      </p>
                      <span className="text-xs font-medium text-white/90 tabular-nums mt-1">
                        Opens in {formatCountdown(countdownMs)}
                      </span>
                    </div>
                  </div>

                  <div className="p-6 flex-1 flex flex-col items-center justify-between text-center gap-4">
                    <div className="space-y-1">
                      <p className="text-xs font-semibold text-[#3F5E3A]">
                        Today&apos;s 5 Complete
                      </p>
                      <h3 className="font-serif text-2xl font-semibold text-[#1F1A17]">
                        Saved {dailyDeck.likedIds.length} of 5 pours today
                      </h3>
                      <p className="text-xs text-[#6B625B]">
                        Share your pack result or browse the full campus menu while you wait.
                      </p>
                    </div>

                    <div className="flex items-center gap-2" aria-hidden="true">
                      {todayIds.map((id) => {
                        const isMyst = id === dailyDeck.mysteryId;
                        return (
                          <div
                            key={id}
                            className={`w-8 h-8 rounded-lg border flex items-center justify-center text-xs ${
                              dailyDeck.likedIds.includes(id)
                                ? isMyst
                                  ? 'bg-[#9C542B] border-[#9C542B] text-white'
                                  : 'bg-[#3F5E3A] border-[#3F5E3A] text-white'
                                : 'bg-[#F3F1EC] border-[#E5E2DC] text-[#9A918A]'
                            }`}
                          >
                            {isMyst ? <Sparkles size={13} /> : null}
                          </div>
                        );
                      })}
                    </div>

                    <div className="flex flex-wrap items-center justify-center gap-2.5 w-full">
                      <button
                        type="button"
                        onClick={handleCopyDailySummary}
                        className="flex-1 bg-[#3F5E3A] hover:bg-[#2F482B] text-white text-xs font-medium px-4 py-2.5 rounded-xl inline-flex items-center justify-center gap-1.5 transition-colors"
                      >
                        <Copy size={14} />
                        <span>Share Result</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeckMode('explore')}
                        className="flex-1 bg-white hover:bg-[#F3F1EC] text-[#1F1A17] border border-[#E5E2DC] text-xs font-medium px-4 py-2.5 rounded-xl transition-colors"
                      >
                        Browse All
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="w-full h-full bg-white border border-[#E5E2DC] rounded-3xl p-8 flex flex-col items-center justify-center text-center space-y-5">
                  <div className="w-24 h-24 rounded-2xl overflow-hidden border border-[#E5E2DC] bg-[#FAF6F0]">
                    <MediaImage
                      src={MASCOT_IMAGE}
                      alt="Matcha Capy mascot"
                      fallbackTitle="Matcha Capy"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <h3 className="font-serif text-2xl font-semibold text-[#1F1A17]">
                      You saw every brew in this mood
                    </h3>
                    <p className="text-sm text-[#6B625B] max-w-xs">
                      Restart the deck or switch your craving filter above to explore more campus
                      drinks.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => buildExploreDeck(mood)}
                    className="bg-[#3F5E3A] hover:bg-[#2F482B] text-white text-sm font-medium px-5 py-2.5 rounded-xl inline-flex items-center gap-2 transition-colors"
                  >
                    <RotateCcw size={15} />
                    <span>Restart Deck</span>
                  </button>
                </div>
              )
            ) : (
              <>
                {/* Peek-under next card lifts smoothly as you drag */}
                {nextDrink && (
                  <div
                    aria-hidden="true"
                    style={{
                      transform: `scale(${0.95 + peekLift * 0.04}) translateY(${12 - peekLift * 10}px)`,
                      transition: isDragging ? 'none' : 'transform 260ms cubic-bezier(0.22, 1.35, 0.36, 1)',
                    }}
                    className="absolute inset-0 bg-white border border-[#E5E2DC] rounded-3xl overflow-hidden opacity-80 pointer-events-none"
                  >
                    {nextDrink.isMystery && !dailyDeck.mysteryRevealed ? (
                      <div className="w-full h-full mystery-foil flex flex-col items-center justify-center gap-2 text-[#6A4A2E]">
                        <Gift size={28} />
                        <span className="font-serif text-lg font-semibold">Rare Mystery Card Next</span>
                      </div>
                    ) : (
                      <div className="h-64 w-full bg-[#F3F1EC]">
                        <MediaImage
                          src={nextDrink.image}
                          alt=""
                          fallbackTitle={nextDrink.name}
                          className="w-full h-full object-cover opacity-85"
                        />
                      </div>
                    )}
                  </div>
                )}

                {isSealedMystery ? (
                  /* Sealed Foil Mystery Pack Card */
                  <button
                    type="button"
                    onClick={handleUnwrapMystery}
                    className={`relative z-10 w-full h-full rounded-3xl mystery-foil border-2 border-[#D4B483] shadow-lg p-8 flex flex-col items-center justify-center text-center gap-5 transition-transform hover:scale-[1.015] active:scale-[0.985] ${
                      unwrapping ? 'animate-pack-unwrap' : 'animate-card-bounce'
                    }`}
                  >
                    <span className="w-20 h-20 rounded-3xl bg-white/85 border border-[#DEC79E] shadow-sm flex items-center justify-center text-[#9C542B]">
                      <Gift size={34} strokeWidth={1.6} />
                    </span>
                    <div className="space-y-2 max-w-xs">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#9C542B]">
                        Rare Secret Card
                      </p>
                      <h3 className="font-serif text-3xl font-semibold text-[#1F1A17] leading-tight">
                        Tap to unwrap today&apos;s mystery
                      </h3>
                      <p className="text-sm text-[#574F49] leading-relaxed">
                        Could be an off-menu drink or a hidden campus study nook—plus unwrapping
                        unlocks <span className="font-semibold">Latte Duck</span>.
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-2 bg-[#1F1A17] text-white text-xs font-semibold px-5 py-2.5 rounded-xl shadow-sm">
                      <Sparkles size={14} />
                      <span>{unwrapping ? 'Opening pack...' : 'Unwrap Secret Card'}</span>
                    </span>
                  </button>
                ) : (
                  <div
                    key={currentDrink.id}
                    onPointerDown={handlePointerDown}
                    onPointerMove={handlePointerMove}
                    onPointerUp={handlePointerUp}
                    onPointerCancel={handlePointerUp}
                    style={{
                      transform: `translate(${translateX}px, ${dragY}px) rotate(${rotateDeg}deg) scale(${cardScale})`,
                      opacity: cardOpacity,
                      transition: isDragging
                        ? 'none'
                        : 'transform 320ms cubic-bezier(0.22, 1.35, 0.36, 1), opacity 220ms ease',
                      touchAction: 'none',
                    }}
                    className={`relative z-10 w-full h-full bg-white rounded-3xl overflow-hidden shadow-lg flex flex-col justify-between cursor-grab active:cursor-grabbing select-none animate-card-bounce ${
                      currentDrink.isMystery
                        ? 'border-2 border-[#D4B483]'
                        : 'border border-[#E5E2DC]'
                    }`}
                  >
                    {dragOffset > 45 && (
                      <div className="absolute top-5 left-5 z-20 px-3.5 py-1.5 rounded-lg bg-[#3F5E3A] text-white text-xs font-semibold tracking-wide shadow -rotate-6">
                        Want to Try
                      </div>
                    )}
                    {dragOffset < -45 && (
                      <div className="absolute top-5 right-5 z-20 px-3.5 py-1.5 rounded-lg bg-[#7F411E] text-white text-xs font-semibold tracking-wide shadow rotate-6">
                        Pass
                      </div>
                    )}

                    <div className="relative h-64 w-full bg-[#F3F1EC] overflow-hidden shrink-0">
                      <MediaImage
                        src={currentDrink.image}
                        alt={currentDrink.name}
                        fallbackTitle={currentDrink.name}
                        className="w-full h-full object-cover pointer-events-none"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent" />
                      {currentDrink.isMystery && (
                        <span className="absolute top-4 left-4 px-2.5 py-1 rounded-lg bg-[#9C542B] text-white text-[10px] font-semibold tracking-wide inline-flex items-center gap-1 shadow-xs">
                          <Sparkles size={11} />
                          <span>Rare · {currentDrink.rarity || 'Secret Menu'}</span>
                        </span>
                      )}
                      <div className="absolute bottom-4 left-5 right-5 text-white space-y-1">
                        <p className="text-xs text-white/90 font-medium">
                          {currentDrink.venue} · {currentDrink.campus}
                        </p>
                        <h3 className="font-serif text-2xl font-semibold leading-snug">
                          {currentDrink.name}
                        </h3>
                      </div>
                    </div>

                    <div className="p-6 flex-1 flex flex-col justify-between gap-4">
                      <p className="text-sm text-[#352E2A] leading-relaxed">
                        {currentDrink.description}
                      </p>

                      <div className="pt-3 border-t border-[#E5E2DC] space-y-1.5">
                        <p className="text-xs font-medium text-[#6B625B]">
                          {currentDrink.rarity === 'Hidden Gem' ? 'Spot Highlights' : 'Menu Notes'}
                        </p>
                        <p className="text-xs text-[#1F1A17] leading-relaxed">
                          {currentDrink.ingredients.join(' · ')}
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>

          {/* Deck Controls */}
          <div className="flex items-center justify-center gap-4">
            <button
              type="button"
              onClick={() => triggerSwipe('left')}
              disabled={!currentDrink || isSealedMystery}
              aria-label="Pass drink"
              title="Pass (Left Arrow)"
              className="w-12 h-12 rounded-full bg-white border border-[#E5E2DC] hover:border-[#EBD1BF] hover:bg-[#FBF4EF] text-[#7F411E] disabled:opacity-40 flex items-center justify-center transition-transform active:scale-90 hover:scale-105"
            >
              <X size={20} />
            </button>
            {deckMode === 'explore' && (
              <button
                type="button"
                onClick={() => buildExploreDeck(mood)}
                aria-label="Reset deck"
                title="Reset deck"
                className="h-11 px-4 rounded-full bg-[#F3F1EC] hover:bg-[#E8E4DC] text-[#1F1A17] text-xs font-medium inline-flex items-center gap-1.5 transition-colors"
              >
                <RotateCcw size={14} />
                <span>Reset</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => triggerSwipe('right')}
              disabled={!currentDrink || isSealedMystery}
              aria-label="Save to Want to Try"
              title="Want to Try (Right Arrow)"
              className="w-12 h-12 rounded-full bg-[#3F5E3A] hover:bg-[#2F482B] text-white disabled:opacity-40 flex items-center justify-center transition-transform active:scale-90 hover:scale-105 shadow-xs"
            >
              <Heart size={20} />
            </button>
          </div>
          <p className="text-xs text-[#6B625B] tabular-nums">
            {deckMode === 'daily'
              ? `${dailyRemaining.length} of ${todayIds.length} remaining today`
              : `${activeQueue.length} ${activeQueue.length === 1 ? 'drink' : 'drinks'} left`}{' '}
            · Drag or use arrow keys
          </p>
        </div>

        {/* Right: Want to Try & Tried/Rated Drawer */}
        <aside className="lg:col-span-5 bg-white border border-[#E5E2DC] rounded-2xl p-6 space-y-5">
          <div className="flex items-center justify-between gap-2 pb-4 border-b border-[#E5E2DC]">
            <h3 className="font-serif text-xl font-semibold text-[#1F1A17]">
              Drink List
            </h3>
            <div className="flex items-center gap-1 p-1 bg-[#F3F1EC] rounded-lg">
              <button
                type="button"
                onClick={() => setListFilter('want')}
                className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap tabular-nums ${
                  listFilter === 'want'
                    ? 'bg-white text-[#1F1A17] shadow-xs'
                    : 'text-[#6B625B] hover:text-[#1F1A17]'
                }`}
              >
                Want to try ({wantToTryItems.length})
              </button>
              <button
                type="button"
                onClick={() => setListFilter('tried')}
                className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap tabular-nums ${
                  listFilter === 'tried'
                    ? 'bg-white text-[#1F1A17] shadow-xs'
                    : 'text-[#6B625B] hover:text-[#1F1A17]'
                }`}
              >
                Tried ({triedItems.length})
              </button>
            </div>
          </div>

          {followUpItem && ratingDrinkId !== followUpItem.drink.id && (
            <div className="p-4 rounded-xl bg-[#FAF6F0] border border-[#E3DDD2] space-y-2.5">
              <p className="text-xs font-semibold text-[#9C542B]">
                Did you try this?
              </p>
              <p className="text-xs text-[#352E2A] leading-relaxed">
                You saved <span className="font-semibold">{followUpItem.drink.name}</span>{' '}
                {formatRelativeTime(followUpItem.entry.savedAt)}. Rate it to earn a Coffee Passport
                stamp &amp; unlock <span className="font-semibold">Espresso Frog</span>.
              </p>
              <button
                type="button"
                onClick={() => {
                  setListFilter('want');
                  openRatingForm(followUpItem.entry);
                }}
                className="text-xs font-semibold text-[#3F5E3A] hover:text-[#233720] underline underline-offset-4"
              >
                Yes, rate it now
              </button>
            </div>
          )}

          {!user && (
            <div className="p-3.5 rounded-xl bg-[#FAF9F6] border border-[#E5E2DC] flex items-center justify-between gap-3">
              <p className="text-xs text-[#6B625B] leading-relaxed">
                Sign in to sync your list, mystery finds, and weekly streak.
              </p>
              <button
                type="button"
                onClick={onRequestAuth}
                className="text-xs font-semibold text-[#3F5E3A] hover:text-[#233720] whitespace-nowrap shrink-0 underline underline-offset-4"
              >
                Sign In
              </button>
            </div>
          )}

          {displayedList.length === 0 ? (
            <div className="py-10 text-center space-y-1.5">
              <p className="text-sm font-medium text-[#1F1A17]">
                {listFilter === 'want' ? 'Your Want to Try list is empty' : 'No rated drinks yet'}
              </p>
              <p className="text-xs text-[#6B625B] max-w-xs mx-auto">
                {listFilter === 'want'
                  ? 'Swipe right on any card in the Daily 5 to save its order script here.'
                  : 'Mark a saved drink as tried to unlock Espresso Frog & Boba Bear.'}
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-[#E5E2DC] max-h-[480px] overflow-y-auto pr-1">
              {displayedList.map(({ entry, drink }) => {
                const isRatingThis = ratingDrinkId === drink.id;
                return (
                  <li key={drink.id} className="py-4 first:pt-0 last:pb-0 space-y-3">
                    <div className="flex items-center gap-3.5">
                      <div className="w-14 h-14 rounded-lg overflow-hidden bg-[#F3F1EC] shrink-0 border border-[#E5E2DC]">
                        <MediaImage
                          src={drink.image}
                          alt={drink.name}
                          fallbackTitle={drink.name}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <button
                          type="button"
                          onClick={() => {
                            setModalDrink(drink);
                            setCopied(false);
                          }}
                          className="text-left block w-full group"
                        >
                          <p className="text-sm font-semibold text-[#1F1A17] group-hover:text-[#3F5E3A] truncate transition-colors">
                            {drink.name}
                          </p>
                          <p className="text-xs text-[#6B625B] truncate mt-0.5">
                            {drink.isMystery ? 'Rare · ' : ''}
                            {drink.venue} · {formatRelativeTime(entry.savedAt)}
                          </p>
                        </button>

                        {entry.tried && entry.rating && (
                          <div className="flex items-center gap-1 mt-1" aria-label={`Rated ${entry.rating} out of 5`}>
                            {[1, 2, 3, 4, 5].map((star) => (
                              <Star
                                key={star}
                                size={12}
                                className={
                                  star <= (entry.rating || 0)
                                    ? 'fill-[#9C542B] text-[#9C542B]'
                                    : 'text-[#D8D3C9]'
                                }
                              />
                            ))}
                            {entry.note && (
                              <span className="text-[11px] text-[#6B625B] truncate ml-1.5">
                                &ldquo;{entry.note}&rdquo;
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => onRemoveDrink(drink.id)}
                        aria-label={`Remove ${drink.name}`}
                        className="p-2 rounded-lg text-[#6B625B] hover:text-[#7F411E] hover:bg-[#FBF4EF] transition-colors shrink-0"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>

                    {isRatingThis ? (
                      <form
                        onSubmit={(e) => submitRating(e, drink.id)}
                        className="bg-[#FAF9F6] border border-[#E5E2DC] rounded-xl p-3.5 space-y-3"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-medium text-[#1F1A17]">
                            How was it?
                          </span>
                          <div className="flex items-center gap-1">
                            {[1, 2, 3, 4, 5].map((star) => (
                              <button
                                key={star}
                                type="button"
                                onClick={() => setPendingRating(star)}
                                aria-label={`Rate ${star} stars`}
                                className="p-0.5 transition-transform hover:scale-110"
                              >
                                <Star
                                  size={18}
                                  className={
                                    star <= pendingRating
                                      ? 'fill-[#9C542B] text-[#9C542B]'
                                      : 'text-[#CFC9BF]'
                                  }
                                />
                              </button>
                            ))}
                          </div>
                        </div>
                        <input
                          type="text"
                          maxLength={240}
                          value={pendingNote}
                          onChange={(e) => setPendingNote(e.target.value)}
                          placeholder="Quick note (e.g. extra cinnamon was great)"
                          className="w-full bg-white border border-[#E5E2DC] rounded-lg px-3 py-2 text-xs text-[#1F1A17]"
                        />
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setRatingDrinkId(null)}
                            className="text-xs font-medium text-[#6B625B] hover:text-[#1F1A17] px-2.5 py-1.5"
                          >
                            Cancel
                          </button>
                          <button
                            type="submit"
                            disabled={savingRating}
                            className="bg-[#3F5E3A] hover:bg-[#2F482B] disabled:opacity-60 text-white text-xs font-medium px-3 py-1.5 rounded-lg transition-colors"
                          >
                            {savingRating ? 'Saving...' : 'Save Rating & Stamp'}
                          </button>
                        </div>
                      </form>
                    ) : (
                      <div className="flex items-center gap-4 pl-[70px]">
                        <button
                          type="button"
                          onClick={() => openRatingForm(entry)}
                          className="text-xs font-medium text-[#3F5E3A] hover:text-[#233720] underline underline-offset-4"
                        >
                          {entry.tried ? 'Update rating' : 'Did you try it? Rate it'}
                        </button>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </aside>
      </div>

      {/* Match Detail & Order Script Modal */}
      {modalDrink && (
        <div
          className="fixed inset-0 z-50 bg-[#1F1A17]/50 backdrop-blur-[2px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="match-modal-heading"
        >
          <div className="bg-white border border-[#E5E2DC] rounded-2xl max-w-md w-full overflow-hidden shadow-xl animate-card-bounce">
            <div className="relative h-52 w-full bg-[#F3F1EC]">
              <MediaImage
                src={modalDrink.image}
                alt={modalDrink.name}
                fallbackTitle={modalDrink.name}
                className="w-full h-full object-cover"
              />
              <button
                type="button"
                onClick={() => setModalDrink(null)}
                aria-label="Close match details"
                className="absolute top-3 right-3 w-9 h-9 rounded-lg bg-white/90 hover:bg-white text-[#1F1A17] flex items-center justify-center shadow-sm"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-6 space-y-5">
              <div className="space-y-1">
                <p className="text-xs font-medium text-[#3F5E3A]">
                  {modalDrink.isMystery ? `Rare ${modalDrink.rarity} · ` : ''}Saved to Want to Try ·{' '}
                  {modalDrink.campus}
                </p>
                <h3
                  id="match-modal-heading"
                  className="font-serif text-2xl font-semibold text-[#1F1A17]"
                >
                  {modalDrink.name}
                </h3>
                <p className="text-xs text-[#6B625B]">{modalDrink.venue}</p>
              </div>

              <div className="space-y-1.5">
                <p className="text-xs font-medium text-[#6B625B]">
                  {modalDrink.rarity === 'Hidden Gem' ? 'Spot Highlights' : 'Ingredients'}
                </p>
                <p className="text-sm text-[#352E2A] leading-relaxed">
                  {modalDrink.ingredients.join(' · ')}
                </p>
              </div>

              <div className="p-4 rounded-xl bg-[#FAF9F6] border border-[#E5E2DC] space-y-3">
                <p className="text-xs font-medium text-[#6B625B]">
                  {modalDrink.rarity === 'Hidden Gem' ? 'How to Find It' : 'Counter Order Script'}
                </p>
                <p className="text-sm text-[#1F1A17] leading-relaxed italic">
                  &ldquo;{modalDrink.orderScript}&rdquo;
                </p>
                <button
                  type="button"
                  onClick={() => handleCopyScript(modalDrink.orderScript)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#3F5E3A] hover:text-[#233720] transition-colors"
                >
                  {copied ? <Check size={14} /> : <Copy size={14} />}
                  <span>{copied ? 'Copied' : 'Copy Note'}</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => setModalDrink(null)}
                className="w-full bg-[#3F5E3A] hover:bg-[#2F482B] text-white font-medium py-2.5 px-4 rounded-lg text-sm transition-colors"
              >
                Keep Swiping
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
