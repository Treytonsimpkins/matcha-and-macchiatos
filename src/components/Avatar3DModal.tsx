import { X } from 'lucide-react';
import { KAWAII_CHARACTERS } from '../catalog/characters';
import type { AvatarKey, CharacterKey, CharacterUnlockStats } from '../types';
import Avatar3DViewer from './Avatar3DViewer';

interface Avatar3DModalProps {
  isOpen: boolean;
  characterKey: CharacterKey;
  unlockStats: CharacterUnlockStats;
  activeAvatar: AvatarKey | null;
  onSelectCharacter: (key: CharacterKey) => void;
  onEquipAvatar: (key: CharacterKey) => Promise<void>;
  onClose: () => void;
}

export default function Avatar3DModal({
  isOpen,
  characterKey,
  unlockStats,
  activeAvatar,
  onSelectCharacter,
  onEquipAvatar,
  onClose,
}: Avatar3DModalProps) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[70] bg-[#1F1A17]/60 flex items-start sm:items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="3D 360 degree character viewer"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-2xl space-y-3 my-6">
        <div className="flex items-center justify-between px-1 text-white">
          <div>
            <p className="font-serif text-xl font-semibold leading-tight">
              3D Avatar Studio
            </p>
            <p className="text-xs text-white/80">
              Spin any of your {KAWAII_CHARACTERS.length} cafe friends (including Matcha Miku) 360° around their ceramic stand.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close 3D viewer"
            className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 border border-white/25 flex items-center justify-center text-white transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        <Avatar3DViewer
          characterKey={characterKey}
          onSelectCharacter={onSelectCharacter}
          unlockStats={unlockStats}
          activeAvatar={activeAvatar}
          onEquipAvatar={onEquipAvatar}
        />
      </div>
    </div>
  );
}
