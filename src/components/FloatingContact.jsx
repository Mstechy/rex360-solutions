import React from 'react';
import { Mail, MessageCircle } from 'lucide-react';

const whatsappUrl = 'https://wa.me/2349048349548?text=Hello%20REX360%20Solutions%2C%20I%20want%20to%20register%20my%20business.%20Please%20guide%20me%20on%20the%20process%20and%20pricing.';

const FloatingContact = () => (
  <div className="fixed bottom-5 right-5 z-[1000]">
    <div className="group relative">
      <div className="pointer-events-none absolute bottom-full right-0 mb-3 hidden w-max items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 opacity-0 shadow-lg transition duration-200 group-hover:opacity-100 md:flex">
        <Mail size={14} className="text-cac-blue" aria-hidden="true" />
        Chat with the REX360 team
      </div>
      <a
        href={whatsappUrl}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat with the REX360 team on WhatsApp"
        data-analytics-label="floating_whatsapp"
        className="flex h-12 w-12 items-center justify-center rounded-full bg-[#25D366] text-white shadow-[0_8px_24px_rgba(37,211,102,.28)] transition duration-200 hover:-translate-y-1 hover:shadow-[0_12px_28px_rgba(37,211,102,.35)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-emerald-600 md:h-14 md:w-14"
      >
        <MessageCircle size={26} strokeWidth={2.2} aria-hidden="true" />
      </a>
    </div>
  </div>
);

export default FloatingContact;
