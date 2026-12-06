import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

/* ─── Default Fallback Reviews (Used while fetching or when DB is empty) ───── */
const FALLBACK_REVIEWS = [
  {
    _id: 'fb-1',
    name: 'Karthik Raja',
    rating: 5,
    tag: 'Cafe Dining',
    text: 'Best ambience and mouthwatering burgers in Thoothukudi! The outdoor evening vibe with hot artisanal coffee is simply unbeatable.',
    isVerified: true,
  },
  {
    _id: 'fb-2',
    name: 'Vignesh Sundaram',
    rating: 5,
    tag: 'Turf Match',
    text: 'Top notch turf with high-intensity LED floodlights. We play our weekend 5v5 football matches here regularly and celebrate with fresh mojitos!',
    isVerified: true,
  },
  {
    _id: 'fb-3',
    name: 'Dr. Meenakshi & Family',
    rating: 5,
    tag: 'Family Celebration',
    text: 'Celebrated our daughter’s birthday party here. The hospitality, warm lighting, and delicious sizzlers made it truly memorable.',
    isVerified: true,
  },
  {
    _id: 'fb-4',
    name: 'Sneha & Friends',
    rating: 5,
    tag: 'Food & Drinks',
    text: 'Their peri peri loaded fries, caramel frappe, and pasta are extraordinary. Easily the best hangout spot in town.',
    isVerified: true,
  }
];

/* ─── Star Row Display ─────────────────────────────────────────────────────── */
const StarRow = ({ rating = 5 }) => (
  <div className="flex gap-1" aria-label={`${rating} out of 5 stars`}>
    {Array.from({ length: 5 }).map((_, i) => (
      <svg key={i} width="18" height="18" viewBox="0 0 24 24" fill="none">
        <path
          d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"
          fill={i < rating ? '#D4AF37' : 'transparent'}
          stroke={i < rating ? '#D4AF37' : 'rgba(216, 195, 165, 0.4)'}
          strokeWidth="1.5"
        />
      </svg>
    ))}
  </div>
);

/* ─── Thin gold divider ────────────────────────────────────────────────────── */
const GoldRule = ({ className = '' }) => (
  <div
    className={`h-px ${className}`}
    style={{ background: 'linear-gradient(to right, transparent, #D4AF37, transparent)' }}
  />
);

