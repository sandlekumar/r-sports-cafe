import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

// Asset URL strings Ã¢â‚¬â€ Vite hashes at build time. The IntersectionObserver
// below withholds src assignment until the section nears the viewport.
const img1 = new URL('../assets/tasteandplay/gallery-1.webp', import.meta.url).href;
const img2 = new URL('../assets/tasteandplay/gallery-2.webp', import.meta.url).href;
const img3 = new URL('../assets/tasteandplay/gallery-3.webp', import.meta.url).href;
const img4 = new URL('../assets/tasteandplay/gallery-4.webp', import.meta.url).href;
const img5 = new URL('../assets/tasteandplay/interior.webp', import.meta.url).href;

const galleryItems = [
  {
    id: '01',
    title: 'Sensory Elevation',
    subtitle: 'GASTRONOMY',
    technical: 'ISO 400 • F/2.8 • 1/250s',
    src: img1,
  },
  {
    id: '02',
    title: 'Elite Facilities',
    subtitle: 'PERFORMANCE',
    technical: 'ISO 800 • F/1.4 • 1/125s',
    src: img2,
  },
  {
    id: '03',
    title: 'The Sanctuary',
    subtitle: 'ATMOSPHERE',
    technical: 'ISO 200 • F/4.0 • 1/500s',
    src: img3,
  },
  {
    id: '04',
    title: 'GASTRONOMIC MINIMALISM',
    subtitle: 'CURATED RECIPES',
    technical: 'ISO 100 • F/2.0 • 1/60s',
    src: img5,
  },
  {
    id: '05',
    title: 'THE RETREAT CHAMBER',
    subtitle: 'PRIVATE LIBRARY & RECOVERY',
    technical: 'ISO 1600 • F/1.2 • 1/80s',
    src: img4,
  },
];

