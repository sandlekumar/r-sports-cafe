import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import gsap from 'gsap';
import { apiClient } from '../services/apiClient';
import { useRevealOnScroll } from '../hooks/useRevealOnScroll';
import './Reels.css';



export default function Reels() {
  const sectionRef = useRef(null);
  const headerRevealRef = useRevealOnScroll();
  const carouselRevealRef = useRevealOnScroll();
  const [reelsList, setReelsList] = useState([]);
  const [activeReel, setActiveReel] = useState(null);
  const [carouselIndex, setCarouselIndex] = useState(0);
  const videoRefs = useRef([]);
  const [mutedStates, setMutedStates] = useState([]);
  const [playingStates, setPlayingStates] = useState([]);
  const [progressStates, setProgressStates] = useState([]);
  const progressIntervals = useRef([]);
  const [sectionVisible, setSectionVisible] = useState(false);

  // Only start loading videos when section is in view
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

  // Fetch live reels from backend API
  useEffect(() => {
    let cancelled = false;
    const SERVER_URL = import.meta.env.VITE_SERVER_URL || '';
    const cleanUrl = (u) => {
      if (!u) return '';
      if (u.startsWith('http') || u.startsWith('/src')) return u;
      return SERVER_URL ? `${SERVER_URL}${u.startsWith('/') ? '' : '/'}${u}` : (u.startsWith('/') ? u : `/${u}`);
    };
    apiClient('/reels')
      .then((d) => {
        if (!cancelled && d.success && d.data.length > 0) {
          const validReels = d.data.filter((r) => r.videoUrl && !r.videoUrl.startsWith('blob:'));
          let rawList = validReels;
          if (validReels.length === 2) {
            rawList = [...validReels, ...validReels];
          } else if (validReels.length === 1) {
            rawList = [...validReels, ...validReels, ...validReels];
          }
          const formatted = rawList.map((r, idx) => {
            let posterUrl = r.thumbnailUrl ? cleanUrl(r.thumbnailUrl) : undefined;
            if (!posterUrl && r.videoUrl && r.videoUrl.includes('cloudinary.com')) {
              posterUrl = r.videoUrl.replace(/\.[a-zA-Z0-9]+$/, '.jpg');
            }
            return {
              id: `${r._id || idx}-${idx}`,
              src: cleanUrl(r.videoUrl),
              poster: posterUrl,
              handle: r.handle || '@rsports.cafe',
              caption: r.caption,
              likes: r.likes || '1.2K',
              comments: r.comments || '45',
              tag: r.tag || 'HIGHLIGHTS',
            };
          });
          setReelsList(formatted);
          setCarouselIndex(0);
          setMutedStates(formatted.map(() => true));
          setPlayingStates(formatted.map(() => false));
          setProgressStates(formatted.map(() => 0));
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  /* ── GSAP entrance animations replaced by IntersectionObserver ── */

  /* ── Scroll-based video play/pause — only for visible adjacent videos ── */
  useEffect(() => {
    if (!sectionVisible || reelsList.length === 0) return;
    
    const len = reelsList.length;
    const leftIdx = (carouselIndex - 1 + len) % len;
    const rightIdx = (carouselIndex + 1) % len;

    const observers = videoRefs.current.map((video, i) => {
      if (!video) return null;
      const isVisibleSlot = i === carouselIndex || i === leftIdx || i === rightIdx;

      const observer = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting && isVisibleSlot) {
            video.play().catch(() => {});
            setPlayingStates(prev => { const n = [...prev]; n[i] = true; return n; });
          } else {
            video.pause();
            setPlayingStates(prev => { const n = [...prev]; n[i] = false; return n; });
          }
        },
        { threshold: 0.3 }
      );
      observer.observe(video);
      return observer;
    });

    return () => {
      observers.forEach(obs => obs?.disconnect());
    };
  }, [sectionVisible, carouselIndex, reelsList.length]);

  /* ── Progress tracking — only for visible center reel ──────────────── */
  useEffect(() => {
    if (!sectionVisible || reelsList.length === 0) return;
    
    const intervals = videoRefs.current.map((video, i) => {
      if (!video) return null;
      if (i !== carouselIndex) return null;
      
      return setInterval(() => {
        if (video.duration) {
          setProgressStates(prev => {
            const n = [...prev];
            n[i] = (video.currentTime / video.duration) * 100;
            return n;
          });
        }
      }, 200);
    });
    progressIntervals.current = intervals;
    return () => intervals.forEach(id => id && clearInterval(id));
  }, [sectionVisible, carouselIndex, reelsList.length]);

  const toggleMute = (index) => {
    const video = videoRefs.current[index];
    if (!video) return;
    video.muted = !video.muted;
    setMutedStates(prev => { const n = [...prev]; n[index] = video.muted; return n; });
  };

  const togglePlay = (index) => {
    const video = videoRefs.current[index];
    if (!video) return;
    if (video.paused) {
      video.play().catch(() => {});
      setPlayingStates(prev => { const n = [...prev]; n[index] = true; return n; });
    } else {
      video.pause();
      setPlayingStates(prev => { const n = [...prev]; n[index] = false; return n; });
    }
  };

  const handleNext = () => {
    setCarouselIndex(prev => (prev + 1) % reelsList.length);
  };

  const handlePrev = () => {
    setCarouselIndex(prev => (prev - 1 + reelsList.length) % reelsList.length);
  };

  // Auto-play the active center reel immediately when slide changes
  useEffect(() => {
    if (!sectionVisible || reelsList.length === 0) return;
    const centerVideo = videoRefs.current[carouselIndex];
    if (centerVideo) {
      centerVideo.currentTime = 0;
      centerVideo.play().catch(() => {});
      setPlayingStates(prev => {
        const n = [...prev];
        n[carouselIndex] = true;
        return n;
      });
    }
  }, [carouselIndex, sectionVisible, reelsList.length]);

  const handleCardClick = (index) => {
    if (index === carouselIndex) {
      openFullscreen(index);
    } else {
      setCarouselIndex(index);
    }
  };

  const getCardClass = (index) => {
    const len = reelsList.length;
    if (len <= 1) return 'center';

    const leftIdx = (carouselIndex - 1 + len) % len;
    const rightIdx = (carouselIndex + 1) % len;

    if (index === carouselIndex) return 'center';
    if (index === leftIdx) return 'left';
    if (index === rightIdx) return 'right';

    const diff = (index - carouselIndex + len) % len;
    if (diff > len / 2) return 'hidden-left';
    return 'hidden-right';
  };

  /* ── Should this reel have its video loaded? ────────────────────────── */
  const shouldLoadVideo = (index) => {
    if (!sectionVisible) return false;
    const len = reelsList.length;
    if (len <= 3) return true;
    const leftIdx = (carouselIndex - 1 + len) % len;
    const rightIdx = (carouselIndex + 1) % len;
    return index === carouselIndex || index === leftIdx || index === rightIdx;
  };

  /* ── Fullscreen Reel Viewer ─────────────────────────────────────────── */
  const openFullscreen = (index) => {
    setActiveReel(index);
    const video = videoRefs.current[index];
    if (video) {
      video.muted = false;
      setMutedStates(prev => { const n = [...prev]; n[index] = false; return n; });
    }
    // Stop Lenis while modal is open
    window.__lenis?.stop();
  };

  const closeFullscreen = () => {
    if (activeReel !== null) {
      const video = videoRefs.current[activeReel];
      if (video) {
        video.muted = true;
        setMutedStates(prev => { const n = [...prev]; n[activeReel] = true; return n; });
      }
    }
    setActiveReel(null);
    window.__lenis?.start();
  };

  if (reelsList.length === 0) {
    return (
      <section ref={sectionRef} className="reels-section bg-[#111] flex items-center justify-center">
        <h2 className="text-[28px] md:text-[54px] font-bold text-white tracking-tight">Loading Reels...</h2>
      </section>
    );
  }

  return (
    <section
      ref={sectionRef}
      className="reels-section relative py-12 xs:py-16 sm:py-20 md:py-24 px-4 xs:px-5 sm:px-6 md:px-20 overflow-hidden"
      id="reels"
      style={{ background: 'linear-gradient(180deg, #0A0A0A 0%, #111111 50%, #050505 100%)' }}
    >
      {/* ── Section Header ────────────────────────────────────────────── */}
      <div ref={headerRevealRef} className="max-w-7xl mx-auto mb-8 sm:mb-10 md:mb-12 reveal-up" style={{ '--delay': '0s' }}>
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-8">
          <div>
            <div className="flex items-center gap-3 mb-5">
              <div className="w-8 h-[2px] bg-gradient-to-r from-[#D4AF37] to-transparent" />
              <span className="font-sideheading font-bold text-[13px] md:text-[15px] tracking-[0.25em] text-[#D4AF37] uppercase">
                REELS • HIGHLIGHTS
              </span>
            </div>
            <h2 className="font-sans font-bold text-[clamp(32px,9vw,72px)] text-white leading-[0.95] tracking-[-0.03em] uppercase">
              Behind<br />The Scenes.
            </h2>
          </div>
          <p className="font-inter text-[15px] text-white/50 leading-[1.7] max-w-[360px]">
            Catch the energy, the food, the games — raw, unfiltered moments from R Sports & Cafe captured in motion.
          </p>
        </div>
      </div>

      {/* ── Reels 3D Carousel ─────────────────────────────────────────── */}
      <div className="max-w-[100vw] overflow-hidden">
        <div className="max-w-7xl mx-auto">
          <div ref={carouselRevealRef} className="reels-carousel-container reveal-up" style={{ '--delay': '0.15s' }}>
            <button 
              className="carousel-nav-btn prev"
              onClick={handlePrev}


            >
              <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <polyline points="15 18 9 12 15 6" />
              </svg>
            </button>

            <motion.div 
              className="reels-carousel-track cursor-grab active:cursor-grabbing"
              drag="x"
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={0.2}
              onDragEnd={(e, { offset, velocity }) => {
                const swipe = Math.abs(offset.x) * velocity.x;
                if (swipe < -500 || offset.x < -60) {
                  handleNext();
                } else if (swipe > 500 || offset.x > 60) {
                  handlePrev();
                }
              }}
            >
              {reelsList.map((reel, index) => {
                const positionClass = getCardClass(index);
                const loadVideo = shouldLoadVideo(index);
                return (
                  <div
                    key={reel.id}
                    className={`reels-carousel-card group relative bg-black border border-[#D4AF37]/20 shadow-[0_0_30px_rgba(0,0,0,0.6)] overflow-hidden ${positionClass}`}
                    onClick={() => handleCardClick(index)}
                  >
              {/* Video — only load if adjacent to active */}
              {loadVideo ? (
                <video
                  ref={el => videoRefs.current[index] = el}
                  src={reel.src}
                  poster={reel.poster}
                  muted
                  onEnded={() => {
                    if (index === carouselIndex) {
                      setCarouselIndex(prev => (prev + 1) % reelsList.length);
                    }
                  }}
                  playsInline
                  preload="metadata"
                  className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                />
              ) : (
                <div className="absolute inset-0 w-full h-full bg-neutral-900 overflow-hidden flex items-center justify-center">
                  {reel.poster ? (
                    <img
                      src={reel.poster}
                      alt={reel.caption || 'Reel'}
                      className="absolute inset-0 w-full h-full object-cover opacity-60"
                      loading="lazy"
                      decoding="async"
                    />
                  ) : (
                    <div className="absolute inset-0 w-full h-full bg-gradient-to-b from-neutral-900 to-black" />
                  )}
                  <div className="relative z-10 w-12 h-12 rounded-full bg-white/10 backdrop-blur-none md:backdrop-blur-md border border-[#D4AF37]/30 flex items-center justify-center shadow-[0_0_15px_rgba(212,175,55,0.2)]">
                    <svg className="w-5 h-5 text-[#D4AF37] ml-0.5" viewBox="0 0 24 24" fill="currentColor">
                      <polygon points="5,3 19,12 5,21" />
                    </svg>
                  </div>
                </div>
              )}

              {/* Cinematic overlays */}
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/20 pointer-events-none z-10" />

              {/* Progress bar */}
              <div className="absolute top-3 left-3 right-3 z-30">
                <div className="w-full h-[2px] bg-white/20 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-white/80 rounded-full transition-all duration-100"
                    style={{ width: `${progressStates[index]}%` }}
                  />
                </div>
              </div>

              {/* Tag badge */}
              <div className="absolute top-5 left-3 z-20">
                <span className="px-3 py-1 rounded-full text-[9px] font-inter font-semibold tracking-[0.12em] uppercase text-white/90"
                  style={{ background: 'rgba(0,0,0,0.35)', backdropFilter: 'blur(8px)' }}>
                  {reel.tag}
                </span>
              </div>

              {/* Play/Pause indicator */}
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-20 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                <div className="w-14 h-14 rounded-full flex items-center justify-center border border-[#D4AF37]/30 shadow-[0_0_15px_rgba(212,175,55,0.2)]"
                  style={{ background: 'rgba(255,255,255,0.1)', backdropFilter: 'blur(12px)' }}>
                  <svg className="w-6 h-6 text-[#D4AF37] ml-0.5" viewBox="0 0 24 24" fill="currentColor">
                    <polygon points="5,3 19,12 5,21" />
                  </svg>
                </div>
              </div>

              {/* Bottom info */}
              <div className="absolute bottom-0 left-0 right-0 p-4 z-20">
                {/* Handle */}
                <div className="flex items-center gap-2 mb-2">
                  <div className="w-7 h-7 rounded-full overflow-hidden border-2 border-white/40 flex items-center justify-center bg-gradient-to-br from-[#D4AF37] to-[#B8860B]">
                    <span className="text-[9px] font-bold text-white">R</span>
                  </div>
                  <span className="font-inter font-semibold text-[11px] text-white">
                    {reel.handle}
                  </span>
                </div>

                {/* Caption */}
                <p className="font-inter text-[12px] text-white/80 leading-[1.4] mb-3 line-clamp-2">
                  {reel.caption}
                </p>

                {/* Engagement */}
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-1.5">
                    <svg className="w-3.5 h-3.5 text-red-400" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
                    </svg>
                    <span className="font-inter text-[11px] font-medium text-white/70">{reel.likes}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <svg className="w-3.5 h-3.5 text-white/60" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z" />
                    </svg>
                    <span className="font-inter text-[11px] font-medium text-white/70">{reel.comments}</span>
                  </div>
                </div>
              </div>

              {/* Sound control */}
              <button
                className="absolute top-5 right-3 z-30 w-8 h-8 rounded-full flex items-center justify-center transition-all duration-300"
                style={{ background: 'rgba(0,0,0,0.35)', backdropFilter: 'blur(8px)' }}
                onClick={(e) => { e.stopPropagation(); toggleMute(index); }}
              >
                {mutedStates[index] ? (
                  <svg className="w-3.5 h-3.5 text-white/70" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M11 5L6 9H2v6h4l5 4V5z" /><line x1="23" y1="9" x2="17" y2="15" /><line x1="17" y1="9" x2="23" y2="15" />
                  </svg>
                ) : (
                  <svg className="w-3.5 h-3.5 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M11 5L6 9H2v6h4l5 4V5z" /><path d="M19.07 4.93a10 10 0 010 14.14M15.54 8.46a5 5 0 010 7.07" />
                  </svg>
                )}
              </button>

              {/* Inner bezel shadow for depth */}
              <div className="absolute inset-0 rounded-[30px] md:rounded-[32px] shadow-[inset_0_0_20px_rgba(0,0,0,0.2)] pointer-events-none z-10" />

              {/* Hover glow border */}
              <div className="absolute inset-0 rounded-[30px] md:rounded-[32px] border-2 border-transparent group-hover:border-[#D4AF37]/50 transition-all duration-500 z-10 pointer-events-none" />
                  </div>
                );
              })}
            </motion.div>

            <button 
              className="carousel-nav-btn next"
              onClick={handleNext}


            >
              <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <polyline points="9 18 15 12 9 6" />
              </svg>
            </button>
          </div>
        </div>
      </div>

      {/* ── Fullscreen Reel Viewer ─────────────────────────────────────── */}
      <AnimatePresence>
        {activeReel !== null && (
          <motion.div
            className="fixed inset-0 z-[99999] flex items-center justify-center"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
          >
            {/* Backdrop */}
            <div
              className="absolute inset-0 bg-black/90 backdrop-blur-xl"
              onClick={closeFullscreen}
            />

            {/* Reel container */}
            <motion.div
              className="relative z-10 w-[85vw] max-w-[400px] max-h-[85dvh] aspect-[9/16] rounded-[28px] overflow-hidden shadow-[0_40px_120px_rgba(0,0,0,0.8)] cursor-grab active:cursor-grabbing"
              initial={{ scale: 0.8, y: 50 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.8, y: 50 }}
              transition={{ type: 'spring', stiffness: 300, damping: 25 }}
              drag="x"
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={0.6}
              onDragEnd={(e, { offset }) => {
                if (offset.x < -60) {
                  setActiveReel(prev => (prev + 1) % reelsList.length);
                } else if (offset.x > 60) {
                  setActiveReel(prev => (prev - 1 + reelsList.length) % reelsList.length);
                }
              }}
            >
              <video
                src={reelsList[activeReel].src}
                poster={reelsList[activeReel].poster}
                autoPlay
                onEnded={() => setActiveReel(prev => (prev + 1) % reelsList.length)}
                playsInline
                muted={mutedStates[activeReel]}
                className="w-full h-full object-cover"
              />

              {/* Overlays */}
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/20 pointer-events-none" />

              {/* Close button */}
              <button
                onClick={closeFullscreen}
                className="absolute top-4 right-4 w-10 h-10 rounded-full flex items-center justify-center z-30"
                style={{ background: 'rgba(0,0,0,0.4)', backdropFilter: 'blur(10px)' }}
              >
                <svg className="w-5 h-5 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>

              {/* Full info overlay */}
              <div className="absolute bottom-0 left-0 right-0 p-6 z-20">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-9 h-9 rounded-full border-2 border-white/50 flex items-center justify-center bg-gradient-to-br from-[#D4AF37] to-[#B8860B]">
                    <span className="text-[11px] font-bold text-white">R</span>
                  </div>
                  <div>
                    <span className="block font-inter font-semibold text-[13px] text-white">
                      {reelsList[activeReel].handle}
                    </span>
                    <span className="block font-inter text-[10px] text-white/50">R Sports & Cafe</span>
                  </div>
                </div>
                <p className="font-inter text-[14px] text-white/85 leading-[1.5] mb-4">
                  {reelsList[activeReel].caption}
                </p>
                <div className="flex items-center gap-6">
                  <div className="flex items-center gap-2">
                    <svg className="w-5 h-5 text-red-400" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
                    </svg>
                    <span className="font-inter text-[13px] font-medium text-white/80">{reelsList[activeReel].likes}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <svg className="w-5 h-5 text-white/60" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z" />
                    </svg>
                    <span className="font-inter text-[13px] font-medium text-white/80">{reelsList[activeReel].comments}</span>
                  </div>
                  <button
                    onClick={() => toggleMute(activeReel)}
                    className="ml-auto w-9 h-9 rounded-full flex items-center justify-center"
                    style={{ background: 'rgba(255,255,255,0.1)' }}
                  >
                    {mutedStates[activeReel] ? (
                      <svg className="w-4 h-4 text-white/70" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M11 5L6 9H2v6h4l5 4V5z" /><line x1="23" y1="9" x2="17" y2="15" /><line x1="17" y1="9" x2="23" y2="15" />
                      </svg>
                    ) : (
                      <svg className="w-4 h-4 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M11 5L6 9H2v6h4l5 4V5z" /><path d="M19.07 4.93a10 10 0 010 14.14M15.54 8.46a5 5 0 010 7.07" />
                      </svg>
                    )}
                  </button>
                </div>
              </div>
            </motion.div>

            {/* Navigation arrows */}
            <button
              onClick={() => setActiveReel(prev => (prev - 1 + reelsList.length) % reelsList.length)}
              className="absolute left-4 md:left-8 top-1/2 -translate-y-1/2 w-12 h-12 rounded-full flex items-center justify-center z-20 transition-all duration-300 hover:scale-110"
              style={{ background: 'rgba(255,255,255,0.08)', backdropFilter: 'blur(10px)' }}
            >
              <svg className="w-5 h-5 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <polyline points="15 18 9 12 15 6" />
              </svg>
            </button>
            <button
              onClick={() => setActiveReel(prev => (prev + 1) % reelsList.length)}
              className="absolute right-4 md:right-8 top-1/2 -translate-y-1/2 w-12 h-12 rounded-full flex items-center justify-center z-20 transition-all duration-300 hover:scale-110"
              style={{ background: 'rgba(255,255,255,0.08)', backdropFilter: 'blur(10px)' }}
            >
              <svg className="w-5 h-5 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <polyline points="9 18 15 12 9 6" />
              </svg>
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
