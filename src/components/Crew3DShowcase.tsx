import { useState } from 'react';
import { Check, Lock, Maximize2, Rotate3d } from 'lucide-react';
import Avatar3DViewer from './Avatar3DViewer';
import {
  KAWAII_CHARACTERS,
  getCharacterByKey,
  getCharacterProgressText,
  isCharacterUnlocked,
} from '../catalog/characters';
import type { AvatarKey, CharacterKey, CharacterUnlockStats } from '../types';

interface Crew3DShowcaseProps {
  initialKey: CharacterKey;
  unlockStats: CharacterUnlockStats;
  activeAvatar: AvatarKey | null;
  onEquipAvatar: (key: CharacterKey) => Promise<void>;
  onOpenFullStudio: (key: CharacterKey) => void;
}

export default function Crew3DShowcase({
  initialKey,
  unlockStats,
  activeAvatar,
  onEquipAvatar,
  onOpenFullStudio,
}: Crew3DShowcaseProps) {
  const [selectedKey, setSelectedKey] = useState<CharacterKey>(initialKey);

  const unlockedCount = KAWAII_CHARACTERS.filter((c) =>
    isCharacterUnlocked(c.key, unlockStats)
  ).length;
  const activeMeta = getCharacterByKey(selectedKey) ?? KAWAII_CHARACTERS[0];
  const activeUnlocked = isCharacterUnlocked(selectedKey, unlockStats);

  return (
    <section
      id="crew-3d-showcase"
      className="rounded-3xl border border-[#E5DEC9] bg-white p-5 sm:p-7 space-y-5 shadow-2xs"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#3F5E3A]">
            <Rotate3d size={14} />
            <span>Interactive 360° Figurines</span>
          </div>
          <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#1F1A17] tracking-tight">
            Meet Your 3D Cafe Crew
          </h2>
          <p className="text-xs sm:text-sm text-[#6B625B] max-w-xl">
            Drag to spin, scroll to zoom, and pick any friend below to preview in 3D.{' '}
            <span className="font-medium text-[#1F1A17] tabular-nums">
              {unlockedCount} of {KAWAII_CHARACTERS.length} unlocked
            </span>
            .
          </p>
        </div>

        <button
          type="button"
          onClick={() => onOpenFullStudio(selectedKey)}
          className="inline-flex items-center gap-1.5 self-start sm:self-auto px-3.5 py-2 rounded-lg text-xs font-medium bg-[#FAF6F0] border border-[#E5DEC9] text-[#1F1A17] hover:border-[#3F5E3A] hover:text-[#2F482B] transition-colors whitespace-nowrap shrink-0"
        >
          <Maximize2 size={13} />
          <span>Open Full 3D Studio</span>
        </button>
      </div>

      {/* Single live WebGL 3D canvas for fast, crisp performance */}
      <Avatar3DViewer
        characterKey={selectedKey}
        onSelectCharacter={setSelectedKey}
        unlockStats={unlockStats}
        activeAvatar={activeAvatar}
        onEquipAvatar={onEquipAvatar}
        compact
        showSwitcher
      />

      {/* Selected character quick note */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-[#6B625B]">
        <p>
          <span className="font-serif font-semibold text-[#1F1A17] text-sm mr-1.5">
            {activeMeta.name}
          </span>
          {activeMeta.tagline}
        </p>
        <span className="text-[11px] font-medium text-[#7C736A] tabular-nums">
          {activeUnlocked
            ? activeAvatar === activeMeta.key
              ? 'Equipped as your profile avatar'
              : 'Unlocked · ready to equip'
            : `Unlock: ${getCharacterProgressText(activeMeta, unlockStats)}`}
        </span>
      </div>

      {/* 13-Character Thumbnail Switcher */}
      <div
        className="grid grid-cols-4 sm:grid-cols-7 lg:grid-cols-13 gap-2"
        role="group"
        aria-label="Choose a 3D cafe character to spin"
      >
        {KAWAII_CHARACTERS.map((char) => {
          const unlocked = isCharacterUnlocked(char.key, unlockStats);
          const isSelected = char.key === selectedKey;
          const isEquipped = activeAvatar === char.key;
          return (
            <button
              key={char.key}
              type="button"
              onClick={() => setSelectedKey(char.key)}
              title={
                unlocked
                  ? `${char.name} — Click to spin in 3D`
                  : `${char.name} (Locked: ${char.unlockLabel}) — Click to preview in 3D`
              }
              className={`group relative rounded-xl p-1.5 border transition-all text-center ${
                isSelected
                  ? 'border-[#3F5E3A] bg-[#F3F6F1] ring-1 ring-[#3F5E3A]/30'
                  : 'border-[#E5E2DC] bg-[#FAF9F6] hover:border-[#C5BEB2]'
              }`}
            >
              <div className="relative aspect-square rounded-lg overflow-hidden bg-white">
                <img
                  src={char.image}
                  alt={char.name}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className={`w-full h-full object-cover transition-transform group-hover:scale-105 ${
                    unlocked ? '' : 'opacity-65 saturate-50'
                  }`}
                />
                {!unlocked && (
                  <span className="absolute bottom-1 right-1 w-4 h-4 rounded-full bg-white/95 border border-[#E5E2DC] flex items-center justify-center text-[#6B625B]">
                    <Lock size={9} />
                  </span>
                )}
                {isEquipped && (
                  <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-[#3F5E3A] flex items-center justify-center text-white">
                    <Check size={9} />
                  </span>
                )}
              </div>
              <p className="mt-1 text-[10px] font-medium text-[#1F1A17] truncate">
                {char.name.split(' ')[0]}
              </p>
            </button>
          );
        })}
      </div>
    </section>
  );
}
