import './ChibiCat.css';

interface ChibiCatProps {
  walking?: boolean;
  bouncing?: boolean;
  facing?: 'left' | 'right';
  scale?: number;
  staticPose?: boolean;
  className?: string;
  label?: string;
}

export function ChibiCat({
  walking = false,
  bouncing = false,
  facing = 'right',
  scale = 1,
  staticPose = false,
  className = '',
  label,
}: ChibiCatProps) {
  const flip = facing === 'left' ? -1 : 1;

  return (
    <svg
      className={`chibi-cat${walking && !staticPose ? ' chibi-cat--walk' : ''}${bouncing ? ' chibi-cat--bounce' : ''}${className ? ` ${className}` : ''}`}
      viewBox="0 0 100 100"
      width={100}
      height={100}
      aria-hidden={!staticPose && !label}
      role={staticPose || label ? 'img' : undefined}
      aria-label={label}
      style={{
        transform: `scaleX(${flip}) scale(${scale})`,
        transformOrigin: 'center bottom',
      }}
    >
      <defs>
        <linearGradient id="cc-fur" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FFF6EC" />
          <stop offset="45%" stopColor="#FFE8D4" />
          <stop offset="100%" stopColor="#F5C99A" />
        </linearGradient>
        <linearGradient id="cc-patch" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFB87A" />
          <stop offset="100%" stopColor="#F09858" />
        </linearGradient>
        <linearGradient id="cc-belly" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#FFF0E4" />
        </linearGradient>
        <radialGradient id="cc-cheek" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FFAFB8" stopOpacity="0.5" />
          <stop offset="100%" stopColor="#FFAFB8" stopOpacity="0" />
        </radialGradient>
        <filter id="cc-soft" x="-20%" y="-20%" width="140%" height="150%">
          <feDropShadow dx="0" dy="4" stdDeviation="3" floodColor="#B8845A" floodOpacity="0.18" />
        </filter>
      </defs>

      <ellipse className="chibi-cat__shadow" cx="50" cy="93" rx="27" ry="4.5" fill="#1C1917" opacity="0.12" />

      <g className="chibi-cat__rig" filter="url(#cc-soft)">
        <path
          className="chibi-cat__tail"
          d="M 16 56 C 6 46 2 34 8 24 C 12 18 20 16 24 22 C 20 28 18 38 22 48 C 24 52 22 56 16 56 Z"
          fill="url(#cc-patch)"
          stroke="#E8956A"
          strokeWidth="1"
          strokeLinejoin="round"
        />
        <path
          d="M 10 28 C 8 32 10 36 14 34"
          stroke="#FFFFFF"
          strokeWidth="2.5"
          strokeLinecap="round"
          opacity="0.55"
        />

        <ellipse cx="41" cy="65" rx="23" ry="18" fill="url(#cc-fur)" stroke="#E8C4A8" strokeWidth="1.1" />
        <path
          d="M 30 58 C 34 52 48 50 56 56 C 50 62 38 64 30 58 Z"
          fill="url(#cc-patch)"
          opacity="0.85"
        />
        <ellipse cx="39" cy="68" rx="15" ry="11" fill="url(#cc-belly)" />

        <g className="chibi-cat__legs chibi-cat__legs--back">
          <rect className="chibi-cat__leg chibi-cat__leg--bl" x="27" y="73" width="8.5" height="13" rx="4.2" fill="#F5C99A" stroke="#E8C4A8" strokeWidth="0.8" />
          <rect className="chibi-cat__leg chibi-cat__leg--br" x="38" y="73" width="8.5" height="13" rx="4.2" fill="#F5C99A" stroke="#E8C4A8" strokeWidth="0.8" />
          <ellipse className="chibi-cat__paw chibi-cat__paw--bl" cx="31.2" cy="86.5" rx="5.2" ry="3" fill="#FFFFFF" stroke="#E8C4A8" strokeWidth="0.7" />
          <ellipse className="chibi-cat__paw chibi-cat__paw--br" cx="42.2" cy="86.5" rx="5.2" ry="3" fill="#FFFFFF" stroke="#E8C4A8" strokeWidth="0.7" />
        </g>

        <g className="chibi-cat__legs chibi-cat__legs--front">
          <rect className="chibi-cat__leg chibi-cat__leg--fl" x="47" y="73" width="8.5" height="13" rx="4.2" fill="#F5C99A" stroke="#E8C4A8" strokeWidth="0.8" />
          <rect className="chibi-cat__leg chibi-cat__leg--fr" x="58" y="73" width="8.5" height="13" rx="4.2" fill="#F5C99A" stroke="#E8C4A8" strokeWidth="0.8" />
          <ellipse className="chibi-cat__paw chibi-cat__paw--fl" cx="51.2" cy="86.5" rx="5.2" ry="3" fill="#FFFFFF" stroke="#E8C4A8" strokeWidth="0.7" />
          <ellipse className="chibi-cat__paw chibi-cat__paw--fr" cx="62.2" cy="86.5" rx="5.2" ry="3" fill="#FFFFFF" stroke="#E8C4A8" strokeWidth="0.7" />
        </g>

        <circle cx="63" cy="43" r="23.5" fill="url(#cc-fur)" stroke="#E8C4A8" strokeWidth="1.1" />

        <path d="M 45 23 L 41 12 L 51 19 Z" fill="url(#cc-fur)" stroke="#E8C4A8" strokeWidth="1.1" strokeLinejoin="round" />
        <path d="M 47 22 L 44 15 L 50 19 Z" fill="#FFB4A9" />
        <path d="M 73 23 L 77 12 L 67 19 Z" fill="url(#cc-fur)" stroke="#E8C4A8" strokeWidth="1.1" strokeLinejoin="round" />
        <path d="M 71 22 L 74 15 L 68 19 Z" fill="#FFB4A9" />

        <path
          d="M 55 29 Q 63 24 71 29"
          stroke="#F09858"
          strokeWidth="2"
          fill="none"
          strokeLinecap="round"
          opacity="0.55"
        />

        <ellipse cx="53" cy="49" rx="7.5" ry="5" fill="url(#cc-cheek)" />
        <ellipse cx="73" cy="49" rx="7.5" ry="5" fill="url(#cc-cheek)" />

        <ellipse cx="53" cy="41" rx="4.8" ry="5.8" fill="#3D322E" />
        <ellipse cx="71" cy="41" rx="4.8" ry="5.8" fill="#3D322E" />
        <circle cx="54.6" cy="39.2" r="1.9" fill="#FFFFFF" />
        <circle cx="72.6" cy="39.2" r="1.9" fill="#FFFFFF" />
        <circle cx="55.4" cy="40.4" r="0.75" fill="#FFFFFF" opacity="0.65" />

        <path d="M 61 47 L 63 49 L 65 47 Z" fill="#FF8FAB" stroke="#FF8FAB" strokeWidth="0.5" />
        <path d="M 63 49.8 Q 65 51.8 67 49.8" stroke="#D4737A" strokeWidth="1.1" fill="none" strokeLinecap="round" />

        <path d="M 47 45.5 L 41 44.5" stroke="#D4C4B8" strokeWidth="0.9" strokeLinecap="round" opacity="0.5" />
        <path d="M 47 48.5 L 41 49.5" stroke="#D4C4B8" strokeWidth="0.9" strokeLinecap="round" opacity="0.5" />
        <path d="M 79 45.5 L 85 44.5" stroke="#D4C4B8" strokeWidth="0.9" strokeLinecap="round" opacity="0.5" />
        <path d="M 79 48.5 L 85 49.5" stroke="#D4C4B8" strokeWidth="0.9" strokeLinecap="round" opacity="0.5" />
      </g>
    </svg>
  );
}
