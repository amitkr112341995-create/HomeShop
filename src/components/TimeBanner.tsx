import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  ShoppingBasket,
  Smartphone,
  Sparkles,
} from 'lucide-react';
import { ProductCategory } from '../types';
import adBannerMegaImg from '../assets/images/ad_banner_mega_real_1796234017064.jpg';
import bannerLifestyleImg from '../assets/images/banner_lifestyle_editorial_1796230798149.jpg';
import catWomenImg from '../assets/images/cat_women_real_1796230798356.jpg';
import catMobileLaptopImg from '../assets/images/cat_mobile_laptop_real_1796230798293.jpg';
import catGroceryImg from '../assets/images/cat_grocery_real_1796232464085.jpg';

interface TimeBannerProps {
  onSelectCategory: (cat: ProductCategory) => void;
}

interface TimeSlotConfig {
  period: string;
  headline: string;
  subheadline: string;
  ctaLabel: string;
  targetCategory: ProductCategory;
  badgeText: string;
}

function getTimeSlotConfig(hour: number): TimeSlotConfig {
  if (hour >= 5 && hour < 12) {
    return {
      period: 'Morning',
      headline:
        'Good Morning Steal Deals! Fresh Fashion, Mobile & Grocery — Extra 15%–25% Savings!',
      subheadline:
        'Shop daily essentials, mobiles, kurtis & groceries at wholesale prices.',
      ctaLabel: 'Morning Deals',
      targetCategory: 'Daily Essentials',
      badgeText: '5 AM – 12 PM Active',
    };
  }
  if (hour >= 12 && hour < 17) {
    return {
      period: 'Afternoon',
      headline:
        'Afternoon Flash Sale! Fashion, Electronics & Fresh Groceries at Wholesale Rates.',
      subheadline:
        'Direct factory pricing with 15%–25% Extra Discount by This App + Thanks Cards.',
      ctaLabel: 'Home & Kitchen',
      targetCategory: 'Home & Kitchen',
      badgeText: '12 PM – 5 PM Active',
    };
  }
  if (hour >= 17 && hour < 21) {
    return {
      period: 'Evening',
      headline:
        'Evening Steal Deals! Smartphones, Laptops, Trendy Fashion & Grocery Combos.',
      subheadline:
        'Earn 10 Thanks Cards on every ₹100 + instant Cash on Delivery.',
      ctaLabel: 'Shop Electronics',
      targetCategory: 'Electronics',
      badgeText: '5 PM – 9 PM Active',
    };
  }
  return {
    period: 'Night',
    headline:
      'Late Night Steal Deals! Fashion, Mobile & Grocery Offers Active Now.',
    subheadline:
      'Priority morning dispatch + extra app discount + Thanks Card cash rewards.',
    ctaLabel: 'Night Steals',
    targetCategory: 'All',
    badgeText: '9 PM – 5 AM Late Night Deal',
  };
}

