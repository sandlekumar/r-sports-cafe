import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { apiClient } from '../services/apiClient';
import { CoffeeCupSketch } from './decor/SketchMotifs';
import { useRevealOnScroll } from '../hooks/useRevealOnScroll';
// Use URL constructor to avoid Vite bundling these large video files
const video1 = new URL('../assets/hero-video-opt.mp4', import.meta.url).href;
const video2 = new URL('../assets/turf.mp4', import.meta.url).href;
const video3 = video1; // Same video reused
const video4 = video2; // Same video reused

import burgerImg from '../assets/signature_burger.webp';
import pizzaImg from '../assets/signature_pizza.webp';
import juiceImg from '../assets/signature_juice.webp';
import coffeeImg from '../assets/signature_coffee.webp';

gsap.registerPlugin(ScrollTrigger);

/* ─── Animation variants (optimized for 60fps GPU transform & opacity) ─── */
const imageVariants = {
  enter: (dir) => ({
    x: dir > 0 ? 120 : -120,
    opacity: 0,
    scale: 0.82,
    rotateY: dir > 0 ? 12 : -12,
  }),
  center: {
    x: 0,
    opacity: 1,
    scale: 1,
    rotateY: 0,
    transition: {
      duration: 0.6,
      ease: [0.16, 1, 0.3, 1],
    },
  },
  exit: (dir) => ({
    x: dir > 0 ? -120 : 120,
    opacity: 0,
    scale: 0.82,
    rotateY: dir > 0 ? -12 : 12,
    transition: {
      duration: 0.4,
      ease: [0.55, 0, 1, 0.45],
    },
  }),
};

const textVariants = {
  enter: { y: 30, opacity: 0, filter: 'blur(6px)' },
  center: (i) => ({
    y: 0,
    opacity: 1,
    filter: 'blur(0px)',
    transition: {
      duration: 0.55,
      delay: i * 0.08,
      ease: [0.16, 1, 0.3, 1],
    },
  }),
  exit: {
    y: -20,
    opacity: 0,
    filter: 'blur(6px)',
    transition: { duration: 0.3, ease: [0.55, 0, 1, 0.45] },
  },
};

