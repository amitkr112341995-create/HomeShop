import React, { useState } from 'react';
import { Package, Sparkles } from 'lucide-react';

interface ProductIllustrationProps {
  imageUrl: string;
  title: string;
  className?: string;
}

export const SVG_PRESET_KEYS = [
  { key: 'svg:kids', label: 'Kids Set' },
  { key: 'svg:men', label: 'Men Polo/Jacket' },
  { key: 'svg:women', label: 'Women Dress' },
  { key: 'svg:jeans', label: 'Denim Jeans' },
  { key: 'svg:shirt', label: 'Casual Shirt' },
  { key: 'svg:nightwear', label: 'Night Wear Set' },
  { key: 'svg:winter', label: 'Winter Hoodie' },
  { key: 'svg:kurti', label: 'Designer Kurti' },
  { key: 'svg:artificial', label: 'Artificial Jewellery' },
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
        <svg viewBox="0 0 200 200" className="w-full h-full drop-shadow-md" aria-hidden="true">
          <defs>
            <linearGradient id="kettleBody" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#2563EB" />
              <stop offset="100%" stopColor="#0F214D" />
            </linearGradient>
            <linearGradient id="kettleAccent" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#FB923C" />
              <stop offset="100%" stopColor="#EA580C" />
            </linearGradient>
          </defs>
          <ellipse cx="100" cy="168" rx="56" ry="10" fill="#CBD5E1" opacity="0.65" />
          <rect x="58" y="152" width="84" height="14" rx="6" fill="#0F214D" />
          <path d="M134 72 C164 72, 168 128, 134 134" fill="none" stroke="#1E293B" strokeWidth="10" strokeLinecap="round" />
          <path d="M56 72 L66 152 L134 152 L140 72 Z" fill="url(#kettleBody)" />
          <path d="M56 72 L40 62 L58 92 Z" fill="#334155" />
          <rect x="54" y="60" width="88" height="14" rx="5" fill="#334155" />
          <rect x="86" y="52" width="24" height="10" rx="4" fill="url(#kettleAccent)" />
          <rect x="92" y="88" width="12" height="44" rx="6" fill="#93C5FD" opacity="0.65" />
          <path d="M68 82 L76 140" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" opacity="0.35" />
          <circle cx="98" cy="140" r="4" fill="#F97316" />
        </svg>
      );

    case 'svg:earbuds':
      return (
        <svg viewBox="0 0 200 200" className="w-full h-full drop-shadow-md" aria-hidden="true">
          <ellipse cx="100" cy="166" rx="54" ry="9" fill="#CBD5E1" opacity="0.65" />
          <rect x="54" y="82" width="92" height="78" rx="28" fill="#0F214D" />
          <path d="M54 106 H146" stroke="#3B82F6" strokeWidth="3" />
          <rect x="70" y="54" width="22" height="42" rx="11" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="2" />
          <rect x="76" y="86" width="10" height="22" rx="5" fill="#F8FAFC" />
          <circle cx="81" cy="67" r="7" fill="#F97316" />
          <rect x="108" y="54" width="22" height="42" rx="11" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="2" />
          <rect x="114" y="86" width="10" height="22" rx="5" fill="#F8FAFC" />
          <circle cx="119" cy="67" r="7" fill="#F97316" />
          <circle cx="100" cy="126" r="4.5" fill="#22C55E" />
          <rect x="84" y="138" width="32" height="6" rx="3" fill="#2563EB" />
        </svg>
      );

    case 'svg:tote':
      return (
        <svg viewBox="0 0 200 200" className="w-full h-full drop-shadow-md" aria-hidden="true">
          <ellipse cx="100" cy="168" rx="54" ry="9" fill="#CBD5E1" opacity="0.65" />
          <path d="M74 74 C74 36, 126 36, 126 74" fill="none" stroke="#0F214D" strokeWidth="8" strokeLinecap="round" />
          <path d="M48 72 L152 72 L144 158 C143 163, 139 166, 134 166 L66 166 C61 166, 57 163, 56 158 Z" fill="#EA580C" />
          <path d="M48 72 L152 72 L149 94 L51 94 Z" fill="#FB923C" />
          <rect x="78" y="102" width="44" height="32" rx="6" fill="#0F214D" opacity="0.92" />
          <circle cx="100" cy="118" r="5" fill="#FDBA74" />
          <path d="M51 94 H149" stroke="#C2410C" strokeWidth="2" />
        </svg>
      );

    case 'svg:serum':
      return (
        <svg viewBox="0 0 200 200" className="w-full h-full drop-shadow-md" aria-hidden="true">
          <ellipse cx="100" cy="168" rx="38" ry="8" fill="#CBD5E1" opacity="0.65" />
          <rect x="68" y="84" width="64" height="80" rx="14" fill="#F59E0B" />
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
        <svg viewBox="0 0 200 200" className="w-full h-full drop-shadow-md" aria-hidden="true">
          <ellipse cx="100" cy="172" rx="40" ry="8" fill="#CBD5E1" opacity="0.65" />
          <rect x="78" y="30" width="44" height="36" rx="8" fill="#2563EB" />
          <rect x="78" y="134" width="44" height="36" rx="8" fill="#2563EB" />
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
        <svg viewBox="0 0 200 200" className="w-full h-full drop-shadow-md" aria-hidden="true">
          <ellipse cx="100" cy="168" rx="42" ry="8" fill="#CBD5E1" opacity="0.65" />
          <rect x="68" y="128" width="64" height="38" rx="10" fill="#0F214D" />
          <circle cx="100" cy="147" r="7" fill="#F97316" />
          <path d="M70 52 L130 52 L124 128 L76 128 Z" fill="#E0F2FE" stroke="#0F214D" strokeWidth="3" />
          <path d="M74 84 L126 84 L123 125 L77 125 Z" fill="#FB923C" opacity="0.9" />
          <rect x="66" y="40" width="68" height="14" rx="6" fill="#F97316" />
          <path d="M88 40 C88 28, 112 28, 112 40" fill="none" stroke="#0F214D" strokeWidth="4" />
        </svg>
      );

    case 'svg:organizer':
      return (
        <svg viewBox="0 0 200 200" className="w-full h-full drop-shadow-md" aria-hidden="true">
          <ellipse cx="100" cy="168" rx="58" ry="9" fill="#CBD5E1" opacity="0.65" />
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
        <svg viewBox="0 0 200 200" className="w-full h-full drop-shadow-md" aria-hidden="true">
          <ellipse cx="100" cy="170" rx="34" ry="8" fill="#CBD5E1" opacity="0.65" />
          <rect x="76" y="64" width="48" height="102" rx="14" fill="#0F214D" />
          <rect x="76" y="102" width="48" height="28" fill="#F97316" />
          <path d="M82 64 L86 48 L114 48 L118 64 Z" fill="#94A3B8" />
          <rect x="84" y="32" width="32" height="18" rx="5" fill="#1E293B" />
          <circle cx="100" cy="116" r="6" fill="#FFFFFF" opacity="0.95" />
        </svg>
      );

    case 'svg:trimmer':
      return (
        <svg viewBox="0 0 200 200" className="w-full h-full drop-shadow-md" aria-hidden="true">
          <ellipse cx="100" cy="168" rx="34" ry="8" fill="#CBD5E1" opacity="0.65" />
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
        <svg viewBox="0 0 200 200" className="w-full h-full drop-shadow-md" aria-hidden="true">
          <ellipse cx="100" cy="168" rx="48" ry="8" fill="#CBD5E1" opacity="0.65" />
          <rect x="62" y="150" width="76" height="14" rx="7" fill="#0F214D" />
          <path d="M100 150 L82 96 L116 62" fill="none" stroke="#1E3A8A" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M106 54 L148 72 L136 86 L98 68 Z" fill="#F97316" />
          <polygon points="106,76 138,88 156,142 94,142" fill="#FEF08A" opacity="0.55" />
          <circle cx="100" cy="157" r="3.5" fill="#F97316" />
        </svg>
      );

    case 'svg:backpack':
      return (
        <svg viewBox="0 0 200 200" className="w-full h-full drop-shadow-md" aria-hidden="true">
          <ellipse cx="100" cy="168" rx="52" ry="9" fill="#CBD5E1" opacity="0.65" />
          <path d="M84 44 C84 30, 116 30, 116 44" fill="none" stroke="#0F214D" strokeWidth="7" strokeLinecap="round" />
          <rect x="56" y="44" width="88" height="118" rx="24" fill="#0F214D" />
          <rect x="64" y="96" width="72" height="52" rx="14" fill="#2563EB" />
          <path d="M68 96 H132" stroke="#F97316" strokeWidth="4" strokeLinecap="round" />
          <rect x="86" y="64" width="28" height="10" rx="5" fill="#F97316" />
        </svg>
      );

    case 'svg:shoes':
      return (
        <svg viewBox="0 0 200 200" className="w-full h-full drop-shadow-md" aria-hidden="true">
          <ellipse cx="102" cy="156" rx="64" ry="9" fill="#CBD5E1" opacity="0.65" />
          <path d="M40 124 C42 96, 66 80, 82 74 L98 96 L146 106 C160 110, 166 122, 162 134 L40 134 Z" fill="#0F214D" />
          <path d="M38 134 L164 134 C166 144, 158 148, 146 148 L48 148 C38 148, 36 142, 38 134 Z" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="2" />
          <path d="M84 102 L120 112" stroke="#F97316" strokeWidth="6" strokeLinecap="round" />
          <path d="M74 114 L106 122" stroke="#FB923C" strokeWidth="4" strokeLinecap="round" />
        </svg>
      );

    case 'svg:kids':
      return (
        <svg viewBox="0 0 200 200" className="w-full h-full drop-shadow-md" aria-hidden="true">
          <ellipse cx="100" cy="170" rx="54" ry="8" fill="#CBD5E1" opacity="0.65" />
          <path d="M62 46 L84 38 Q100 50 116 38 L138 46 L154 74 L132 86 L126 70 L126 112 L74 112 L74 70 L68 86 L46 74 Z" fill="#F97316" />
          <circle cx="100" cy="76" r="14" fill="#FDE047" />
          <circle cx="95" cy="74" r="2.2" fill="#0F214D" />
          <circle cx="105" cy="74" r="2.2" fill="#0F214D" />
          <path d="M94 80 Q100 85 106 80" stroke="#0F214D" strokeWidth="2.4" fill="none" strokeLinecap="round" />
          <path d="M74 116 L126 116 L132 160 L106 160 L100 136 L94 160 L68 160 Z" fill="#1E3A8A" />
          <rect x="74" y="114" width="52" height="7" rx="3" fill="#38BDF8" />
        </svg>
      );

    case 'svg:men':
      return (
        <svg viewBox="0 0 200 200" className="w-full h-full drop-shadow-md" aria-hidden="true">
          <ellipse cx="100" cy="170" rx="52" ry="8" fill="#CBD5E1" opacity="0.65" />
          <path d="M58 46 L84 36 L100 48 L116 36 L142 46 L160 80 L136 92 L128 74 L128 160 L72 160 L72 74 L64 92 L40 80 Z" fill="#0F214D" />
          <path d="M84 36 L100 60 L116 36" fill="none" stroke="#F97316" strokeWidth="5" strokeLinejoin="round" />
          <path d="M100 56 V88" stroke="#F97316" strokeWidth="4" strokeLinecap="round" />
          <rect x="108" y="80" width="14" height="16" rx="3" fill="#1E3A8A" stroke="#38BDF8" strokeWidth="1.5" />
        </svg>
      );

    case 'svg:women':
      return (
        <svg viewBox="0 0 200 200" className="w-full h-full drop-shadow-md" aria-hidden="true">
          <ellipse cx="100" cy="172" rx="56" ry="8" fill="#CBD5E1" opacity="0.65" />
          <path d="M76 38 L86 64 L114 64 L124 38" fill="none" stroke="#EA580C" strokeWidth="6" strokeLinecap="round" />
          <path d="M76 62 L124 62 L150 162 Q100 170 50 162 Z" fill="#E11D48" />
          <path d="M76 62 L124 62 L128 96 L72 96 Z" fill="#FB7185" />
          <rect x="70" y="94" width="60" height="8" rx="4" fill="#FBBF24" />
          <circle cx="100" cy="98" r="5" fill="#0F214D" />
        </svg>
      );

    case 'svg:jeans':
      return (
        <svg viewBox="0 0 200 200" className="w-full h-full drop-shadow-md" aria-hidden="true">
          <ellipse cx="100" cy="172" rx="46" ry="8" fill="#CBD5E1" opacity="0.65" />
          <path d="M62 34 H138 L146 164 H110 L100 94 L90 164 H54 Z" fill="#1D4ED8" stroke="#0F214D" strokeWidth="3" strokeLinejoin="round" />
          <rect x="62" y="34" width="76" height="12" rx="3" fill="#1E3A8A" />
          <circle cx="100" cy="40" r="3" fill="#FBBF24" />
          <path d="M66 52 Q76 66 64 74 M134 52 Q124 66 136 74 M100 46 V78" stroke="#93C5FD" strokeWidth="2.2" fill="none" strokeDasharray="3 2" />
        </svg>
      );

    case 'svg:shirt':
      return (
        <svg viewBox="0 0 200 200" className="w-full h-full drop-shadow-md" aria-hidden="true">
          <ellipse cx="100" cy="170" rx="52" ry="8" fill="#CBD5E1" opacity="0.65" />
          <path d="M60 44 L84 34 L116 34 L140 44 L158 104 L138 110 L128 74 L128 160 L72 160 L72 74 L62 110 L42 104 Z" fill="#0EA5E9" />
          <path d="M84 34 L100 54 L116 34" fill="#E0F2FE" stroke="#0F214D" strokeWidth="2.5" strokeLinejoin="round" />
          <line x1="100" y1="54" x2="100" y2="158" stroke="#0F214D" strokeWidth="2" />
          <circle cx="100" cy="70" r="2.5" fill="#0F214D" />
          <circle cx="100" cy="92" r="2.5" fill="#0F214D" />
          <circle cx="100" cy="114" r="2.5" fill="#0F214D" />
          <rect x="108" y="72" width="14" height="16" rx="2" fill="#BAE6FD" stroke="#0F214D" strokeWidth="1.5" />
        </svg>
      );

    case 'svg:nightwear':
      return (
        <svg viewBox="0 0 200 200" className="w-full h-full drop-shadow-md" aria-hidden="true">
          <ellipse cx="100" cy="172" rx="54" ry="8" fill="#CBD5E1" opacity="0.65" />
          <path d="M62 42 L86 34 L100 48 L114 34 L138 42 L152 84 L132 90 L126 70 L126 108 L74 108 L74 70 L68 90 L48 84 Z" fill="#7C3AED" />
          <path d="M74 112 H126 L132 162 H106 L100 134 L94 162 H68 Z" fill="#6D28D9" />
          <path d="M98 62 A8 8 0 1 0 108 72 A6 6 0 1 1 98 62 Z" fill="#FDE047" />
          <circle cx="82" cy="84" r="2.5" fill="#FDE047" />
          <circle cx="118" cy="136" r="2.5" fill="#FDE047" />
          <circle cx="84" cy="144" r="2.5" fill="#FDE047" />
        </svg>
      );

    case 'svg:winter':
      return (
        <svg viewBox="0 0 200 200" className="w-full h-full drop-shadow-md" aria-hidden="true">
          <ellipse cx="100" cy="172" rx="56" ry="8" fill="#CBD5E1" opacity="0.65" />
          <path d="M80 34 Q100 20 120 34 L126 52 H74 Z" fill="#EA580C" />
          <path d="M56 50 L144 50 L162 118 L142 124 L130 84 L130 162 L70 162 L70 84 L58 124 L38 118 Z" fill="#F97316" />
          <rect x="70" y="148" width="60" height="14" rx="4" fill="#0F214D" />
          <path d="M82 114 H118 L124 142 H76 Z" fill="#C2410C" />
          <line x1="92" y1="52" x2="92" y2="78" stroke="#FFFBEB" strokeWidth="3" strokeLinecap="round" />
          <line x1="108" y1="52" x2="108" y2="78" stroke="#FFFBEB" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );

    case 'svg:kurti':
      return (
        <svg viewBox="0 0 200 200" className="w-full h-full drop-shadow-md" aria-hidden="true">
          <ellipse cx="100" cy="172" rx="52" ry="8" fill="#CBD5E1" opacity="0.65" />
          <path d="M64 42 L86 34 Q100 50 114 34 L136 42 L152 96 L132 102 L126 76 L138 164 Q100 170 62 164 L74 76 L68 102 L48 96 Z" fill="#059669" />
          <path d="M92 44 H108 V86 H92 Z" fill="#FBBF24" />
          <path d="M64 150 H136" stroke="#FBBF24" strokeWidth="5" />
          <circle cx="100" cy="56" r="2.5" fill="#0F214D" />
          <circle cx="100" cy="68" r="2.5" fill="#0F214D" />
          <circle cx="100" cy="80" r="2.5" fill="#0F214D" />
        </svg>
      );

    case 'svg:artificial':
      return (
        <svg viewBox="0 0 200 200" className="w-full h-full drop-shadow-md" aria-hidden="true">
          <ellipse cx="100" cy="168" rx="48" ry="8" fill="#CBD5E1" opacity="0.65" />
          <path d="M56 58 C56 122, 144 122, 144 58" fill="none" stroke="#D97706" strokeWidth="7" strokeLinecap="round" />
          <circle cx="72" cy="96" r="6" fill="#FBBF24" stroke="#B45309" strokeWidth="2" />
          <circle cx="128" cy="96" r="6" fill="#FBBF24" stroke="#B45309" strokeWidth="2" />
          <circle cx="86" cy="109" r="7" fill="#EC4899" stroke="#FBBF24" strokeWidth="2.5" />
          <circle cx="114" cy="109" r="7" fill="#EC4899" stroke="#FBBF24" strokeWidth="2.5" />
          <polygon points="100,104 114,122 100,142 86,122" fill="#E11D48" stroke="#FBBF24" strokeWidth="3" />
          <circle cx="52" cy="136" r="8" fill="#FBBF24" />
          <circle cx="52" cy="150" r="6" fill="#10B981" />
          <circle cx="148" cy="136" r="8" fill="#FBBF24" />
          <circle cx="148" cy="150" r="6" fill="#10B981" />
        </svg>
      );

    default:
      return null;
  }
}

