import heroAutumnCafe from '../assets/images/hero_autumn_cafe_1795787418046.jpg';
import mascotMatchaCapy from '../assets/images/mascot_matcha_capy_1795788494629.jpg';
import drinkMatchaLatte from '../assets/images/drink_matcha_latte_1795787420300.jpg';
import drinkPumpkinColdbrew from '../assets/images/drink_pumpkin_coldbrew_1795787419884.jpg';
import drinkShakenEspresso from '../assets/images/drink_shaken_espresso_1795787420300.jpg';
import drinkSpicedChai from '../assets/images/drink_spiced_chai_1795787419706.jpg';
import spotDowntownEspresso from '../assets/images/spot_downtown_espresso_1795787420901.jpg';
import type { AvatarKey, CampusDrink, DrinkMood } from '../types';
import { KAWAII_CHARACTERS } from './characters';

export const HERO_IMAGE = heroAutumnCafe;
export const MASCOT_IMAGE = mascotMatchaCapy;

export interface AvatarOption {
  key: AvatarKey;
  label: string;
  bg: string;
  text: string;
}

const ICON_AVATARS: AvatarOption[] = [
  { key: 'matcha', label: 'Matcha', bg: 'bg-[#EEF3E8]', text: 'text-[#3F5E3A]' },
  { key: 'espresso', label: 'Espresso', bg: 'bg-[#F5EFE9]', text: 'text-[#6A4A33]' },
  { key: 'leaf', label: 'Leaf', bg: 'bg-[#ECF4EC]', text: 'text-[#2E6234]' },
  { key: 'book', label: 'Book', bg: 'bg-[#EEF2F5]', text: 'text-[#2C4B52]' },
  { key: 'croissant', label: 'Croissant', bg: 'bg-[#FDF6E7]', text: 'text-[#8C6820]' },
  { key: 'spark', label: 'Night Owl', bg: 'bg-[#EEF0F8]', text: 'text-[#313B6B]' },
];

export const AVATAR_OPTIONS: AvatarOption[] = [
  ...KAWAII_CHARACTERS.map((char) => ({
    key: char.key,
    label: char.name,
    bg: char.accentBg,
    text: char.accentText,
  })),
  ...ICON_AVATARS,
];

export const MOOD_FILTERS: { id: DrinkMood; label: string }[] = [
  { id: 'all', label: 'All Drinks' },
  { id: 'beginner', label: 'New to Coffee' },
  { id: 'iced', label: 'Iced' },
  { id: 'sweet', label: 'Sweet' },
  { id: 'strong', label: 'Bold & Strong' },
  { id: 'pumpkin', label: 'Spiced & Cozy' },
];

