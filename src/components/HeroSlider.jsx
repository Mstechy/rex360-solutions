import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check, ChevronLeft, ChevronRight, Sparkles } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { supabase } from '../SupabaseClient';

const formatPrice = (value) => {
  const amount = Number.parseInt(value, 10);
  return Number.isFinite(amount) ? `₦${amount.toLocaleString('en-NG')}` : 'View pricing';
};

const HeroSlider = () => {
  const [slides, setSlides] = useState([]);
  const [featuredServices, setFeaturedServices] = useState([]);
  const [current, setCurrent] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const timerRef = useRef(null);

  useEffect(() => {
    let mounted = true;

    const loadHeroData = async () => {
      const [slideResult, serviceResult] = await Promise.all([
        supabase.from('hero_slides').select('id, title, subtitle, image_url').order('id', { ascending: true }).limit(5),
        supabase.from('services').select('id, name, price').order('display_order', { ascending: true }).limit(4),
      ]);

      if (!mounted) return;
      setSlides(slideResult.data || []);
      setFeaturedServices(serviceResult.data || []);
      setIsLoading(false);
    };

    void loadHeroData();
    return () => { mounted = false; };
  }, []);

  useEffect(() => {
    if (slides.length <= 1 || isPaused) return undefined;
    timerRef.current = window.setInterval(() => {
      setCurrent((index) => (index + 1) % slides.length);
    }, 5600);
    return () => window.clearInterval(timerRef.current);
  }, [slides.length, isPaused]);

  const activeSlide = slides[current];
  const heroTitle = activeSlide?.title || 'Make your next move official.';
  const heroSubtitle = activeSlide?.subtitle || 'Business registration, compliance, and brand protection handled with clarity from start to finish.';
  const trustPoints = useMemo(() => ['CAC-backed process', 'Clear pricing', 'Human support'], []);

  const moveSlide = (direction) => {
    if (!slides.length) return;
    setCurrent((index) => (index + direction + slides.length) % slides.length);
  };

  return (
    <section className="hero-section" aria-label="REX360 Solutions introduction">
      <div className="hero-shell">
        <div className="hero-copy">
          <div className="eyebrow eyebrow--light"><Sparkles size={14} /> REX360 SOLUTIONS</div>
          <p className="hero-kicker">Business registration, made human.</p>
          <AnimatePresence mode="wait">
            <motion.div
              key={`${activeSlide?.id || 'fallback'}-${current}`}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.35 }}
            >
              <h1>{heroTitle}</h1>
              <p className="hero-subtitle">{heroSubtitle}</p>
            </motion.div>
          </AnimatePresence>

          <div className="hero-actions">
            <Link to="/services" className="button button--green" data-analytics-label="hero_explore_services">
              Explore services <ArrowRight size={17} />
            </Link>
            <a href="#how-it-works" className="hero-text-link" data-analytics-label="hero_how_it_works">
              See how it works <ArrowRight size={15} />
            </a>
          </div>

          <div className="hero-trust-list" aria-label="Service benefits">
            {trustPoints.map((point) => <span key={point}><Check size={14} /> {point}</span>)}
          </div>
        </div>

        <div
          className="hero-media"
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => setIsPaused(false)}
          onFocus={() => setIsPaused(true)}
          onBlur={() => setIsPaused(false)}
        >
          <div className="hero-media__glow" aria-hidden="true" />
          <div className="hero-media__frame">
            {activeSlide?.image_url ? (
              <img
                src={activeSlide.image_url}
                alt={activeSlide.title || 'REX360 Solutions service'}
                width="900"
                height="1100"
                fetchPriority="high"
                decoding="async"
                onError={(event) => { event.currentTarget.style.display = 'none'; }}
              />
            ) : (
              <div className="hero-media__fallback" aria-label="REX360 service overview">
                <span>REX360</span>
                <strong>Clear steps.<br />Real progress.</strong>
                <small>Business services for Nigeria</small>
              </div>
            )}
            <div className="hero-media__overlay" />
            <div className="hero-media__caption">
              <span className="hero-live-dot" />
              <span>{isLoading ? 'Connecting to live services' : 'Live service catalogue'}</span>
            </div>
          </div>

          {featuredServices.length > 0 && (
            <div className="hero-service-rail" aria-label="Featured services">
              {featuredServices.slice(0, 3).map((service) => (
                <Link
                  key={service.id}
                  to={`/services?service=${encodeURIComponent(service.name)}`}
                  className="hero-service-chip"
                  data-analytics-label={`hero_service_${service.name}`}
                  data-analytics-service={service.name}
                  data-analytics-source="hero_services"
                >
                  <span>{service.name}</span>
                  <strong>{formatPrice(service.price)}</strong>
                </Link>
              ))}
            </div>
          )}

          {slides.length > 1 && (
            <div className="hero-controls" role="group" aria-label="Hero slides">
              <button type="button" onClick={() => moveSlide(-1)} aria-label="Previous slide"><ChevronLeft size={17} /></button>
              <div className="hero-dots">
                {slides.map((slide, index) => (
                  <button
                    key={slide.id}
                    type="button"
                    className={index === current ? 'is-active' : ''}
                    onClick={() => setCurrent(index)}
                    aria-label={`Show slide ${index + 1}`}
                    aria-current={index === current ? 'true' : undefined}
                  />
                ))}
              </div>
              <button type="button" onClick={() => moveSlide(1)} aria-label="Next slide"><ChevronRight size={17} /></button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

export default HeroSlider;
