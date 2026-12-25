import React, { useState } from 'react';
import { Activity, Eye, Filter, MousePointerClick, Search, Users } from 'lucide-react';

const metadataOf = (event) => (
  event?.metadata && typeof event.metadata === 'object' ? event.metadata : {}
);

const serviceOf = (event) => {
  const metadata = metadataOf(event);
  if (metadata.service_name) return String(metadata.service_name);

  const label = String(event?.event_label || '');
  const prefixes = ['service_apply_', 'service_', 'hero_service_', 'registration_service_'];
  const prefix = prefixes.find((value) => label.startsWith(value));
  return prefix ? label.slice(prefix.length) : '';
};

const shortId = (value) => value ? `${String(value).slice(0, 8)}…` : '—';

const AnalyticsManagerPanel = ({ events, analyticsError = '' }) => {
  const [range, setRange] = useState('all');
  const [serviceFilter, setServiceFilter] = useState('all');
  const [eventFilter, setEventFilter] = useState('all');
  const [search, setSearch] = useState('');

  const cutoff = range === 'all' ? 0 : Date.now() - Number(range) * 24 * 60 * 60 * 1000;
  const scopedEvents = events.filter((event) => !cutoff || new Date(event.created_at).getTime() >= cutoff);
  const clickEvents = scopedEvents
    .filter((event) => event.event_type === 'click')
    .map((event) => ({ ...event, service: serviceOf(event), source: metadataOf(event).source || 'site' }));
  const serviceClicks = clickEvents.filter((event) => event.service);
  const serviceNames = [...new Set(serviceClicks.map((event) => event.service))].sort();
  const filteredClicks = clickEvents.filter((event) => {
    const matchesService = serviceFilter === 'all' || event.service === serviceFilter;
    const matchesType = eventFilter === 'all' || (event.service ? 'service' : 'other') === eventFilter;
    const haystack = `${event.visitor_id} ${event.session_id} ${event.event_label} ${event.service} ${event.page_path}`.toLowerCase();
    return matchesService && matchesType && (!search || haystack.includes(search.toLowerCase()));
  });
  const pageViews = scopedEvents.filter((event) => event.event_type === 'page_view').length;
  const uniqueVisitors = new Set(scopedEvents.map((event) => event.visitor_id).filter(Boolean)).size;
  const uniqueSessions = new Set(scopedEvents.map((event) => event.session_id).filter(Boolean)).size;
  const topPages = Object.entries(scopedEvents.reduce((counts, event) => {
    if (event.page_path) counts[event.page_path] = (counts[event.page_path] || 0) + 1;
    return counts;
  }, {})).sort(([, a], [, b]) => b - a).slice(0, 5);
  const serviceRows = Object.values(serviceClicks.reduce((rows, event) => {
    if (!rows[event.service]) rows[event.service] = { name: event.service, clicks: 0, visitors: new Set(), last: event.created_at, sources: new Set() };
    rows[event.service].clicks += 1;
    if (event.visitor_id) rows[event.service].visitors.add(event.visitor_id);
    rows[event.service].sources.add(event.source);
    if (new Date(event.created_at) > new Date(rows[event.service].last)) rows[event.service].last = event.created_at;
    return rows;
  }, {})).sort((a, b) => b.clicks - a.clicks);
  const topService = serviceRows[0];

  return (
    <div className="space-y-5 pb-20">
      {analyticsError && <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900"><strong className="block font-black">Analytics table is not ready</strong><span className="mt-1 block">Run <code className="rounded bg-amber-100 px-1">SITE_ANALYTICS.sql</code> in Supabase, then refresh this dashboard.</span><span className="mt-2 block text-xs text-amber-700">Database message: {analyticsError}</span></div>}
      <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:flex-row lg:items-center lg:justify-between">
        <div>
          <p className="text-[10px] font-black uppercase tracking-[0.22em] text-emerald-700">Visitor intelligence</p>
          <h2 className="mt-1 text-xl font-black text-slate-900">Who is clicking, and which service interests them?</h2>
          <p className="mt-1 text-xs text-slate-500">Visitors are anonymous. IDs let you follow a visit without collecting personal form data.</p>
        </div>
        <label className="flex items-center gap-2 text-xs font-bold text-slate-500">
          <span>Period</span>
          <select value={range} onChange={(event) => setRange(event.target.value)} className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700">
            <option value="all">All loaded activity</option><option value="1">Last 24 hours</option><option value="7">Last 7 days</option><option value="30">Last 30 days</option>
          </select>
        </label>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border bg-white p-5 shadow-sm"><div className="flex items-center justify-between text-slate-400"><span className="text-[10px] font-black uppercase tracking-widest">Unique visitors</span><Users size={17} /></div><p className="mt-3 text-3xl font-black text-slate-900">{uniqueVisitors}</p><p className="mt-1 text-xs text-slate-500">Anonymous browser IDs</p></div>
        <div className="rounded-2xl border bg-white p-5 shadow-sm"><div className="flex items-center justify-between text-slate-400"><span className="text-[10px] font-black uppercase tracking-widest">Service clicks</span><MousePointerClick size={17} /></div><p className="mt-3 text-3xl font-black text-slate-900">{serviceClicks.length}</p><p className="mt-1 text-xs text-slate-500">Named service interest events</p></div>
        <div className="rounded-2xl border bg-white p-5 shadow-sm"><div className="flex items-center justify-between text-slate-400"><span className="text-[10px] font-black uppercase tracking-widest">Top service</span><Activity size={17} /></div><p className="mt-3 truncate text-xl font-black text-emerald-700">{topService?.name || 'No data yet'}</p><p className="mt-1 text-xs text-slate-500">{topService ? `${topService.clicks} click${topService.clicks === 1 ? '' : 's'}` : 'Service clicks will appear here'}</p></div>
        <div className="rounded-2xl border bg-white p-5 shadow-sm"><div className="flex items-center justify-between text-slate-400"><span className="text-[10px] font-black uppercase tracking-widest">Sessions / views</span><Eye size={17} /></div><p className="mt-3 text-3xl font-black text-slate-900">{uniqueSessions} <span className="text-base font-bold text-slate-400">/ {pageViews}</span></p><p className="mt-1 text-xs text-slate-500">Sessions and page views</p></div>
      </div>

      <div className="grid gap-5 xl:grid-cols-[1.1fr_.9fr]">
        <div className="overflow-hidden rounded-2xl border bg-white shadow-sm">
          <div className="border-b px-5 py-4"><h3 className="font-black text-slate-900">Service interest</h3><p className="mt-1 text-xs text-slate-500">Every named service click, unique visitors, source and last activity.</p></div>
          <div className="overflow-x-auto"><table className="w-full min-w-[620px] text-left text-sm"><thead className="bg-slate-50 text-[10px] uppercase tracking-widest text-slate-400"><tr><th className="px-5 py-3">Service</th><th className="px-5 py-3">Clicks</th><th className="px-5 py-3">Visitors</th><th className="px-5 py-3">Source</th><th className="px-5 py-3">Last click</th></tr></thead><tbody className="divide-y divide-slate-100">{serviceRows.length ? serviceRows.map((row) => <tr key={row.name} className="hover:bg-emerald-50/40"><td className="px-5 py-3 font-bold text-slate-800">{row.name}</td><td className="px-5 py-3 font-black text-emerald-700">{row.clicks}</td><td className="px-5 py-3 text-slate-600">{row.visitors.size}</td><td className="px-5 py-3 text-xs text-slate-500">{[...row.sources].join(', ')}</td><td className="px-5 py-3 text-xs text-slate-500">{row.last ? new Date(row.last).toLocaleString() : '—'}</td></tr>) : <tr><td colSpan="5" className="px-5 py-10 text-center text-sm text-slate-500">No named service clicks yet. Open the public site and click a service card to test the feed.</td></tr>}</tbody></table></div>
        </div>
        <div className="rounded-2xl border bg-white p-5 shadow-sm"><h3 className="font-black text-slate-900">Top pages</h3><div className="mt-4 space-y-3">{topPages.length ? topPages.map(([path, count]) => <div key={path} className="flex items-center justify-between gap-4 text-sm"><span className="truncate text-slate-600">{path}</span><strong className="text-slate-900">{count}</strong></div>) : <p className="text-sm text-slate-500">No anonymous activity has been recorded yet.</p>}</div></div>
      </div>

      <div className="overflow-hidden rounded-2xl border bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b p-5 xl:flex-row xl:items-center xl:justify-between">
          <div><h3 className="font-black text-slate-900">Click activity</h3><p className="mt-1 text-xs text-slate-500">Anonymous visitor and session trail for each action.</p></div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <label className="relative"><Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search visitor, page or action" className="w-full rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-xs outline-none focus:border-emerald-500 sm:w-56" /></label>
            <label className="flex items-center gap-2"><Filter size={14} className="text-slate-400" /><select value={serviceFilter} onChange={(event) => setServiceFilter(event.target.value)} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700"><option value="all">All services</option>{serviceNames.map((name) => <option key={name} value={name}>{name}</option>)}</select></label>
            <select value={eventFilter} onChange={(event) => setEventFilter(event.target.value)} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700"><option value="all">All clicks</option><option value="service">Service clicks</option><option value="other">Other actions</option></select>
          </div>
        </div>
        <div className="overflow-x-auto"><table className="w-full min-w-[860px] text-left text-sm"><thead className="bg-slate-50 text-[10px] uppercase tracking-widest text-slate-400"><tr><th className="px-5 py-3">Time</th><th className="px-5 py-3">Visitor</th><th className="px-5 py-3">Session</th><th className="px-5 py-3">Service</th><th className="px-5 py-3">Action</th><th className="px-5 py-3">Page</th><th className="px-5 py-3">Source</th></tr></thead><tbody className="divide-y divide-slate-100">{filteredClicks.slice(0, 80).map((event) => <tr key={event.id} className="hover:bg-slate-50"><td className="whitespace-nowrap px-5 py-3 text-xs text-slate-500">{event.created_at ? new Date(event.created_at).toLocaleString() : '—'}</td><td className="px-5 py-3 font-mono text-xs text-slate-600" title={event.visitor_id || ''}>{shortId(event.visitor_id)}</td><td className="px-5 py-3 font-mono text-xs text-slate-600" title={event.session_id || ''}>{shortId(event.session_id)}</td><td className="px-5 py-3 font-bold text-emerald-700">{event.service || '—'}</td><td className="max-w-[220px] truncate px-5 py-3 text-slate-700">{event.event_label || '—'}</td><td className="px-5 py-3 text-slate-500">{event.page_path || '—'}</td><td className="px-5 py-3 text-xs text-slate-500">{event.source}</td></tr>)}</tbody></table>{!filteredClicks.length && <p className="px-5 py-10 text-center text-sm text-slate-500">No matching click activity in the selected period.</p>}</div>
      </div>
      <p className="text-xs text-slate-400">Anonymous analytics only: visitor IDs and session IDs are generated in the browser. Names, email addresses, phone numbers, payments and uploaded documents are never written to this table.</p>
    </div>
  );
};

export default AnalyticsManagerPanel;
