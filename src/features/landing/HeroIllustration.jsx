import { motion } from 'framer-motion';

/**
 * Animated EdTech student-learning illustration inspired by the reference artwork.
 * Uses subtle floating motion on surrounding study elements for a calm, modern feel.
 */
export default function HeroIllustration() {
  return (
    <div className="relative mx-auto w-full max-w-lg select-none">
      {/* Subtle ambient glow behind the illustration */}
      <div className="pointer-events-none absolute -inset-4 rounded-3xl bg-gradient-to-tr from-blue-100/70 via-sky-50/40 to-indigo-100/60 blur-2xl dark:from-blue-900/25 dark:via-navy-900/20 dark:to-sky-900/20" />

      <svg
        viewBox="0 0 560 420"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="relative w-full h-auto drop-shadow-sm"
        role="img"
        aria-label="Student studying on a laptop with books, graduation cap, and study tools"
      >
        <defs>
          <linearGradient id="bgBlob" x1="80" y1="40" x2="480" y2="390" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#EFF6FF" />
            <stop offset="100%" stopColor="#DBEAFE" />
          </linearGradient>
          <linearGradient id="blueSweater" x1="250" y1="210" x2="340" y2="320" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#3B82F6" />
            <stop offset="100%" stopColor="#1D4ED8" />
          </linearGradient>
          <linearGradient id="bookBlue1" x1="120" y1="250" x2="250" y2="290" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#60A5FA" />
            <stop offset="100%" stopColor="#3B82F6" />
          </linearGradient>
          <linearGradient id="bookBlue2" x1="110" y1="290" x2="260" y2="330" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#3B82F6" />
            <stop offset="100%" stopColor="#2563EB" />
          </linearGradient>
          <linearGradient id="bookNavy" x1="115" y1="330" x2="255" y2="370" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#1E3A8A" />
            <stop offset="100%" stopColor="#172554" />
          </linearGradient>
          <linearGradient id="bulbGlow" x1="375" y1="35" x2="415" y2="95" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FDE047" />
            <stop offset="100%" stopColor="#F59E0B" />
          </linearGradient>
        </defs>

        {/* Soft organic background shape */}
        <path
          d="M78 368C58 290 76 196 146 138C214 82 292 64 378 88C456 110 510 184 504 268C499 340 448 372 368 374L118 374C98 374 83 372 78 368Z"
          fill="url(#bgBlob)"
          className="dark:opacity-15"
        />

        {/* Ground line */}
        <line
          x1="44"
          y1="374"
          x2="516"
          y2="374"
          stroke="#CBD5E1"
          strokeWidth="2.5"
          strokeLinecap="round"
          className="dark:stroke-navy-700"
        />

        {/* Floating Paper Plane (left) */}
        <motion.g
          animate={{ x: [0, 6, 0], y: [0, -5, 0] }}
          transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
        >
          <path
            d="M36 254C52 248 64 242 74 234"
            stroke="#3B82F6"
            strokeWidth="2"
            strokeDasharray="4 4"
            strokeLinecap="round"
          />
          <path d="M58 218L98 206L82 238L72 226L58 218Z" fill="#3B82F6" />
          <path d="M98 206L72 226L76 238L82 238L98 206Z" fill="#1D4ED8" />
        </motion.g>

        {/* Potted Plant (bottom left) */}
        <g>
          <path d="M92 374C82 344 76 322 86 300C98 318 100 342 98 374H92Z" fill="#60A5FA" />
          <path d="M98 374C98 336 106 298 118 282C126 304 122 340 108 374H98Z" fill="#2563EB" />
          <path d="M105 374C116 346 130 322 142 314C138 334 126 358 112 374H105Z" fill="#3B82F6" />
          <path d="M84 342H122L116 374H90L84 342Z" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="2" />
          <rect x="81" y="336" width="44" height="8" rx="4" fill="#E2E8F0" />
        </g>

        {/* Stack of 3 Books */}
        <g>
          {/* Bottom book (Navy) */}
          <rect x="134" y="338" width="132" height="36" rx="8" fill="url(#bookNavy)" />
          <rect x="144" y="345" width="114" height="22" rx="4" fill="#F8FAFC" />
          <line x1="158" y1="353" x2="236" y2="353" stroke="#CBD5E1" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="158" y1="360" x2="216" y2="360" stroke="#E2E8F0" strokeWidth="2.5" strokeLinecap="round" />

          {/* Middle book (Blue) */}
          <rect x="128" y="302" width="136" height="36" rx="8" fill="url(#bookBlue2)" />
          <rect x="138" y="309" width="118" height="22" rx="4" fill="#F8FAFC" />
          <line x1="152" y1="317" x2="232" y2="317" stroke="#BFDBFE" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="152" y1="324" x2="210" y2="324" stroke="#DBEAFE" strokeWidth="2.5" strokeLinecap="round" />

          {/* Top book (Light Blue) */}
          <rect x="138" y="266" width="124" height="36" rx="8" fill="url(#bookBlue1)" />
          <rect x="148" y="273" width="106" height="22" rx="4" fill="#FFFFFF" />
          <line x1="160" y1="281" x2="232" y2="281" stroke="#93C5FD" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="160" y1="288" x2="212" y2="288" stroke="#BFDBFE" strokeWidth="2.5" strokeLinecap="round" />
        </g>

        {/* Graduation Cap on top of books */}
        <g>
          <path d="M168 242H228V262C228 266 214 270 198 270C182 270 168 266 168 262V242Z" fill="#1E293B" />
          <path d="M146 236L198 216L250 236L198 254L146 236Z" fill="#0F172A" />
          {/* Tassel */}
          <path d="M198 236L230 245V268" stroke="#F59E0B" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="230" cy="270" r="4" fill="#FBBF24" />
        </g>

        {/* Floating Open Book (top center-left) */}
        <motion.g
          animate={{ y: [0, -7, 0], rotate: [-2, 1, -2] }}
          transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
        >
          <path d="M214 96C232 90 250 94 260 104V146C248 138 232 135 214 140V96Z" fill="#FFFFFF" stroke="#60A5FA" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M306 96C288 90 270 94 260 104V146C272 138 288 135 306 140V96Z" fill="#EFF6FF" stroke="#3B82F6" strokeWidth="2.5" strokeLinejoin="round" />
          <line x1="226" y1="109" x2="250" y2="112" stroke="#93C5FD" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="226" y1="119" x2="248" y2="122" stroke="#BFDBFE" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="270" y1="112" x2="294" y2="109" stroke="#93C5FD" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="272" y1="122" x2="294" y2="119" stroke="#BFDBFE" strokeWidth="2.5" strokeLinecap="round" />
        </motion.g>

        {/* Glowing Lightbulb (top right) */}
        <motion.g
          animate={{ y: [0, -6, 0], scale: [1, 1.03, 1] }}
          transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
        >
          {/* Rays */}
          <line x1="395" y1="22" x2="395" y2="32" stroke="#FBBF24" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="362" y1="36" x2="369" y2="43" stroke="#FBBF24" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="428" y1="36" x2="421" y2="43" stroke="#FBBF24" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="350" y1="64" x2="360" y2="64" stroke="#FBBF24" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="430" y1="64" x2="440" y2="64" stroke="#FBBF24" strokeWidth="2.5" strokeLinecap="round" />
          {/* Bulb */}
          <path
            d="M395 40C380 40 369 51 369 65C369 75 375 82 381 88C383 90 384 93 384 96H406C406 93 407 90 409 88C415 82 421 75 421 65C421 51 410 40 395 40Z"
            fill="url(#bulbGlow)"
          />
          <rect x="385" y="98" width="20" height="5" rx="2.5" fill="#64748B" />
          <rect x="388" y="105" width="14" height="5" rx="2.5" fill="#475569" />
        </motion.g>

        {/* Floating Video / Lesson Card (right) */}
        <motion.g
          animate={{ y: [0, 6, 0] }}
          transition={{ duration: 4.8, repeat: Infinity, ease: 'easeInOut', delay: 0.4 }}
        >
          <rect x="444" y="132" width="66" height="48" rx="12" fill="#3B82F6" />
          <path d="M471 146L489 156L471 166V146Z" fill="#FFFFFF" />
        </motion.g>

        {/* Floating Quiz Checklist Card (middle right) */}
        <motion.g
          animate={{ y: [0, -5, 0] }}
          transition={{ duration: 5.2, repeat: Infinity, ease: 'easeInOut', delay: 0.8 }}
        >
          <rect x="412" y="206" width="110" height="66" rx="12" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="2" />
          <circle cx="432" cy="227" r="8" fill="#DBEAFE" />
          <path d="M428.5 227L431 229.5L436 224.5" stroke="#2563EB" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="447" y="223" width="56" height="6" rx="3" fill="#93C5FD" />
          <circle cx="432" cy="251" r="8" fill="#DBEAFE" />
          <path d="M428.5 251L431 253.5L436 248.5" stroke="#2563EB" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="447" y="247" width="42" height="6" rx="3" fill="#CBD5E1" />
        </motion.g>

        {/* Student Character (sitting cross-legged with laptop) */}
        <g>
          {/* Legs (Navy pants) */}
          <path
            d="M276 318C248 320 242 350 264 364C284 374 328 370 356 364C392 358 416 346 404 322C394 304 358 310 340 318H276Z"
            fill="#0F172A"
          />
          {/* Shoes */}
          <ellipse cx="288" cy="364" rx="18" ry="10" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="2" />
          <ellipse cx="384" cy="362" rx="18" ry="10" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="2" />

          {/* Torso (Blue sweater) */}
          <path
            d="M274 234C274 220 290 212 316 212C342 212 358 222 362 238L374 282L346 318H278L264 278L274 234Z"
            fill="url(#blueSweater)"
          />

          {/* Left Arm */}
          <path
            d="M276 238C258 260 258 292 278 302L304 306"
            stroke="#2563EB"
            strokeWidth="22"
            strokeLinecap="round"
          />
          {/* Hand */}
          <circle cx="308" cy="306" r="10" fill="#F5C2A3" />

          {/* Neck & Head */}
          <rect x="307" y="192" width="18" height="24" rx="8" fill="#F0B490" />
          <circle cx="316" cy="170" r="28" fill="#F5C2A3" />
          {/* Ear */}
          <circle cx="288" cy="173" r="6" fill="#F0B490" />
          {/* Hair */}
          <path
            d="M286 168C284 142 304 128 326 132C344 135 352 150 344 164C338 156 326 154 314 156C304 158 298 164 294 172L286 168Z"
            fill="#0F172A"
          />
          {/* Face details */}
          <circle cx="318" cy="170" r="2.3" fill="#0F172A" />
          <circle cx="332" cy="170" r="2.3" fill="#0F172A" />
          <path d="M321 180C324 183 328 183 331 180" stroke="#9A5B40" strokeWidth="2" strokeLinecap="round" />

          {/* Laptop */}
          <path d="M312 312H388L410 256H334L312 312Z" fill="#E2E8F0" stroke="#94A3B8" strokeWidth="2" strokeLinejoin="round" />
          <path d="M294 312H386L378 320H298L294 312Z" fill="#CBD5E1" />
          <circle cx="362" cy="284" r="5" fill="#94A3B8" />
        </g>

        {/* Subtle decorative dots */}
        <circle cx="242" cy="186" r="3.5" fill="#93C5FD" />
        <circle cx="468" cy="316" r="4" fill="#60A5FA" />
        <circle cx="486" cy="350" r="6" fill="#3B82F6" />
      </svg>
    </div>
  );
}