function getAngleTheme(angleParam: string | null) {
  switch (angleParam) {
    case '2':
      return {
        bg: 'from-pink-50 via-white to-orange-100/70',
        transform: 'scale-[1.06] -rotate-3',
        filter: 'saturate-[1.18] brightness-[1.04]',
        tag: 'Angle 2',
      };
    case '3':
      return {
        bg: 'from-sky-50 via-white to-indigo-100/70',
        transform: 'scale-[1.08] rotate-3',
        filter: 'hue-rotate-[14deg] saturate-[1.15] brightness-[1.05]',
        tag: 'Angle 3',
      };
    case '4':
      return {
        bg: 'from-emerald-50 via-white to-amber-100/70',
        transform: 'scale-[1.12]',
        filter: 'contrast-[1.06] saturate-[1.2] brightness-[1.06]',
        tag: 'Zoom',
      };
    default:
      return {
        bg: 'from-orange-50/70 via-white to-sky-50/80',
        transform: 'scale-100',
        filter: 'saturate-[1.1] brightness-[1.03]',
        tag: '',
      };
  }
}

export const ProductIllustration: React.FC<ProductIllustrationProps> = ({
  imageUrl,
  title,
  className = '',
}) => {
  const [imgError, setImgError] = useState(false);

  const trimmed = (imageUrl || '').trim();
  const [basePart, hashPart] = trimmed.split('#');
  const angleMatch = hashPart ? hashPart.match(/angle=(\d)/) : null;
  const angleTheme = getAngleTheme(angleMatch?.[1] || null);

  const isSvgKey = basePart.startsWith('svg:');
  const svgNode = isSvgKey ? renderBuiltInSvg(basePart) : null;

  if (svgNode) {
    return (
      <div
        className={`product-shine-stage relative w-full h-full flex items-center justify-center bg-gradient-to-br ${angleTheme.bg} p-2.5 sm:p-4 overflow-hidden ${className}`}
      >
        {/* Studio Glossy Spotlight */}
        <div
          aria-hidden="true"
          className="absolute inset-3 rounded-full bg-white/75 blur-xl pointer-events-none"
        />
        <div
          className={`relative z-10 w-full h-full flex items-center justify-center transition-transform duration-300 ${angleTheme.transform} ${angleTheme.filter}`}
        >
          {svgNode}
        </div>
        {angleTheme.tag && (
          <span className="absolute bottom-1.5 left-1.5 z-20 px-1.5 py-0.5 rounded-md bg-white/85 border border-orange-200/70 text-[9px] font-bold text-navy-900 flex items-center gap-0.5 shadow-xs">
            <Sparkles className="w-2.5 h-2.5 text-orange-500" />
            {angleTheme.tag}
          </span>
        )}
      </div>
    );
  }

  if (trimmed && !imgError) {
    return (
      <div
        className={`product-shine-stage relative w-full h-full overflow-hidden bg-gradient-to-br ${angleTheme.bg} ${className}`}
      >
        <img
          src={basePart}
          alt={title}
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className={`w-full h-full object-contain sm:object-cover transition-transform duration-300 ${angleTheme.transform} ${angleTheme.filter}`}
        />
        {angleTheme.tag && (
          <span className="absolute bottom-1.5 left-1.5 z-20 px-1.5 py-0.5 rounded-md bg-white/85 border border-orange-200/70 text-[9px] font-bold text-navy-900">
            {angleTheme.tag}
          </span>
        )}
      </div>
    );
  }

  return (
    <div
      className={`product-shine-stage relative w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-orange-50 via-white to-indigo-50 text-slate-500 p-4 text-center ${className}`}
    >
      <Package className="w-10 h-10 text-orange-500/70 mb-2" />
      <span className="text-xs font-medium text-slate-600 line-clamp-2 max-w-[140px]">
        {title}
      </span>
    </div>
  );
};
