import React, { StrictMode, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { HelmetProvider } from 'react-helmet-async'
import { AnimatePresence } from 'framer-motion'
import './index.css'

import PageTransition from './components/PageTransition.jsx'
import Navbar from './components/Navbar.jsx'
import ScrollToTop from './components/ScrollToTop.jsx'
import ErrorBoundary from './components/ErrorBoundary.jsx'
import { initGA } from './utils/analytics.js'

// Lazy-loaded pages
const App = React.lazy(() => import('./App.jsx'))
const TurfPage = React.lazy(() => import('./pages/TurfPage.jsx'))
const MenuPage = React.lazy(() => import('./pages/MenuPage.jsx'))
const EventsPage = React.lazy(() => import('./pages/EventsPage.jsx'))
const GalleryPage = React.lazy(() => import('./pages/GalleryPage.jsx'))
const ContactPage = React.lazy(() => import('./pages/ContactPage.jsx'))
const NotFoundPage = React.lazy(() => import('./pages/NotFoundPage.jsx'))
const TableBooking = React.lazy(() => import('./features/booking/pages/TableBooking.jsx'))
const CancelBookingPage = React.lazy(() => import('./pages/CancelBookingPage.jsx'))

// Loading fallback
const PageLoader = () => (
  <div className="flex items-center justify-center min-h-screen bg-night">
    <div className="w-8 h-8 border-2 border-gold border-t-transparent rounded-full animate-spin"></div>
  </div>
);

// Wrap route in suspense + page transition
const Lazy = ({ children }) => (
  <Suspense fallback={<PageLoader />}>
    <PageTransition>{children}</PageTransition>
  </Suspense>
);

// Home route handles its own heavy animations (Preloader, SmoothScroll, GSAP).
// CSS transforms from PageTransition break GSAP ScrollTrigger's fixed positioning!
const LazyHome = ({ children }) => (
  <Suspense fallback={<PageLoader />}>
    {children}
  </Suspense>
);

// Routes wrapper — each sub-page handles its own PageTransition smoothly without deadlock
function AnimatedRoutes() {
  const location = useLocation();

  return (
    <Routes location={location}>
      <Route path="/" element={<LazyHome><App /></LazyHome>} />
      <Route path="/turf" element={<Lazy><TurfPage /></Lazy>} />
      <Route path="/menu" element={<Lazy><MenuPage /></Lazy>} />
      <Route path="/events" element={<Lazy><EventsPage /></Lazy>} />
      <Route path="/gallery" element={<Lazy><GalleryPage /></Lazy>} />
      <Route path="/contact" element={<Lazy><ContactPage /></Lazy>} />
      <Route path="/book-table" element={<Lazy><TableBooking /></Lazy>} />
      <Route path="/table-booking" element={<Navigate to="/book-table" replace />} />
      <Route path="/table-reservation" element={<Navigate to="/book-table" replace />} />
      <Route path="/booking" element={<Navigate to="/book-table" replace />} />
      <Route path="/reserve" element={<Navigate to="/book-table" replace />} />
      <Route path="/reservation" element={<Navigate to="/book-table" replace />} />
      <Route path="/cancel-booking" element={<Lazy><CancelBookingPage /></Lazy>} />
      <Route path="*" element={<Lazy><NotFoundPage /></Lazy>} />
    </Routes>
  );
}

// Initialize Google Analytics
initGA()

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <HelmetProvider>
      <BrowserRouter>
        <ErrorBoundary>
          <ScrollToTop />
          <Navbar />
          <AnimatedRoutes />
        </ErrorBoundary>
      </BrowserRouter>
    </HelmetProvider>
  </StrictMode>,
)
