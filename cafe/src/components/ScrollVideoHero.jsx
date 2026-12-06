import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import RevealText from './RevealText';

// Use string path to avoid Vite bundling the 2.6MB image
const muralPngPath = new URL('../assets/architectural-sketch-collage.png.webp', import.meta.url).href;

gsap.registerPlugin(ScrollTrigger);
ScrollTrigger.config({ ignoreMobileResize: true });

/* ─── Dust particles ────────────────────────────────────────────────────── */
const DUST_PARTICLES = Array.from({ length: 22 }, (_, i) => ({
  id: i,
  w: 1 + (i % 3) * 0.6,
  left: ((5 + i * 7.7) % 90).toFixed(2),
  top: ((8 + i * 9.3) % 88).toFixed(2),
  delay: (i * 0.55).toFixed(2),
  animClass: `animate-dust-${(i % 3) + 1}`,
}));

/* ─── Title character data ──────────────────────────────────────────────── */
const TITLE_STR = 'R SPORTS & CAFE';
const TITLE_CHARS = TITLE_STR.split('');

export default function ScrollVideoHero() {
  const containerRef = useRef(null);
  const pinRef = useRef(null);
  const imageFrameRef = useRef(null);
  const artworkRef = useRef(null);
  const ctaBoxRef = useRef(null);
  const sweepRef = useRef(null);
  const titleGlowRef = useRef(null);
  const videoRef = useRef(null);
  const scrollIndicatorRef = useRef(null);
  const muralImgRef = useRef(null);

  const [isMobile, setIsMobile] = useState(
    typeof window !== 'undefined' && window.innerWidth < 768
  );

  /* ── Mouse parallax (desktop only) ───────────────────────────────────── */
  useEffect(() => {
    if (isMobile) return;
    let rafId = null;
    let nx = 0, ny = 0;
    const onMove = (e) => {
      nx = ((e.clientX / window.innerWidth) - 0.5) * 2;
      ny = ((e.clientY / window.innerHeight) - 0.5) * 2;
      if (rafId) return;
      rafId = requestAnimationFrame(() => {
        rafId = null;
        containerRef.current?.style.setProperty('--mx', nx.toFixed(3));
        containerRef.current?.style.setProperty('--my', ny.toFixed(3));
      });
    };
    window.addEventListener('mousemove', onMove, { passive: true });
    return () => {
      window.removeEventListener('mousemove', onMove);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [isMobile]);

  /* ── Responsive window tracker ───────────────────────────────────────── */
  useEffect(() => {
    let resizeTimer = null;
    let lastW = typeof window !== 'undefined' ? window.innerWidth : 0;
    const handleResize = () => {
      // Only recalculate when window width changes (ignore mobile address bar height resize)
      if (window.innerWidth === lastW) return;
      lastW = window.innerWidth;
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        setIsMobile(window.innerWidth < 768);
      }, 150);
    };
    window.addEventListener('resize', handleResize, { passive: true });
    return () => {
      window.removeEventListener('resize', handleResize);
      clearTimeout(resizeTimer);
    };
  }, []);

  /* ── Lazy load mural image on intersection (desktop) / eager (mobile) ── */
  useEffect(() => {
    if (!muralImgRef.current) return;
    const img = muralImgRef.current;

    // On mobile, load immediately — the mural appears early in the scroll
    if (isMobile) {
      img.src = muralPngPath;
      return;
    }

    // Desktop: lazy load with IntersectionObserver
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          img.src = muralPngPath;
          observer.disconnect();
        }
      },
      { rootMargin: '200px' }
    );
    observer.observe(img);
    return () => observer.disconnect();
  }, [isMobile]);

  /* ── Frame scrub (desktop) / Video (mobile) + GSAP timeline ──────── */
  useEffect(() => {
    const mobile = isMobile;
    const canvasEl = videoRef.current;
    if (!canvasEl) return;

    // ── MOBILE: CSS sticky + Lenis scroll driven animations ──
// ── MOBILE: Cinematic Box with Luxury Flash Effect & Text Reveal ──
    if (mobile) {
      const videoEl = canvasEl;
      const vw = window.innerWidth;

      let shrinkW, shrinkH, shrinkR;
      if (vw <= 360) {
        shrinkW = '92vw'; shrinkH = '36svh'; shrinkR = '16px';
      } else if (vw <= 414) {
        shrinkW = '90vw'; shrinkH = '38svh'; shrinkR = '18px';
      } else {
        shrinkW = '88vw'; shrinkH = '40svh'; shrinkR = '20px';
      }

      // Initial Box Placement (already in cinematic box, no resize during scroll)
      if (imageFrameRef.current) {
        gsap.set(imageFrameRef.current, {
          xPercent: -50,
          yPercent: -50,
          width: shrinkW,
          height: shrinkH,
          borderRadius: shrinkR,
          border: '1px solid rgba(212,175,55,0.45)',
          boxShadow: '0 16px 45px rgba(0,0,0,0.18)',
        });
      }

      // Prepare elements for entrance animation
      gsap.set(artworkRef.current, { autoAlpha: 0.15, scale: 1.04 });
      gsap.set('.svh-title-char', { autoAlpha: 0, rotationX: 45, scale: 0.8, y: 14 });
      gsap.set('.svh-energy-line', { scaleX: 0, autoAlpha: 0 });
      gsap.set(ctaBoxRef.current, { autoAlpha: 0, y: 20 });
      if (titleGlowRef.current) gsap.set(titleGlowRef.current, { autoAlpha: 0, scale: 0.6 });

      const runMobileEntrance = () => {
        const tl = gsap.timeline();

        // 1. Subtle mural entrance
        tl.to(artworkRef.current, { autoAlpha: 0.28, scale: 1, duration: 1.2, ease: 'power2.out' }, 0);

        // 2. Video box subtle breathe-in
        if (imageFrameRef.current) {
          tl.fromTo(imageFrameRef.current,
            { scale: 0.96 },
            { scale: 1, duration: 0.8, ease: 'power3.out' },
            0.1
          );
        }

        // 3. Title characters 3D stagger entrance
        tl.to('.svh-title-char', {
          autoAlpha: 1,
          rotationX: 0,
          scale: 1,
          y: 0,
          stagger: 0.022,
          duration: 0.45,
          ease: 'power4.out',
          transformOrigin: '50% 100%',
        }, 0.2);

        // 4. Cinematic light sweep across the title
        if (sweepRef.current) {
          tl.fromTo(sweepRef.current,
            { xPercent: -120, autoAlpha: 0, skewX: -20 },
            { xPercent: 220, autoAlpha: 1, skewX: -20, duration: 0.6, ease: 'power3.inOut' },
            0.3
          );
        }

        // 5. ICONIC GOLD FLASH EFFECT on R SPORTS & CAFE characters
        tl.to('.svh-title-char', {
          keyframes: [
            { color: '#F0D080', textShadow: '0 0 24px rgba(240,200,100,0.95)', duration: 0.15 },
            { color: '#111111', textShadow: '0 0 0px transparent', duration: 0.35 },
          ],
          stagger: 0.015,
        }, 0.38);

        // 6. Gold energy line expands under title
        tl.to('.svh-energy-line', {
          scaleX: 1,
          autoAlpha: 1,
          duration: 0.55,
          ease: 'expo.out',
        }, 0.58);

        // 7. PLAY & EAT Heritage Plaque reveal
        tl.to(ctaBoxRef.current, {
          autoAlpha: 1,
          y: 0,
          duration: 0.6,
          ease: 'power3.out',
        }, 0.65);

        // 8. Scroll indicator gently fades in
        if (scrollIndicatorRef.current) {
          tl.fromTo(scrollIndicatorRef.current,
            { opacity: 0, y: 10 },
            { opacity: 0.7, y: 0, duration: 0.8, ease: 'power2.out' },
            1.0
          );
        }
      };

      // Trigger animation on preloader complete (or fallback after 2.5s)
      let started = false;
      const onPreloaderEnd = () => {
        if (started) return;
        started = true;
        setTimeout(runMobileEntrance, 120);
      };

      window.addEventListener('rs-preloader-complete', onPreloaderEnd, { once: true });
      const timer = setTimeout(onPreloaderEnd, 2500);

      // Mobile Video Scrubbing & Playback Throttling Guard:
      // Prevent seeking queue overflow and freeze when scrubbed or scrolled
      let videoObserver = null;
      let seekRafId = null;
      const safeSeekVideo = (targetTime) => {
        if (!videoEl || videoEl.seeking) return;
        if (Math.abs(videoEl.currentTime - targetTime) <= 0.03) return;
        if (seekRafId) cancelAnimationFrame(seekRafId);
        seekRafId = requestAnimationFrame(() => {
          if (videoEl && !videoEl.seeking) {
            videoEl.currentTime = targetTime;
          }
        });
      };

      if (videoEl && videoEl.tagName === 'VIDEO') {
        videoEl.play().catch(() => {});
        if (typeof IntersectionObserver !== 'undefined') {
          videoObserver = new IntersectionObserver(
            ([entry]) => {
              if (entry.isIntersecting) {
                videoEl.play().catch(() => {});
              } else {
                videoEl.pause();
              }
            },
            { threshold: 0.05 }
          );
          if (containerRef.current) {
            videoObserver.observe(containerRef.current);
          }
        }
      }

      return () => {
        window.removeEventListener('rs-preloader-complete', onPreloaderEnd);
        clearTimeout(timer);
        if (seekRafId) cancelAnimationFrame(seekRafId);
        if (videoObserver) videoObserver.disconnect();
      };
    }

    // ── DESKTOP: Progressive frame loading in batches ──────────────────
    const ctxCanvas = canvasEl.getContext('2d');
    canvasEl.width = 1920;
    canvasEl.height = 1080;
    ctxCanvas.imageSmoothingEnabled = true;
    ctxCanvas.imageSmoothingQuality = 'high';

    const totalFrames = 903;
    const images = new Array(totalFrames);
    let loadedCount = 0;
    let firstFrameDrawn = false;

    // Load frame helper
    const loadFrame = (index) => {
      return new Promise((resolve) => {
        const img = new Image();
        img.onload = () => {
          images[index] = img;
          loadedCount++;
          // Draw first frame immediately
          if (index === 0 && !firstFrameDrawn) {
            ctxCanvas.drawImage(img, 0, 0, canvasEl.width, canvasEl.height);
            firstFrameDrawn = true;
          }
          resolve();
        };
        img.onerror = resolve;
        img.src = `/assets/hero-frames/frame_${(index + 1).toString().padStart(5, '0')}.webp`;
      });
    };

    // Progressive priority loading:
    // Stride keyframes (every 5th frame across 0..902) load first so ANY scroll position has a frame immediately
    let cancelled = false;
    const STRIDE = 5;
    const keyframes = [];
    for (let i = 0; i < totalFrames; i += STRIDE) {
      keyframes.push(i);
    }
    if (keyframes[keyframes.length - 1] !== totalFrames - 1) {
      keyframes.push(totalFrames - 1);
    }

    const loadRemaining = async (startIdx) => {
      if (cancelled || startIdx >= totalFrames) return;
      const end = Math.min(startIdx + 30, totalFrames);
      const batch = [];
      for (let i = startIdx; i < end; i++) {
        if (!images[i]) batch.push(loadFrame(i));
      }
      if (batch.length > 0) {
        await Promise.all(batch);
      }
      if (!cancelled && end < totalFrames) {
        setTimeout(() => loadRemaining(end), 10);
      }
    };

    const loadKeyframes = async () => {
      // Load frame 0 first for instant hero display
      await loadFrame(0);
      // Load keyframes in small batches of 10
      for (let i = 0; i < keyframes.length; i += 10) {
        if (cancelled) return;
        const slice = keyframes.slice(i, i + 10);
        await Promise.all(slice.map(loadFrame));
      }
      // Continue filling in all intermediate frames smoothly
      loadRemaining(0);
    };

    loadKeyframes();

    const imageObj = { frame: 0 };
    let lastRenderedIdx = -1;

    const renderFrame = () => {
      const idx = Math.min(Math.max(0, Math.round(imageObj.frame)), totalFrames - 1);
      const img = images[idx];
      if (img) {
        if (lastRenderedIdx !== idx) {
          ctxCanvas.drawImage(img, 0, 0, canvasEl.width, canvasEl.height);
          lastRenderedIdx = idx;
        }
        return;
      }
      // Nearest loaded frame search across full range — guarantees canvas NEVER gets stuck!
      for (let d = 1; d < totalFrames; d++) {
        const prev = idx - d;
        if (prev >= 0 && images[prev]) {
          if (lastRenderedIdx !== prev) {
            ctxCanvas.drawImage(images[prev], 0, 0, canvasEl.width, canvasEl.height);
            lastRenderedIdx = prev;
          }
          return;
        }
        const next = idx + d;
        if (next < totalFrames && images[next]) {
          if (lastRenderedIdx !== next) {
            ctxCanvas.drawImage(images[next], 0, 0, canvasEl.width, canvasEl.height);
            lastRenderedIdx = next;
          }
          return;
        }
      }
    };

    // Scroll indicator entrance
    if (scrollIndicatorRef.current) {
      gsap.fromTo(scrollIndicatorRef.current,
        { opacity: 0, y: 15 },
        { opacity: 1, y: 0, duration: 1, ease: 'power2.out', delay: 1.8 }
      );
    }

    const ctx = gsap.context(() => {
      if (imageFrameRef.current) {
        gsap.set(imageFrameRef.current, { xPercent: -50, yPercent: -50 });
      }

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: containerRef.current,
          start: 'top top',
          end: 'bottom bottom',
          scrub: 0.5,
          pin: pinRef.current,
          pinSpacing: false,
          anticipatePin: 1,
          invalidateOnRefresh: true,
        },
      });

      // ── PHASE 1 (0–0.60): Frame sequence scrub ──────────────────────────
      tl.to(scrollIndicatorRef.current, {
        opacity: 0, y: -30, duration: 0.05, ease: 'power1.out',
      }, 0);

      tl.to(imageObj, {
        frame: totalFrames - 1,
        snap: 'frame',
        ease: 'none',
        duration: 0.60,
        onUpdate: renderFrame,
      }, 0);

      // ── PHASE 2 (0.60–0.72): Video shrinks to cinematic box ─────────────
      // Desktop uses width/height (triggers reflow but allows object-fit:cover
      // on the canvas to work naturally — no counter-scale needed).
      const shrinkW = '75vw';
      const shrinkH = '45vh';
      const shrinkR = '28px';

      tl.to(imageFrameRef.current, {
        width: shrinkW,
        height: shrinkH,
        borderRadius: shrinkR,
        border: '1px solid rgba(17,17,17,0.12)',
        boxShadow: '0 30px 80px rgba(0,0,0,0.22), 0 10px 30px rgba(0,0,0,0.14)',
        duration: 0.12, ease: 'power4.inOut',
      }, 0.60);

      // ── PHASE 3 (0.72–0.82): Architectural mural bleeds in ──────────────
      tl.fromTo(artworkRef.current,
        { opacity: 0, scale: 1.05 },
        { opacity: 0.5, scale: 1, duration: 0.10, ease: 'power4.out' },
        0.72
      );

      // ── PHASE 4 (0.74–0.92): Title + CTA box reveal ────────────────────
      tl.fromTo(titleGlowRef.current,
        { autoAlpha: 0, scale: 0.6 },
        { autoAlpha: 1, scale: 1, duration: 0.06, ease: 'power3.out' },
        0.74
      );

      tl.fromTo('.svh-energy-line',
        { scaleX: 0, autoAlpha: 0 },
        { scaleX: 1, autoAlpha: 1, duration: 0.05, ease: 'expo.out' },
        0.795   // was 0.74 — now starts just after the title char color-flash (0.76) completes
      );

      tl.fromTo('.svh-title-char',
        { autoAlpha: 0, rotationX: 40, scale: 0.78, y: 12 },
        {
          autoAlpha: 1, rotationX: 0, scale: 1, y: 0,
          stagger: 0.002, duration: 0.05, ease: 'power4.out',
          transformOrigin: '50% 100%',
        },
        0.75
      );

      tl.fromTo(sweepRef.current,
        { xPercent: -150, autoAlpha: 0, skewX: -20 },
        { xPercent: 250, autoAlpha: 1, skewX: -20, duration: 0.06, ease: 'power3.inOut' },
        0.755
      );

      tl.to('.svh-title-char', {
        keyframes: [
          { color: '#F0D080', textShadow: '0 0 20px rgba(240,200,100,0.8)', duration: 0.02 },
          { color: '#111111', textShadow: '0 0 0px transparent', duration: 0.02 },
        ],
        stagger: 0.003,
      }, 0.76);

      // Mobile/Desktop CTA box fade in
      tl.fromTo(ctaBoxRef.current,
        { autoAlpha: 0, y: 20 },
        { autoAlpha: 1, y: 0, duration: 0.05, ease: 'power3.out' },
        0.78
      );

      // Golden border on video frame
      tl.to(imageFrameRef.current, {
        border: '1px solid rgba(235,203,139,0.6)',
        boxShadow: '0 0 50px rgba(235,203,139,0.3), 0 30px 80px rgba(0,0,0,0.22)',
        duration: 0.04, ease: 'power2.inOut',
      }, 0.79);

      // ── PHASE 5 (0.92–1.0): Exit — dissolve & lift ──────────────────────
      tl.to(
        [artworkRef.current, '.svh-title-char', titleGlowRef.current,
          '.svh-energy-line', ctaBoxRef.current],
        { opacity: 0, y: -10, duration: 0.04, ease: 'power3.in', stagger: 0.002 },
        0.92
      );
      tl.to(imageFrameRef.current,
        { yPercent: -175, scale: 0.96, opacity: 0, duration: 0.08, ease: 'power3.inOut' },
        0.92
      );
    }, containerRef);

    return () => {
      cancelled = true;
      ctx.revert();
    };
  }, [isMobile]);

  return (
    <div
      id="hero-section"
      ref={containerRef}
      className="relative bg-cream text-darkText"
      style={{
        '--mx': 0,
        '--my': 0,
        height: isMobile ? '100svh' : '500vh',
      }}
    >
      <div ref={pinRef} className={`w-full ${isMobile ? 'h-[100svh]' : 'h-screen'} relative overflow-hidden bg-cream`} style={{ contain: isMobile ? 'layout style paint' : 'none' }}>

        {/* ── Ambient dust particles ───────────────────────────────────────── */}
        <div
          className="absolute inset-0 pointer-events-none z-0 overflow-hidden"
          style={{ transform: isMobile ? 'none' : 'translate3d(calc(var(--mx)*5px),calc(var(--my)*5px),0)' }}
        >
          {!isMobile && DUST_PARTICLES.map(({ id, w, left, top, delay, animClass }) => (
            <div key={id}
              className={`absolute rounded-full bg-darkText ${animClass}`}
              style={{
                width: `${w}px`, height: `${w}px`,
                left: `${left}vw`, top: `${top}vh`,
                animationDelay: `${delay}s`, opacity: 0.10,
                willChange: 'transform, opacity',
              }}
            />
          ))}
        </div>

        {/* ── Architectural mural (lazy loaded) ────────────────────────────── */}
        <div
          className="absolute inset-0 w-full h-full z-0 pointer-events-none"
          style={{ transform: isMobile ? 'none' : 'translate3d(calc(var(--mx)*9px),calc(var(--my)*9px),0)' }}
        >
          <div
            ref={artworkRef}
            data-max-opacity="0.55"
            className="absolute inset-0 w-full h-full"
            style={{ transformOrigin: 'center center', opacity: 0, transform: 'translateZ(0)' }}
          >
            <img
              ref={muralImgRef}
              alt=""
              fetchPriority="high"
              decoding="async"
              className="w-full h-full pointer-events-none mix-blend-multiply"
              style={{ objectFit: 'cover', transform: 'translateZ(0)' }}
            />
          </div>
        </div>

        {/* ── Main video frame ────────────────────────────────────────────── */}
        <div className="absolute inset-0 w-full h-full z-10 pointer-events-none">
          <div
            ref={imageFrameRef}
            className={`absolute left-1/2 ${isMobile ? "top-[41%]" : "top-1/2"} overflow-hidden pointer-events-none`}
            style={{
              width: '100vw', height: isMobile ? '100svh' : '100vh',
              borderRadius: '0px', boxShadow: 'none',
              border: '1px solid transparent',
              willChange: 'transform, opacity, border-radius',
            }}
          >
            {isMobile ? (
              /* Mobile: Use video element with scroll-based scrubbing — 3.5MB vs 43MB of frames */
              <video
                ref={videoRef}
                muted
                playsInline
                autoPlay
                loop
                preload="auto"
                className="w-full h-full object-cover object-center brightness-[1.15] contrast-[1.05]"
              >
                <source src={new URL('../assets/hero-video-opt.mp4', import.meta.url).href} type="video/mp4" />
              </video>
            ) : (
              /* Desktop: Canvas-based frame scrubbing */
              <canvas
                ref={videoRef}
                className="w-full h-full object-cover object-center brightness-[1.15] contrast-[1.05]"
              />
            )}
            <div className="absolute inset-0 bg-black/10 pointer-events-none" />
          </div>
        </div>

        {/* ── Title + CTA BELOW the video box (Responsive) ─────────────────── */}
        <div
          className="absolute inset-0 w-full h-full z-20 pointer-events-none"
          style={{ transform: isMobile ? 'none' : 'translate3d(calc(var(--mx)*2px),calc(var(--my)*2px),0)' }}
        >
          {/* Positioned below the video frame: video is at 50%/50% with 42-45vh height */}
          <div
            className="absolute left-0 w-full flex flex-col items-center text-center select-none px-4"
            style={{ top: isMobile ? '63dvh' : '77dvh' }}
          >
            {/* Warm amber halo */}
            <div
              ref={titleGlowRef}
              className="hidden md:block absolute pointer-events-none opacity-0"
              style={{
                width: isMobile ? '100vw' : '600px', height: '200px',
                left: '50%', top: '0',
                transform: 'translateX(-50%)',
                background: 'radial-gradient(ellipse, rgba(231,201,138,0.22) 0%, rgba(231,201,138,0.05) 50%, transparent 70%)',
                zIndex: 0,
              }}
            />

            {/* Title with sweep */}
            <div
              className="relative inline-block pb-4 pt-2 px-2 md:px-10 z-10 overflow-hidden"
              style={{ perspective: '800px' }}
            >
              <div
                ref={sweepRef}
                className="absolute top-0 bottom-0 pointer-events-none mix-blend-screen opacity-0"
                style={{
                  width: '280px', left: 0,
                  background: 'linear-gradient(90deg, transparent 0%, rgba(255,248,220,0.7) 35%, rgba(255,230,140,0.95) 50%, rgba(255,248,220,0.7) 65%, transparent 100%)',
                }}
              />

              <h1
                className="font-logo font-bold uppercase relative z-10 flex flex-wrap justify-center text-[#111111]"
                style={{
                  fontSize: 'clamp(30px, 6.5vw, 68px)',
                  letterSpacing: 'clamp(0.04em, 1.5vw, 0.2em)',
                  lineHeight: 1.1,
                  filter: 'drop-shadow(0 0 28px rgba(231,201,138,0.3))',
                }}
              >
                <RevealText
                  text={TITLE_STR}
                  standalone={false}
                  charClassName="svh-title-char"
                />
              </h1>

              <div
                className="svh-energy-line absolute left-[4%] right-[4%] bottom-2 h-px opacity-0 z-0"
                style={{
                  background: 'linear-gradient(90deg, transparent 0%, rgba(231,201,138,0.9) 50%, transparent 100%)',
                  boxShadow: '0 0 12px 1px rgba(231,201,138,0.6)',
                  transformOrigin: 'center center',
                  visibility: 'hidden',
                }}
              />
            </div>

            {/* Glassmorphism CTA card (Desktop & Mobile) */}
            <div
              ref={ctaBoxRef}
              className="opacity-0 mt-2 md:mt-4 flex flex-col items-center gap-4 pointer-events-auto z-20 w-[88vw] max-w-[400px]"
            >
              <div
                className="rounded-[24px] px-6 py-5 md:py-7 flex flex-col items-center gap-3 text-center w-full"
                style={{
                  background: isMobile ? 'rgba(255, 253, 248, 0.96)' : 'rgba(255, 253, 248, 0.55)',
                  backdropFilter: isMobile ? 'none' : 'blur(20px) saturate(1.4)',
                  WebkitBackdropFilter: isMobile ? 'none' : 'blur(20px) saturate(1.4)',
                  border: '1px solid rgba(181, 138, 85, 0.25)',
                  boxShadow: isMobile ? '0 4px 16px rgba(0,0,0,0.06)' : '0 8px 32px rgba(0,0,0,0.08), 0 0 0 1px rgba(255,255,255,0.3) inset',
                }}
              >
                {/* Heritage Plaque Style */}
                <p
                  className="font-sideheading font-bold uppercase tracking-[0.25em] text-[12px] md:text-[14px]"
                  style={{ color: 'rgba(27,27,27,0.7)' }}
                >
                  Since 2026
                </p>

                {/* Thin gold line */}
                <div
                  className="w-12 h-[1px] rounded-full"
                  style={{ background: 'linear-gradient(90deg, transparent, #B58A55, transparent)' }}
                />

                {/* Tagline */}
                <p
                  className="font-sideheading font-bold uppercase text-[10px] md:text-[12px] tracking-[0.2em]"
                  style={{ color: 'rgba(27,27,27,0.6)' }}
                >
                  PLAY &bull; EAT &bull; CHILL &bull; REPEAT
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Scroll Indicator */}
        <div
          ref={scrollIndicatorRef}
          className="absolute bottom-10 left-1/2 -translate-x-1/2 flex flex-col items-center justify-center pointer-events-none z-30 opacity-0"
        >
          <span className="font-sans text-[9px] tracking-extreme text-white opacity-60 mb-3 select-none">
            SCROLL
          </span>
          <div className="w-[1px] h-12 bg-white/20 relative overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-1/2 bg-white animate-scroll-line" />
          </div>
        </div>

      </div>
    </div>
  );
}
