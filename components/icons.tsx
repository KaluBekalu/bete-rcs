// Single icon source: lucide-react, re-exported under app-local names so
// call sites stay stable if the icon set ever changes.
export {
  Phone as PhoneIcon,
  Send as SendIcon,
  Heart as HeartIcon,
  Check as CheckIcon,
  MapPin as MapPinIcon,
  House as HomeIcon,
  Bookmark as BookmarkIcon,
  Plus as PlusIcon,
  Minus as MinusIcon,
  LocateFixed as LocateIcon,
  BookOpen as BookIcon,
  ChevronLeft as ChevronLeftIcon,
  Eye as EyeIcon,
  User as UserIcon,
  Sun as SunIcon,
  Moon as MoonIcon,
  Bell as BellIcon,
  Banknote as BanknoteIcon,
  BedDouble as BedIcon,
  Bath as BathIcon,
  Sofa as SofaIcon,
  X as XIcon,
  Globe as GlobeIcon,
  BadgeCheck as VerifiedIcon,
  TrendingUp as TrendingUpIcon,
  TrendingDown as TrendingDownIcon,
  Clock as ClockIcon,
} from 'lucide-react';

// lucide-react removed brand icons; minimal LinkedIn mark kept locally.
export const LinkedinIcon = ({
  width = 20,
  height = 20,
  className,
}: {
  width?: number;
  height?: number;
  className?: string;
}) => (
  <svg width={width} height={height} viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden>
    <path d="M20.45 20.45h-3.55v-5.57c0-1.33-.03-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.36V9h3.41v1.56h.05c.47-.9 1.63-1.85 3.36-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28zM5.34 7.43a2.06 2.06 0 1 1 0-4.12 2.06 2.06 0 0 1 0 4.12zM7.12 20.45H3.56V9h3.56v11.45zM22.22 0H1.77C.79 0 0 .77 0 1.72v20.55C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.72C24 .77 23.2 0 22.22 0z" />
  </svg>
);
