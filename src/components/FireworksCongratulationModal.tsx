import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  MapPin,
  PackageCheck,
  PartyPopper,
  ShieldCheck,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { Order } from '../types';
import { calculateThanksCardsEarned, formatINR } from '../utils/pricing';
import { ThanksCardStackIcon } from './ThanksCardVisual';

interface FireworksCongratulationModalProps {
  order: Order | null;
  onClose: () => void;
  onTrackOrder: () => void;
}

/**
 * Synthesizes festive pathaka (firecracker pops + sparkle crackle) & victory chime
 * cleanly using browser Web Audio API — no external audio files needed.
 */
export function playPathakhaAndCongratulationSound(): void {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }

    const now = ctx.currentTime;

    // Helper for a firecracker boom + crackle burst
    const triggerCrackerBurst = (startOffset: number, pitchHz: number) => {
      const t = now + startOffset;

      // Deep firework thump
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(pitchHz, t);
      osc.frequency.exponentialRampToValueAtTime(34, t + 0.24);
      gain.gain.setValueAtTime(0.45, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.26);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.27);

      // High crackle noise burst
      const bufferSize = Math.floor(ctx.sampleRate * 0.22);
      const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const output = noiseBuffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        output[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.35));
      }
      const whiteNoise = ctx.createBufferSource();
      whiteNoise.buffer = noiseBuffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(2200, t);
      filter.Q.setValueAtTime(0.9, t);

      const noiseGain = ctx.createGain();
      noiseGain.gain.setValueAtTime(0.32, t);
      noiseGain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);

      whiteNoise.connect(filter);
      filter.connect(noiseGain);
      noiseGain.connect(ctx.destination);
      whiteNoise.start(t);
      whiteNoise.stop(t + 0.23);
    };

    // Multiple pathakha bursts
    triggerCrackerBurst(0.02, 220);
    triggerCrackerBurst(0.28, 260);
    triggerCrackerBurst(0.55, 195);
    triggerCrackerBurst(0.85, 290);
    triggerCrackerBurst(1.18, 240);

    // Bright celebratory fanfare notes (C5 - E5 - G5 - C6)
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      const noteStart = now + 0.16 + idx * 0.13;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, noteStart);
      gain.gain.setValueAtTime(0.001, noteStart);
      gain.gain.linearRampToValueAtTime(0.18, noteStart + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, noteStart + 0.45);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(noteStart);
      osc.stop(noteStart + 0.46);
    });
  } catch {
    // Audio playback safely ignored if browser blocks AudioContext
  }
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  alpha: number;
  radius: number;
  decay: number;
}

const FIREWORK_COLORS = [
  '#f97316',
  '#ec4899',
  '#facc15',
  '#22c55e',
  '#38bdf8',
  '#a855f7',
  '#ffffff',
];

export const FireworksCongratulationModal: React.FC<
  FireworksCongratulationModalProps
