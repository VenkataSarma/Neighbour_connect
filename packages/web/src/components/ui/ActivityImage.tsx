import { useState } from 'react';
import {
  Bike,
  BookOpen,
  CalendarDays,
  Camera,
  Car,
  ChefHat,
  Clapperboard,
  Code2,
  Coffee,
  Crown,
  Dumbbell,
  Flower2,
  Footprints,
  Gamepad2,
  HeartHandshake,
  Languages,
  Map,
  Mountain,
  Music,
  Palette,
  Sunrise,
  Tent,
  Trophy,
  Users,
  Waves,
  type LucideIcon,
} from 'lucide-react';
import { resolveAssetUrl } from '../../lib/api';

interface CategoryLike {
  slug?: string;
  icon?: string;
  name?: string;
}

type Scene = 'sunrise' | 'night' | 'none';
type Figure = 'yoga' | 'chef' | null;

interface ActivityVisual {
  gradient: string;
  icon: LucideIcon;
  scene: Scene;
  figure?: Figure;
}

const normalize = (value?: string): string =>
  (value ?? '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

/** Category icons are stored as Lucide names in MongoDB (e.g. "Trophy"). */
const ICON_TO_SLUG: Record<string, string> = {
  Trophy: 'sports-fitness',
  Map: 'travel-exploration',
  BookOpen: 'learning-education',
  Gamepad2: 'gaming-entertainment',
  Users: 'social-community',
  Palette: 'hobbies-creativity',
};

const CATEGORY_VISUALS: Record<string, ActivityVisual> = {
  'sports-fitness': {
    gradient: 'linear-gradient(135deg, #059669 0%, #0f766e 100%)', icon: Trophy, scene: 'none',
  },
  'travel-exploration': {
    gradient: 'linear-gradient(135deg, #2563eb 0%, #1e40af 100%)', icon: Map, scene: 'none',
  },
  'learning-education': {
    gradient: 'linear-gradient(135deg, #9333ea 0%, #6b21a8 100%)', icon: BookOpen, scene: 'none',
  },
  'gaming-entertainment': {
    gradient: 'linear-gradient(135deg, #ea580c 0%, #9a3412 100%)', icon: Gamepad2, scene: 'none',
  },
  'social-community': {
    gradient: 'linear-gradient(135deg, #db2777 0%, #9d174d 100%)', icon: Users, scene: 'none',
  },
  'hobbies-creativity': {
    gradient: 'linear-gradient(135deg, #d97706 0%, #92400e 100%)', icon: Palette, scene: 'none',
  },
};

/** Subcategory-specific artwork, so Cycling gets a cycle instead of a generic trophy. */
const SUBCATEGORY_VISUALS: Record<string, ActivityVisual> = {
  cycling: {
    gradient: 'linear-gradient(135deg, #fbbf24 0%, #f97316 45%, #c2410c 100%)',
    icon: Bike, scene: 'sunrise',
  },
  running: {
    gradient: 'linear-gradient(135deg, #38bdf8 0%, #2563eb 100%)',
    icon: Footprints, scene: 'sunrise',
  },
  trekking: {
    gradient: 'linear-gradient(135deg, #34d399 0%, #065f46 100%)',
    icon: Mountain, scene: 'sunrise',
  },
  camping: {
    gradient: 'linear-gradient(135deg, #0f766e 0%, #0f172a 100%)',
    icon: Tent, scene: 'night',
  },
  swimming: {
    gradient: 'linear-gradient(135deg, #22d3ee 0%, #0369a1 100%)',
    icon: Waves, scene: 'none',
  },
  yoga: {
    gradient: 'linear-gradient(135deg, #fcd34d 0%, #f472b6 55%, #7e22ce 100%)',
    icon: Flower2, scene: 'sunrise', figure: 'yoga',
  },
  gym: {
    gradient: 'linear-gradient(135deg, #f87171 0%, #b91c1c 100%)',
    icon: Dumbbell, scene: 'none',
  },
  cricket: {
    gradient: 'linear-gradient(135deg, #10b981 0%, #047857 100%)',
    icon: Trophy, scene: 'none',
  },
  football: {
    gradient: 'linear-gradient(135deg, #4ade80 0%, #15803d 100%)',
    icon: Trophy, scene: 'none',
  },
  badminton: {
    gradient: 'linear-gradient(135deg, #2dd4bf 0%, #0f766e 100%)',
    icon: Trophy, scene: 'none',
  },
  basketball: {
    gradient: 'linear-gradient(135deg, #fb923c 0%, #c2410c 100%)',
    icon: Trophy, scene: 'none',
  },
  volleyball: {
    gradient: 'linear-gradient(135deg, #60a5fa 0%, #1d4ed8 100%)',
    icon: Trophy, scene: 'none',
  },
  photography: {
    gradient: 'linear-gradient(135deg, #fbbf24 0%, #92400e 100%)',
    icon: Camera, scene: 'sunrise',
  },
  painting: {
    gradient: 'linear-gradient(135deg, #fb7185 0%, #be185d 100%)',
    icon: Palette, scene: 'none',
  },
  music: {
    gradient: 'linear-gradient(135deg, #a78bfa 0%, #6d28d9 100%)',
    icon: Music, scene: 'none',
  },
  chess: {
    gradient: 'linear-gradient(135deg, #94a3b8 0%, #334155 100%)',
    icon: Crown, scene: 'none',
  },
  'board-games': {
    gradient: 'linear-gradient(135deg, #f97316 0%, #9a3412 100%)',
    icon: Gamepad2, scene: 'none',
  },
  'movie-outings': {
    gradient: 'linear-gradient(135deg, #64748b 0%, #1e293b 100%)',
    icon: Clapperboard, scene: 'none',
  },
  concerts: {
    gradient: 'linear-gradient(135deg, #c084fc 0%, #4c1d95 100%)',
    icon: Music, scene: 'night',
  },
  'coffee-meetups': {
    gradient: 'linear-gradient(135deg, #d6a77a 0%, #78350f 100%)',
    icon: Coffee, scene: 'sunrise',
  },
  cooking: {
    gradient: 'linear-gradient(135deg, #fb923c 0%, #b45309 60%, #7c2d12 100%)',
    icon: ChefHat, scene: 'none', figure: 'chef',
  },
  volunteering: {
    gradient: 'linear-gradient(135deg, #f472b6 0%, #be185d 100%)',
    icon: HeartHandshake, scene: 'none',
  },
  'book-clubs': {
    gradient: 'linear-gradient(135deg, #818cf8 0%, #3730a3 100%)',
    icon: BookOpen, scene: 'none',
  },
  'road-trips': {
    gradient: 'linear-gradient(135deg, #38bdf8 0%, #1e3a8a 100%)',
    icon: Car, scene: 'sunrise',
  },
  sightseeing: {
    gradient: 'linear-gradient(135deg, #2dd4bf 0%, #0f766e 100%)',
    icon: Camera, scene: 'none',
  },
  'weekend-trips': {
    gradient: 'linear-gradient(135deg, #fdba74 0%, #ea580c 100%)',
    icon: Map, scene: 'sunrise',
  },
  'online-gaming': {
    gradient: 'linear-gradient(135deg, #f472b6 0%, #7e22ce 100%)',
    icon: Gamepad2, scene: 'night',
  },
  programming: {
    gradient: 'linear-gradient(135deg, #22d3ee 0%, #1e293b 100%)',
    icon: Code2, scene: 'none',
  },
  languages: {
    gradient: 'linear-gradient(135deg, #c4b5fd 0%, #5b21b6 100%)',
    icon: Languages, scene: 'none',
  },
};

/** Seed-data subcategory names that map onto one of the visuals above. */
const SUBCATEGORY_ALIASES: Record<string, string> = {
  'multiplayer-gaming': 'online-gaming',
  'language-learning': 'languages',
  'exam-preparation': 'book-clubs',
  'study-groups': 'book-clubs',
  'skill-development': 'programming',
  'photography-trips': 'photography',
  'music-learning': 'music',
};

const DEFAULT_VISUAL: ActivityVisual = {
  gradient: 'linear-gradient(135deg, #64748b 0%, #334155 100%)',
  icon: CalendarDays,
  scene: 'none',
};

const isMorning = (time?: string): boolean => {
  if (!time) return false;
  const hour = parseInt(time.split(':')[0], 10);
  return !Number.isNaN(hour) && hour >= 5 && hour < 9;
};

export const getActivityVisual = (options: {
  subcategory?: string;
  category?: CategoryLike | null;
  startTime?: string;
}): ActivityVisual => {
  const normalized = normalize(options.subcategory);
  const sub = SUBCATEGORY_ALIASES[normalized] ?? normalized;
  if (sub && SUBCATEGORY_VISUALS[sub]) return SUBCATEGORY_VISUALS[sub];

  const category = options.category;
  const slug = category?.slug;
  const base = (slug && CATEGORY_VISUALS[slug])
    ? CATEGORY_VISUALS[slug]
    : CATEGORY_VISUALS[ICON_TO_SLUG[category?.icon ?? '']] ?? DEFAULT_VISUAL;

  // A generic early-morning activity still gets a sunrise scene.
  if (base.scene === 'none' && isMorning(options.startTime)) {
    return { ...base, scene: 'sunrise' };
  }
  return base;
};

/** Sun + a person in a seated yoga pose, drawn inline so it works offline. */
const YogaFigure = () => (
  <svg
    viewBox="0 0 160 130"
    className="relative h-32 w-40 text-white drop-shadow-lg"
    fill="none"
    stroke="currentColor"
    strokeWidth={3.5}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <g className="animate-pulse" style={{ animationDuration: '4s' }}>
      <circle cx="80" cy="28" r="14" fill="rgba(255,236,170,.85)" stroke="none" />
      <path d="M80 6V2 M80 54V50 M58 28H54 M106 28H102 M64 12L61 9 M96 12L99 9 M64 44L61 47 M96 44L99 47" />
    </g>
    <circle cx="80" cy="62" r="7" fill="rgba(255,255,255,.15)" />
    <path d="M80 72C64 64 56 52 54 42" />
    <path d="M80 72C96 64 104 52 106 42" />
    <path d="M80 72V94" />
    <path d="M80 94C62 94 46 102 40 114C55 120 70 116 80 106C90 116 105 120 120 114C114 102 98 94 80 94Z" />
  </svg>
);

/** Chef with a hat and pan, with animated steam rising from the food. */
const ChefFigure = () => (
  <svg
    viewBox="0 0 170 130"
    className="relative h-32 w-44 text-white drop-shadow-lg"
    fill="none"
    stroke="currentColor"
    strokeWidth={3.5}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M58 40C52 24 68 16 80 23C92 14 110 22 104 40Z" fill="rgba(255,255,255,.2)" />
    <path d="M58 40H104L102 50H60Z" fill="rgba(255,255,255,.28)" />
    <circle cx="81" cy="62" r="9" fill="rgba(255,255,255,.14)" />
    <path d="M63 100V76C70 71 92 71 99 76V100Z" fill="rgba(255,255,255,.14)" />
    <path d="M97 80L118 72" />
    <ellipse cx="132" cy="70" rx="16" ry="6" fill="rgba(255,255,255,.2)" />
    <path d="M148 70H154" />
    <path className="animate-pulse" style={{ animationDuration: '2.2s' }} d="M126 60C121 53 131 47 126 40" />
    <path className="animate-pulse" style={{ animationDuration: '2.6s', animationDelay: '.7s' }} d="M136 60C131 53 141 47 136 40" />
  </svg>
);

interface ActivityImageProps {
  image?: string;
  title: string;
  category?: CategoryLike | null;
  subcategory?: string;
  startTime?: string;
  className?: string;
}

export const ActivityImage = ({
  image,
  title,
  category,
  subcategory,
  startTime,
  className = '',
}: ActivityImageProps) => {
  const [failed, setFailed] = useState(false);
  const src = resolveAssetUrl(image);
  const visual = getActivityVisual({ subcategory, category, startTime });
  const Icon = visual.icon;

  if (src && !failed) {
    return (
      <img
        src={src}
        alt={title}
        onError={() => setFailed(true)}
        className={`aspect-video w-full object-cover ${className}`}
      />
    );
  }

  // A themed, subtly animated placeholder instead of the raw icon name ("Trophy").
  return (
    <div
      role="img"
      aria-label={`${category?.name ?? 'Activity'} image placeholder`}
      className={`relative aspect-video w-full overflow-hidden flex items-center justify-center ${className}`}
      style={{ backgroundImage: visual.gradient }}
    >
      <div
        className="absolute -right-10 -top-12 h-44 w-44 rounded-full bg-white/10 animate-pulse"
        style={{ animationDuration: '5s' }}
      />
      <div
        className="absolute -left-12 -bottom-16 h-56 w-56 rounded-full bg-black/10 animate-pulse"
        style={{ animationDuration: '7s', animationDelay: '1s' }}
      />

      {visual.scene === 'sunrise' && (
        <>
          <div
            className="absolute -bottom-20 left-1/2 h-56 w-56 -translate-x-1/2 rounded-full bg-amber-200/40 blur-2xl animate-pulse"
            style={{ animationDuration: '4s' }}
          />
          {visual.figure !== 'yoga' && (
            <Sunrise
              size={240}
              strokeWidth={1}
              className="absolute -bottom-10 left-1/2 -translate-x-1/2 text-white/10"
            />
          )}
          <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/25 to-transparent" />
        </>
      )}

      {visual.scene === 'night' && (
        <>
          <div
            className="absolute right-10 top-8 h-12 w-12 rounded-full bg-white/60 blur-sm animate-pulse"
            style={{ animationDuration: '5s' }}
          />
          <div className="absolute left-12 top-10 h-1.5 w-1.5 rounded-full bg-white/90 animate-pulse" style={{ animationDelay: '.4s' }} />
          <div className="absolute left-24 top-16 h-1 w-1 rounded-full bg-white/80 animate-pulse" style={{ animationDelay: '1.2s' }} />
          <div className="absolute right-24 top-20 h-1.5 w-1.5 rounded-full bg-white/70 animate-pulse" style={{ animationDelay: '2s' }} />
          <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/30 to-transparent" />
        </>
      )}

      {visual.figure === 'yoga' ? (
        <YogaFigure />
      ) : visual.figure === 'chef' ? (
        <ChefFigure />
      ) : (
        <Icon size={96} strokeWidth={1.2} className="relative text-white/90 drop-shadow-lg" />
      )}

      {category?.name && (
        <span className="absolute bottom-3 left-4 text-xs font-semibold uppercase tracking-widest text-white/70">
          {subcategory || category.name}
        </span>
      )}
    </div>
  );
};
