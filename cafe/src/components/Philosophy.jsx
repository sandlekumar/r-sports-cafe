import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import luxuryInterior from '../assets/tasteandplay/interior.webp';
import sketchBg from '../assets/architectural-sketch-collage.png.webp';
import RevealText from './RevealText';
import { useRevealOnScroll } from '../hooks/useRevealOnScroll';

gsap.registerPlugin(ScrollTrigger);

export default function Philosophy() {
  const sectionRef = useRef(null);
  const imageContainerRef = useRef(null);
  const imageRef = useRef(null);
  const sketchRef = useRef(null);

  const dividerRef = useRevealOnScroll();
  const brandStoryRef = useRevealOnScroll();
  const statementRef = useRevealOnScroll();
  const footerRef = useRevealOnScroll();

  const word1 = "PLAY.";
  const word2 = "EAT.";
  const word3 = "CHILL.";
  const word4 = "REPEAT.";

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const isMobileView = typeof window !== 'undefined' ? window.innerWidth < 768 : false;
    let imgObserver;
    let sketchObserver;

    // Use gsap.context for scoped cleanup â€” only THIS component's triggers are killed on unmount
    const ctx = gsap.context(() => {

      // Image Entrance: zoom out from 1.25 -> 1.0 (slow zoom)
      if (imageRef.current && imageContainerRef.current) {
        gsap.set(imageRef.current, { scale: 1.25 });
        imgObserver = new IntersectionObserver(([entry]) => {
          if (entry.isIntersecting) {
            gsap.to(imageRef.current, { scale: 1.0, duration: 2.5, ease: 'power3.out' });
            imgObserver.disconnect();
          }
        }, { threshold: 0.1, rootMargin: '100px' });
        imgObserver.observe(imageContainerRef.current);

        // Subtle parallax scroll for the image (desktop only â€” mobile GPU can't handle scrub repaints)
        if (!isMobileView) {
          gsap.to(imageRef.current, {
            yPercent: -15, ease: 'none',
            scrollTrigger: {
              trigger: imageContainerRef.current,
              start: 'top bottom', end: 'bottom top', scrub: true,
            },
          });
        }
      }

      // Sketch background: fade in on enter + slow parallax drift
      if (sketchRef.current) {
        gsap.set(sketchRef.current, { opacity: 0, y: 40 });
        sketchObserver = new IntersectionObserver(([entry]) => {
          if (entry.isIntersecting) {
            gsap.to(sketchRef.current, {
              opacity: isMobileView ? 0.25 : 0.15, y: 0, duration: 1.0, ease: 'power2.out'
            });
            sketchObserver.disconnect();
          }
        }, { threshold: 0, rootMargin: '300px' }); // trigger early
        sketchObserver.observe(section);

        if (!isMobileView) {
          gsap.to(sketchRef.current, {
            yPercent: -18, ease: 'none',
            scrollTrigger: { trigger: section, start: 'top bottom', end: 'bottom top', scrub: 1.5 },
          });
        }
      }

      // Staggered reveal for metadata, story, and footer are now handled by IntersectionObserver (useRevealOnScroll)

    }, section); // scoped to this section â€” won't kill other components' triggers

    return () => {
      ctx.revert();
      if (imgObserver) imgObserver.disconnect();
      if (sketchObserver) sketchObserver.disconnect();
    };
  }, []);

  return (
    <section
      ref={sectionRef}
      className="relative min-h-[100dvh] bg-sandalBg text-darkText py-24 md:py-48 px-6 sm:px-12 md:px-24 overflow-hidden border-t border-borderGlass flex flex-col justify-center select-none"
      id="philosophy"
    >
      {/* â”€â”€ Sketch Collage Background â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */}
      <div className="absolute inset-0 w-full h-full pointer-events-none select-none overflow-hidden z-0">
        <img
          ref={sketchRef}
          src={sketchBg}
          alt=""
          aria-hidden="true"
          decoding="async"
          data-max-opacity="0.15"
          className="absolute w-full h-[120%] object-cover object-center top-0 left-0 mix-blend-multiply"
          style={{ opacity: 0, transform: 'translateZ(0)' }}
        />
      </div>
      {/* Background Watermark Faded Text */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none select-none overflow-hidden z-0">
        <span className="font-logo font-bold text-[14vw] md:text-[10vw] text-neutral-900 opacity-[0.025] tracking-[0.08em] whitespace-nowrap">
          R SPORTS & CAFE
        </span>
      </div>

      {/* Large Decorative Quotation Mark in Background */}
      <div className="absolute -top-10 left-6 md:top-12 md:left-20 pointer-events-none select-none z-0">
        <span className="font-sans font-bold text-[180px] md:text-[500px] text-sandalAccent opacity-[0.06] md:opacity-[0.12] leading-none select-none">
          “
        </span>
      </div>

      {/* Main Grid Wrapper */}
      <div className="max-w-7xl mx-auto w-full grid grid-cols-1 lg:grid-cols-12 gap-10 md:gap-24 relative z-10 items-start">
        
        {/* Left Column (Asymmetrical 7 cols) */}
        <div className="lg:col-span-7 flex flex-col space-y-10 md:space-y-16">
          
          {/* Section Indicator */}
          <div className="space-y-4">
            <span className="font-sideheading font-bold text-[14px] md:text-[16px] tracking-[0.24em] text-sandalAccent uppercase block">
              YOUR SPORTS & CAFE DESTINATION IN THOOTHUKUDI
            </span>
            <div ref={dividerRef} className="w-24 h-[2px] bg-gradient-to-r from-sandalAccent to-transparent reveal-up" />
          </div>

          {/* Massive Editorial Typography Heading */}
          <h2 className="font-sans font-bold text-[clamp(44px,12vw,88px)] leading-[1] tracking-[-0.03em] text-darkText flex flex-col items-start uppercase">
            <div className="overflow-hidden py-1">
              <RevealText text={word1} />
            </div>
            <div className="overflow-hidden py-1 text-sandalAccent">
              <RevealText text={word2} />
            </div>
            <div className="overflow-hidden py-1">
              <RevealText text={word3} />
            </div>
            <div className="overflow-hidden py-1 text-sandalAccent">
              <RevealText text={word4} />
            </div>
          </h2>

          {/* Short Brand Story */}
          <div ref={brandStoryRef} className="reveal-up max-w-lg space-y-6" style={{ '--delay': '0.15s' }}>
            <p className="font-inter font-normal text-[18px] leading-[1.8] tracking-[-0.01em] text-darkText/80 max-w-[600px]">
              Welcome to R Sports & Cafe — where great games, good food and easy evenings come together.
            </p>
            <p className="font-inter font-normal text-[18px] leading-[1.8] tracking-[-0.01em] text-darkText/60 max-w-[600px]">
              Play with your crew. Stay for the food. End it with coffee and dessert.
            </p>
          </div>
        </div>

        {/* Right Column (Asymmetrical 5 cols, shifted layout) */}
        <div className="lg:col-span-5 flex flex-col space-y-8 lg:mt-24">
          
          {/* Luxury Interior Image Container */}
          <div 
            ref={imageContainerRef}
            className="premium-box w-full max-w-[400px] lg:max-w-none mx-auto aspect-[4/5] rounded-[32px] overflow-hidden relative group bg-neutral-200"
          >
            {/* Soft dark-warm cinematic overlay */}
            <div className="absolute inset-0 bg-[#1a1a1a]/5 mix-blend-multiply z-10 pointer-events-none" />
            <img 
              ref={imageRef}
              src={luxuryInterior}
              alt="Elite luxury sports cafe modern minimalist design interior"
              loading="lazy"
              decoding="async"
              className="w-full h-[120%] object-cover absolute top-0 left-0 will-change-transform md:scale-125 no-premium"
            />
          </div>

          {/* Short Philosophy Statement and Trust Section */}
          <div ref={statementRef} className="reveal-up premium-box p-6 md:p-8 rounded-[24px] bg-white/95 md:bg-white/40 backdrop-blur-none md:backdrop-blur-md border border-white/60 space-y-8" style={{ '--delay': '0.3s' }}>
            <div className="space-y-4">
              <p className="font-sans font-medium text-[16px] md:text-[18px] text-darkText/95 leading-relaxed">
                Located opposite Annammal College on Thiruchendur Road, Thoothukudi, R Sports & Cafe brings together a well-maintained sports turf and a premium cafe experience in one place.
              </p>
              <p className="font-sans font-medium text-[16px] md:text-[18px] text-darkText/95 leading-relaxed">
                Whether you're planning a game with friends, looking for a cafe to relax, meeting your family for dinner or celebrating something special — make it R.
              </p>
            </div>
            
            <div className="space-y-3 pt-6 border-t border-darkText/5">
              <p className="font-sans font-bold text-[18px] md:text-[20px] text-darkText">
                Loved for the Food. Remembered for the Vibe.
              </p>
              <p className="font-sans font-medium text-[14px] md:text-[16px] text-darkText/70 leading-relaxed">
                Guests love R Sports & Cafe for its food, coffee, welcoming atmosphere, friendly service and well-maintained turf.
              </p>
              <div className="flex items-center gap-3 pt-3">
                <span className="font-sans font-bold text-[24px] text-yellow-600 drop-shadow-sm">4.5 ★</span>
                <span className="font-sans font-bold text-[13px] text-darkText/60 uppercase tracking-widest bg-darkText/5 px-3 py-1 rounded-full">on Google</span>
              </div>
              <p className="font-sans font-bold text-[11px] md:text-[12px] text-darkText/40 leading-relaxed mt-4 uppercase tracking-[0.2em]">
                Great games. Great food. Great company.
              </p>
            </div>
          </div>

          {/* Est / Location Badge */}
          <div ref={footerRef} className="reveal-up pl-4 pt-2" style={{ '--delay': '0.45s' }}>
            <span className="font-inter font-medium text-[12px] tracking-[0.24em] text-neutral-400 uppercase">
              EST. 2026 · TUTICORIN
            </span>
          </div>

        </div>

      </div>
    </section>
  );
}