// ─── Menu Card Media Sub-Component with IntersectionObserver & Guardrails ────
function MenuCardMedia({ item, direction, activeIndex, sectionVisible }) {
  const shouldReduceMotion = useReducedMotion();
  const videoRef = useRef(null);
  const containerRef = useRef(null);
  const [isSlowConnection, setIsSlowConnection] = useState(false);
  const [isMobile, setIsMobile] = useState(
    typeof window !== 'undefined' && window.innerWidth < 768
  );

  useEffect(() => {
    let lastW = typeof window !== 'undefined' ? window.innerWidth : 0;
    const handleResize = () => {
      if (window.innerWidth !== lastW) {
        lastW = window.innerWidth;
        setIsMobile(window.innerWidth < 768);
      }
    };
    window.addEventListener('resize', handleResize, { passive: true });
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Check connection speed guardrail
  useEffect(() => {
    if (typeof navigator !== 'undefined' && navigator.connection) {
      const conn = navigator.connection;
      if (conn.saveData || conn.effectiveType === '2g' || conn.effectiveType === 'slow-2g') {
        setIsSlowConnection(true);
      }
    }
  }, []);

  // IntersectionObserver lazy loading: play only when in view, pause when out
  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (videoRef.current) {
            if (entry.isIntersecting) {
              videoRef.current.play().catch(() => {});
            } else {
              videoRef.current.pause();
            }
          }
        });
      },
      { threshold: 0.2 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [item]);

  const rawVideo = item.video_loop_url || item.video;
  const SERVER_URL = import.meta.env.VITE_SERVER_URL || '';

  const videoUrl = rawVideo
    ? (rawVideo.startsWith('http') || rawVideo.startsWith('data:') || rawVideo.startsWith('blob:') || rawVideo.startsWith('/src')
        ? rawVideo
        : `${SERVER_URL}${rawVideo}`)
    : null;

  const rawPhoto = item.photo || item.image;
  const photoUrl = rawPhoto
    ? (typeof rawPhoto === 'string' && rawPhoto.startsWith('/uploads') ? `${SERVER_URL}${rawPhoto}` : rawPhoto)
    : null;

  // Gate: only play video when desktop + fast connection + section is near viewport.
  // sectionVisible is set by an IO (200px rootMargin) on the Menu section in the
  // parent — without this, canPlayVideo is true on first render for any desktop
  // visitor with a good connection, immediately pulling ~9 MB of video.
  const canPlayVideo =
    sectionVisible &&
    Boolean(videoUrl) &&
    Boolean(item.is_trending) &&
    !shouldReduceMotion &&
    !isSlowConnection &&
    !isMobile;

  useEffect(() => {
    if (!videoRef.current || !canPlayVideo) return;
    
    const playPromise = videoRef.current.play();
    if (playPromise !== undefined) {
      playPromise.catch((err) => console.log('Video auto-play suppressed:', err));
    }
  }, [activeIndex, canPlayVideo]);

  return (
    <div
      ref={containerRef}
      className="sig-float w-[70vw] h-[80vw] max-w-[280px] max-h-[320px] sm:max-w-[340px] sm:max-h-[380px] md:max-w-[400px] md:max-h-[440px] relative z-10 mx-auto"
    >
      <AnimatePresence mode="wait" custom={direction}>
        {canPlayVideo ? (
          <motion.video
            ref={videoRef}
            key={`video-${item.id || activeIndex}`}
            src={videoUrl}
            poster={photoUrl}
            loop
            muted
            playsInline
            preload="none"
            custom={direction}
            variants={imageVariants}
            initial="enter"
            animate="center"
            exit="exit"
            className="absolute inset-0 w-full h-full object-contain drop-shadow-2xl select-none will-change-transform rounded-2xl"
            draggable={false}
          />
        ) : (
          <motion.img
            key={`img-${item.id || activeIndex}`}
            src={photoUrl || burgerImg}
            alt={item.name}
            loading="lazy"
            decoding="async"
            custom={direction}
            variants={imageVariants}
            initial="enter"
            animate="center"
            exit="exit"
            className="absolute inset-0 w-full h-full object-contain drop-shadow-2xl select-none will-change-transform rounded-2xl"
            draggable={false}
          />
        )}
      </AnimatePresence>

    </div>
  );
}

const DEFAULT_MENU_ITEMS = [
  {
    id: 1,
    category: 'SIGNATURE BURGER',
    name: 'THE OVERLOAD BURGER',
    desc: 'A heavy double chicken burger, 2 layers of chicken, cheese, fried egg and fresh veggies.',
    price: '₹350',
    accent: '#D4AF37',
    photo: burgerImg,
    tags: ['Best Seller', 'Chef Special'],
  },
  {
    id: 2,
    category: 'ARTISAN PIZZA',
    name: 'CLASSIC PEPPERONI SUPREME',
    desc: 'Hand-stretched crust, premium pepperoni, mozzarella, Italian tomato sauce & fresh basil.',
    price: '₹410',
    accent: '#E07A5F',
    photo: pizzaImg,
    tags: ['Stone Baked', 'Signature'],
  },
  {
    id: 3,
    category: 'FRESH COLD PRESSED',
    name: 'TENDER COCONUT COOLER',
    desc: 'Fresh tender coconut water, coconut pulp, pomegranate, and cooling mint.',
    price: '₹190',
    accent: '#81B29A',
    photo: juiceImg,
    tags: ['Natural', 'Refreshing'],
  },
  {
    id: 4,
    category: 'SPECIALTY BREW',
    name: 'THOOTHUKUDI MACARON COFFEE',
    desc: 'Indulgent coffee inspired by local Thoothukudi macarons, topped with a velvety cloud foam.',
    price: '₹310',
    accent: '#B58A55',
    photo: coffeeImg,
    tags: ['Local Icon', 'Cold Brew'],
  },
];

