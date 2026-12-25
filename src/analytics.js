import { supabase } from './SupabaseClient';

const visitorKey = 'rex360_visitor_id';
const sessionKey = 'rex360_session_started';

const createUuid = () => {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }

  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    const bytes = new Uint8Array(16);
    crypto.getRandomValues(bytes);
    bytes[6] = (bytes[6] & 0x0f) | 0x40;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;
    const hex = [...bytes].map((byte) => byte.toString(16).padStart(2, '0')).join('');
    return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
  }

  return '00000000-0000-4000-8000-000000000000';
};

const visitorId = () => {
  if (typeof window === 'undefined') {
    return 'server';
  }

  try {
    let id = localStorage.getItem(visitorKey);
    if (!id || !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) {
      id = createUuid();
      localStorage.setItem(visitorKey, id);
    }
    return id;
  } catch {
    return createUuid();
  }
};

const pushDataLayer = (event, parameters = {}) => {
  if (typeof window === 'undefined') return;
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({
    event,
    page_path: window.location.pathname,
    page_title: document.title,
    ...parameters,
  });
};

export const trackSiteEvent = async (eventType, label = '', parameters = {}) => {
  if (typeof window === 'undefined') return;

  const safeLabel = String(label).slice(0, 160);
  pushDataLayer(eventType === 'page_view' ? 'page_view' : 'user_interaction', {
    event_type: eventType,
    event_label: safeLabel,
    ...parameters,
  });

  try {
    await supabase.from('site_events').insert([{
      visitor_id: visitorId(),
      event_type: eventType,
      event_label: safeLabel,
      page_path: window.location.pathname
    }]);
  } catch {
    // Analytics must never interrupt a customer action when the table has not
    // yet been installed or a visitor is offline.
  }
};

export const trackSessionStart = () => {
  if (typeof window === 'undefined') return;

  try {
    if (sessionStorage.getItem(sessionKey)) return;
    sessionStorage.setItem(sessionKey, '1');
  } catch {
    // Storage can be blocked in private browsing; still send the first event.
  }

  void trackSiteEvent('page_view', 'session_start', { event_name: 'session_start' });
};

export const initScrollTracking = () => {
  if (typeof window === 'undefined') return () => {};

  const milestones = [25, 50, 75, 90];
  const seen = new Set();

  const handleScroll = () => {
    const scrollable = document.documentElement.scrollHeight - window.innerHeight;
    if (scrollable <= 0) return;

    const depth = Math.round((window.scrollY / scrollable) * 100);
    const milestone = milestones.find((value) => depth >= value && !seen.has(value));
    if (!milestone) return;

    seen.add(milestone);
    void trackSiteEvent('click', `scroll_${milestone}`, {
      event_name: 'scroll_depth',
      depth_percent: milestone,
    });
  };

  window.addEventListener('scroll', handleScroll, { passive: true });
  return () => window.removeEventListener('scroll', handleScroll);
};

export const trackOutboundClick = (label, url) => {
  void trackSiteEvent('click', label, {
    event_name: 'outbound_click',
    destination: String(url || '').slice(0, 200),
  });
};
