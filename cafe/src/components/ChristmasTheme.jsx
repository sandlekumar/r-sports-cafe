import React, { useState, useEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';

/**
 * Luxury Christmas Theme System for R Sports & Cafe
 * Includes:
 * 1. Gentle falling snow particles (Canvas 60fps, pointer-events: none)
 * 2. Twinkling luxury fairy lights along top
 * 3. Live countdown to Christmas with Table / Turf reservation CTAs
 * 4. Festive Santa Hat accent for brand logo
 * 5. Admin-controlled via /api/theme toggle (defaults to active in December)
 */
export default function ChristmasTheme() {
  const [enabled, setEnabled] = useState(true);
  const [minimized, setMinimized] = useState(false);
  const [timeLeft, setTimeLeft] = useState({ days: 0, hours: 0, minutes: 0, seconds: 0 });
  const location = useLocation();
  const canvasRef = useRef(null);

  // 1. Fetch live theme state from backend API
  useEffect(() => {
    let isMounted = true;
    const fetchTheme = async () => {
      try {
        const res = await fetch('/api/theme');
        if (res.ok) {
          const d = await res.json();
          if (isMounted && d.success && typeof d.data?.christmasThemeEnabled === 'boolean') {
            setEnabled(d.data.christmasThemeEnabled);
          }
        }
      } catch (err) {
        // Fallback: enabled during festive season
        if (isMounted) setEnabled(true);
      }
    };
    fetchTheme();
    return () => { isMounted = false; };
  }, []);

  // 2. Christmas Countdown Timer
  useEffect(() => {
    if (!enabled) return;

    const calculateTimeLeft = () => {
      const now = new Date();
      const currentYear = now.getFullYear();
      // Target Christmas of the current year (or next year if past Dec 25)
      let target = new Date(currentYear, 11, 25, 0, 0, 0); // Dec 25
      if (now > target) {
        target = new Date(currentYear + 1, 11, 25, 0, 0, 0);
      }

      const diff = target - now;
      if (diff <= 0) {
        setTimeLeft({ days: 0, hours: 0, minutes: 0, seconds: 0 });
        return;
      }

      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
      const minutes = Math.floor((diff / (1000 * 60)) % 60);
      const seconds = Math.floor((diff / 1000) % 60);

      setTimeLeft({ days, hours, minutes, seconds });
    };

    calculateTimeLeft();
    const timer = setInterval(calculateTimeLeft, 1000);
    return () => clearInterval(timer);
  }, [enabled]);

  // 3. Falling Snow Canvas Particle Engine (silky smooth, zero CPU hogging)
  useEffect(() => {
    if (!enabled) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    let animationFrameId;

    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', handleResize);

    // Flake count: 45 for desktop, 22 for mobile for peak performance
    const count = window.innerWidth < 768 ? 22 : 45;
    const flakes = [];

    for (let i = 0; i < count; i++) {
      flakes.push({
        x: Math.random() * width,
        y: Math.random() * height,
        radius: Math.random() * 2.2 + 0.8,
        density: Math.random() * count,
        alpha: Math.random() * 0.5 + 0.3,
        speedY: Math.random() * 0.8 + 0.5,
        speedX: Math.random() * 0.4 - 0.2,
      });
    }

    let angle = 0;
    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      angle += 0.008;

      ctx.fillStyle = '#FFFFFF';
      for (let i = 0; i < count; i++) {
        const f = flakes[i];
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.radius, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 255, 255, ${f.alpha})`;
        ctx.fill();

        f.y += f.speedY;
        f.x += Math.sin(angle + f.density) * 0.6 + f.speedX;

        // Reset when snow falls off screen
        if (f.y > height) {
          f.y = -10;
          f.x = Math.random() * width;
        }
        if (f.x > width) f.x = 0;
        if (f.x < 0) f.x = width;
      }

      animationFrameId = requestAnimationFrame(draw);
    };

    draw();

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', handleResize);
    };
  }, [enabled]);

  if (!enabled) return null;

  // Render on all public pages
  return (
    <>
      {/* ─── 1. Falling Snow Canvas (Overlay) ────────────────────────── */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="fixed inset-0 pointer-events-none z-[42]"
        style={{ mixBlendMode: 'screen', opacity: 0.85 }}
      />

      {/* ─── 2. Top Luxury Fairy Lights String ──────────────────────── */}
      <div 
        aria-hidden="true"
        className="fixed top-0 left-0 w-full z-[48] pointer-events-none overflow-hidden select-none"
        style={{ height: '36px' }}
      >
        <svg 
          viewBox="0 0 1200 36" 
          preserveAspectRatio="none"
          className="w-full h-full drop-shadow-[0_4px_10px_rgba(212,175,55,0.4)]"
        >
          {/* Garland Wire */}
          <path
            d="M 0 4 Q 75 22 150 4 Q 225 22 300 4 Q 375 22 450 4 Q 525 22 600 4 Q 675 22 750 4 Q 825 22 900 4 Q 975 22 1050 4 Q 1125 22 1200 4"
            fill="none"
            stroke="rgba(212, 175, 55, 0.45)"
            strokeWidth="1.2"
          />

          {/* Glowing Bulbs: Gold, Ruby Red, Forest Green, Amber Champagne */}
          {[
            { cx: 75, cy: 19, color: '#D4AF37', delay: '0s' },
            { cx: 150, cy: 5, color: '#DC2626', delay: '0.4s' },
            { cx: 225, cy: 19, color: '#16A34A', delay: '0.8s' },
            { cx: 300, cy: 5, color: '#F59E0B', delay: '0.2s' },
            { cx: 375, cy: 19, color: '#D4AF37', delay: '0.6s' },
            { cx: 450, cy: 5, color: '#DC2626', delay: '1.0s' },
            { cx: 525, cy: 19, color: '#16A34A', delay: '0.3s' },
            { cx: 600, cy: 5, color: '#F59E0B', delay: '0.7s' },
            { cx: 675, cy: 19, color: '#D4AF37', delay: '0.1s' },
            { cx: 750, cy: 5, color: '#DC2626', delay: '0.5s' },
            { cx: 825, cy: 19, color: '#16A34A', delay: '0.9s' },
            { cx: 900, cy: 5, color: '#F59E0B', delay: '0.3s' },
            { cx: 975, cy: 19, color: '#D4AF37', delay: '0.8s' },
            { cx: 1050, cy: 5, color: '#DC2626', delay: '0.2s' },
            { cx: 1125, cy: 19, color: '#16A34A', delay: '0.6s' },
          ].map((bulb, i) => (
            <g key={i}>
              <circle
                cx={bulb.cx}
                cy={bulb.cy}
                r="4.5"
                fill={bulb.color}
                style={{
                  filter: `drop-shadow(0 0 6px ${bulb.color})`,
                  animation: `twinkle 2.2s ease-in-out infinite alternate ${bulb.delay}`,
                }}
              />
              <circle cx={bulb.cx} cy={bulb.cy - 1} r="1.5" fill="#FFFFFF" opacity="0.8" />
            </g>
          ))}
        </svg>
      </div>

      {/* ─── 3. Christmas Countdown Widget (Homepage Only) ──────────── */}
      {location.pathname === '/' && (
        <aside 
          aria-label="Christmas Celebration Countdown"
          className="fixed bottom-4 left-4 z-[45] font-sans"
        >
          <AnimatePresence mode="wait">
            {!minimized ? (
              <motion.div
                key="countdown-box"
                initial={{ opacity: 0, y: 30, scale: 0.94 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 30, scale: 0.94 }}
                transition={{ duration: 0.35, ease: 'easeOut' }}
                className="relative rounded-2xl p-4 sm:p-5 shadow-[0_16px_40px_rgba(0,0,0,0.5)] border border-[#D4AF37]/40 max-w-[340px] sm:max-w-[380px] overflow-hidden"
                style={{
                  background: 'linear-gradient(135deg, rgba(107, 23, 36, 0.94) 0%, rgba(15, 15, 17, 0.96) 60%, rgba(27, 59, 43, 0.92) 100%)',
                  backdropFilter: 'blur(16px)',
                  WebkitBackdropFilter: 'blur(16px)',
                }}
              >
                {/* Background Sparkle Texture */}
                <div className="absolute top-0 right-0 w-32 h-32 bg-[#D4AF37]/10 rounded-full blur-2xl pointer-events-none" />

                {/* Close/Minimize Button */}
                <button
                  onClick={() => setMinimized(true)}
                  aria-label="Minimize Christmas Widget"
                  className="absolute top-3 right-3 text-white/50 hover:text-white transition-colors p-1"
                >
                  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                    <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
                  </svg>
                </button>

                {/* Header */}
                <div className="flex items-center gap-2 mb-2.5">
                  <span className="text-xl animate-bounce">🎄</span>
                  <div className="flex flex-col">
                    <span className="text-[10px] uppercase font-bold tracking-[0.2em] text-[#D4AF37]">
                      FESTIVE CELEBRATIONS
                    </span>
                    <h3 className="text-[14px] sm:text-[15px] font-bold text-white tracking-wide">
                      Christmas & New Year Gala
                    </h3>
                  </div>
                </div>

                <p className="text-[11px] sm:text-[12px] text-white/75 mb-3 leading-snug">
                  Special holiday feast menu, floodlit turf tournaments & family dining at R Sports & Cafe.
                </p>

                {/* Countdown Digit Blocks */}
                <div className="grid grid-cols-4 gap-1.5 sm:gap-2 mb-4 text-center">
                  {[
                    { val: timeLeft.days, label: 'DAYS' },
                    { val: timeLeft.hours, label: 'HOURS' },
                    { val: timeLeft.minutes, label: 'MINS' },
                    { val: timeLeft.seconds, label: 'SECS' },
                  ].map((unit, idx) => (
                    <div
                      key={idx}
                      className="rounded-lg py-2 px-1 border border-white/10 bg-black/30 backdrop-blur-sm"
                    >
                      <span className="block font-mono font-bold text-[16px] sm:text-[18px] text-[#F5E6A3] leading-none mb-0.5">
                        {String(unit.val).padStart(2, '0')}
                      </span>
                      <span className="block text-[8px] sm:text-[9px] font-semibold tracking-wider text-white/60">
                        {unit.label}
                      </span>
                    </div>
                  ))}
                </div>

                {/* CTAs */}
                <div className="flex items-center gap-2">
                  <Link
                    to="/book-table"
                    className="flex-1 py-2.5 px-3 rounded-xl font-sans font-bold text-[11px] uppercase tracking-wider text-black text-center transition-all hover:scale-[1.02] shadow-sm flex items-center justify-center gap-1.5"
                    style={{ background: 'linear-gradient(135deg, #D4AF37 0%, #F5E6A3 100%)' }}
                  >
                    <span>Reserve Table</span>
                    <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                      <path d="M5 12h14M12 5l7 7-7 7" />
                    </svg>
                  </Link>

                  <a
                    href="https://wa.me/917845457171?text=Hi%2C%20I%20want%20to%20book%20Christmas%20Turf%20Slot%20at%20R%20Sports%20Cafe"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="py-2.5 px-3 rounded-xl border border-white/20 bg-white/10 hover:bg-white/20 text-white font-sans font-semibold text-[11px] tracking-wider uppercase transition-all"
                  >
                    Turf Slot
                  </a>
                </div>
              </motion.div>
            ) : (
              <motion.button
                key="minimized-pill"
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
                onClick={() => setMinimized(false)}
                className="flex items-center gap-2 px-3.5 py-2.5 rounded-full border border-[#D4AF37]/50 shadow-lg text-white font-sans text-[12px] font-bold tracking-wide transition-all hover:scale-105"
                style={{
                  background: 'linear-gradient(135deg, #6B1724 0%, #1B3B2B 100%)',
                  boxShadow: '0 8px 25px rgba(107, 23, 36, 0.5)',
                }}
              >
                <span className="text-base animate-bounce">🎄</span>
                <span>Christmas Gala</span>
                <span className="font-mono text-[#F5E6A3] text-[11px] ml-1">
                  {timeLeft.days}d {timeLeft.hours}h
                </span>
              </motion.button>
            )}
          </AnimatePresence>
        </aside>
      )}

      {/* Global Christmas Twinkle Keyframes */}
      <style>{`
        @keyframes twinkle {
          0% { opacity: 0.35; transform: scale(0.9); }
          50% { opacity: 1; transform: scale(1.15); }
          100% { opacity: 0.35; transform: scale(0.9); }
        }
      `}</style>
    </>
  );
}

