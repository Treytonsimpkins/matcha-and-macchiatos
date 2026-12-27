import type {
  CharacterKey,
  CharacterMeta,
  CharacterUnlockStats,
  StickerPosition,
} from '../types';

export const KAWAII_CHARACTERS: CharacterMeta[] = [
  {
    key: 'capy',
    name: 'Matcha Capy',
    tagline: 'Calm study mascot with a tiny matcha cup',
    image: '/assets/avatars/capy.png',
    stampsRequired: 0,
    unlockLabel: 'Starter',
    accentBg: 'bg-[#EEF3E8]',
    accentBorder: 'border-[#C9D8BC]',
    accentText: 'text-[#3F5E3A]',
    stampTint: '#3F5E3A',
  },
  {
    key: 'miku',
    name: 'Matcha Miku',
    tagline: 'Twin-tail barista cheering on late-night notes',
    image: '/assets/avatars/miku.png',
    stampsRequired: 0,
    unlockLabel: 'Starter',
    accentBg: 'bg-[#E9F5F0]',
    accentBorder: 'border-[#B6DACB]',
    accentText: 'text-[#286353]',
    stampTint: '#286353',
  },
  {
    key: 'baby-capy',
    name: 'Baby Capy',
    tagline: 'Pocket-sized sidekick perched on warm toast',
    image: '/assets/avatars/baby-capy.png',
    stampsRequired: 1,
    unlockLabel: '1 Passport stamp',
    accentBg: 'bg-[#F8F1E7]',
    accentBorder: 'border-[#E2D2BA]',
    accentText: 'text-[#7A5434]',
    stampTint: '#7A5434',
  },
  {
    key: 'matcha-otter',
    name: 'Matcha Otter',
    tagline: 'Cozy hoodie otter sipping iced ceremonial matcha',
    image: '/assets/avatars/matcha-otter.png',
    stampsRequired: 1,
    unlockLabel: '1 Passport stamp',
    accentBg: 'bg-[#EFF5EA]',
    accentBorder: 'border-[#C5D8B4]',
    accentText: 'text-[#436435]',
    stampTint: '#436435',
  },
  {
    key: 'latte-duck',
    name: 'Latte Duck',
    tagline: 'Steamed-milk foam swimmer hiding secret recipes',
    image: '/assets/avatars/latte-duck.png',
    stampsRequired: 0,
    mysteryRequired: 1,
    unlockLabel: '1 Mystery Card',
    accentBg: 'bg-[#FDF6E7]',
    accentBorder: 'border-[#E9D7B0]',
    accentText: 'text-[#8C6820]',
    stampTint: '#8C6820',
  },
  {
    key: 'espresso-frog',
    name: 'Espresso Frog',
    tagline: 'Wide-awake double-shot frog for early lectures',
    image: '/assets/avatars/espresso-frog.png',
    stampsRequired: 0,
    triedRequired: 1,
    unlockLabel: '1 tried drink',
    accentBg: 'bg-[#ECF4EC]',
    accentBorder: 'border-[#B9D5B9]',
    accentText: 'text-[#2E6234]',
    stampTint: '#2E6234',
  },
  {
    key: 'pancake-hamster',
    name: 'Pancake Hamster',
    tagline: 'Plaid-scarf snacker stacked high with blueberry flapjacks',
    image: '/assets/avatars/pancake-hamster.png',
    stampsRequired: 0,
    triedRequired: 1,
    unlockLabel: '1 tried drink',
    accentBg: 'bg-[#FDF3E7]',
    accentBorder: 'border-[#E8CFAF]',
    accentText: 'text-[#8E5722]',
    stampTint: '#8E5722',
  },
  {
    key: 'fox',
    name: 'Macchiato Fox',
    tagline: 'Caramel-swirl scarf wearer who knows every quiet window',
    image: '/assets/avatars/fox.png',
    stampsRequired: 2,
    unlockLabel: '2 Passport stamps',
    accentBg: 'bg-[#FCF0E8]',
    accentBorder: 'border-[#E8C8B2]',
    accentText: 'text-[#9C542B]',
    stampTint: '#9C542B',
  },
  {
    key: 'acorn-squirrel',
    name: 'Acorn Squirrel',
    tagline: 'Fluffy autumn buddy cradling a maple acorn mug',
    image: '/assets/avatars/acorn-squirrel.png',
    stampsRequired: 2,
    unlockLabel: '2 Passport stamps',
    accentBg: 'bg-[#FAF0E6]',
    accentBorder: 'border-[#E2C6AD]',
    accentText: 'text-[#8B4D2B]',
    stampTint: '#8B4D2B',
  },
  {
    key: 'boba-bear',
    name: 'Boba Bear',
    tagline: 'Sweet tapioca collector rating every campus sip',
    image: '/assets/avatars/boba-bear.png',
    stampsRequired: 0,
    triedRequired: 2,
    unlockLabel: '2 tried drinks',
    accentBg: 'bg-[#F5EFE9]',
    accentBorder: 'border-[#D9C7B7]',
    accentText: 'text-[#6A4A33]',
    stampTint: '#6A4A33',
  },
  {
    key: 'owl',
    name: 'Study Owl',
    tagline: 'Library regular with round brass reading glasses',
    image: '/assets/avatars/owl.png',
    stampsRequired: 3,
    unlockLabel: '3 Passport stamps',
    accentBg: 'bg-[#EEF2F5]',
    accentBorder: 'border-[#C7D2DC]',
    accentText: 'text-[#2C4B52]',
    stampTint: '#2C4B52',
  },
  {
    key: 'espresso-penguin',
    name: 'Espresso Penguin',
    tagline: 'Beanie-clad night owl hugging a warm to-go roast',
    image: '/assets/avatars/espresso-penguin.png',
    stampsRequired: 3,
    unlockLabel: '3 Passport stamps',
    accentBg: 'bg-[#F1F0EE]',
    accentBorder: 'border-[#CFCBC4]',
    accentText: 'text-[#3F3A36]',
    stampTint: '#3F3A36',
  },
  {
    key: 'chai-panda',
    name: 'Chai Panda',
    tagline: 'Spiced-foam dreamer in a knit cinnamon beanie',
    image: '/assets/avatars/chai-panda.png',
    stampsRequired: 4,
    unlockLabel: '4 Passport stamps',
    accentBg: 'bg-[#F7F1EB]',
    accentBorder: 'border-[#DAC9BA]',
    accentText: 'text-[#6B4A35]',
    stampTint: '#6B4A35',
  },
  {
    key: 'study-axolotl',
    name: 'Study Axolotl',
    tagline: 'Bookworm axolotl flipping through golden-leaf notes',
    image: '/assets/avatars/study-axolotl.png',
    stampsRequired: 4,
    unlockLabel: '4 Passport stamps',
    accentBg: 'bg-[#FCEFF3]',
    accentBorder: 'border-[#EAC4D1]',
    accentText: 'text-[#8F425B]',
    stampTint: '#8F425B',
  },
  {
    key: 'bunny',
    name: 'Croissant Bunny',
    tagline: 'Flaky pastry enthusiast saving corner cafe seats',
    image: '/assets/avatars/bunny.png',
    stampsRequired: 5,
    unlockLabel: '5 Passport stamps',
    accentBg: 'bg-[#FBF1F1]',
    accentBorder: 'border-[#E7CCCC]',
    accentText: 'text-[#965558]',
    stampTint: '#965558',
  },
  {
    key: 'yeti-mug',
    name: 'Snow Yeti',
    tagline: 'Fluffy winter yeti warming paws on a snowflake mug',
    image: '/assets/avatars/yeti-mug.png',
    stampsRequired: 5,
    unlockLabel: '5 Passport stamps',
    accentBg: 'bg-[#EDF3F8]',
    accentBorder: 'border-[#C1D3E3]',
    accentText: 'text-[#2E5578]',
    stampTint: '#2E5578',
  },
  {
    key: 'pumpkin-hedgehog',
    name: 'Pumpkin Hedgehog',
    tagline: 'Spooky-cute pumpkin hoodie pal with a treat bucket',
    image: '/assets/avatars/pumpkin-hedgehog.png',
    stampsRequired: 6,
    unlockLabel: '6 Passport stamps',
    accentBg: 'bg-[#FDF0E6]',
    accentBorder: 'border-[#ECC6AB]',
    accentText: 'text-[#A8501F]',
    stampTint: '#A8501F',
  },
  {
    key: 'yuzu-shiba',
    name: 'Yuzu Shiba',
    tagline: 'Sunny citrus pup sporting a green paw bandana',
    image: '/assets/avatars/yuzu-shiba.png',
    stampsRequired: 7,
    unlockLabel: '7 Passport stamps',
    accentBg: 'bg-[#FEF6E6]',
    accentBorder: 'border-[#EDD3A0]',
    accentText: 'text-[#9A6314]',
    stampTint: '#9A6314',
  },
  {
    key: 'cat',
    name: 'Starlight Cat',
    tagline: 'Midnight wizard kitty guarding a glowing golden star',
    image: '/assets/avatars/cat.png',
    stampsRequired: 8,
    unlockLabel: '8 Passport stamps',
    accentBg: 'bg-[#EEF0F8]',
    accentBorder: 'border-[#C5CBE3]',
    accentText: 'text-[#313B6B]',
    stampTint: '#313B6B',
  },
];

