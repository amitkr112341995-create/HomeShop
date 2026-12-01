import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronLeft, ChevronRight, Clock, Sparkles, Tag, Truck } from 'lucide-react';
import { ProductCategory } from '../types';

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
      headline: 'Good Morning! Fresh Morning Deals — Extra 5% OFF!',
      subheadline: 'Curated home, beauty & daily essentials at wholesale margins.',
      ctaLabel: 'Morning Deals',
      targetCategory: 'Daily Essentials',
      badgeText: '5 AM – 12 PM Active',
    };
  }
  if (hour >= 12 && hour < 17) {
    return {
      period: 'Afternoon',
      headline: 'Afternoon Flash Sale! Top Home & Kitchen essentials at wholesale prices.',
      subheadline: 'Direct supplier pricing with 4% to 8% app-exclusive savings.',
      ctaLabel: 'Home & Kitchen',
      targetCategory: 'Home & Kitchen',
      badgeText: '12 PM – 5 PM Active',
    };
  }
  if (hour >= 17 && hour < 21) {
    return {
      period: 'Evening',
      headline: 'Evening Special Deals! Up to 8% instant app discount on Electronics & Fashion.',
      subheadline: 'Smartwatches, ANC earbuds, and work totes ready for fast dispatch.',
      ctaLabel: 'Shop Electronics',
      targetCategory: 'Electronics',
      badgeText: '5 PM – 9 PM Active',
    };
  }
  return {
    period: 'Night',
    headline: 'Late Night Steal Deals! Order now for priority morning dispatch.',
    subheadline: 'Lock in wholesale prices plus 4%–8% automatic app discount tonight.',
    ctaLabel: 'Night Steals',
    targetCategory: 'All',
    badgeText: '9 PM – 5 AM Active',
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
        bgClass: 'from-navy-950 via-navy-900 to-navy-800',
      },
      {
        id: 'app-discount',
        tag: 'App Exclusive Offer',
        title: 'Save Extra 4% to 8% automatically at checkout on every order.',
        subtitle: 'Free Delivery across India · Easy COD or Razorpay UPI payment.',
        cta: 'Browse All',
        category: 'All' as ProductCategory,
        icon: Tag,
        bgClass: 'from-orange-600 via-orange-500 to-amber-500',
      },
      {
        id: 'fast-dispatch',
        tag: 'Verified Suppliers',
        title: 'Wholesale Dropship Rates — Home, Beauty & Fashion Essentials.',
        subtitle: 'Live 5-stage order tracking from Order Placed to Doorstep Delivery.',
        cta: 'Fashion & Beauty',
        category: 'Fashion' as ProductCategory,
        icon: Truck,
        bgClass: 'from-navy-900 via-indigo-900 to-orange-600',
      },
    ],
    [primarySlot]
  );

  useEffect(() => {
    const slideTimer = window.setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % slides.length);
    }, 3800);
    return () => window.clearInterval(slideTimer);
  }, [slides.length]);

  const current = slides[activeSlide];
  const IconComp = current.icon;

  return (
    <section
      aria-label="Time-based animated advertisement banner"
      className="relative overflow-hidden rounded-2xl border border-navy-900/10 shadow-sm"
    >
      <div
        className={`relative bg-gradient-to-r ${current.bgClass} text-white px-4 py-3.5 sm:px-7 sm:py-5 transition-colors duration-500`}
      >
        <AnimatePresence mode="wait">
          <motion.div
            key={current.id}
            initial={{ opacity: 0, x: 24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -24 }}
            transition={{ duration: 0.35, ease: 'easeOut' }}
            className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
          >
            <div className="max-w-2xl space-y-1">
              <div className="flex items-center gap-2 text-[11px] font-medium text-orange-200">
                <IconComp className="w-3.5 h-3.5 shrink-0" />
                <span>{current.tag}</span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1">
                  <Sparkles className="w-3 h-3" /> HomeShop Direct
                </span>
              </div>

              <h1 className="text-base sm:text-xl lg:text-2xl font-bold tracking-tight leading-snug text-balance">
                {current.title}
              </h1>

              <p className="hidden sm:block text-xs sm:text-sm text-white/85 leading-relaxed max-w-xl">
                {current.subtitle}
              </p>
            </div>

            <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
              <button
                type="button"
                onClick={() => onSelectCategory(current.category)}
                className="px-3.5 py-2 sm:px-4 sm:py-2.5 rounded-xl bg-white text-navy-900 hover:bg-orange-50 font-semibold text-xs sm:text-sm shadow-xs transition-transform active:scale-[0.98] whitespace-nowrap cursor-pointer"
              >
                {current.cta}
              </button>

              <div className="flex sm:hidden items-center gap-1">
                {slides.map((slide, idx) => (
                  <button
                    key={slide.id}
                    type="button"
                    aria-label={`Slide ${idx + 1}`}
                    onClick={() => setActiveSlide(idx)}
                    className={`h-1.5 rounded-full transition-all cursor-pointer ${
                      idx === activeSlide ? 'w-5 bg-white' : 'w-1.5 bg-white/40'
                    }`}
                  />
                ))}
              </div>
            </div>
          </motion.div>
        </AnimatePresence>

        {/* Desktop slide dots & arrows */}
        <div className="hidden sm:flex mt-3 items-center justify-between">
          <div className="flex items-center gap-2" role="tablist" aria-label="Banner slides">
            {slides.map((slide, idx) => (
              <button
                key={slide.id}
                type="button"
                role="tab"
                aria-selected={idx === activeSlide}
                aria-label={`Slide ${idx + 1}`}
                onClick={() => setActiveSlide(idx)}
                className={`h-1.5 rounded-full transition-all cursor-pointer ${
                  idx === activeSlide ? 'w-7 bg-white' : 'w-2 bg-white/40 hover:bg-white/70'
                }`}
              />
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              aria-label="Previous promotion"
              onClick={() =>
                setActiveSlide((prev) => (prev - 1 + slides.length) % slides.length)
              }
              className="w-7 h-7 rounded-lg bg-white/15 hover:bg-white/25 flex items-center justify-center transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              aria-label="Next promotion"
              onClick={() => setActiveSlide((prev) => (prev + 1) % slides.length)}
              className="w-7 h-7 rounded-lg bg-white/15 hover:bg-white/25 flex items-center justify-center transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
