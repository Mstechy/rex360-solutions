import React, { Suspense, lazy, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';

// 1. LAYOUT & UTILITIES (Keep static - needed on every page)
import Navbar from './components/Navbar.jsx';
import Footer from './components/Footer.jsx';
import ScrollToTop from './components/ScrollToTop.jsx';
import FloatingContact from './components/FloatingContact.jsx';
import SkipLink from './components/SkipLink.jsx';
import LoadingScreen from './components/LoadingScreen.jsx';

// 2. HOMEPAGE SECTIONS (Keep static - needed on homepage)
import HeroSlider from './components/HeroSlider.jsx';

// The hero is part of the critical path. The longer homepage sections are
// split so the first paint is not held hostage by the full landing page.
const AgentIntro = lazy(() => import('./components/AgentIntro.jsx'));
const ServicesSection = lazy(() => import('./components/ServicesSection.jsx'));
const HowItWorks = lazy(() => import('./components/HowItWorks.jsx'));
const ProofOfDelivery = lazy(() => import('./components/ProofOfDelivery.jsx'));
const WhyChooseUs = lazy(() => import('./components/WhyChooseUs.jsx'));
const Testimonials = lazy(() => import('./components/Testimonials.jsx'));
const NewsSection = lazy(() => import('./components/NewsSection.jsx'));
const FAQ = lazy(() => import('./components/FAQ.jsx'));
const LegitimacyHub = lazy(() => import('./components/LegitimacyHub.jsx'));
const NigeriaSymbol = lazy(() => import('./components/NigeriaSymbol.jsx'));

// 3. PAGES (Lazy load - only load when needed)
const Registration = lazy(() => import('./pages/Registration.jsx'));
const RegistrationWizard = lazy(() => import('./pages/RegistrationWizard.jsx'));
const Services = lazy(() => import('./pages/Services.jsx'));
const Apply = lazy(() => import('./pages/Apply.jsx'));
const NewsPage = lazy(() => import('./pages/NewsPage.jsx'));
const AdminLogin = lazy(() => import('./pages/AdminLogin.jsx'));
const AdminDashboard = lazy(() => import('./pages/AdminDashboard.jsx'));

// 4. RESPONSIVE HOOKS
import { useIsMobile, premiumEasings, pageTransitionVariants } from './hooks/useResponsiveMotion.js';
import { initScrollTracking, trackSessionStart, trackSiteEvent } from './analytics.js';

// Loading fallback component
const PageLoader = () => (
  <div className="min-h-screen flex items-center justify-center">
    <LoadingScreen />
  </div>
);

const SectionLoader = ({ className = 'min-h-[220px]' }) => (
  <div className={`section-loader ${className}`} aria-hidden="true">
    <div className="section-loader__line w-32" />
    <div className="section-loader__line w-3/4" />
    <div className="section-loader__line w-1/2" />
  </div>
);

function AppContent() {
  const location = useLocation();
  const isAdminDashboard = location.pathname === '/admin/dashboard';
  const isMobile = useIsMobile();

  // Update meta tags for homepage
  useEffect(() => {
    if (false && location.pathname === '/') {
      document.title = "REX360 Solutions | CAC Accredited Agency Nigeria | Business Registration Lagos";
      const metaDescription = document.querySelector('meta[name="description"]');
      if (metaDescription) {
        metaDescription.setAttribute('content', 'REX360 Solutions is a CAC accredited agency in Nigeria. Register Business Name, Company, NGO, Trademark with fast 24-48hr processing and verified CAC support.');
      }
      
      // Add JSON-LD schema for homepage
      const existingSchema = document.querySelector('script[type="application/ld+json"]');
      if (existingSchema) {
        existingSchema.innerHTML = JSON.stringify({
          "@context": "https://schema.org",
          "@type": "LocalBusiness",
          "name": "REX360 Solutions",
          "description": "Accredited CAC Agent — Business Registration Nigeria",
          "url": "https://rex360solutions.com",
          "telephone": "+2349048349548",
          "email": "info@rex360solutions.com",
          "address": {
            "@type": "PostalAddress",
            "addressLocality": "Lagos",
            "addressCountry": "NG"
          },
          "openingHours": "Mo-Su 08:00-20:00",
          "priceRange": "₦₦",
          "image": "https://rex360solutions.com/logo.png"
        });
      }
    }
  }, [location.pathname]);

  useEffect(() => {
    const seo = location.pathname === '/services'
      ? { title: 'CAC Registration Services & Prices in Nigeria | REX360 Solutions', description: 'Compare REX360 Solutions services for business name, company and NGO registration in Nigeria, then start your application online.' }
      : location.pathname === '/news'
        ? { title: 'CAC News & Business Registration Updates | REX360 Solutions', description: 'Practical updates and guidance for CAC registration, business compliance and founders in Nigeria.' }
        : location.pathname.startsWith('/admin')
          ? { title: 'Admin | REX360 Solutions', description: 'REX360 Solutions administration workspace.' }
          : location.pathname.startsWith('/register') || location.pathname.startsWith('/apply')
            ? { title: 'Start CAC Registration | REX360 Solutions', description: 'Submit the information required to start your REX360 Solutions registration request.' }
            : { title: 'CAC Business Registration in Nigeria | REX360 Solutions', description: 'Register a business name, company or NGO in Nigeria with clear requirements, online support and a direct WhatsApp channel for your next step.' };
    const canonicalBase = 'https://www.rex360solutions.com';
    const canonicalPath = location.pathname === '/' ? '/' : location.pathname.replace(/\/$/, '');
    const shouldIndex = location.pathname === '/' || location.pathname === '/services' || location.pathname === '/news';
    const setMeta = (selector, attribute, value) => {
      const element = document.querySelector(selector);
      if (element) element.setAttribute(attribute, value);
    };
    document.title = seo.title;
    setMeta('meta[name="description"]', 'content', seo.description);
    setMeta('meta[name="robots"]', 'content', shouldIndex ? 'index, follow' : 'noindex, nofollow');
    setMeta('meta[property="og:title"]', 'content', seo.title);
    setMeta('meta[property="og:description"]', 'content', seo.description);
    setMeta('meta[property="og:url"]', 'content', `${canonicalBase}${canonicalPath}`);
    setMeta('meta[name="twitter:title"]', 'content', seo.title);
    setMeta('meta[name="twitter:description"]', 'content', seo.description);
    setMeta('meta[name="twitter:url"]', 'content', `${canonicalBase}${canonicalPath}`);
    const canonical = document.querySelector('link[rel="canonical"]');
    if (canonical) canonical.setAttribute('href', `${canonicalBase}${canonicalPath}`);
  }, [location.pathname]);

  useEffect(() => {
    if (isAdminDashboard) return undefined;
    void trackSiteEvent('page_view', location.pathname, { event_name: 'page_view' });
  }, [location.pathname]);

  useEffect(() => {
    if (isAdminDashboard) return undefined;
    trackSessionStart();

    const trackClick = (event) => {
      const target = event.target.closest('a, button');
      if (!target || target.closest('[data-no-analytics]')) return;
      const label = target.dataset.analyticsLabel
        || target.getAttribute('aria-label')
        || target.textContent?.trim()
        || target.href
        || 'Unlabelled action';
      void trackSiteEvent('click', label, {
        event_name: 'click',
        destination: target.href || undefined,
        service_name: target.dataset.analyticsService || undefined,
        source: target.dataset.analyticsSource || undefined,
      });
    };
    document.addEventListener('click', trackClick);
    const stopScrollTracking = initScrollTracking();
    return () => {
      document.removeEventListener('click', trackClick);
      stopScrollTracking();
    };
  }, [isAdminDashboard]);

  // Responsive animation settings (auto-scroll disabled)
  const getAnimationSettings = (mobileDuration = 0.4, desktopDuration = 0.6, mobileDelay = 0.05, desktopDelay = 0.1) => ({
    duration: isMobile ? mobileDuration : desktopDuration,
    delay: isMobile ? mobileDelay : desktopDelay,
    ease: premiumEasings.elegant
  });

  // Get responsive offset values
  const getOffset = (mobile = 15, desktop = 30) => isMobile ? mobile : desktop;

  // Page transition settings
  const getPageTransition = () => isMobile 
    ? pageTransitionVariants.pageIn(false) 
    : pageTransitionVariants.pageIn(false);

  return (
    <div className="flex flex-col min-h-screen bg-white relative" lang="en">
      {!isAdminDashboard && <SkipLink />}
      {!isAdminDashboard && <Navbar />}

      <main 
        id="main-content" 
        tabIndex="-1" 
        className={`flex-grow ${!isAdminDashboard ? 'pt-[108px] md:pt-[112px]' : ''}`}
        role="main"
        aria-label="Main content"
      >
        <AnimatePresence>
          <Suspense fallback={<PageLoader />}>
            <Routes location={location} key={location.pathname}>
              {/* HOME ROUTE */}
              <Route path="/" element={
                <motion.div
                  initial={{ y: isMobile ? 15 : 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: isMobile ? -15 : -20 }}
                  transition={{ duration: isMobile ? 0.3 : 0.5, ease: premiumEasings.elegant }}
                >
                  <div className="flex flex-col">
                    {/* Auto-scroll removed - manual scroll only */}

                    <motion.div
                      id="hero-slider"
                      initial={{ y: isMobile ? 20 : 30 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ ...getAnimationSettings(0.4, 0.6, 0, 0) }}
                    >
                      <HeroSlider />
                    </motion.div>
                    <Suspense fallback={<SectionLoader className="min-h-[360px]" />}><AgentIntro /></Suspense>
                    <Suspense fallback={<SectionLoader className="min-h-[520px]" />}><ServicesSection /></Suspense>
                    <Suspense fallback={<SectionLoader className="min-h-[420px]" />}><HowItWorks /></Suspense>
                    <Suspense fallback={<SectionLoader className="min-h-[560px]" />}><ProofOfDelivery /></Suspense>
                    <Suspense fallback={<SectionLoader className="min-h-[460px]" />}><WhyChooseUs /></Suspense>
                    <Suspense fallback={<SectionLoader className="min-h-[360px]" />}><Testimonials /></Suspense>
                    <Suspense fallback={<SectionLoader className="min-h-[300px]" />}><NewsSection /></Suspense>
                    <Suspense fallback={<SectionLoader className="min-h-[420px]" />}><FAQ /></Suspense>
                    <Suspense fallback={<SectionLoader className="min-h-[500px]" />}><LegitimacyHub /></Suspense>
                    <Suspense fallback={<SectionLoader className="min-h-[180px]" />}>
                      <div className="w-full flex justify-center items-center py-16 bg-white"><NigeriaSymbol /></div>
                    </Suspense>
                  </div>
                </motion.div>
              } />
              {/* REGISTRATION ROUTES */}
              <Route path="/register/:selectedService" element={
                <motion.div
                  initial={{ opacity: 0, x: isMobile ? 30 : 100 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: isMobile ? -30 : -100 }}
                  transition={{ duration: isMobile ? 0.4 : 0.8, ease: premiumEasings.elegant }}
                >
                  <RegistrationWizard />
                </motion.div>
              } />
              <Route path="/register" element={
                <motion.div
                  initial={{ opacity: 0, x: isMobile ? 30 : 100 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: isMobile ? -30 : -100 }}
                  transition={{ duration: isMobile ? 0.4 : 0.8, ease: premiumEasings.elegant }}
                >
                  <RegistrationWizard />
                </motion.div>
              } />
              {/* SERVICES ROUTE - Full Services Listing */}
              <Route path="/services" element={
                <motion.div
                  initial={{ opacity: 0, y: isMobile ? 20 : 30 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: isMobile ? -20 : -30 }}
                  transition={{ duration: isMobile ? 0.4 : 0.6, ease: premiumEasings.elegant }}
                >
                  <Services />
                </motion.div>
              } />
              {/* APPLY ROUTE - Service Application Form */}
              <Route path="/apply" element={
                <motion.div
                  initial={{ opacity: 0, x: isMobile ? 30 : 100 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: isMobile ? -30 : -100 }}
                  transition={{ duration: isMobile ? 0.4 : 0.8, ease: premiumEasings.elegant }}
                >
                  <Apply />
                </motion.div>
              } />
              {/* OTHER PAGES */}
              <Route path="/news" element={
                <motion.div
                  initial={{ opacity: 0, scale: isMobile ? 0.98 : 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: isMobile ? 1.02 : 1.05 }}
                  transition={{ duration: isMobile ? 0.3 : 0.5, ease: premiumEasings.elegant }}
                >
                  <NewsPage />
                </motion.div>
              } />
              <Route path="/admin" element={
                <motion.div
                  initial={{ opacity: 0, y: isMobile ? -10 : -20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: isMobile ? 10 : 20 }}
                  transition={{ duration: isMobile ? 0.3 : 0.5, ease: premiumEasings.elegant }}
                >
                  <AdminLogin />
                </motion.div>
              } />
              <Route path="/admin/dashboard" element={
                <motion.div
                  initial={{ opacity: 0, x: isMobile ? -30 : -100 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: isMobile ? 30 : 100 }}
                  transition={{ duration: isMobile ? 0.3 : 0.5, ease: premiumEasings.elegant }}
                >
                  <div className="min-h-screen bg-slate-50">
                    <AdminDashboard />
                  </div>
                </motion.div>
              } />
              {/* 404 FALLBACK */}
              <Route path="*" element={
                <motion.div
                  initial={{ opacity: 0, scale: isMobile ? 0.9 : 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: isMobile ? 0.9 : 0.8 }}
                  transition={{ duration: isMobile ? 0.3 : 0.5, ease: premiumEasings.elegant }}
                >
                  <div className="p-20 text-center text-2xl font-bold">Page Not Found</div>
                </motion.div>
              } />
            </Routes>
          </Suspense>
        </AnimatePresence>
      </main>

      {!isAdminDashboard && <FloatingContact />}
      {!isAdminDashboard && <Footer />}
    </div>
  );
}

function App() {
  return (
    <Router>
      <ScrollToTop />
      <AppContent />
    </Router>
  );
}

export default App;

