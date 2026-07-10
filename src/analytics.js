import { supabase } from './SupabaseClient';

const visitorKey = 'rex360_visitor_id';

const visitorId = () => {
  let id = localStorage.getItem(visitorKey);
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem(visitorKey, id);
  }
  return id;
};

export const trackSiteEvent = async (eventType, label = '') => {
  try {
    await supabase.from('site_events').insert([{
      visitor_id: visitorId(),
      event_type: eventType,
      event_label: String(label).slice(0, 160),
      page_path: window.location.pathname
    }]);
  } catch {
    // Analytics must never interrupt a customer action when the table has not
    // yet been installed or a visitor is offline.
  }
};
