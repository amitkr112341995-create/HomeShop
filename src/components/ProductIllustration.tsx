import React, { useState } from 'react';
import { Package } from 'lucide-react';

interface ProductIllustrationProps {
  imageUrl: string;
  title: string;
  className?: string;
}

export const SVG_PRESET_KEYS = [
  { key: 'svg:kettle', label: 'Electric Kettle' },
  { key: 'svg:earbuds', label: 'Wireless Earbuds' },
  { key: 'svg:tote', label: 'Vegan Leather Tote' },
  { key: 'svg:serum', label: 'Vitamin C Serum' },
  { key: 'svg:watch', label: 'AMOLED Smartwatch' },
  { key: 'svg:blender', label: 'Portable Blender' },
  { key: 'svg:organizer', label: 'Pantry Organizer' },
  { key: 'svg:bottle', label: 'Vacuum Flask' },
  { key: 'svg:trimmer', label: 'Grooming Trimmer' },
  { key: 'svg:lamp', label: 'LED Desk Lamp' },
  { key: 'svg:backpack', label: 'Office Backpack' },
  { key: 'svg:shoes', label: 'Knit Sneakers' },
] as const;

function renderBuiltInSvg(key: string) {
  switch (key) {
    case 'svg:kettle':
      return (
        <svg viewBox="0 0 200 200" className="w-full h-full" aria-hidden="true">
          <defs>
            <linearGradient id="kettleBody" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#1E3A8A" />
              <stop offset="100%" stopColor="#0F214D" />
            </linearGradient>
            <linearGradient id="kettleAccent" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#FB923C" />
              <stop offset="100%" stopColor="#EA580C" />
            </linearGradient>
          </defs>
          <ellipse cx="100" cy="168" rx="54" ry="10" fill="#E2E8F0" />
          <rect x="58" y="152" width="84" height="14" rx="6" fill="#0F214D" />
          <path d="M134 72 C164 72, 168 128, 134 134" fill="none" stroke="#1E293B" strokeWidth="10" strokeLinecap="round" />
          <path d="M56 72 L66 152 L134 152 L140 72 Z" fill="url(#kettleBody)" />
          <path d="M56 72 L40 62 L58 92 Z" fill="#334155" />
          <rect x="54" y="60" width="88" height="14" rx="5" fill="#334155" />
          <rect x="86" y="52" width="24" height="10" rx="4" fill="url(#kettleAccent)" />
          <rect x="92" y="88" width="12" height="44" rx="6" fill="#93C5FD" opacity="0.55" />
          <circle cx="98" cy="140" r="4" fill="#F97316" />
        </svg>
      );

    case 'svg:earbuds':
      return (
        <svg viewBox="0 0 200 200" className="w-full h-full" aria-hidden="true">
          <ellipse cx="100" cy="166" rx="52" ry="9" fill="#E2E8F0" />
          <rect x="54" y="82" width="92" height="78" rx="28" fill="#0F214D" />
          <path d="M54 106 H146" stroke="#1E3A8A" strokeWidth="3" />
          <rect x="70" y="54" width="22" height="42" rx="11" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="2" />
          <rect x="76" y="86" width="10" height="22" rx="5" fill="#F8FAFC" />
          <circle cx="81" cy="67" r="7" fill="#F97316" />
          <rect x="108" y="54" width="22" height="42" rx="11" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="2" />
          <rect x="114" y="86" width="10" height="22" rx="5" fill="#F8FAFC" />
          <circle cx="119" cy="67" r="7" fill="#F97316" />
          <circle cx="100" cy="126" r="4" fill="#22C55E" />
          <rect x="84" y="138" width="32" height="6" rx="3" fill="#1E3A8A" />
        </svg>
      );

    case 'svg:tote':
      return (
        <svg viewBox="0 0 200 200" className="w-full h-full" aria-hidden="true">
          <ellipse cx="100" cy="168" rx="54" ry="9" fill="#E2E8F0" />
          <path d="M74 74 C74 36, 126 36, 126 74" fill="none" stroke="#0F214D" strokeWidth="8" strokeLinecap="round" />
          <path d="M48 72 L152 72 L144 158 C143 163, 139 166, 134 166 L66 166 C61 166, 57 163, 56 158 Z" fill="#EA580C" />
          <path d="M48 72 L152 72 L149 94 L51 94 Z" fill="#F97316" />
          <rect x="78" y="102" width="44" height="32" rx="6" fill="#0F214D" opacity="0.9" />
          <circle cx="100" cy="118" r="5" fill="#FDBA74" />
          <path d="M51 94 H149" stroke="#C2410C" strokeWidth="2" />
        </svg>
      );

    case 'svg:serum':
      return (
        <svg viewBox="0 0 200 200" className="w-full h-full" aria-hidden="true">
          <ellipse cx="100" cy="168" rx="36" ry="8" fill="#E2E8F0" />
          <rect x="68" y="84" width="64" height="80" rx="14" fill="#D97706" />
          <rect x="74" y="92" width="52" height="58" rx="8" fill="#FFFFFF" />
          <rect x="82" y="104" width="36" height="8" rx="4" fill="#0F214D" />
          <rect x="86" y="118" width="28" height="6" rx="3" fill="#F97316" />
          <rect x="82" y="130" width="36" height="5" rx="2.5" fill="#94A3B8" />
          <rect x="82" y="66" width="36" height="18" rx="4" fill="#0F214D" />
          <path d="M90 36 C90 28, 110 28, 110 36 L112 66 L88 66 Z" fill="#1E293B" />
          <circle cx="144" cy="144" r="10" fill="#FDBA74" opacity="0.7" />
          <path d="M144 128 C144 128, 152 138, 152 144 C152 149, 148 153, 144 153 C140 153, 136 149, 136 144 C136 138, 144 128, 144 128 Z" fill="#F97316" />
        </svg>
      );

    case 'svg:watch':
      return (
        <svg viewBox="0 0 200 200" className="w-full h-full" aria-hidden="true">
          <ellipse cx="100" cy="172" rx="38" ry="8" fill="#E2E8F0" />
          <rect x="78" y="30" width="44" height="36" rx="8" fill="#1E3A8A" />
          <rect x="78" y="134" width="44" height="36" rx="8" fill="#1E3A8A" />
          <rect x="60" y="56" width="80" height="88" rx="22" fill="#0F214D" />
          <rect x="140" y="84" width="7" height="22" rx="3" fill="#F97316" />
          <rect x="68" y="64" width="64" height="72" rx="16" fill="#090D16" />
          <circle cx="100" cy="100" r="22" fill="none" stroke="#F97316" strokeWidth="5" strokeDasharray="105 35" strokeLinecap="round" />
          <text x="100" y="98" textAnchor="middle" fill="#FFFFFF" fontSize="14" fontWeight="700" fontFamily="monospace">10:08</text>
          <text x="100" y="114" textAnchor="middle" fill="#38BDF8" fontSize="9" fontWeight="600">8,420</text>
        </svg>
      );

    case 'svg:blender':
      return (
        <svg viewBox="0 0 200 200" className="w-full h-full" aria-hidden="true">
          <ellipse cx="100" cy="168" rx="42" ry="8" fill="#E2E8F0" />
          <rect x="68" y="128" width="64" height="38" rx="10" fill="#0F214D" />
          <circle cx="100" cy="147" r="7" fill="#F97316" />
          <path d="M70 52 L130 52 L124 128 L76 128 Z" fill="#E0F2FE" stroke="#0F214D" strokeWidth="3" />
          <path d="M74 84 L126 84 L123 125 L77 125 Z" fill="#FB923C" opacity="0.85" />
          <rect x="66" y="40" width="68" height="14" rx="6" fill="#F97316" />
          <path d="M88 40 C88 28, 112 28, 112 40" fill="none" stroke="#0F214D" strokeWidth="4" />
        </svg>
      );

    case 'svg:organizer':
      return (
        <svg viewBox="0 0 200 200" className="w-full h-full" aria-hidden="true">
          <ellipse cx="100" cy="168" rx="58" ry="9" fill="#E2E8F0" />
          <rect x="46" y="106" width="52" height="58" rx="8" fill="#DBEAFE" stroke="#0F214D" strokeWidth="3" />
          <rect x="44" y="96" width="56" height="12" rx="4" fill="#0F214D" />
          <rect x="102" y="88" width="52" height="76" rx="8" fill="#FFEDD5" stroke="#EA580C" strokeWidth="3" />
          <rect x="100" y="78" width="56" height="12" rx="4" fill="#F97316" />
          <rect x="74" y="48" width="52" height="44" rx="8" fill="#FFFFFF" stroke="#1E3A8A" strokeWidth="3" />
          <rect x="72" y="38" width="56" height="12" rx="4" fill="#1E3A8A" />
        </svg>
      );

    case 'svg:bottle':
      return (
        <svg viewBox="0 0 200 200" className="w-full h-full" aria-hidden="true">
          <ellipse cx="100" cy="170" rx="34" ry="8" fill="#E2E8F0" />
          <rect x="76" y="64" width="48" height="102" rx="14" fill="#0F214D" />
          <rect x="76" y="102" width="48" height="28" fill="#F97316" />
          <path d="M82 64 L86 48 L114 48 L118 64 Z" fill="#94A3B8" />
          <rect x="84" y="32" width="32" height="18" rx="5" fill="#1E293B" />
          <circle cx="100" cy="116" r="6" fill="#FFFFFF" opacity="0.9" />
        </svg>
      );

    case 'svg:trimmer':
      return (
        <svg viewBox="0 0 200 200" className="w-full h-full" aria-hidden="true">
          <ellipse cx="100" cy="168" rx="34" ry="8" fill="#E2E8F0" />
          <rect x="80" y="34" width="40" height="14" rx="3" fill="#CBD5E1" />
          <path d="M84 34 V26 M92 34 V26 M100 34 V26 M108 34 V26 M116 34 V26" stroke="#475569" strokeWidth="3" strokeLinecap="round" />
          <path d="M78 48 L122 48 L116 158 C115 163, 111 166, 106 166 L94 166 C89 166, 85 163, 84 158 Z" fill="#0F214D" />
          <rect x="92" y="72" width="16" height="40" rx="8" fill="#F97316" />
          <circle cx="100" cy="84" r="5" fill="#FFFFFF" />
          <rect x="90" y="132" width="20" height="4" rx="2" fill="#38BDF8" />
        </svg>
      );

    case 'svg:lamp':
      return (
        <svg viewBox="0 0 200 200" className="w-full h-full" aria-hidden="true">
          <ellipse cx="100" cy="168" rx="48" ry="8" fill="#E2E8F0" />
          <rect x="62" y="150" width="76" height="14" rx="7" fill="#0F214D" />
          <path d="M100 150 L82 96 L116 62" fill="none" stroke="#1E3A8A" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M106 54 L148 72 L136 86 L98 68 Z" fill="#F97316" />
          <polygon points="106,76 138,88 156,142 94,142" fill="#FEF08A" opacity="0.45" />
          <circle cx="100" cy="157" r="3.5" fill="#F97316" />
        </svg>
      );

    case 'svg:backpack':
      return (
        <svg viewBox="0 0 200 200" className="w-full h-full" aria-hidden="true">
          <ellipse cx="100" cy="168" rx="52" ry="9" fill="#E2E8F0" />
          <path d="M84 44 C84 30, 116 30, 116 44" fill="none" stroke="#0F214D" strokeWidth="7" strokeLinecap="round" />
          <rect x="56" y="44" width="88" height="118" rx="24" fill="#0F214D" />
          <rect x="64" y="96" width="72" height="52" rx="14" fill="#1E3A8A" />
          <path d="M68 96 H132" stroke="#F97316" strokeWidth="4" strokeLinecap="round" />
          <rect x="86" y="64" width="28" height="10" rx="5" fill="#F97316" />
        </svg>
      );

    case 'svg:shoes':
      return (
        <svg viewBox="0 0 200 200" className="w-full h-full" aria-hidden="true">
          <ellipse cx="102" cy="156" rx="64" ry="9" fill="#E2E8F0" />
          <path d="M40 124 C42 96, 66 80, 82 74 L98 96 L146 106 C160 110, 166 122, 162 134 L40 134 Z" fill="#0F214D" />
          <path d="M38 134 L164 134 C166 144, 158 148, 146 148 L48 148 C38 148, 36 142, 38 134 Z" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="2" />
          <path d="M84 102 L120 112" stroke="#F97316" strokeWidth="6" strokeLinecap="round" />
          <path d="M74 114 L106 122" stroke="#FB923C" strokeWidth="4" strokeLinecap="round" />
        </svg>
      );

    default:
      return null;
  }
}

export const ProductIllustration: React.FC<ProductIllustrationProps> = ({
  imageUrl,
  title,
  className = '',
}) => {
  const [imgError, setImgError] = useState(false);

  const trimmed = (imageUrl || '').trim();
  const isSvgKey = trimmed.startsWith('svg:');
  const svgNode = isSvgKey ? renderBuiltInSvg(trimmed) : null;

  if (svgNode) {
    return (
      <div
        className={`w-full h-full flex items-center justify-center bg-gradient-to-br from-slate-50 via-white to-orange-50/40 p-4 ${className}`}
      >
        {svgNode}
      </div>
    );
  }

  if (trimmed && !imgError) {
    return (
      <img
        src={trimmed}
        alt={title}
        referrerPolicy="no-referrer"
        onError={() => setImgError(true)}
        className={`w-full h-full object-cover ${className}`}
      />
    );
  }

  return (
    <div
      className={`w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-slate-100 to-orange-50 text-slate-500 p-4 text-center ${className}`}
    >
      <Package className="w-10 h-10 text-navy-900/50 mb-2" />
      <span className="text-xs font-medium text-slate-600 line-clamp-2 max-w-[140px]">
        {title}
      </span>
    </div>
  );
};