export const CAMPUS_DRINKS: CampusDrink[] = [
  {
    id: 'd1',
    name: 'Iced White Chocolate Mocha',
    venue: 'Union Perk (Student Union 1st Fl)',
    spotKey: 'java-hut-jpl',
    campus: 'Main Campus',
    moods: ['beginner', 'iced', 'sweet'],
    image: drinkShakenEspresso,
    ingredients: ['Espresso', 'White chocolate sauce', 'Cold milk', 'Ice'],
    orderScript: 'Iced white chocolate mocha (add whipped cream if you want it extra sweet)',
    description:
      'Great first coffee order! Smooth espresso softened with creamy white chocolate so it tastes sweet instead of bitter.',
  },
  {
    id: 'd2',
    name: 'Iced Brown Sugar Oatmilk Shaken Espresso',
    venue: 'JPL Starbucks (1st Floor)',
    spotKey: 'starbucks-su',
    campus: 'Main Campus',
    moods: ['iced', 'strong', 'sweet'],
    image: drinkShakenEspresso,
    ingredients: ['Blonde espresso', 'Brown sugar syrup', 'Cinnamon', 'Oatmilk'],
    orderScript: 'Grande iced brown sugar oatmilk shaken espresso',
    description:
      'Current Starbucks staple: bold blonde espresso shaken over ice with warm brown sugar, cinnamon, and creamy oatmilk.',
  },
  {
    id: 'd3',
    name: 'Vanilla Sweet Cream Cold Brew',
    venue: 'JPL Starbucks (1st Floor)',
    spotKey: 'starbucks-su',
    campus: 'Main Campus',
    moods: ['beginner', 'iced', 'sweet'],
    image: drinkPumpkinColdbrew,
    ingredients: ['Slow-steeped cold brew', 'Vanilla syrup', 'Vanilla sweet cream'],
    orderScript: 'Grande vanilla sweet cream cold brew (light ice optional)',
    description:
      'One of the easiest cold brews for beginners—naturally smooth, low acidity, and topped with rich vanilla sweet cream.',
  },
  {
    id: 'd4',
    name: 'Iced Chai Tea Latte',
    venue: 'JPL Starbucks (1st Floor)',
    spotKey: 'starbucks-su',
    campus: 'Main Campus',
    moods: ['beginner', 'iced', 'pumpkin', 'sweet'],
    image: drinkSpicedChai,
    ingredients: ['Spiced black tea chai', 'Cinnamon & clove', 'Milk', 'Ice'],
    orderScript: 'Grande iced chai tea latte (sub oatmilk if preferred)',
    description:
      'No coffee taste at all—just sweet cinnamon, cardamom, and chilled milk for calm afternoon study focus.',
  },
  {
    id: 'd5',
    name: 'Vanilla Cream Cold Brew',
    venue: 'Einstein Bros. Bagels (BSE)',
    spotKey: 'einstein-bse',
    campus: 'Main Campus',
    moods: ['beginner', 'iced', 'sweet'],
    image: drinkPumpkinColdbrew,
    ingredients: ['Slow-steeped cold brew', 'Vanilla syrup', 'Sweet cream'],
    orderScript: 'Medium Vanilla Cream Cold Brew from the BSE coffee bar',
    description:
      'Official Einstein Bros. menu favorite: chilled cold brew mellowed out with sweet vanilla cream—pairs great with a fresh bagel.',
  },
  {
    id: 'd6',
    name: 'Caramel Cream Cold Brew',
    venue: 'Einstein Bros. Bagels (BSE)',
    spotKey: 'einstein-bse',
    campus: 'Main Campus',
    moods: ['beginner', 'iced', 'sweet'],
    image: drinkShakenEspresso,
    ingredients: ['Cold brew coffee', 'Caramel syrup', 'Cream', 'Ice'],
    orderScript: 'Medium Caramel Cream Cold Brew',
    description:
      'Dessert-like starter coffee on the current Einstein Bros. menu—sweet caramel tones without heavy bitterness.',
  },
  {
    id: 'd7',
    name: 'Classic Cold Brew',
    venue: 'Einstein Bros. Bagels (BSE)',
    spotKey: 'einstein-bse',
    campus: 'Main Campus',
    moods: ['iced', 'strong'],
    image: drinkPumpkinColdbrew,
    ingredients: ['Slow-steeped 100% Arabica cold brew', 'Ice'],
    orderScript: 'Medium Classic Cold Brew (black, or ask for a splash of milk)',
    description:
      'Zero-sugar, crisp caffeine boost straight from Einstein Bros.’ cold brew lineup before long BSE labs.',
  },
  {
    id: 'd8',
    name: 'Iced Caramel Macchiato',
    venue: 'Union Perk (Student Union 1st Fl)',
    spotKey: 'java-hut-jpl',
    campus: 'Main Campus',
    moods: ['beginner', 'iced', 'sweet'],
    image: drinkShakenEspresso,
    ingredients: ['Vanilla syrup', 'Cold milk', 'Espresso shots', 'Caramel drizzle'],
    orderScript: 'Iced caramel macchiato, stirred if you want it evenly sweet',
    description:
      'Union Perk crowd favorite! Sweet vanilla milk and caramel drizzle soften the espresso for an easy everyday iced coffee.',
  },
  {
    id: 'd9',
    name: 'Matcha Latte',
    venue: 'Union Perk (Student Union 1st Fl)',
    spotKey: 'java-hut-jpl',
    campus: 'Main Campus',
    moods: ['beginner', 'iced', 'sweet'],
    image: drinkMatchaLatte,
    ingredients: ['Matcha green tea', 'Steamed or iced milk', 'Optional sweetener'],
    orderScript: 'Iced or hot matcha latte (ask for light vanilla syrup if new to matcha)',
    description:
      'Smooth green tea energy at the Friends-themed Student Union hangout—pair with a pan dulce from El Folklor Bakery.',
  },
  {
    id: 'd10',
    name: 'Iced Matcha Tea Latte',
    venue: 'JPL Starbucks (1st Floor)',
    spotKey: 'starbucks-su',
    campus: 'Main Campus',
    moods: ['iced', 'sweet'],
    image: drinkMatchaLatte,
    ingredients: ['Matcha tea blend', 'Milk', 'Classic syrup', 'Ice'],
    orderScript: 'Grande iced matcha tea latte with oatmilk',
    description:
      'Creamy, chilled green tea pick-me-up right inside JPL when you want steady focus without espresso jitters.',
  },
  {
    id: 'd11',
    name: 'Iced Vanilla Latte',
    venue: 'Java City (Frio St. · Downtown)',
    spotKey: 'buena-vista-cafe',
    campus: 'Downtown Campus',
    moods: ['beginner', 'iced', 'sweet'],
    image: spotDowntownEspresso,
    ingredients: ['Espresso', 'Chilled milk', 'Vanilla syrup', 'Ice'],
    orderScript: '12oz or 16oz iced vanilla latte at Java City',
    description:
      'The gold-standard beginner coffee: simple espresso, cold milk, and classic vanilla right in the Frio Street Food Court.',
  },
  {
    id: 'd12',
    name: 'Caffè Mocha (Hot or Iced)',
    venue: 'Java City (Guadalupe Hall)',
    spotKey: 'north-paseo',
    campus: 'Main Campus',
    moods: ['beginner', 'sweet', 'pumpkin'],
    image: drinkSpicedChai,
    ingredients: ['Rainforest Alliance espresso', 'Rich chocolate', 'Steamed or iced milk'],
    orderScript: '12oz mocha (hot on cool mornings, iced after class)',
    description:
      'Basically hot chocolate with an espresso kick—ideal if you’re easing into coffee between classes near Guadalupe Hall.',
  },
  {
    id: 'd13',
    name: 'Caffè Americano (Hot or Iced)',
    venue: 'Java City (Frio St. · Downtown)',
    spotKey: 'buena-vista-cafe',
    campus: 'Downtown Campus',
    moods: ['strong', 'iced'],
    image: spotDowntownEspresso,
    ingredients: ['Double espresso', 'Filtered water (hot or over ice)'],
    orderScript: '16oz iced Americano (add a splash of cream if you like)',
    description:
      'Clean, bold espresso flavor without heavy sweetness—a go-to for straight-up coffee drinkers downtown.',
  },
  {
    id: 'd14',
    name: 'Vanilla Protein Latte (Starbucks Menu)',
    venue: 'Rising Roll Gourmet Café (Student Union)',
    spotKey: 'roadrunner-cafe',
    campus: 'Main Campus',
    moods: ['beginner', 'strong', 'sweet'],
    image: drinkShakenEspresso,
    ingredients: ['Espresso', 'Milk', 'Vanilla flavor', 'Protein boost'],
    orderScript: 'Grande iced or hot Vanilla Protein Latte with your breakfast sandwich',
    description:
      'Rising Roll serves a full Starbucks coffee lineup—this creamy vanilla latte doubles as morning coffee and fuel before class.',
  },
];

