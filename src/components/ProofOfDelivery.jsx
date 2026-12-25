import React, { useEffect, useState } from 'react';
import { X, ZoomIn, ShieldCheck } from 'lucide-react';
import { supabase } from '../SupabaseClient';

const ProofOfDelivery = () => {
  const [proofs, setProofs] = useState([]);
  const [selectedProof, setSelectedProof] = useState(null);

  useEffect(() => {
    let active = true;
    supabase
      .from('site_assets')
      .select('key, image_url, description')
      .like('key', 'proof_%')
      .order('key')
      .then(({ data }) => {
        if (active) setProofs((data || []).filter((item) => item.image_url));
      });
    return () => { active = false; };
  }, []);

  if (!proofs.length) return null;

  return (
    <section className="proof-section">
      <div className="content-shell">
        <div className="proof-section__header">
          <div>
            <span className="section-kicker"><ShieldCheck size={14} aria-hidden="true" /> Published proof</span>
            <h2>Evidence that can be inspected.</h2>
          </div>
          <p>Only images uploaded and approved in the admin workspace appear here.</p>
        </div>

        <div className="proof-grid">
          {proofs.map((proof) => (
            <button className="proof-card" key={proof.key} onClick={() => setSelectedProof(proof)} type="button">
              <img
                src={proof.image_url}
                alt={proof.description || 'REX360 Solutions delivery proof'}
                width="600"
                height="760"
                loading="lazy"
                decoding="async"
              />
              <span className="proof-card__overlay"><ZoomIn size={17} aria-hidden="true" /> Inspect proof</span>
            </button>
          ))}
        </div>
      </div>

      {selectedProof && (
        <div className="proof-lightbox" role="dialog" aria-modal="true" aria-label="Delivery proof" onClick={() => setSelectedProof(null)}>
          <button className="proof-lightbox__close" onClick={() => setSelectedProof(null)} type="button" aria-label="Close proof">
            <X size={22} aria-hidden="true" />
          </button>
          <img
            src={selectedProof.image_url}
            alt={selectedProof.description || 'REX360 Solutions delivery proof'}
            width="1200"
            height="1600"
            onClick={(event) => event.stopPropagation()}
          />
        </div>
      )}
    </section>
  );
};

export default ProofOfDelivery;