export default function Gallery() {
  const containerRef = useRef(null);
  const triggerRef = useRef(null);
  const imageRefs = useRef([]);
  const textColRef = useRef(null);
  const mobileTrackRef = useRef(null);
  const [mobileActive, setMobileActive] = useState(0);
  const [desktopActive, setDesktopActive] = useState(0);
  const [isMobile, setIsMobile] = useState(() => (
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  ));
  const timelineRef = useRef(null);

  // Ã¢â€â‚¬Ã¢â€â‚¬ Deferred src assignment for all 5 gallery images Ã¢â€â‚¬Ã¢â€â‚¬
  // Don't set src at all until the section is near the viewport. loading="lazy"
  // is unreliable when Suspense may trigger the render before scroll begins.
  useEffect(() => {
    const section = triggerRef.current;
    if (!section) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          // Assign src and refresh ScrollTrigger once loaded
          let loaded = 0;
          imageRefs.current.forEach((img, i) => {
            if (img && !img.src) {
              img.onload = () => {
                loaded++;
                if (loaded === imageRefs.current.length) {
                  ScrollTrigger.refresh();
                }
              };
              img.src = galleryItems[i]?.src ?? '';
            }
          });

          // Masonry stagger reveal for the cards
          const cards = section.querySelectorAll('.gallery-item-card');
          if (cards.length > 0) {
            gsap.fromTo(
              cards,
              { opacity: 0, y: 40 },
              {
                opacity: 1,
                y: 0,
                duration: 1.2,
                stagger: { each: 0.06, from: 'start' },
                ease: 'power3.out',
              }
            );
          }

          observer.disconnect();
        }
      },
      { rootMargin: '400px' }
    );
    observer.observe(section);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    let resizeTimer = null;
    let lastW = typeof window !== 'undefined' ? window.innerWidth : 0;
    const handleResize = () => {
      if (window.innerWidth === lastW) return;
      lastW = window.innerWidth;
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        const mobile = window.innerWidth < 768;
        setIsMobile(mobile);
        if (mobile && timelineRef.current) {
          if (timelineRef.current.scrollTrigger) {
            timelineRef.current.scrollTrigger.kill(true);
          }
          timelineRef.current.kill();
          timelineRef.current = null;
        }
      }, 150);
    };
    handleResize();
    window.addEventListener('resize', handleResize, { passive: true });
    return () => {
      window.removeEventListener('resize', handleResize);
      clearTimeout(resizeTimer);
    };
  }, []);

  useEffect(() => {
    if (isMobile || (typeof window !== 'undefined' && window.innerWidth < 768)) {
      return;
    }

    const container = containerRef.current;
    const trigger = triggerRef.current;
    if (!container || !trigger) return;

    const getScrollDistance = () => {
      if (!container) return 0;
      return Math.max(0, container.scrollWidth - window.innerWidth);
    };

    const mainTl = gsap.timeline({
      scrollTrigger: {
        trigger: trigger,
        start: 'top top',
        end: () => `+=${getScrollDistance()}`,
        scrub: 1,
        pin: true,
        anticipatePin: 1,
        invalidateOnRefresh: true,
        onUpdate: (self) => {
          const idx = Math.min(
            galleryItems.length - 1,
            Math.max(0, Math.round(self.progress * (galleryItems.length - 1)))
          );
          setDesktopActive(idx);
        },
      },
    });

    mainTl.to(container, {
      x: () => -getScrollDistance(),
      ease: 'none',
    });

    timelineRef.current = mainTl;

    gsap.fromTo(
      textColRef.current,
      { opacity: 0, y: 40 },
      {
        opacity: 1,
        y: 0,
        duration: 1.2,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: trigger,
          start: 'top top',
        }
      }
    );

    const timeout = setTimeout(() => {
      ScrollTrigger.refresh();
    }, 500);

    return () => {
      clearTimeout(timeout);
      if (mainTl) {
        if (mainTl.scrollTrigger) {
          mainTl.scrollTrigger.kill(true);
        }
        mainTl.kill();
      }
      timelineRef.current = null;
    };
  }, [isMobile]);

  const navigateDesktop = (dir) => {
    const nextIdx = Math.min(
      galleryItems.length - 1,
      Math.max(0, desktopActive + dir)
    );
    const st = timelineRef.current?.scrollTrigger;
    if (st) {
      const targetProgress = nextIdx / (galleryItems.length - 1);
      const targetY = st.start + targetProgress * (st.end - st.start);
      if (window.__lenis) {
        window.__lenis.scrollTo(targetY, { duration: 0.9 });
      } else {
        window.scrollTo({ top: targetY, behavior: 'smooth' });
      }
      setDesktopActive(nextIdx);
    }
  };

  const scrollToMobileIndex = (index) => {
    if (mobileTrackRef.current) {
      const child = mobileTrackRef.current.children[index];
      if (child) {
        child.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
        setMobileActive(index);
      }
    }
  };

  useEffect(() => {
    if (!isMobile) return;
    const track = mobileTrackRef.current;
    if (!track) return;

    let timeout;
    const handleScroll = () => {
      clearTimeout(timeout);
      timeout = setTimeout(() => {
        const children = Array.from(track.children);
        if (!children.length) return;
        const trackCenter = track.scrollLeft + track.clientWidth / 2;
        let closestIdx = 0;
        let minDiff = Infinity;
        children.forEach((child, i) => {
          const childCenter = child.offsetLeft + child.offsetWidth / 2;
          const diff = Math.abs(trackCenter - childCenter);
          if (diff < minDiff) {
            minDiff = diff;
            closestIdx = i;
          }
        });
        setMobileActive(closestIdx);
      }, 50);
    };

    track.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      clearTimeout(timeout);
      track.removeEventListener('scroll', handleScroll);
    };
  }, [isMobile]);

  return (
    <section
      ref={triggerRef}
      className={`relative bg-sandalBg text-darkText select-none ${isMobile ? 'py-12 xs:py-14 sm:py-16 px-3 xs:px-4' : 'h-[100dvh] overflow-hidden'}`}
      id="gallery"
    >
      {/* Background Frame Details */}
      <div className="absolute top-10 left-12 z-10 hidden md:block">
        <span className="font-inter font-medium text-[12px] tracking-[0.24em] text-neutral-400 uppercase">
          ARCHIVE // HORIZONTAL PAN SEQUENCE
        </span>
      </div>

      <div className="absolute bottom-10 right-12 z-10 hidden md:block">
        <span className="font-inter font-medium text-[12px] tracking-[0.24em] text-neutral-400 uppercase">
          SCROLL TO SCRUB • SCALE 1:1.2
        </span>
      </div>

      {/* Desktop Pinned Left Text */}
      {!isMobile && (
        <div
          ref={textColRef}
          className="absolute top-0 left-0 h-full w-[55vw] z-20 flex flex-col justify-center pl-32 bg-gradient-to-r from-sandalBg via-sandalBg via-60% to-transparent pointer-events-none opacity-0"
        >
          <div className="max-w-sm pointer-events-auto">
            <div className="w-8 h-[2px] bg-gradient-to-r from-[#D4AF37] to-[#D8C3A5] mb-4" />
            <span className="font-sideheading font-bold text-[14px] md:text-[16px] tracking-[0.24em] text-neutral-400 mb-6 block uppercase">
              VISUAL INDEX
            </span>
            <h2 className="font-sans font-bold text-[clamp(44px,12vw,88px)] text-darkText leading-[1] tracking-[-0.03em] mb-8 uppercase">
              Taste &amp;<br />Play.
            </h2>
            <p className="font-inter font-normal text-[18px] text-darkText/70 leading-[1.8] tracking-[-0.01em] whitespace-normal">
              A linear progression showcasing the exquisite culinary delights and premium sports facilities at R Sports &amp; Cafe.
            </p>
            <div className="w-16 h-[1px] bg-borderGlass mt-12" />
          </div>
        </div>
      )}

      {/* Mobile Header Block */}
      {isMobile && (
        <div className="mb-8 text-center max-w-sm mx-auto">
          <div className="w-8 h-[2px] bg-gradient-to-r from-[#D4AF37] to-[#D8C3A5] mx-auto mb-3" />
          <span className="font-sideheading font-bold text-[13px] tracking-[0.24em] text-neutral-400 mb-2 block uppercase">
            Visual Index
          </span>
          <h2 className="font-sans font-bold text-3xl xs:text-4xl text-darkText leading-none uppercase tracking-tight mb-3">
            Taste &amp; Play.
          </h2>
          <p className="font-inter font-normal text-sm text-darkText/70 leading-relaxed">
            Exquisite culinary delights and sports facilities at R Sports &amp; Cafe. Swipe left or right to explore.
          </p>
        </div>
      )}

      {/* Desktop Track Container */}
      {!isMobile ? (
        <div
          ref={containerRef}
          className="flex h-full items-center pl-32 pr-20 md:pr-32 gap-24 whitespace-nowrap will-change-transform"
        >
          <div className="flex-shrink-0 w-[32vw]" />
          {galleryItems.map((item, idx) => (
            <div key={item.id} className="gallery-item-card opacity-0 flex-shrink-0 flex flex-col group relative">
              <div className="flex justify-between items-center mb-4 font-sideheading font-bold text-[13px] md:text-[14px] tracking-[0.22em] text-neutral-400 px-1 uppercase">
                <span>MEMBER ARCHIVE // {item.id}</span>
                <span className="font-inter font-normal text-[12px] opacity-60 normal-case">{item.technical}</span>
              </div>
              <div className="relative overflow-hidden w-[48vw] aspect-[16/10] bg-neutral-100 border border-borderGlass rounded-[20px] shadow-2xl">
                <div className="absolute inset-0 bg-gradient-to-t from-black/20 via-transparent to-transparent z-10 pointer-events-none mix-blend-multiply" />
                <img
                  ref={(el) => (imageRefs.current[idx] = el)}
                  alt={item.title}
                  loading="lazy"
                  decoding="async"
                  className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 ease-out will-change-transform group-hover:scale-105"
                />
              </div>
              <div className="mt-6 flex justify-between items-start">
                <div>
                  <span className="font-inter font-medium text-[12px] tracking-[0.24em] text-neutral-400 block mb-1 uppercase">
                    {item.subtitle}
                  </span>
                  <h3 className="font-sans font-bold text-[24px] text-darkText tracking-wide leading-tight uppercase">
                    {item.title}
                  </h3>
                </div>
                <span className="font-sans text-[20px] font-bold text-neutral-400 group-hover:text-[#D4AF37] transition-colors duration-300">
                  /{item.id}
                </span>
              </div>
            </div>
          ))}
        </div>
      ) : (
        /* Mobile Touch-Responsive Carousel */
        <div className="flex flex-col gap-6 w-full">
          <div
            ref={mobileTrackRef}
            className="flex gap-4 overflow-x-auto snap-x snap-mandatory scroll-smooth no-scrollbar py-2 px-2"
          >
            {galleryItems.map((item, idx) => (
              <div
                key={item.id}
                className="gallery-item-card opacity-0 snap-center flex-shrink-0 w-[92vw] xs:w-[86vw] sm:w-[65vw] flex flex-col bg-white/60 p-3 xs:p-4 rounded-xl xs:rounded-2xl border border-black/5 shadow-lg"
              >
                <div className="flex justify-between items-center mb-3 font-inter font-medium text-[11px] text-neutral-400 uppercase">
                  <span>ARCHIVE // {item.id}</span>
                  <span className="text-[10px] text-neutral-500">{item.subtitle}</span>
                </div>
                <div className="relative overflow-hidden w-full aspect-[16/10] bg-neutral-100 rounded-xl mb-4 shadow-md">
                  <img
                    ref={(el) => (imageRefs.current[idx] = el)}
                    alt={item.title}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="flex justify-between items-end">
                  <div>
                    <h3 className="font-sans font-bold text-base xs:text-lg text-darkText uppercase leading-tight">
                      {item.title}
                    </h3>
                  </div>
                  <span className="font-sans font-bold text-sm text-[#D4AF37]">
                    {item.id} / {galleryItems.length}
                  </span>
                </div>
              </div>
            ))}
          </div>

          {/* Mobile Arrow Controls + Dots */}
          <div className="flex items-center justify-between px-4 mt-2">
            <button
              onClick={() => scrollToMobileIndex(Math.max(0, mobileActive - 1))}
              disabled={mobileActive === 0}
              className="gallery-nav-arrow-left w-9 h-9 xs:w-10 xs:h-10 rounded-full bg-white border border-black/10 text-darkText flex items-center justify-center shadow-md disabled:opacity-25 transition-transform active:scale-90"
              aria-label="Previous Slide"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
              </svg>
            </button>

            {/* Dots */}
            <div className="flex gap-2">
              {galleryItems.map((_, i) => (
                <button
                  key={i}
                  onClick={() => scrollToMobileIndex(i)}
                  className="w-2 h-2 rounded-full transition-all"
                  style={{
                    background: i === mobileActive ? '#D4AF37' : 'rgba(0,0,0,0.2)',
                    width: i === mobileActive ? '20px' : '8px',
                  }}
                  aria-label={`Slide ${i + 1}`}
                />
              ))}
            </div>

            <button
              onClick={() => scrollToMobileIndex(Math.min(galleryItems.length - 1, mobileActive + 1))}
              disabled={mobileActive === galleryItems.length - 1}
              className="gallery-nav-arrow-right w-9 h-9 xs:w-10 xs:h-10 rounded-full bg-darkText text-white flex items-center justify-center shadow-md disabled:opacity-25 transition-transform active:scale-90"
              aria-label="Next Slide"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
              </svg>
            </button>
          </div>
        </div>
      )}

      {/* Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬ Animated Desktop Side Navigation Arrows ("<" and ">") Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬ */}
      {!isMobile && (
        <>
          {/* Left Side Arrow ("<") */}
          <button
            onClick={() => navigateDesktop(-1)}
            disabled={desktopActive === 0}
            aria-label="Previous gallery image"
            className={`gallery-nav-arrow-left group absolute left-6 lg:left-10 top-1/2 -translate-y-1/2 z-30 w-12 h-12 lg:w-14 lg:h-14 rounded-full flex items-center justify-center transition-all duration-300 backdrop-blur-xl ${
              desktopActive === 0
                ? 'opacity-20 cursor-not-allowed bg-black/30 border border-black/10 text-neutral-400'
                : 'bg-black/60 hover:bg-[#D4AF37] text-[#D4AF37] hover:text-black border border-[#D4AF37]/50 hover:border-[#D4AF37] shadow-[0_10px_35px_rgba(0,0,0,0.35),0_0_20px_rgba(212,175,55,0.2)] hover:shadow-[0_10px_40px_rgba(212,175,55,0.45)] hover:scale-110 active:scale-95 cursor-pointer'
            }`}
          >
            <span className="sr-only">Previous Slide</span>
            <svg
              className="w-5 h-5 lg:w-6 lg:h-6 transform transition-transform duration-300 group-hover:-translate-x-1"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
            {desktopActive > 0 && (
              <span className="absolute inset-0 rounded-full border border-[#D4AF37]/40 animate-ping pointer-events-none opacity-20" />
            )}
          </button>

          {/* Right Side Arrow (">") */}
          <button
            onClick={() => navigateDesktop(1)}
            disabled={desktopActive === galleryItems.length - 1}
            aria-label="Next gallery image"
            className={`gallery-nav-arrow-right group absolute right-6 lg:right-10 top-1/2 -translate-y-1/2 z-30 w-12 h-12 lg:w-14 lg:h-14 rounded-full flex items-center justify-center transition-all duration-300 backdrop-blur-xl ${
              desktopActive === galleryItems.length - 1
                ? 'opacity-20 cursor-not-allowed bg-black/30 border border-black/10 text-neutral-400'
                : 'bg-black/60 hover:bg-[#D4AF37] text-[#D4AF37] hover:text-black border border-[#D4AF37]/50 hover:border-[#D4AF37] shadow-[0_10px_35px_rgba(0,0,0,0.35),0_0_20px_rgba(212,175,55,0.2)] hover:shadow-[0_10px_40px_rgba(212,175,55,0.45)] hover:scale-110 active:scale-95 cursor-pointer'
            }`}
          >
            <span className="sr-only">Next Slide</span>
            <svg
              className="w-5 h-5 lg:w-6 lg:h-6 transform transition-transform duration-300 group-hover:translate-x-1"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
            </svg>
            {desktopActive < galleryItems.length - 1 && (
              <span className="absolute inset-0 rounded-full border border-[#D4AF37]/40 animate-ping pointer-events-none opacity-20" />
            )}
          </button>
        </>
      )}

      {/* Floating Micro-Animations CSS */}
      <style>{`
        @keyframes float-arrow-left {
          0%, 100% { transform: translateY(-50%) translateX(0); }
          50% { transform: translateY(-50%) translateX(-6px); }
        }
        @keyframes float-arrow-right {
          0%, 100% { transform: translateY(-50%) translateX(0); }
          50% { transform: translateY(-50%) translateX(6px); }
        }
        .gallery-nav-arrow-left {
          animation: float-arrow-left 2.6s ease-in-out infinite;
        }
        .gallery-nav-arrow-right {
          animation: float-arrow-right 2.6s ease-in-out infinite;
        }
        .gallery-nav-arrow-left:hover,
        .gallery-nav-arrow-right:hover {
          animation-play-state: paused;
        }
      `}</style>
    </section>
  );
}

