import React, { useEffect } from 'react';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

export default function SmoothScroll({ children }) {
  useEffect(() => {
    // 1. Prevent Mobile Address Bar Resize Jerk:
    // Mobile browsers expand/collapse the address bar on scroll direction change (especially scroll up),
    // which triggers vertical-only resize events.
    // Configure ScrollTrigger to ignore mobile vertical resize and remove 'resize' from autoRefreshEvents.
    ScrollTrigger.config({
      ignoreMobileResize: true,
      autoRefreshEvents: 'visibilitychange,DOMContentLoaded,load',
    });

    // Ensure ScrollTrigger touch normalization is strictly disabled to prevent touch hijacking
    if (typeof ScrollTrigger.normalizeScroll === 'function') {
      ScrollTrigger.normalizeScroll(false);
    }

    let lastWidth = typeof window !== 'undefined' ? window.innerWidth : 0;
    const refresh = () => ScrollTrigger.refresh();

    // Only refresh ScrollTrigger if the WIDTH actually changed (e.g. orientation change or window resize).
    // This stops ScrollTrigger.refresh() from running when scrolling up in reverse on mobile.
    const handleResize = () => {
      if (window.innerWidth !== lastWidth) {
        lastWidth = window.innerWidth;
        ScrollTrigger.refresh();
      }
    };

    if (document.fonts?.ready) {
      document.fonts.ready.then(refresh);
    }

    const imgs = document.querySelectorAll('img[loading="lazy"]');
    imgs.forEach((img) => {
      if (!img.complete) img.addEventListener('load', refresh, { once: true });
    });

    window.addEventListener('resize', handleResize, { passive: true });
    window.addEventListener('orientationchange', refresh, { passive: true });

    // Only run multi-stage refresh timers on desktop (>= 768px).
    // On mobile, delayed refresh timers fire mid-touch-scroll and cause stutter.
    const timers = (typeof window !== 'undefined' && window.innerWidth >= 768)
      ? [100, 500, 1000, 2000].map((ms) => setTimeout(refresh, ms))
      : [];

    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('orientationchange', refresh);
      timers.forEach(clearTimeout);
    };
  }, []);

  useEffect(() => {
    // Strictly disable Lenis on mobile devices (< 768px) so mobile uses native
    // hardware-accelerated touch momentum without any touch scroll hijacking.
    if (typeof window !== 'undefined' && window.innerWidth < 768) {
      return;
    }

    const lenis = new Lenis({
      duration: 1.0,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      orientation: 'vertical',
      gestureOrientation: 'vertical',
      smoothWheel: true,
      smoothTouch: false,
      syncTouch: false,
      touchMultiplier: 1,
      wheelMultiplier: 1.0,
      infinite: false,
    });

    // Synchronize ScrollTrigger with Lenis on desktop
    lenis.on('scroll', ScrollTrigger.update);

    // Coordinate GSAP ticker with Lenis raf
    const updateGsap = (time) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(updateGsap);

    // Enable GSAP lag smoothing to smoothly absorb frame drops
    gsap.ticker.lagSmoothing(500, 33);

    // Expose lenis and ScrollTrigger globally
    window.__lenis = lenis;
    window.ScrollTrigger = ScrollTrigger;
    window.gsap = gsap;

    return () => {
      window.__lenis = null;
      lenis.destroy();
      gsap.ticker.remove(updateGsap);
    };
  }, []);

  // Removed redundant scroll listener on mobile:
  // On mobile without Lenis, GSAP ScrollTrigger already handles native scroll listeners directly
  // with internal tick synchronization. Calling ScrollTrigger.update() in a separate RAF caused double-fire stutter.

  return <>{children}</>;
}