const CHARACTER_MAP = new Map<string, CharacterMeta>(
  KAWAII_CHARACTERS.map((char) => [char.key, char])
);

export const STICKER_POSITIONS: {
  id: StickerPosition;
  label: string;
  shortLabel: string;
  containerClass: string;
  tiltClass: string;
}[] = [
  {
    id: 'bottom-right',
    label: 'Bottom Right',
    shortLabel: 'BR',
    containerClass: 'bottom-3 right-3',
    tiltClass: 'rotate-3',
  },
  {
    id: 'bottom-left',
    label: 'Bottom Left',
    shortLabel: 'BL',
    containerClass: 'bottom-3 left-3',
    tiltClass: '-rotate-3',
  },
  {
    id: 'top-right',
    label: 'Top Right',
    shortLabel: 'TR',
    containerClass: 'top-3 right-3',
    tiltClass: '-rotate-2',
  },
  {
    id: 'top-left',
    label: 'Top Left',
    shortLabel: 'TL',
    containerClass: 'top-3 left-3',
    tiltClass: 'rotate-2',
  },
];

export function isCharacterKey(key?: string | null): key is CharacterKey {
  return typeof key === 'string' && CHARACTER_MAP.has(key);
}

export function getCharacterByKey(key?: string | null): CharacterMeta | undefined {
  if (!key) return undefined;
  return CHARACTER_MAP.get(key);
}