/* ─── Main Reviews Component ──────────────────────────────────────────────── */
export default function Reviews() {
  const [reviews, setReviews] = useState(FALLBACK_REVIEWS);
  const [activeIndex, setActiveIndex] = useState(0);
  const [direction, setDirection] = useState(1);

  // Review Submission Modal State
  const [showModal, setShowModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [formError, setFormError] = useState('');
  const [form, setForm] = useState({
    name: '',
    rating: 5,
    tag: 'Cafe Dining',
    text: '',
  });
  const [selectedFile, setSelectedFile] = useState(null);
  const [hoverRating, setHoverRating] = useState(0);

  // Fetch approved reviews from backend
  const fetchReviews = () => {
    const SERVER_URL = import.meta.env.VITE_SERVER_URL || '';
    fetch(SERVER_URL ? `${SERVER_URL}/api/reviews` : '/api/reviews')
      .then(res => res.json())
      .then(data => {
        const list = Array.isArray(data) ? data : (Array.isArray(data?.data) ? data.data : []);
        if (list && list.length > 0) {
          const processed = list.map(r => ({
            ...r,
            imageUrl: r.imageUrl && r.imageUrl.startsWith('/uploads') ? (SERVER_URL ? `${SERVER_URL}${r.imageUrl}` : r.imageUrl) : r.imageUrl
          }));
          setReviews(processed);
        }
      })
      .catch(err => console.error('Failed to fetch reviews:', err));
  };

  useEffect(() => {
    fetchReviews();
  }, []);

  // Auto carousel loop (7 seconds)
  useEffect(() => {
    if (reviews.length <= 1) return;
    const interval = setInterval(() => {
      setDirection(1);
      setActiveIndex((prev) => (prev + 1) % reviews.length);
    }, 7000);
    return () => clearInterval(interval);
  }, [reviews.length]);

  const currentReview = reviews[activeIndex] || reviews[0] || FALLBACK_REVIEWS[0];

  const goNext = () => {
    setDirection(1);
    setActiveIndex((prev) => (prev + 1) % reviews.length);
  };

  const goPrev = () => {
    setDirection(-1);
    setActiveIndex((prev) => (prev - 1 + reviews.length) % reviews.length);
  };

  const goTo = (i) => {
    setDirection(i > activeIndex ? 1 : -1);
    setActiveIndex(i);
  };

  // Card slide animations
  const cardVariants = {
    enter: (custom) => ({ 
      opacity: 0, 
      x: custom.d > 0 ? 35 : -35,
      scale: 0.98,
    }),
    center: { opacity: 1, x: 0, scale: 1 },
    exit: (custom) => ({ 
      opacity: 0, 
      x: custom.d > 0 ? -35 : 35,
      scale: 0.98,
    }),
  };

  // Handle customer review submission
  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!form.name || form.name.trim().length < 2) {
      setFormError('Please enter your name (minimum 2 characters).');
      return;
    }
    if (!form.text || form.text.trim().length < 5) {
      setFormError('Please share at least a few words about your experience.');
      return;
    }

    setSubmitting(true);
    setFormError('');

    try {
      const formData = new FormData();
      formData.append('name', form.name.trim());
      formData.append('rating', form.rating);
      formData.append('tag', form.tag);
      formData.append('text', form.text.trim());
      if (selectedFile) {
        formData.append('image', selectedFile);
      }

      const SERVER_URL = import.meta.env.VITE_SERVER_URL || '';
      const res = await fetch(SERVER_URL ? `${SERVER_URL}/api/reviews/submit` : '/api/reviews/submit', {
        method: 'POST',
        body: formData,
      });

      const data = await res.json();
      if (res.ok && data.success) {
        setIsSubmitted(true);
      } else {
        setFormError(data.error?.message || 'Failed to submit review. Please try again.');
      }
    } catch (err) {
      console.error('Error submitting review:', err);
      setFormError('Network connection issue. Please try again in a moment.');
    } finally {
      setSubmitting(false);
    }
  };

  const resetModal = () => {
    setShowModal(false);
    setIsSubmitted(false);
    setFormError('');
    setForm({ name: '', rating: 5, tag: 'Cafe Dining', text: '' });
    setSelectedFile(null);
  };

  const ratingDescriptions = {
    5: '⭐⭐⭐⭐⭐ Outstanding Experience!',
    4: '⭐⭐⭐⭐ Very Good Experience',
    3: '⭐⭐⭐ Good, Met Expectations',
    2: '⭐⭐ Needs Improvement',
    1: '⭐ Disappointed'
  };

  return (
    <section
      id="reviews"
      className="relative overflow-hidden"
      style={{ background: '#F7F3EC' }}
    >
      {/* Subtle top border */}
      <div className="absolute top-0 left-0 right-0 h-px" style={{ background: 'rgba(17,17,17,0.10)' }} />

      {/* Faint watermark */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none select-none overflow-hidden z-0">
        <span
          className="font-logo font-bold uppercase whitespace-nowrap"
          style={{
            fontSize: '13vw',
            color: '#1A1A1A',
            opacity: 0.02,
            letterSpacing: '0.08em',
          }}
        >
          R SPORTS &amp; CAFE
        </span>
      </div>

      {/* Decorative background quote mark */}
      <div
        className="absolute pointer-events-none select-none z-0"
        style={{ top: '-40px', left: '4%', opacity: 0.05 }}
      >
        <span
          style={{
            fontSize: 'clamp(200px, 28vw, 400px)',
            color: '#D4AF37',
            fontFamily: 'Georgia, serif',
            lineHeight: 1,
          }}
        >
          "
        </span>
      </div>

      <div className="relative z-10 max-w-[1400px] mx-auto px-5 sm:px-10 lg:px-20 py-20 md:py-32">

        {/* ─── Section Header ─── */}
        <motion.div
          className="mb-14 md:mb-20 flex flex-col md:flex-row md:items-end justify-between gap-8"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.7 }}
        >
          <div>
            <div className="flex items-center gap-3 mb-4">
              <span
                className="block font-sideheading font-bold tracking-[0.24em] uppercase text-[14px] md:text-[15px]"
                style={{ color: '#D8C3A5' }}
              >
                Customer Testimonials
              </span>
              <div className="flex items-center gap-1.5 bg-white px-2.5 py-1 rounded-full shadow-sm border border-black/5">
                <svg width="14" height="14" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                  <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                  <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                  <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
                  <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
                </svg>
                <span className="text-[11px] font-sans font-bold text-gray-800 tracking-wide">Rating 4.9</span>
              </div>
            </div>
            <div className="w-12 h-px" style={{ background: 'rgba(212,175,55,0.5)' }} />
            <h2
              className="mt-5 font-sans font-bold leading-[1.05] uppercase"
              style={{
                fontSize: 'clamp(28px, 5vw, 60px)',
                color: '#111111',
                letterSpacing: '0.02em',
              }}
            >
              What Our Guests<br />Are Saying
            </h2>
            <p
              className="mt-4 text-[15px] sm:text-[16px] leading-relaxed max-w-xl font-inter"
              style={{ color: '#8A8578' }}
            >
              Authentic stories and experiences from our community of players, foodies, and families.
            </p>
          </div>
          
          {/* Action CTAs */}
          <div className="flex flex-wrap items-center gap-3">
            {/* Primary CTA: Share Review Directly on Website */}
            <button
              onClick={() => {
                resetModal();
                setShowModal(true);
              }}
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full font-sans font-bold text-[12px] md:text-[13px] tracking-widest uppercase transition-all duration-300 hover:scale-105 shadow-md cursor-pointer group"
              style={{
                background: 'linear-gradient(135deg, #121214 0%, #0A0A0A 100%)',
                color: '#D4AF37',
                border: '1px solid rgba(212, 175, 55, 0.45)',
                boxShadow: '0 8px 24px rgba(0,0,0,0.18)'
              }}
            >
              <span className="text-[14px] group-hover:rotate-12 transition-transform">✍️</span>
              Share Your Experience
            </button>

            {/* Secondary CTA: Google Review Link */}
            <a
              href="https://www.google.com/maps/place/R+SPORTS+%26+CAFE/@8.785908,78.138281,17z/data=!3m1!4b1!4m6!3m5!1s0x3b03ef5a831e4fcb:0x6d5a035b4757c634!8m2!3d8.7859027!4d78.1408559!16s%2Fg%2F11nhm7b7hs?entry=ttu&g_ep=EgoyMDI2MDkyMS4wIKXMDSoASAFQAw%3D%3D"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full font-sans font-bold text-[12px] md:text-[13px] tracking-widest uppercase transition-all hover:scale-105 border border-black/10 bg-white text-gray-800 shadow-sm hover:shadow-md"
            >
              <svg width="15" height="15" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
                <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
              </svg>
              Google Maps
            </a>
          </div>
        </motion.div>

        {/* ─── Main Review Slider ─── */}
        <motion.div 
          className="max-w-[700px] md:max-w-[950px] lg:max-w-[1050px] mx-auto w-full relative z-10"
          initial={{ opacity: 0, y: 40 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.8, ease: "easeOut" }}
        >
          {/* Card Frame */}
          <div className="relative w-full min-h-[480px] md:h-[420px] lg:h-[450px] flex items-center justify-center">
            <AnimatePresence mode="wait" custom={{ d: direction, i: activeIndex }}>
              <motion.div
                key={`review-${activeIndex}-${currentReview._id || activeIndex}`}
                custom={{ d: direction, i: activeIndex }}
                variants={cardVariants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                className="premium-box absolute inset-0 w-full h-full flex flex-col md:flex-row rounded-[24px] border border-[#D4AF37]/25 overflow-hidden bg-[#0A0A0A] shadow-[0_20px_50px_rgba(0,0,0,0.45)]"
              >
                {/* Left Side: Photo OR Monogram Card */}
                <div 
                  className="w-full h-[45%] md:w-[42%] md:h-full p-6 sm:p-8 flex items-center justify-center relative border-b md:border-b-0 md:border-r border-[#D4AF37]/15" 
                  style={{ background: 'linear-gradient(135deg, #050505 0%, #121214 100%)' }}
                >
                  <div className="absolute inset-0 bg-[#D4AF37]/5 mix-blend-overlay pointer-events-none" />

                  {currentReview.imageUrl ? (
                    <img
                      src={currentReview.imageUrl}
                      alt={currentReview.name}
                      loading="lazy"
                      decoding="async"
                      className="no-premium w-full h-full object-contain filter drop-shadow-[0_15px_30px_rgba(0,0,0,0.8)] scale-[1.02]"
                    />
                  ) : (
                    /* Elegant Luxury Monogram Avatar */
                    <div className="flex flex-col items-center justify-center text-center p-4">
                      <div className="w-20 h-20 md:w-28 md:h-28 rounded-full border-2 border-[#D4AF37]/50 flex items-center justify-center bg-gradient-to-br from-[#1F1912] to-[#0A0A0A] shadow-[0_0_35px_rgba(212,175,55,0.2)] mb-3 relative">
                        <span className="font-serif text-[34px] md:text-[46px] font-bold text-[#D4AF37] select-none">
                          {currentReview.name ? currentReview.name.charAt(0).toUpperCase() : 'R'}
                        </span>
                        <div className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-[#0A0A0A] border border-[#D4AF37]/70 flex items-center justify-center text-emerald-400 text-xs shadow-md">
                          ✓
                        </div>
                      </div>
                      <span className="font-sans text-[11px] font-bold tracking-[0.22em] uppercase text-[#D8C3A5]">
                        {currentReview.tag || 'Verified Guest'}
                      </span>
                      <div className="flex gap-1 mt-2 text-[#D4AF37]">
                        {Array.from({ length: currentReview.rating || 5 }).map((_, i) => (
                          <span key={i} className="text-xs">★</span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
                
                {/* Right Side: Text, Stars, Tag & Reviewer Identity */}
                <div className="w-full h-[55%] md:w-[58%] md:h-full bg-gradient-to-br from-[#121214] via-[#0E0E10] to-[#08080A] flex flex-col justify-between p-6 sm:p-10 md:p-12 text-center md:text-left relative z-10 overflow-y-auto">
                  {/* Top line with tag & verified badge */}
                  <div>
                    <div className="flex items-center justify-center md:justify-start gap-3 mb-4">
                      <span
                        className="inline-block font-sans text-[10px] font-bold tracking-[0.2em] uppercase px-3 py-1 rounded-sm"
                        style={{
                          background: 'rgba(212, 175, 55, 0.12)',
                          color: '#D4AF37',
                          border: '1px solid rgba(212, 175, 55, 0.35)',
                        }}
                      >
                        {currentReview.tag || 'Guest Review'}
                      </span>
                      <span className="font-inter text-[11px] font-medium text-emerald-400 flex items-center gap-1">
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                          <polyline points="20 6 9 17 4 12" />
                        </svg>
                        Verified Experience
                      </span>
                    </div>

                    {/* Review text */}
                    <p 
                      className="font-inter text-[15px] sm:text-[17px] md:text-[19px] text-[#EFE7DB] mb-6 line-clamp-4 leading-relaxed tracking-wide italic"
                    >
                      "{currentReview.text}"
                    </p>
                  </div>
                  
                  {/* Bottom line: Star rating & Customer Name */}
                  <div className="pt-4 border-t border-[#D4AF37]/15 flex flex-col md:flex-row items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <StarRow rating={currentReview.rating || 5} />
                      <span className="font-inter text-[12px] font-bold text-white/50 hidden sm:inline">
                        ({currentReview.rating || 5}.0)
                      </span>
                    </div>
                    <span className="font-sans font-bold text-[#D4AF37] text-[13px] sm:text-[14px] uppercase tracking-[0.15em] filter drop-shadow-[0_0_8px_rgba(212,175,55,0.25)]">
                      {currentReview.name}
                    </span>
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* ─── Navigation Buttons & Indicators ─── */}
          <div className="flex items-center justify-between mt-8 w-full px-2 md:px-0">
            {/* Prev */}
            <button
              onClick={goPrev}
              aria-label="Previous review"
              className="flex items-center justify-center w-11 h-11 rounded-full transition-all duration-200 cursor-pointer"
              style={{
                background: 'transparent',
                border: '1px solid rgba(17,17,17,0.2)',
              }}
              onMouseEnter={e => { e.currentTarget.style.borderColor = '#D4AF37'; e.currentTarget.style.background = 'rgba(212,175,55,0.08)'; }}
              onMouseLeave={e => { e.currentTarget.style.borderColor = 'rgba(17,17,17,0.2)'; e.currentTarget.style.background = 'transparent'; }}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#8A8578" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M15 18l-6-6 6-6" />
              </svg>
            </button>

            {/* Dot indicators */}
            <div className="flex items-center gap-2">
              {reviews.map((_, i) => (
                <button
                  key={i}
                  className="no-premium"
                  onClick={() => goTo(i)}
                  aria-label={`Review ${i + 1}`}
                  style={{
                    width: i === activeIndex ? '28px' : '7px',
                    height: '7px',
                    borderRadius: '9999px',
                    background: i === activeIndex ? '#D4AF37' : 'rgba(17,17,17,0.2)',
                    border: 'none',
                    cursor: 'pointer',
                    transition: 'all 0.35s cubic-bezier(0.22, 1, 0.36, 1)',
                  }}
                />
              ))}
            </div>

            {/* Next */}
            <button
              onClick={goNext}
              aria-label="Next review"
              className="flex items-center justify-center w-11 h-11 rounded-full transition-all duration-200 cursor-pointer"
              style={{
                background: '#111111',
                border: '1px solid #111111',
              }}
              onMouseEnter={e => { e.currentTarget.style.background = '#D4AF37'; e.currentTarget.style.borderColor = '#D4AF37'; }}
              onMouseLeave={e => { e.currentTarget.style.background = '#111111'; e.currentTarget.style.borderColor = '#111111'; }}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M9 18l6-6-6-6" />
              </svg>
            </button>
          </div>
        </motion.div>

        {/* ─── Bottom Stats Bar ─── */}
        <div className="mt-20 md:mt-28">
          <GoldRule className="mb-12" />
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-8 sm:gap-0 sm:divide-x divide-[rgba(17,17,17,0.10)]">
            {[
              { value: '500+', label: 'Delighted Guests' },
              { value: '4.9 / 5', label: 'Average Rating' },
              { value: '100%', label: 'Halal Certified Quality' },
            ].map((stat, i) => (
              <motion.div
                key={i}
                className="sm:px-10 first:pl-0 last:pr-0 text-center sm:text-left"
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.6, delay: i * 0.12 }}
              >
                <p
                  className="font-sans font-bold mb-1"
                  style={{
                    fontSize: 'clamp(28px, 4vw, 40px)',
                    color: '#111111',
                    letterSpacing: '-0.02em',
                  }}
                >
                  {stat.value}
                </p>
                <p
                  className="font-sans text-[12px] sm:text-[13px] font-medium tracking-[0.18em] uppercase"
                  style={{ color: '#8A8578' }}
                >
                  {stat.label}
                </p>
                <div
                  className="mt-3 h-px w-8 mx-auto sm:mx-0"
                  style={{ background: '#D4AF37', opacity: 0.6 }}
                />
              </motion.div>
            ))}
          </div>
        </div>
      </div>

      {/* Subtle bottom border */}
      <div className="absolute bottom-0 left-0 right-0 h-px" style={{ background: 'rgba(17,17,17,0.10)' }} />

      {/* ─── CUSTOMER REVIEW SUBMISSION MODAL (Styled matching Booking & Site Theme) ─── */}
      <AnimatePresence>
        {showModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
            {/* Dark Blur Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={resetModal}
              className="fixed inset-0 bg-[#0A0A0A]/85 backdrop-blur-md cursor-pointer"
            />

            {/* Modal Content - Mirrors Booking.jsx Luxury Glassmorphic Design */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
              className="relative w-full max-w-lg rounded-[20px] xs:rounded-[24px] sm:rounded-[32px] p-6 sm:p-8 md:p-10 text-white z-10 overflow-hidden"
              style={{
                background: '#121214',
                border: '1px solid rgba(255, 255, 255, 0.10)',
                boxShadow: '0 25px 60px rgba(0,0,0,0.7), 0 0 40px rgba(212,175,55,0.08)'
              }}
            >
              {/* Close Button */}
              <button
                onClick={resetModal}
                className="absolute top-5 right-5 sm:top-7 sm:right-7 w-9 h-9 rounded-full flex items-center justify-center text-white/60 hover:text-white bg-white/[0.05] hover:bg-white/[0.12] border border-white/10 transition-all cursor-pointer"
                aria-label="Close modal"
              >
                ✕
              </button>

              {!isSubmitted ? (
                /* Submit Form */
                <form onSubmit={handleSubmitReview} className="space-y-5 sm:space-y-6">
                  <div>
                    <span className="font-sideheading font-bold text-[13px] md:text-[14px] uppercase tracking-[0.24em] text-[#D8C3A5] block mb-1">
                      Guest Testimonial
                    </span>
                    <h3 className="font-sans font-bold text-2xl md:text-3xl uppercase tracking-wider text-white">
                      Share Your Experience
                    </h3>
                    <p className="font-inter text-[13px] sm:text-[14px] text-white/60 mt-1.5 leading-relaxed">
                      We value your honest feedback. Your review helps us continue delivering premier sports and dining in Thoothukudi!
                    </p>
                  </div>

                  {/* Interactive Star Picker */}
                  <div className="bg-white/[0.03] border border-white/10 rounded-2xl p-4 text-center">
                    <label className="block font-sans text-[11px] font-semibold tracking-[0.15em] text-white/60 uppercase mb-2">
                      RATE YOUR VISIT
                    </label>
                    <div className="flex items-center justify-center gap-2 mb-2">
                      {[1, 2, 3, 4, 5].map((star) => {
                        const current = hoverRating || form.rating;
                        const isFilled = star <= current;
                        return (
                          <button
                            key={star}
                            type="button"
                            onClick={() => setForm({ ...form, rating: star })}
                            onMouseEnter={() => setHoverRating(star)}
                            onMouseLeave={() => setHoverRating(0)}
                            className="p-1 text-[28px] transition-transform hover:scale-125 cursor-pointer focus:outline-none"
                            style={{ color: isFilled ? '#D4AF37' : 'rgba(255,255,255,0.18)' }}
                          >
                            ★
                          </button>
                        );
                      })}
                    </div>
                    <span className="font-inter text-[13px] font-semibold tracking-wide text-[#D4AF37]">
                      {ratingDescriptions[hoverRating || form.rating]}
                    </span>
                  </div>

                  {/* Experience Category Pills */}
                  <div>
                    <label className="block font-sans text-[11px] font-semibold tracking-[0.15em] text-white/60 uppercase mb-2 ml-1">
                      EXPERIENCE CATEGORY
                    </label>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {[
                        { id: 'Cafe Dining', label: '☕ Cafe Dining' },
                        { id: 'Turf Match', label: '⚽ Turf Sports' },
                        { id: 'Family Celebration', label: '🎉 Celebration' },
                        { id: 'Food & Drinks', label: '🍔 Food & Desserts' },
                      ].map((item) => {
                        const isSelected = form.tag === item.id;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => setForm({ ...form, tag: item.id })}
                            className={`py-2.5 px-2 rounded-xl text-[11px] font-sans font-bold uppercase tracking-wider transition-all duration-300 cursor-pointer ${
                              isSelected
                                ? 'bg-[#D4AF37]/15 border border-[#D4AF37] text-[#D4AF37]'
                                : 'bg-white/[0.03] border border-white/10 text-white/60 hover:text-white hover:border-white/20'
                            }`}
                          >
                            {item.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Name Input */}
                  <div className="flex flex-col">
                    <label className="font-sans text-[11px] font-semibold tracking-[0.15em] text-white/60 uppercase mb-2 ml-1">
                      FULL NAME *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Enter your name"
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      className="w-full bg-white/[0.03] border border-white/10 rounded-xl px-5 py-3.5 sm:py-4 text-[14px] sm:text-[15px] font-sans text-white placeholder-white/25 focus:outline-none focus:border-[#D4AF37]/60 focus:bg-white/[0.06] transition-all duration-300"
                    />
                  </div>

                  {/* Review Text */}
                  <div className="flex flex-col">
                    <label className="font-sans text-[11px] font-semibold tracking-[0.15em] text-white/60 uppercase mb-2 ml-1">
                      YOUR REVIEW *
                    </label>
                    <textarea
                      required
                      rows={3}
                      placeholder="What did you enjoy most? E.g. food taste, turf floodlights, customer hospitality..."
                      value={form.text}
                      onChange={(e) => setForm({ ...form, text: e.target.value })}
                      className="w-full bg-white/[0.03] border border-white/10 rounded-xl px-5 py-3.5 sm:py-4 text-[14px] sm:text-[15px] font-sans text-white placeholder-white/25 focus:outline-none focus:border-[#D4AF37]/60 focus:bg-white/[0.06] transition-all duration-300 resize-none leading-relaxed"
                    />
                  </div>

                  {/* Photo Upload (Optional) */}
                  <div className="flex flex-col">
                    <label className="font-sans text-[11px] font-semibold tracking-[0.15em] text-white/60 uppercase mb-2 ml-1">
                      ATTACH PHOTO (OPTIONAL)
                    </label>
                    <div className="flex items-center gap-3">
                      <label className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/[0.03] hover:bg-white/[0.08] border border-white/10 text-[12px] font-sans font-semibold text-white/80 cursor-pointer transition-all duration-300">
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
                          <circle cx="8.5" cy="8.5" r="1.5"/>
                          <polyline points="21 15 16 10 5 21"/>
                        </svg>
                        <span>{selectedFile ? 'Change Photo' : 'Upload Photo'}</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                          className="hidden"
                        />
                      </label>
                      {selectedFile && (
                        <div className="flex items-center gap-2 text-[12px] font-inter text-[#D4AF37] bg-[#D4AF37]/10 px-3 py-1.5 rounded-xl border border-[#D4AF37]/30">
                          <span className="truncate max-w-[160px]">{selectedFile.name}</span>
                          <button
                            type="button"
                            onClick={() => setSelectedFile(null)}
                            className="text-white/60 hover:text-white cursor-pointer ml-1"
                          >
                            ✕
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Form Error */}
                  {formError && (
                    <div className="p-3.5 rounded-xl bg-red-950/40 border border-red-500/40 text-red-300 text-[13px] font-inter">
                      {formError}
                    </div>
                  )}

                  {/* Submit Button (Identical to Booking.jsx gradient button) */}
                  <div className="pt-2">
                    <button
                      type="submit"
                      disabled={submitting}
                      className="relative w-full py-4 sm:py-4.5 font-sans text-[13px] sm:text-[14px] font-bold tracking-[0.15em] uppercase rounded-xl overflow-hidden group transition-all duration-500 hover:shadow-[0_10px_30px_rgba(212,175,55,0.25)] text-[#111111] cursor-pointer disabled:opacity-50"
                      style={{ background: 'linear-gradient(135deg, #D4AF37 0%, #F5E6A3 50%, #D4AF37 100%)' }}
                    >
                      <span className="relative z-10 flex items-center justify-center gap-2">
                        {submitting ? (
                          <>
                            <span className="w-4 h-4 border-2 border-black border-t-transparent rounded-full animate-spin" />
                            SUBMITTING...
                          </>
                        ) : (
                          <>
                            SUBMIT REVIEW
                            <svg className="w-4 h-4 transform group-hover:translate-x-1 transition-transform duration-300" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                              <line x1="5" y1="12" x2="19" y2="12"/>
                              <polyline points="12 5 19 12 12 19"/>
                            </svg>
                          </>
                        )}
                      </span>
                    </button>
                    <p className="text-center font-inter text-[11px] text-white/40 mt-2.5">
                      Reviews are verified by our team before appearing live.
                    </p>
                  </div>
                </form>
              ) : (
                /* Success Confirmation Screen (Identical to Booking.jsx success card) */
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1, transition: { duration: 0.4 } }}
                  className="py-10 text-center flex flex-col items-center justify-center space-y-4"
                >
                  <div className="w-16 h-16 rounded-full border border-[#D4AF37]/40 bg-[#D4AF37]/10 flex items-center justify-center mb-2">
                    <svg className="w-8 h-8 text-[#D4AF37]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                    </svg>
                  </div>
                  <h3 className="font-sans font-bold text-2xl md:text-3xl uppercase tracking-wider text-white">
                    Review Received.
                  </h3>
                  <p className="font-inter text-[14px] sm:text-[15px] text-white/60 max-w-[320px] leading-relaxed">
                    Thank you, <strong className="text-white font-semibold">{form.name}</strong>! Our team is reviewing your testimonial and will feature it on the website shortly.
                  </p>
                  <div className="pt-4">
                    <button
                      onClick={resetModal}
                      className="px-8 py-3 rounded-xl font-sans font-bold uppercase tracking-[0.15em] text-[12px] bg-white/10 hover:bg-white/20 text-white transition-all duration-300 cursor-pointer border border-white/15"
                    >
                      Close
                    </button>
                  </div>
                </motion.div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </section>
  );
}