export const TimeBanner: React.FC<TimeBannerProps> = ({ onSelectCategory }) => {
  const [hour, setHour] = useState<number>(() => new Date().getHours());
  const [activeSlide, setActiveSlide] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setHour(new Date().getHours());
    }, 60000);
    return () => window.clearInterval(timer);
  }, []);

  const primarySlot = useMemo(() => getTimeSlotConfig(hour), [hour]);

  const slides = useMemo(
    () => [
      {
        id: 'time-primary',
        tag: primarySlot.badgeText,
        title: primarySlot.headline,
        subtitle: primarySlot.subheadline,
        cta: primarySlot.ctaLabel,
        category: primarySlot.targetCategory,
        icon: Clock,
        scrimClass: 'from-navy-950/90 via-navy-950/60 to-orange-950/20',
        image: adBannerMegaImg,
        imageCaption: 'Fashion · Mobile · Grocery',
      },
      {
        id: 'fashion-models',
        tag: 'Realistic Fashion Showcase · 15%–25% OFF',
        title: 'Trending Kurti, Men Overshirts, Kids Wear & Ethnic Sets!',
        subtitle:
          'Ultra-verified fashion looks with 7 Days Easy Return & COD.',
        cta: 'Shop Fashion',
        category: 'Fashion' as ProductCategory,
        icon: Sparkles,
        scrimClass: 'from-rose-950/90 via-fuchsia-950/55 to-orange-900/20',
        image: catWomenImg,
        imageCaption: 'Women & Festive Wear',
      },
      {
        id: 'mobile-laptops-ad',
        tag: 'Mobile & Laptops Mega Steal Deal',
        title:
          'Flagship Smartphones, Laptops & Smart Gadgets at Wholesale Price!',
        subtitle:
          'Earn Thanks Cards on every ₹100 spent · 10 Cards = ₹1 Cash Value.',
        cta: 'Mobiles & Laptops',
        category: 'Mobile & Laptops' as ProductCategory,
        icon: Smartphone,
        scrimClass: 'from-slate-950/90 via-navy-900/60 to-sky-900/20',
        image: catMobileLaptopImg,
        imageCaption: 'Latest Mobiles & Laptops',
      },
      {
        id: 'grocery-fresh-ad',
        tag: 'Fresh Grocery & Kitchen Baskets',
        title: 'Daily Fresh Grocery Basket + Home Essentials Delivered Fast!',
        subtitle:
          'Cash on Delivery · Superfast Refund · 24x7 Customer Support.',
        cta: 'Shop Grocery',
        category: 'Grocery' as ProductCategory,
        icon: ShoppingBasket,
        scrimClass: 'from-emerald-950/90 via-teal-950/55 to-amber-900/20',
        image: catGroceryImg,
        imageCaption: 'Fresh Grocery Mart',
      },
      {
        id: 'lifestyle-ad',
        tag: 'Complete Family Mega Offer · COD Ready',
        title:
          'Kids, Men, Women, Winter & Artificial Jewellery — Factory Rates!',
        subtitle:
          '15%–25% Extra Discount by This App + 10 Thanks Cards on every ₹100.',
        cta: 'Explore All',
        category: 'All' as ProductCategory,
        icon: Sparkles,
        scrimClass: 'from-indigo-950/90 via-navy-900/55 to-orange-800/20',
        image: bannerLifestyleImg,
        imageCaption: 'Family Mega Deals',
      },
    ],
    [primarySlot]
  );

  useEffect(() => {
    const slideTimer = window.setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % slides.length);
    }, 4200);
    return () => window.clearInterval(slideTimer);
  }, [slides.length]);

  const current = slides[activeSlide];
  const IconComp = current.icon;

  return (
    <section
      aria-label="Time-based animated advertisement banner"
      className="relative overflow-hidden rounded-2xl border border-orange-300/70 shadow-lg shadow-orange-500/15 w-full"
    >
      <div className="relative min-h-[140px] sm:min-h-[184px] text-white overflow-hidden">
        {/* Stacked eager-loaded background photography — never unmounts or goes blank */}
        {slides.map((slide, idx) => {
          const isCurrent = idx === activeSlide;
          return (
            <motion.img
              key={`bg-${slide.id}`}
              src={slide.image}
              alt={slide.imageCaption}
              loading="eager"
              decoding="async"
              referrerPolicy="no-referrer"
              initial={false}
              animate={{
                opacity: isCurrent ? 1 : 0,
                scale: isCurrent ? [1.03, 1.08, 1.03] : 1.02,
              }}
              transition={{
                opacity: { duration: 0.55, ease: 'easeInOut' },
                scale: { duration: 7, repeat: Infinity, ease: 'easeInOut' },
              }}
              className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none select-none brightness-105"
              style={{ zIndex: isCurrent ? 1 : 0 }}
            />
          );
        })}

        {/* Directional contrast scrim: dark enough on left for 4.5:1 text, transparent on right so ultra-HD photo shines */}
        <div
          className={`absolute inset-0 z-[2] bg-gradient-to-r ${current.scrimClass} transition-colors duration-500 pointer-events-none`}
        />

        <div className="relative z-10 px-3.5 py-3 sm:px-6 sm:py-5">
          <div className="flex items-center justify-between gap-3 sm:gap-5 min-w-0">
            <div className="min-w-0 flex-1 space-y-1">
              <AnimatePresence mode="wait">
                <motion.div
                  key={current.id}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.25 }}
                  className="space-y-1"
                >
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-black/35 backdrop-blur-xs border border-amber-300/40 text-[10px] sm:text-xs font-extrabold text-amber-200 max-w-full">
                    <IconComp className="w-3 h-3 shrink-0 animate-pulse" />
                    <span className="truncate">{current.tag}</span>
                  </div>

                  <h1 className="text-xs sm:text-lg lg:text-xl font-black tracking-tight leading-snug line-clamp-2 drop-shadow-sm">
                    {current.title}
                  </h1>

                  <p className="hidden sm:block text-xs text-white/95 font-medium leading-relaxed max-w-xl drop-shadow-xs">
                    {current.subtitle}
                  </p>
                </motion.div>
              </AnimatePresence>

              <div className="pt-1 flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={() => onSelectCategory(current.category)}
                  className="px-3 py-1.5 sm:px-4 sm:py-2 rounded-xl bg-gradient-to-r from-amber-300 via-orange-400 to-rose-500 hover:brightness-110 text-navy-950 font-black text-[10px] sm:text-xs shadow-md transition-transform active:scale-[0.98] whitespace-nowrap cursor-pointer"
                >
                  {current.cta} →
                </button>
                <span className="text-[9px] sm:text-[11px] font-bold text-amber-200 drop-shadow-xs">
                  {current.imageCaption}
                </span>
              </div>
            </div>

            {/* Always-Visible Animated Ultra-HD Showcase Frame (all slides pre-mounted for zero blank flicker) */}
            <motion.div
              animate={{ y: [0, -4, 0] }}
              transition={{ duration: 3.4, repeat: Infinity, ease: 'easeInOut' }}
              onClick={() => onSelectCategory(current.category)}
              className="relative w-28 h-24 sm:w-44 sm:h-32 lg:w-52 lg:h-36 rounded-2xl overflow-hidden border-2 border-amber-300 shadow-2xl shrink-0 cursor-pointer bg-white"
            >
              {slides.map((slide, idx) => {
                const isCurrent = idx === activeSlide;
                return (
                  <motion.img
                    key={`card-${slide.id}`}
                    src={slide.image}
                    alt={slide.imageCaption}
                    loading="eager"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    initial={false}
                    animate={{
                      opacity: isCurrent ? 1 : 0,
                      scale: isCurrent ? [1, 1.06, 1] : 1,
                    }}
                    transition={{
                      opacity: { duration: 0.45, ease: 'easeInOut' },
                      scale: { duration: 4.5, repeat: Infinity, ease: 'easeInOut' },
                    }}
                    className="absolute inset-0 w-full h-full object-cover object-center brightness-105 contrast-[1.03]"
                    style={{ zIndex: isCurrent ? 2 : 1 }}
                  />
                );
              })}
              <span className="absolute bottom-1 left-1 right-1 z-10 px-1.5 py-0.5 rounded-md bg-navy-950/85 text-[8px] sm:text-[10px] font-extrabold text-amber-200 text-center truncate backdrop-blur-xs">
                {current.imageCaption}
              </span>
            </motion.div>
          </div>

          {/* Slide Dots & Explicit Left/Right Arrow Controls */}
          <div className="mt-2.5 flex items-center justify-between gap-2">
            <div
              className="flex items-center gap-1.5"
              role="tablist"
              aria-label="Banner slides"
            >
              {slides.map((slide, idx) => (
                <button
                  key={slide.id}
                  type="button"
                  role="tab"
                  aria-selected={idx === activeSlide}
                  aria-label={`Slide ${idx + 1}`}
                  onClick={() => setActiveSlide(idx)}
                  className={`h-1.5 rounded-full transition-all cursor-pointer ${
                    idx === activeSlide
                      ? 'w-7 bg-amber-300'
                      : 'w-2 bg-white/45 hover:bg-white/80'
                  }`}
                />
              ))}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                aria-label="Previous promotion"
                onClick={() =>
                  setActiveSlide(
                    (prev) => (prev - 1 + slides.length) % slides.length
                  )
                }
                className="w-7 h-7 rounded-lg bg-black/30 hover:bg-black/50 border border-white/20 flex items-center justify-center transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                aria-label="Next promotion"
                onClick={() =>
                  setActiveSlide((prev) => (prev + 1) % slides.length)
                }
                className="w-7 h-7 rounded-lg bg-black/30 hover:bg-black/50 border border-white/20 flex items-center justify-center transition-colors cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