export function isCharacterUnlocked(
  characterOrKey: CharacterMeta | CharacterKey | string,
  stats: CharacterUnlockStats
): boolean {
  const character =
    typeof characterOrKey === 'string' ? CHARACTER_MAP.get(characterOrKey) : characterOrKey;
  if (!character) return false;
  if (character.mysteryRequired && stats.mysteryCount < character.mysteryRequired) {
    return false;
  }
  if (character.triedRequired && stats.triedCount < character.triedRequired) {
    return false;
  }
  if (character.stampsRequired > 0 && stats.stampCount < character.stampsRequired) {
    return false;
  }
  return true;
}

export function getCharacterProgressText(
  character: CharacterMeta,
  stats: CharacterUnlockStats
): string {
  if (character.mysteryRequired) {
    return `${Math.min(stats.mysteryCount, character.mysteryRequired)}/${character.mysteryRequired} Mystery Card`;
  }
  if (character.triedRequired) {
    return `${Math.min(stats.triedCount, character.triedRequired)}/${character.triedRequired} tried ${
      character.triedRequired === 1 ? 'drink' : 'drinks'
    }`;
  }
  if (character.stampsRequired > 0) {
    return `${Math.min(stats.stampCount, character.stampsRequired)}/${character.stampsRequired} ${
      character.stampsRequired === 1 ? 'stamp' : 'stamps'
    }`;
  }
  return 'Unlocked';
}

export function getStickerPositionMeta(position?: StickerPosition | null) {
  return (
    STICKER_POSITIONS.find((pos) => pos.id === position) ?? STICKER_POSITIONS[0]
  );
}
