import React, { useEffect, useState } from 'react';
import { supabase } from '../SupabaseClient';

const AgentIntro = () => {
  const [agentImage, setAgentImage] = useState('');

  useEffect(() => {
    let active = true;

    supabase
      .from('site_assets')
      .select('image_url')
      .eq('key', 'agent_photo')
      .maybeSingle()
      .then(({ data }) => {
        if (active && data?.image_url) setAgentImage(data.image_url);
      });

    return () => { active = false; };
  }, []);

  return (
    <section id="about-doris" className="about-section scroll-mt-24">
      <div className="content-shell about-section__grid">
        <div className="about-section__copy">
          <span className="section-kicker">A human point of contact</span>
          <h2>The process should feel clear from day one.</h2>
          <p>
            Doris and the REX360 team help founders move from idea to official paperwork
            with practical guidance, clear requirements, and a direct line to the people
            handling the filing.
          </p>
          <div className="about-section__points" aria-label="How the team supports you">
            <span>Requirements checked before filing</span>
            <span>One clear next step at every handoff</span>
            <span>Updates you can understand</span>
          </div>
        </div>

        <div className="about-section__portrait">
          <div className="about-section__portrait-frame">
            {agentImage ? (
              <img
                src={agentImage}
                alt="Doris Yuenva Benson, REX360 Solutions"
                width="720"
                height="820"
                loading="lazy"
                decoding="async"
              />
            ) : (
              <div className="about-section__portrait-fallback" aria-label="REX360 Solutions team">
                <span>REX360</span>
                <strong>Clear work.<br />Real support.</strong>
              </div>
            )}
          </div>
          <p className="about-section__caption">Doris Yuenva Benson · Accredited Agent</p>
        </div>
      </div>
    </section>
  );
};

export default AgentIntro;
