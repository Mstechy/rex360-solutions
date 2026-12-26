import React, { useEffect, useState } from 'react';
import { ArrowUpRight, BadgeCheck } from 'lucide-react';
import { supabase } from '../SupabaseClient';

const WHATSAPP_URL =
  'https://wa.me/2349048349548?text=Hello%20Doris%2C%20I%20would%20like%20guidance%20with%20my%20CAC%20registration.';

const AgentIntro = () => {
  const [agentImage, setAgentImage] = useState('');

  useEffect(() => {
    let isMounted = true;

    const fetchAgentPhoto = async () => {
      const { data, error } = await supabase
        .from('site_assets')
        .select('image_url')
        .eq('key', 'agent_photo')
        .single();

      if (error) {
        console.warn('Agent photo unavailable:', error.message);
        return;
      }

      if (isMounted && data?.image_url) {
        setAgentImage(data.image_url);
      }
    };

    fetchAgentPhoto();

    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <section id="about-doris" className="scroll-mt-24 overflow-hidden bg-slate-50 px-4 py-20 sm:px-6 md:py-28 lg:px-8">
      <div className="mx-auto grid max-w-7xl items-center gap-14 lg:grid-cols-[1.05fr_0.95fr] lg:gap-20">
        <div className="max-w-2xl">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-white px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.2em] text-cac-green shadow-sm">
            <BadgeCheck className="h-4 w-4" strokeWidth={1.8} aria-hidden="true" />
            CAC Accredited Agent
          </div>

          <h2 className="text-4xl font-black leading-[1.05] tracking-[-0.04em] text-slate-950 sm:text-5xl md:text-6xl">
            Smart Doris Yuenva{' '}
            <span className="text-cac-green">Benson</span>
          </h2>

          <p className="mt-7 max-w-xl text-lg font-medium leading-relaxed text-slate-600 md:text-xl">
            Doris helps entrepreneurs prepare accurate CAC applications, organize supporting documents,
            and move each filing forward with clear, practical guidance.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-3 border-y border-slate-200 py-5 text-sm font-semibold text-slate-700">
            <span>Business registration</span>
            <span className="hidden h-1 w-1 rounded-full bg-cac-green sm:block" aria-hidden="true" />
            <span>Corporate documentation</span>
          </div>

          <a
            href={WHATSAPP_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-8 inline-flex items-center gap-2 rounded-xl bg-cac-blue px-5 py-3 text-sm font-bold text-white shadow-lg shadow-blue-950/10 transition-colors hover:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-cac-green focus:ring-offset-2"
          >
            Speak with Doris
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </a>
        </div>

        <div className="relative mx-auto w-full max-w-md">
          <div className="absolute -right-6 -top-6 h-32 w-32 rounded-full bg-emerald-100/80 blur-2xl" aria-hidden="true" />
          <div className="relative rounded-[2rem] bg-cac-blue p-3 shadow-[0_24px_70px_rgba(15,23,42,0.18)]">
            <div className="relative aspect-[4/5] overflow-hidden rounded-[1.5rem] bg-slate-100">
              {agentImage ? (
                <img
                  src={agentImage}
                  alt="Doris Yuenva Benson, CAC accredited agent"
                  className="h-full w-full object-cover object-center"
                  loading="lazy"
                  width="640"
                  height="800"
                  decoding="async"
                />
              ) : (
                <div className="flex h-full items-center justify-center bg-gradient-to-br from-slate-100 to-slate-200" aria-label="Doris Yuenva Benson profile image placeholder">
                  <span className="text-6xl font-black tracking-[-0.08em] text-cac-blue/25">DYB</span>
                </div>
              )}

              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/80 via-slate-950/30 to-transparent px-5 pb-5 pt-16 text-white">
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-emerald-200">REX360 Solutions</p>
                <p className="mt-1 text-lg font-bold">Doris Yuenva Benson</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default AgentIntro;
