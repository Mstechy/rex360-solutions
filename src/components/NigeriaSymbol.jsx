import React, { useEffect, useState } from 'react';
import { supabase } from '../SupabaseClient';

const NigeriaSymbol = () => {
  const [sealImage, setSealImage] = useState('');

  useEffect(() => {
    let active = true;
    supabase
      .from('site_assets')
      .select('image_url')
      .eq('key', 'oat_seal')
      .maybeSingle()
      .then(({ data }) => {
        if (active && data?.image_url) setSealImage(data.image_url);
      });
    return () => { active = false; };
  }, []);

  if (!sealImage) return null;

  return (
    <section className="py-8 bg-white px-4 sm:px-8 text-center">
      <div className="mx-auto max-w-3xl">
        <img
          src={sealImage}
          alt="REX360 Solutions accreditation seal"
          className="mx-auto h-24 w-24 rounded-full object-contain md:h-28 md:w-28"
          width="224"
          height="224"
          loading="lazy"
          decoding="async"
        />
        <p className="mt-4 text-xs font-black uppercase tracking-[0.18em] text-cac-blue">A clear record matters</p>
        <p className="mx-auto mt-2 max-w-xl text-sm leading-relaxed text-slate-500">
          We keep the final documentation and the next action visible, so your registration does not disappear into a black box.
        </p>
      </div>
    </section>
  );
};

export default NigeriaSymbol;