export default function Menu() {
  const [[activeIndex, direction], setPage] = useState([0, 0]);
  const [menuItems, setMenuItems] = useState(DEFAULT_MENU_ITEMS);

  const sectionRef = useRef(null);
  const catRef = useRef(null);
  const titleRef = useRef(null);
  const descRef = useRef(null);
  const priceRef = useRef(null);
  const decorLineRef = useRef(null);
  const ctaRef = useRef(null);

  // Fetch backend menu items if available
  useEffect(() => {
    let cancelled = false;
    const SERVER_URL = import.meta.env.VITE_SERVER_URL || '';
    apiClient('/menu')
      .then((d) => {
        if (!cancelled && d.success && d.data.length > 0) {
          setMenuItems(
            d.data.map((m, i) => ({
              id: m._id || i,
              category: m.category,
              name: m.name,
              desc: m.desc,
              price: m.price,
              photo: m.photo,
              image: m.photo ? (m.photo.startsWith('http') ? m.photo : `${SERVER_URL}${m.photo}`) : null,
              video: m.video_loop_url || null,
              video_loop_url: m.video_loop_url,
              is_trending: Boolean(m.is_trending),
              accent: m.accent || '#C8956C',
            }))
          );
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const paginate = useCallback(
    (dir) => {
      setPage(([prev]) => {
        const next = (prev + dir + menuItems.length) % menuItems.length;
        return [next, dir];
      });
    },
    [menuItems.length]
  );

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'ArrowRight') paginate(1);
      if (e.key === 'ArrowLeft') paginate(-1);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [paginate]);

  // ── Section visibility gate — prevents video elements from mounting until
  // the user is within 200px of the section. Without this, canPlayVideo is true
  // on first render for any desktop visitor, immediately pulling ~9 MB of video.
  const [sectionVisible, setSectionVisible] = useState(false);
  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setSectionVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: '200px' }
    );
    observer.observe(section);
    return () => observer.disconnect();
  }, []);

  // ── Scroll reveal for Menu cards/columns ──
  const headerCardRef = useRevealOnScroll();
  const textColRef = useRevealOnScroll();
  const mediaColRef = useRevealOnScroll();
  const ctaColRef = useRevealOnScroll();

  if (menuItems.length === 0) {
    return (
      <section ref={sectionRef} id="menu" className="relative w-full h-[100svh] md:h-screen flex items-center justify-center bg-[#1a1a1a]">
         <h2 className="text-[28px] md:text-[54px] font-bold text-white tracking-tight">Loading Menu...</h2>
      </section>
    );
  }

  const item = menuItems[activeIndex];

  return (
    <section
      ref={sectionRef}
      id="menu"
      className="relative w-full min-h-[100svh] md:min-h-screen bg-black text-lightText overflow-hidden flex flex-col justify-center py-20 lg:py-0"
      style={{ backgroundColor: 'black' }}
    >
      <CoffeeCupSketch className="absolute top-8 right-8 w-24 h-24 text-lightText/10 pointer-events-none select-none hidden md:block z-0" />
      <style>{`
        .menu-showcase-nav {
          width: 52px;
          height: 52px;
          border-radius: 50%;
          background: rgba(245,245,240,.04);
          border: 1px solid rgba(245,245,240,.12);
          display: flex;
          align-items: center;
          justify-content: center;
          transition: all .35s cubic-bezier(0.16,1,0.3,1);
          backdrop-filter: blur(12px);
        }
        .menu-showcase-nav:hover {
          background: rgba(245,245,240,.15);
          border-color: rgba(245,245,240,.35);
          transform: scale(1.08);
        }
        .menu-showcase-nav:active { transform: scale(.95); }
        .ring-pulse {
          animation: ringPulse 4s cubic-bezier(0.16,1,0.3,1) infinite;
        }
        @keyframes ringPulse {
          0%, 100% { transform: translate(-50%,-50%) scale(1); opacity: 0.3; }
          50%      { transform: translate(-50%,-50%) scale(1.08); opacity: 0.7; }
        }
        .sig-float {
          animation: sigFloat 6s ease-in-out infinite;
        }
        @keyframes sigFloat {
          0%, 100% { transform: translateY(0); }
          50%      { transform: translateY(-10px); }
        }
      `}</style>

      <div className="relative z-10 w-full max-w-[1440px] mx-auto px-6 sm:px-10 lg:px-16 mb-12 lg:mb-16 mt-20 text-center lg:text-left flex flex-col lg:flex-row items-center lg:items-end justify-between">
        <div ref={headerCardRef} className="max-w-2xl reveal-up" style={{ '--delay': '0s' }}>
          <span className="font-sideheading font-bold text-[14px] md:text-[16px] tracking-[0.24em] text-orange-400 mb-4 uppercase block">Stay for the Food.</span>
          <h2 className="font-sans font-bold text-3xl md:text-5xl lg:text-6xl text-lightText mb-6 uppercase tracking-tight">Worth Coming Back For.</h2>
          <p className="font-inter text-lightText/60 text-base leading-relaxed">
            Fresh flavours. Good coffee. Comfortable spaces.
            <br />
            From casual meals and pizzas to refreshing drinks, coffee and desserts, R Sports & Cafe is made for slow evenings and good conversations.
          </p>
        </div>
      </div>

      <div className="relative z-10 w-full max-w-[1440px] mx-auto px-6 sm:px-10 lg:px-16 flex flex-col lg:flex-row items-center justify-between gap-12 lg:gap-8 min-h-[500px]">
        {/* ════ LEFT: text metadata ════ */}
        <div ref={textColRef} className="showcase-text-col lg:w-[38%] flex flex-col items-center lg:items-start text-center lg:text-left space-y-6 reveal-up order-3 lg:order-1" style={{ '--delay': '0.08s' }}>
          <AnimatePresence mode="wait" custom={direction}>
            <motion.div
              key={`text-${activeIndex}`}
              initial="enter"
              animate="center"
              exit="exit"
              custom={direction}
              className="space-y-4"
            >
              {/* Category pill */}
              <motion.div custom={0} variants={textVariants} ref={catRef} className="flex items-center gap-3">
                <span
                  className="inline-block px-4 py-1.5 rounded-full font-inter text-[11px] font-semibold tracking-[0.2em] uppercase border backdrop-blur-md"
                  style={{
                    backgroundColor: `${item.accent}18`,
                    color: item.accent,
                    borderColor: `${item.accent}40`,
                  }}
                >
                  {item.category}
                </span>
              </motion.div>

              {/* Title */}
              <motion.h2
                custom={1}
                variants={textVariants}
                ref={titleRef}
                className="font-sans font-bold text-[clamp(32px,5vw,64px)] leading-[0.98] tracking-tight uppercase text-lightText"
              >
                {item.name}
              </motion.h2>

              {/* Description */}
              <motion.p
                custom={2}
                variants={textVariants}
                ref={descRef}
                className="font-inter font-normal text-[15px] sm:text-[16px] text-lightText/60 leading-[1.75] max-w-md"
              >
                {item.desc}
              </motion.p>

              {item.tags?.length > 0 && (
                <div className="flex gap-2 flex-wrap justify-center lg:justify-start mt-4">
                  {item.tags.map((tag) => (
                    <span
                      key={tag}
                      className="border border-lightText/25 text-lightText/60 text-[10px] tracking-[0.1em] uppercase px-3 py-1 rounded-full"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              )}

              {/* Price */}
              <motion.div custom={3} variants={textVariants} ref={priceRef} className="pt-2 flex items-center gap-3 justify-center lg:justify-start">
                <span className="hidden sm:block w-6 h-px bg-lightText/20" />
                <span className="font-sans font-bold text-[36px] sm:text-[44px] leading-none" style={{ color: item.accent }}>
                  {item.price}
                </span>
                <span className="hidden sm:block w-6 h-px bg-lightText/20" />
              </motion.div>
            </motion.div>
          </AnimatePresence>

          {/* decorative line */}
          <div
            ref={decorLineRef}
            className="hidden lg:block w-full h-[1px] bg-lightText/10 origin-left mt-2"
          />

          {/* CTA */}
          <div ref={ctaRef} className="mt-4 lg:mt-0 pointer-events-auto z-20">
            <Link
              to="/menu"
              className="group relative inline-flex items-center gap-3 bg-lightText text-darkBg px-10 py-4 rounded-full font-sans text-[13px] font-medium tracking-[0.12em] uppercase overflow-hidden transition-all duration-300 hover:bg-lightText/90 active:scale-95 shadow-[0_0_20px_rgba(255,255,255,0.1)] hover:shadow-[0_0_30px_rgba(255,255,255,0.2)] cursor-pointer"
            >
              <span className="relative z-10 font-bold">Explore Menu</span>
              <svg className="relative z-10 w-4 h-4 transform group-hover:translate-x-1 transition-transform duration-300" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </Link>
          </div>
        </div>

        {/* ════ CENTER: Media Carousel (Video Loop / Photo) ════ */}
        <div
          ref={mediaColRef}
          className="showcase-image-col lg:w-[38%] flex justify-center items-center relative reveal-up order-1 lg:order-2"
          style={{ perspective: '1200px', '--delay': '0.16s' }}
        >
          <div className="absolute -inset-3 pointer-events-none hidden lg:block">
            <div className="absolute top-0 left-0 w-6 h-6 border-t border-l" style={{ borderColor: 'rgba(255,255,255,0.35)' }} />
            <div className="absolute top-0 right-0 w-6 h-6 border-t border-r" style={{ borderColor: 'rgba(255,255,255,0.35)' }} />
            <div className="absolute bottom-0 left-0 w-6 h-6 border-b border-l" style={{ borderColor: 'rgba(255,255,255,0.35)' }} />
            <div className="absolute bottom-0 right-0 w-6 h-6 border-b border-r" style={{ borderColor: 'rgba(255,255,255,0.35)' }} />
          </div>

          {/* decorative ring behind image */}
          <div
            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border pointer-events-none"
            style={{
              width: 'min(90vw, 380px)',
              height: 'min(90vw, 380px)',
              borderColor: `${item.accent}18`,
              transition: 'border-color 0.8s',
            }}
          />
          <div
            className="ring-pulse absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border pointer-events-none"
            style={{
              width: 'min(90vw, 380px)',
              height: 'min(90vw, 380px)',
              borderColor: `${item.accent}10`,
            }}
          />

          {/* navigation arrows */}
          <button
            onClick={() => paginate(-1)}
            aria-label="Previous menu item"
            className="menu-showcase-nav absolute left-2 md:-left-7 top-1/2 -translate-y-1/2 z-30 text-lightText bg-black/70 md:bg-transparent p-3 md:p-0 rounded-full backdrop-blur-none md:backdrop-blur-none cursor-pointer"
          >
            <svg className="w-5 h-5 -translate-x-0.5" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24">
              <polyline points="15 18 9 12 15 6" />
            </svg>
          </button>

          <button
            onClick={() => paginate(1)}
            aria-label="Next menu item"
            className="menu-showcase-nav absolute right-2 md:-right-7 top-1/2 -translate-y-1/2 z-30 text-lightText bg-black/70 md:bg-transparent p-3 md:p-0 rounded-full backdrop-blur-none md:backdrop-blur-none cursor-pointer"
          >
            <svg className="w-5 h-5 translate-x-0.5" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24">
              <polyline points="9 18 15 12 9 6" />
            </svg>
          </button>

          {/* Card Media Container */}
          <MenuCardMedia item={item} direction={direction} activeIndex={activeIndex} sectionVisible={sectionVisible} />
        </div>

        {/* ════ RIGHT: meta + pagination ════ */}
        <div ref={ctaColRef} className="showcase-cta-col lg:w-[24%] flex flex-col items-center lg:items-end justify-center gap-6 lg:gap-10 reveal-up order-2 lg:order-3 -mt-6 lg:mt-0" style={{ '--delay': '0.24s' }}>
          
          {/* pagination dots */}
          <div className="flex lg:flex-col gap-3">
            {menuItems.map((mi, i) => (
              <button
                key={mi.id}
                onClick={() => setPage(([prev]) => [i, i > prev ? 1 : -1])}
                aria-label={`Go to ${mi.name}`}
                className="no-premium group relative flex items-center justify-center"
              >
                <span
                  className="block rounded-full transition-all duration-500"
                  style={{
                    width: i === activeIndex ? '32px' : '8px',
                    height: '8px',
                    backgroundColor: i === activeIndex ? item.accent : 'rgba(245,245,240,.15)',
                  }}
                />
                {/* tooltip */}
                <span className="absolute right-full mr-3 whitespace-nowrap font-inter text-[11px] tracking-[0.1em] text-lightText/40 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none hidden lg:block uppercase">
                  {mi.category}
                </span>
              </button>
            ))}
          </div>

          {/* item counter */}
          <AnimatePresence mode="wait">
            <motion.div
              key={`counter-${activeIndex}`}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.35 }}
              className="hidden lg:block font-sans font-bold text-[48px] lg:text-[64px] leading-none text-lightText/[0.06] lg:text-right w-full select-none"
            >
              {String(activeIndex + 1).padStart(2, '0')}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