> = ({ order, onClose, onTrackOrder }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [muted, setMuted] = useState(false);

  useEffect(() => {
    if (!order) return;
    if (!muted) {
      playPathakhaAndCongratulationSound();
    }
  }, [order, muted]);

  useEffect(() => {
    if (!order) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    const particles: Particle[] = [];

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const spawnBurst = (cx: number, cy: number, count = 48) => {
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.2;
        const speed = 2.2 + Math.random() * 5.8;
        particles.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          color:
            FIREWORK_COLORS[
              Math.floor(Math.random() * FIREWORK_COLORS.length)
            ],
          alpha: 1,
          radius: 2 + Math.random() * 2.8,
          decay: 0.012 + Math.random() * 0.014,
        });
      }
    };

    // Initial grand firework bursts
    spawnBurst(canvas.width * 0.25, canvas.height * 0.3, 56);
    spawnBurst(canvas.width * 0.75, canvas.height * 0.28, 56);
    spawnBurst(canvas.width * 0.5, canvas.height * 0.22, 64);

    const burstTimer = window.setInterval(() => {
      spawnBurst(
        canvas.width * (0.15 + Math.random() * 0.7),
        canvas.height * (0.15 + Math.random() * 0.45),
        42
      );
    }, 620);

    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.065; // gravity
        p.vx *= 0.985;
        p.alpha -= p.decay;

        if (p.alpha <= 0) {
          particles.splice(i, 1);
          continue;
        }

        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        ctx.shadowBlur = 10;
        ctx.shadowColor = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      animId = window.requestAnimationFrame(render);
    };

    render();

    return () => {
      window.clearInterval(burstTimer);
      window.cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
    };
  }, [order]);

  if (!order) return null;

  const firstItem = order.items[0];
  const addr = order.delivery_address;
  const earnedCards = calculateThanksCardsEarned(order.final_paid_amount);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Congratulations Order Confirmed"
      className="fixed inset-0 z-[70] bg-navy-950/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5"
    >
      {/* Live Pathakha Fireworks Canvas */}
      <canvas
        ref={canvasRef}
        className="pointer-events-none fixed inset-0 z-[71]"
      />

      {/* Congratulation Popup Card */}
      <div className="relative z-[72] w-full max-w-md bg-white rounded-3xl shadow-2xl border-2 border-amber-300 overflow-hidden animate-[fadeIn_0.25s_ease-out]">
        {/* Vibrant Celebratory Top Banner */}
        <div className="bg-gradient-to-r from-orange-500 via-rose-500 to-indigo-700 px-5 py-6 text-white text-center relative overflow-hidden">
          <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                if (muted) {
                  setMuted(false);
                  playPathakhaAndCongratulationSound();
                } else {
                  playPathakhaAndCongratulationSound();
                }
              }}
              className="px-2.5 py-1 rounded-lg bg-white/20 hover:bg-white/30 text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer"
              title="Play Pathakha Sound"
            >
              <Volume2 className="w-3.5 h-3.5" />
              <span>Sound</span>
            </button>
            <button
              type="button"
              onClick={() => setMuted((m) => !m)}
              className="w-7 h-7 rounded-lg bg-white/15 hover:bg-white/25 flex items-center justify-center text-white cursor-pointer"
              aria-label={muted ? 'Unmute' : 'Mute'}
            >
              {muted ? (
                <VolumeX className="w-3.5 h-3.5" />
              ) : (
                <Sparkles className="w-3.5 h-3.5" />
              )}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close popup"
              className="w-7 h-7 rounded-lg bg-white/15 hover:bg-white/25 flex items-center justify-center text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="w-16 h-16 rounded-2xl bg-white/20 backdrop-blur-xs border border-white/40 flex items-center justify-center mx-auto mb-3 shadow-lg">
            <PartyPopper className="w-9 h-9 text-amber-200 animate-bounce" />
          </div>

          <p className="text-xs font-extrabold uppercase tracking-widest text-amber-200">
            Pathakha Celebration · Order Confirmed!
          </p>
          <h2 className="text-2xl sm:text-3xl font-black mt-1 tracking-tight">
            CONGRATULATIONS! 🎉
          </h2>
          <p className="text-xs text-white/90 mt-1">
            Aapka HomeShop order safaltapoorvak confirm ho gaya hai!
          </p>
        </div>

        <div className="p-5 space-y-4">
          {/* Order Summary Box */}
          <div className="rounded-2xl bg-gradient-to-br from-emerald-50 via-white to-orange-50 border border-emerald-200 p-4 space-y-2.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-bold text-emerald-800 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                Order #{order.id}
              </span>
              <span className="text-base font-black text-navy-900 tabular-nums">
                {formatINR(order.final_paid_amount)}
              </span>
            </div>

            {firstItem && (
              <div className="pt-2 border-t border-emerald-200/70 space-y-1">
                <p className="font-bold text-navy-900 line-clamp-1">
                  {firstItem.title}
                  {order.items.length > 1
                    ? ` (+${order.items.length - 1} more)`
                    : ''}
                </p>
                <p className="text-[11px] text-slate-600">
                  {firstItem.selectedColor && (
                    <span>
                      Colour: <strong>{firstItem.selectedColor}</strong>
                    </span>
                  )}
                  {firstItem.selectedSize && (
                    <span>
                      {' '}
                      · Size: <strong>{firstItem.selectedSize}</strong>
                    </span>
                  )}
                </p>
              </div>
            )}

            <div className="flex items-center justify-between text-[11px] pt-1">
              <span className="flex items-center gap-1 text-slate-600">
                <ShieldCheck className="w-3.5 h-3.5 text-indigo-600" />
                {order.return_policy === 'WRONG_DEFECTED_ONLY'
                  ? 'Only Wrong / Defected Return'
                  : 'All Issue Easy Return'}
              </span>
              {(order.extra_policy_discount_amount || 0) > 0 && (
                <span className="font-extrabold text-emerald-700">
                  Extra 3% Saved (-{formatINR(order.extra_policy_discount_amount || 0)})
                </span>
              )}
            </div>

            <div className="pt-2 border-t border-emerald-200/70 flex items-start gap-1.5 text-[11px] text-slate-600">
              <MapPin className="w-3.5 h-3.5 text-orange-500 shrink-0 mt-0.5" />
              <span className="break-words">
                {addr.fullName} ({addr.mobile}) — {addr.street}
                {addr.landmark ? `, Near ${addr.landmark}` : ''}
                {addr.block ? `, Block ${addr.block}` : ''}
                {addr.district ? `, Dist. ${addr.district}` : ''}, {addr.city},{' '}
                {addr.state} - {addr.pincode}
              </span>
            </div>

            {earnedCards > 0 && (
              <div className="pt-2 border-t border-emerald-200/70 flex items-center justify-between gap-2 bg-gradient-to-r from-emerald-100/80 to-amber-100/80 rounded-xl px-2.5 py-1.5">
                <span className="flex items-center gap-1.5 font-extrabold text-emerald-900">
                  <ThanksCardStackIcon className="w-6 h-5 shrink-0" />
                  Thanks Cards Earned
                </span>
                <span className="font-black text-emerald-700">
                  +{earnedCards} Cards (₹{(earnedCards / 10).toFixed(0)})
                </span>
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={onClose}
              className="h-11 rounded-xl border-2 border-slate-200 hover:border-orange-400 text-navy-900 text-xs font-bold transition-colors cursor-pointer"
            >
              Continue Shopping
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onTrackOrder();
              }}
              className="h-11 rounded-xl bg-gradient-to-r from-navy-900 via-indigo-800 to-orange-600 hover:brightness-110 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-md transition-all cursor-pointer"
            >
              <PackageCheck className="w-4 h-4" />
              <span>Track Order</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
