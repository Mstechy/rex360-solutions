import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Award, CheckCircle, ExternalLink, FileText, ShieldCheck, X } from 'lucide-react';
import { supabase } from '../SupabaseClient';

const stats = [
  { value: 1000, label: 'Businesses registered' },
  { value: 500, label: 'Companies registered' },
  { value: 200, label: 'NGOs supported' },
  { value: 7, label: 'Years of experience' },
];

const titleFromKey = (key) => key
  .replace(/^certificate[_-]?/, '')
  .replace(/[_-]+/g, ' ')
  .replace(/\b\w/g, (letter) => letter.toUpperCase());

const AnimatedCounter = ({ target, duration = 1800 }) => {
  const [count, setCount] = useState(0);
  const [isVisible, setIsVisible] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') {
      setIsVisible(true);
      return undefined;
    }

    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setIsVisible(true);
        observer.disconnect();
      }
    }, { threshold: 0.25 });

    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!isVisible) return undefined;
    let frame;
    const startedAt = performance.now();
    const animate = (now) => {
      const progress = Math.min((now - startedAt) / duration, 1);
      const eased = progress * (2 - progress);
      setCount(Math.round(eased * target));
      if (progress < 1) frame = requestAnimationFrame(animate);
      else setCount(target);
    };
    frame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frame);
  }, [duration, isVisible, target]);

  return <span ref={ref}>{count.toLocaleString('en-NG')}+</span>;
};

const LegitimacyHub = () => {
  const [showModal, setShowModal] = useState(false);
  const [verificationAssets, setVerificationAssets] = useState([]);
  const [assetsLoading, setAssetsLoading] = useState(false);

  useEffect(() => {
    let mounted = true;
    const fetchVerificationAssets = async () => {
      const { data } = await supabase
        .from('site_assets')
        .select('id, key, image_url, description')
        .like('key', 'certificate_%')
        .order('created_at', { ascending: true });
      if (mounted) setVerificationAssets(data || []);
    };
    void fetchVerificationAssets();
    return () => { mounted = false; };
  }, []);

  useEffect(() => {
    if (!showModal) return undefined;
    const closeOnEscape = (event) => event.key === 'Escape' && setShowModal(false);
    document.addEventListener('keydown', closeOnEscape);
    return () => document.removeEventListener('keydown', closeOnEscape);
  }, [showModal]);

  const openVerification = () => {
    setAssetsLoading(true);
    setShowModal(true);
    window.setTimeout(() => setAssetsLoading(false), 250);
  };

  return (
    <section className="legitimacy-section" aria-labelledby="legitimacy-title">
      <div className="content-shell">
        <div className="legitimacy-panel">
          <div className="legitimacy-panel__copy">
            <div className="eyebrow eyebrow--light"><ShieldCheck size={14} /> Trust, made visible</div>
            <h2 id="legitimacy-title">A serious process deserves a serious partner.</h2>
            <p>We keep the work official, the communication clear, and the paperwork moving. When you want to verify the business behind the service, the documents should be easy to find.</p>
            <div className="legitimacy-badges">
              <span><CheckCircle size={15} /> CAC-focused support</span>
              <span><Award size={15} /> Founder-first service</span>
              <span><FileText size={15} /> Clear documentation</span>
            </div>
            <button type="button" className="button button--green" onClick={openVerification} data-analytics-label="view_verification_documents">
              View verification documents <ExternalLink size={16} />
            </button>
          </div>

          <div className="legitimacy-seal" aria-hidden="true">
            <div className="legitimacy-seal__ring"><ShieldCheck size={44} /></div>
            <span>Verified<br />support</span>
          </div>

          <div className="legitimacy-stats">
            {stats.map((stat) => (
              <div key={stat.label}>
                <strong><AnimatedCounter target={stat.value} /></strong>
                <span>{stat.label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <AnimatePresence>
        {showModal && (
          <motion.div
            className="verification-modal"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            role="dialog"
            aria-modal="true"
            aria-labelledby="verification-modal-title"
            onClick={() => setShowModal(false)}
          >
            <motion.div
              className="verification-modal__dialog"
              initial={{ opacity: 0, y: 18, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 18, scale: 0.98 }}
              onClick={(event) => event.stopPropagation()}
            >
              <div className="verification-modal__header">
                <div><span className="eyebrow">Official documents</span><h3 id="verification-modal-title">Verification centre</h3></div>
                <button type="button" onClick={() => setShowModal(false)} aria-label="Close verification documents"><X size={20} /></button>
              </div>
              {assetsLoading ? (
                <div className="verification-modal__empty">Loading verification documents…</div>
              ) : verificationAssets.length ? (
                <div className="verification-grid">
                  {verificationAssets.map((asset) => (
                    <article key={asset.id} className="verification-card">
                      <img src={asset.image_url} alt={titleFromKey(asset.key)} width="800" height="520" loading="lazy" decoding="async" />
                      <div><h4>{titleFromKey(asset.key)}</h4><p>{asset.description || 'Official document connected by the REX360 team.'}</p></div>
                    </article>
                  ))}
                </div>
              ) : (
                <div className="verification-modal__empty">
                  <FileText size={28} />
                  <strong>Verification documents are being updated.</strong>
                  <span>The team can share the current documents directly on request.</span>
                  <a className="inline-link" href="mailto:info@rex360solutions.com">Request the documents <ExternalLink size={15} /></a>
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
};

export default LegitimacyHub;
