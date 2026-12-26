import { supabase } from './SupabaseClient';

const visitorKey = 'rex360_visitor_id';

const visitorId = () => {
  if (typeof window === 'undefined') {
    return 'server';
  }

  try {
    let id = localStorage.getItem(visitorKey);
    if (!id) {
      id = typeof crypto !== 'undefined' && crypto.randomUUID
        ? crypto.randomUUID()
        : `visitor_${Date.now()}_${Math.random().toString(36).slice(2)}`;
      localStorage.setItem(visitorKey, id);
    }
    return id;
  } catch {
    return `visitor_${Date.now()}_${Math.random().toString(36).slice(2)}`;
  }
};

export const trackSiteEvent = async (eventType, label = '') => {
  const eventLabel = String(label).replace(/\s+/g, ' ').trim().slice(0, 160);
  const pagePath = typeof window !== 'undefined' ? window.location.pathname : '/';

  // Send privacy-safe events to GTM as well as the internal anonymous log.
  // A GA4/Google tag can be configured in GTM to report these events.
  if (typeof window !== 'undefined') {
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({
      event: eventType === 'click' ? 'rex360_click' : 'rex360_page_view',
      event_type: eventType,
      event_label: eventLabel,
      page_path: pagePath,
    });
  }

  try {
    await supabase.from('site_events').insert([{
      visitor_id: visitorId(),
      event_type: eventType,
      event_label: eventLabel,
      page_path: pagePath
    }]);
  } catch {
    // Analytics must never interrupt a customer action when the table has not
    // yet been installed or a visitor is offline.
  }
};
