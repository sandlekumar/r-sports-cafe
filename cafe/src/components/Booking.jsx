import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link } from 'react-router-dom';
import { trackEvent } from '../utils/analytics';
import { apiClient } from '../services/apiClient';
import { useRevealOnScroll } from '../hooks/useRevealOnScroll';

import bgImage from '../assets/tasteandplay/hero.webp';

export default function Booking() {
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    email: '',
    service: 'Cricket/Football Turf Booking',
    date: '',
    time: '',
  });
  
  const [focusedField, setFocusedField] = useState(null);
  const [isSubmitted, setIsSubmitted] = useState(false);
  
  const sectionRef = useRef(null);
  
  const titleRef = useRevealOnScroll();
  const textRef = useRevealOnScroll();
  const locationDividerRef = useRevealOnScroll();
  const addressRef = useRevealOnScroll();
  const formColRef = useRevealOnScroll();

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await apiClient('/bookings', {
        method: 'POST',
        body: JSON.stringify(formData),
      });
      
      setIsSubmitted(true);
      setTimeout(() => {
        setIsSubmitted(false);
        setFormData({ name: '', phone: '', email: '', service: 'Cricket/Football Turf Booking', date: '', time: '' });
        
        // Track Form Submission (Booking Completed / Event Enquiry)
        if (formData.service === 'Events Booking') {
          trackEvent('Event Enquiry', 'Form Submission', 'Booking Section');
        } else {
          trackEvent('Booking Completed', 'Form Submission', `Service: ${formData.service}`);
        }
      }, 4000);
    } catch (error) {
      console.error('Booking error:', error);
      alert('There was an error submitting your request. Please try again.');
    }
  };

  return (
    <section 
      ref={sectionRef}
      className="relative w-full min-h-[90svh] md:min-h-[90vh] flex items-center justify-center py-16 xs:py-20 sm:py-24 md:py-32 px-4 xs:px-5 sm:px-6 md:px-16 overflow-hidden bg-[#0A0A0A]"
      id="booking"
    >
      {/* Aesthetic Background */}
      <div className="absolute inset-0 z-0">
        <img src={bgImage} alt="Luxury Interior" loading="lazy" decoding="async" className="w-full h-full object-cover" style={{ filter: 'brightness(0.35) contrast(1.15) sepia(0.1)' }} />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0A0A0A] via-transparent to-[#0A0A0A] opacity-90" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0A0A0A] via-transparent to-transparent opacity-80" />
      </div>

      <div className="relative z-10 w-full max-w-7xl mx-auto flex flex-col lg:flex-row gap-10 xs:gap-12 sm:gap-16 lg:gap-24 items-center">
        
        {/* Left Side: Aesthetic Typography */}
        <div className="lg:w-1/2 text-white">
          <div ref={titleRef} className="mb-8 reveal-up" style={{ '--delay': '0s' }}>
            <span className="font-sideheading font-bold text-[14px] md:text-[16px] tracking-[0.24em] text-[#D4AF37] mb-6 block uppercase">
              YOUR TABLE. YOUR TIME.
            </span>
            <h2 className="font-sans font-bold text-[clamp(32px,9vw,72px)] text-white leading-[0.95] tracking-[-0.03em] uppercase">
              Make<br />It R.
            </h2>
          </div>
          <div ref={textRef} className="reveal-up font-inter font-normal text-[16px] md:text-[18px] text-white/60 tracking-[-0.01em] leading-[1.8] max-w-md space-y-4" style={{ '--delay': '0.15s' }}>
            <p><strong>What's Your Plan Today?</strong></p>
            <p className="text-[15px] space-y-1">
              <span className="block"><strong>A game?</strong> <Link to="/turf" className="text-[#D4AF37] hover:underline underline-offset-4 ml-1 inline-flex items-center gap-1 transition-colors hover:text-white">Book the turf &rarr;</Link></span>
              <span className="block"><strong>A meal?</strong> <Link to="/book-table" className="text-[#D4AF37] hover:underline underline-offset-4 ml-1 inline-flex items-center gap-1 transition-colors hover:text-white">Reserve your table &rarr;</Link></span>
              <span className="block"><strong>A celebration?</strong> <Link to="/events" className="text-[#D4AF37] hover:underline underline-offset-4 ml-1 inline-flex items-center gap-1 transition-colors hover:text-white">Plan it with us &rarr;</Link></span>
            </p>
            <p>Reserve your table before you arrive and spend less time waiting and more time enjoying the moment.</p>
          </div>
          <div ref={locationDividerRef} className="mt-12 flex items-center gap-4 reveal-up" style={{ '--delay': '0.3s' }}>
            <div className="w-12 h-[1px] bg-gradient-to-r from-[#D4AF37] to-transparent" />
            <span className="font-sideheading font-bold text-[13px] md:text-[14px] tracking-[0.2em] text-[#D4AF37] uppercase">
              Find Us in Thoothukudi
            </span>
          </div>
          <div ref={addressRef} className="mt-8 reveal-up" style={{ '--delay': '0.45s' }}>
            <p className="font-inter text-white text-[14px] leading-relaxed mb-6 opacity-80">
              <strong className="font-logo font-bold text-white text-[16px] tracking-wider">R SPORTS & CAFE</strong><br/>
              Annammal College Opposite,<br/>
              Thiruchendur Road,<br/>
              Thoothukudi,<br/>
              Tamil Nadu – 628003<br/>
              <span className="text-[#D4AF37] mt-2 block">Cafe & Table Booking: +91 73585 85151</span>
              <span className="text-[#D4AF37] mt-1 block">Turf Booking: +91 78454 57171</span>
            </p>
            <div className="flex items-center gap-6 md:gap-8">
              <a 
                href="tel:+917358585151" 
                onClick={() => trackEvent('Phone Call Click', 'Contact', 'Booking Section')}
                className="text-center cursor-pointer hover:opacity-80 transition-opacity"
              >
                <span className="block font-sans font-bold text-[14px] md:text-[16px] text-white uppercase tracking-wider">Call Now</span>
              </a>
              <div className="w-[1px] h-8 bg-white/10" />
              <a 
                href="https://wa.me/917358585151"
                target="_blank" rel="noopener noreferrer"
                onClick={() => trackEvent('WhatsApp Click', 'Contact', 'Booking Section')}
                className="text-center cursor-pointer hover:opacity-80 transition-opacity"
              >
                <span className="block font-sans font-bold text-[14px] md:text-[16px] text-white uppercase tracking-wider">WhatsApp</span>
              </a>
              <div className="w-[1px] h-8 bg-white/10" />
              <a 
                href="https://www.google.com/maps/place/R+SPORTS+%26+CAFE/@8.7912405,78.1450406,15z/data=!4m6!3m5!1s0x3b03ef5a831e4fcb:0x6d5a035b4757c634!8m2!3d8.7859027!4d78.1408559!16s%2Fg%2F11nhm7b7hs"
                target="_blank" rel="noopener noreferrer"
                onClick={() => trackEvent('Directions Click', 'Contact', 'Booking Section')}
                className="text-center cursor-pointer hover:opacity-80 transition-opacity"
              >
                <span className="block font-sans font-bold text-[14px] md:text-[16px] text-white uppercase tracking-wider">Directions</span>
              </a>
            </div>
          </div>
        </div>

        {/* Right Side: Glassmorphic Form */}
        <div ref={formColRef} className="lg:w-1/2 w-full relative reveal-up" style={{ '--delay': '0.6s' }}>
          <div className="relative z-10 bg-[#121214]/95 md:bg-white/5 backdrop-blur-none md:backdrop-blur-xl border border-white/10 rounded-[20px] xs:rounded-[24px] sm:rounded-[32px] p-5 xs:p-6 sm:p-8 md:p-12 shadow-[0_20px_40px_rgba(0,0,0,0.3)]">
            <AnimatePresence mode="wait">
              {!isSubmitted ? (
                <motion.form 
                  key="booking-form"
                  onSubmit={handleSubmit}
                  className="space-y-5 sm:space-y-6"
                  initial={{ opacity: 1 }}
                  exit={{ opacity: 0, y: -20, transition: { duration: 0.4 } }}
                >
                  {/* Name field */}
                  <div className="flex flex-col">
                    <label className="font-sans text-[11px] font-semibold tracking-[0.15em] text-white/60 uppercase mb-2 ml-1">
                      FULL NAME
                    </label>
                    <input 
                      type="text" name="name" required value={formData.name} onChange={handleInputChange}
                      placeholder="Enter your name"
                      className="w-full bg-white/[0.03] border border-white/10 rounded-xl px-5 py-3.5 sm:py-4 text-[15px] sm:text-[16px] font-sans text-white placeholder-white/20 focus:outline-none focus:border-[#D4AF37]/60 focus:bg-white/[0.06] transition-all duration-300"
                    />
                  </div>

                  {/* Phone & Email fields */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 sm:gap-6">
                    <div className="flex flex-col">
                      <label className="font-sans text-[11px] font-semibold tracking-[0.15em] text-white/60 uppercase mb-2 ml-1">
                        MOBILE NUMBER
                      </label>
                      <input 
                        type="tel" name="phone" required value={formData.phone} onChange={handleInputChange}
                        placeholder="10-digit mobile"
                        maxLength="10"
                        className="w-full bg-white/[0.03] border border-white/10 rounded-xl px-5 py-3.5 sm:py-4 text-[15px] sm:text-[16px] font-sans text-white placeholder-white/20 focus:outline-none focus:border-[#D4AF37]/60 focus:bg-white/[0.06] transition-all duration-300"
                      />
                    </div>
                    <div className="flex flex-col">
                      <label className="font-sans text-[11px] font-semibold tracking-[0.15em] text-white/60 uppercase mb-2 ml-1">
                        EMAIL ADDRESS
                      </label>
                      <input 
                        type="email" name="email" required value={formData.email} onChange={handleInputChange}
                        placeholder="Enter your email"
                        className="w-full bg-white/[0.03] border border-white/10 rounded-xl px-5 py-3.5 sm:py-4 text-[15px] sm:text-[16px] font-sans text-white placeholder-white/20 focus:outline-none focus:border-[#D4AF37]/60 focus:bg-white/[0.06] transition-all duration-300"
                      />
                    </div>
                  </div>

                  {/* Service selection */}
                  <div className="flex flex-col">
                    <label className="font-sans text-[11px] font-semibold tracking-[0.15em] text-white/60 uppercase mb-2 ml-1">
                      SELECT SERVICE
                    </label>
                    <div className="relative">
                      <select 
                        name="service" value={formData.service} onChange={handleInputChange}
                        className="w-full bg-white/[0.03] border border-white/10 rounded-xl px-5 py-3.5 sm:py-4 text-[15px] sm:text-[16px] font-sans text-white focus:outline-none focus:border-[#D4AF37]/60 focus:bg-white/[0.06] transition-all duration-300 appearance-none cursor-pointer"
                      >
                        <option value="Cricket/Football Turf Booking" className="bg-[#111] text-white">Cricket/Football Turf Booking</option>
                        <option value="Pickleball Court Booking" className="bg-[#111] text-white">Pickleball Court Booking</option>
                        <option value="Cricket Coaching" className="bg-[#111] text-white">Cricket Coaching</option>
                        <option value="Pickleball Coaching" className="bg-[#111] text-white">Pickleball Coaching</option>
                        <option value="Cafe Table Booking" className="bg-[#111] text-white">Cafe Table Booking</option>
                        <option value="Events Booking" className="bg-[#111] text-white">Events Booking</option>
                        <option value="Other Enquiries" className="bg-[#111] text-white">Other Enquiries</option>
                      </select>
                      <div className="absolute right-5 top-1/2 -translate-y-1/2 pointer-events-none text-white/50">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" /></svg>
                      </div>
                    </div>
                  </div>

                  {/* Date & Time */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 sm:gap-6">
                    <div className="flex flex-col">
                      <label className="font-sans text-[11px] font-semibold tracking-[0.15em] text-white/60 uppercase mb-2 ml-1">
                        DATE
                      </label>
                      <input 
                        type="date" name="date" value={formData.date} onChange={handleInputChange}
                        className="w-full bg-white/[0.03] border border-white/10 rounded-xl px-5 py-3.5 sm:py-4 text-[15px] sm:text-[16px] font-sans text-white focus:outline-none focus:border-[#D4AF37]/60 focus:bg-white/[0.06] transition-all duration-300 [color-scheme:dark] cursor-pointer"
                      />
                    </div>
                    <div className="flex flex-col">
                      <label className="font-sans text-[11px] font-semibold tracking-[0.15em] text-white/60 uppercase mb-2 ml-1">
                        TIME
                      </label>
                      <input 
                        type="time" name="time" value={formData.time} onChange={handleInputChange}
                        className="w-full bg-white/[0.03] border border-white/10 rounded-xl px-5 py-3.5 sm:py-4 text-[15px] sm:text-[16px] font-sans text-white focus:outline-none focus:border-[#D4AF37]/60 focus:bg-white/[0.06] transition-all duration-300 [color-scheme:dark] cursor-pointer"
                      />
                    </div>
                  </div>

                  {/* Submit Button */}
                  <div className="pt-4 sm:pt-6">
                    <button 
                      type="submit"
                      className="relative w-full py-4 sm:py-5 font-sans text-[13px] sm:text-[14px] font-bold tracking-[0.15em] uppercase rounded-xl overflow-hidden group transition-all duration-500 hover:shadow-[0_10px_30px_rgba(212,175,55,0.2)] text-[#111111]"
                      style={{ background: 'linear-gradient(135deg, #D4AF37 0%, #F5E6A3 50%, #D4AF37 100%)' }}
                    >
                      <span className="relative z-10 flex items-center justify-center gap-3">
                        SUBMIT REQUEST
                        <svg className="w-4 h-4 transform group-hover:translate-x-1.5 transition-transform duration-300" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>
                      </span>
                    </button>
                  </div>
                </motion.form>
              ) : (
                <motion.div 
                  key="booking-success"
                  className="flex flex-col items-center justify-center text-center py-12"
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1, transition: { duration: 0.5 } }}
                  exit={{ opacity: 0, scale: 0.95 }}
                >
                  <div className="w-16 h-16 rounded-full border border-white/20 flex items-center justify-center mb-8">
                    <svg className="w-8 h-8 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                    </svg>
                  </div>
                  <h3 className="font-sans font-bold text-2xl md:text-3xl text-white mb-4">Request Received.</h3>
                  <p className="font-inter text-[15px] text-white/60 max-w-[280px] leading-relaxed">
                    Our concierge team is reviewing your details and will connect with you shortly.
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

      </div>
    </section>
  );
}
