import { BookOpen, Coffee, Croissant, Leaf, Moon, Sprout } from 'lucide-react';
import { getCharacterByKey } from '../catalog/characters';
import { AVATAR_OPTIONS } from '../catalog/drinks';
import type { AvatarKey } from '../types';

interface AvatarBadgeProps {
  avatar: AvatarKey;
  size?: 'sm' | 'md' | 'lg';
}

const SIZE_CLASSES = {
  sm: 'w-8 h-8',
  md: 'w-10 h-10',
  lg: 'w-14 h-14',
};

const ICON_SIZES = {
  sm: 15,
  md: 18,
  lg: 24,
};

export function AvatarIcon({ avatar, size = 18 }: { avatar: AvatarKey; size?: number }) {
  const character = getCharacterByKey(avatar);
  if (character) {
    return (
      <img
        src={character.image}
        alt={character.name}
        referrerPolicy="no-referrer"
        style={{ width: size + 10, height: size + 10 }}
        className="rounded-full object-cover"
      />
    );
  }
  switch (avatar) {
    case 'espresso':
      return <Coffee size={size} strokeWidth={1.8} />;
    case 'leaf':
      return <Leaf size={size} strokeWidth={1.8} />;
    case 'book':
      return <BookOpen size={size} strokeWidth={1.8} />;
    case 'croissant':
      return <Croissant size={size} strokeWidth={1.8} />;
    case 'spark':
      return <Moon size={size} strokeWidth={1.8} />;
    case 'matcha':
    default:
      return <Sprout size={size} strokeWidth={1.8} />;
  }
}

export default function AvatarBadge({ avatar, size = 'md' }: AvatarBadgeProps) {
  const character = getCharacterByKey(avatar);
  if (character) {
    return (
      <div
        className={`${SIZE_CLASSES[size]} rounded-full overflow-hidden shrink-0 border ${character.accentBorder} ${character.accentBg}`}
        aria-hidden="true"
      >
        <img
          src={character.image}
          alt=""
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  const option = AVATAR_OPTIONS.find((item) => item.key === avatar) ?? AVATAR_OPTIONS[6];
  return (
    <div
      className={`${SIZE_CLASSES[size]} ${option.bg} ${option.text} rounded-full flex items-center justify-center shrink-0 border border-black/5`}
      aria-hidden="true"
    >
      <AvatarIcon avatar={avatar} size={ICON_SIZES[size]} />
    </div>
  );
}