export const MYSTERY_CARDS: CampusDrink[] = [
  {
    id: 'm1',
    name: 'Union Perk Frappé + Concha',
    venue: 'Union Perk (Student Union 1st Fl)',
    spotKey: 'java-hut-jpl',
    campus: 'Main Campus',
    moods: ['beginner', 'iced', 'sweet'],
    image: drinkShakenEspresso,
    ingredients: ['Blended coffee frappé', 'Whipped topping', 'El Folklor Bakery pan dulce'],
    orderScript: 'Ask for today’s blended frappé flavor and a fresh concha from the bakery case',
    description:
      'The ultimate beginner sweet-treat combo: creamy blended coffee paired with local San Antonio pan dulce.',
    isMystery: true,
    rarity: 'Hidden Gem',
  },
  {
    id: 'm2',
    name: 'Iced Hazelnut Oatmilk Shaken Espresso',
    venue: 'JPL Starbucks (1st Floor)',
    spotKey: 'starbucks-su',
    campus: 'Main Campus',
    moods: ['iced', 'strong', 'sweet'],
    image: drinkShakenEspresso,
    ingredients: ['Blonde espresso', 'Hazelnut syrup', 'Oatmilk', 'Ice'],
    orderScript: 'Grande iced hazelnut oatmilk shaken espresso',
    description:
      'Nutty, lightly toasted espresso from the real Starbucks shaken lineup—less sweet than brown sugar with a smooth finish.',
    isMystery: true,
    rarity: 'Secret Menu',
  },
  {
    id: 'm3',
    name: 'Chocolate Cream Cold Brew Shake',
    venue: 'Einstein Bros. Bagels (BSE)',
    spotKey: 'einstein-bse',
    campus: 'Main Campus',
    moods: ['beginner', 'iced', 'sweet'],
    image: drinkPumpkinColdbrew,
    ingredients: ['Blended cold brew', 'Chocolate syrup', 'Creamy shake base'],
    orderScript: 'Order a Chocolate Cold Brew Shake from Einstein Bros. menu',
    description:
      'Cold brew disguised as a chocolate milkshake—one of the easiest ways to enjoy coffee on a hot campus walk.',
    isMystery: true,
    rarity: 'Secret Menu',
  },
  {
    id: 'm4',
    name: 'Iced Hazelnut Latte',
    venue: 'Java City (Frio St. · Downtown)',
    spotKey: 'buena-vista-cafe',
    campus: 'Downtown Campus',
    moods: ['beginner', 'iced', 'sweet'],
    image: spotDowntownEspresso,
    ingredients: ['Espresso', 'Hazelnut syrup', 'Chilled milk', 'Ice'],
    orderScript: '12oz or 16oz iced latte with hazelnut syrup (regular or sugar-free)',
    description:
      'Smooth, nutty iced latte using Java City’s Rainforest Alliance espresso right in the Downtown food court.',
    isMystery: true,
    rarity: 'Hidden Gem',
  },
];

export const ALL_DRINKS: CampusDrink[] = [...CAMPUS_DRINKS, ...MYSTERY_CARDS];

export const CAMPUS_BUILDING_SUGGESTIONS: string[] = [
  'John Peace Library (JPL) 3rd Floor Quiet Zone',
  'JPL Starbucks (1st Floor)',
  'Union Perk (Student Union 1st Floor)',
  'Einstein Bros. Bagels (BSE Building)',
  'Rising Roll Gourmet Café (Student Union Food Court)',
  'Java City (Guadalupe Hall)',
  'Java City (Frio Street Building, Downtown)',
  'Local Off-Campus Roastery',
];

export function findDrinkById(id: string): CampusDrink | undefined {
  return ALL_DRINKS.find((drink) => drink.id === id);
}
