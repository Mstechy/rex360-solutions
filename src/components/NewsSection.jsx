import React, { useEffect, useState } from 'react';
import { ArrowUpRight, Bell, Calendar, Loader } from 'lucide-react';
import { Link } from 'react-router-dom';
import { supabase } from '../SupabaseClient';

const NewsSection = () => {
  const [news, setNews] = useState([]);
  const [status, setStatus] = useState('loading');

  useEffect(() => {
    let mounted = true;
    const fetchNews = async () => {
      const { data, error } = await supabase
        .from('news')
        .select('id, title, content, date, category')
        .order('id', { ascending: false })
        .limit(2);
      if (!mounted) return;
      setNews(data || []);
      setStatus(error ? 'error' : data?.length ? 'ready' : 'empty');
    };
    void fetchNews();
    return () => { mounted = false; };
  }, []);

  return (
    <section className="surface-section news-section">
      <div className="content-shell">
        <div className="section-heading section-heading--split">
          <div>
            <div className="eyebrow"><Bell size={14} /> Stay informed</div>
            <h2>Useful updates, without the noise.</h2>
          </div>
          <div><p>Practical notes on registration, compliance, and the decisions that keep your business ready.</p><Link to="/news" className="inline-link" data-analytics-label="news_view_all">Read all updates <ArrowUpRight size={16} /></Link></div>
        </div>

        {status === 'loading' && <div className="services-loading"><Loader className="animate-spin" size={19} /> Loading published updates…</div>}
        {status === 'error' && <div className="content-state"><strong>Updates are temporarily unavailable.</strong><span>Check the news page again in a moment.</span></div>}
        {status === 'empty' && <div className="content-state"><strong>New updates are on the way.</strong><span>Follow the team on WhatsApp for the fastest announcements.</span></div>}
        {status === 'ready' && (
          <div className="news-grid">
            {news.map((item, index) => (
              <article key={item.id} className={`news-card ${index === 0 ? 'news-card--featured' : ''}`}>
                <div className="news-card__meta"><span>{item.category || 'Official update'}</span><span><Calendar size={13} /> {item.date || 'Recently published'}</span></div>
                <h3>{item.title}</h3>
                <p>{item.content}</p>
                <Link to="/news" className="inline-link" data-analytics-label={`news_read_${item.title}`}>Read update <ArrowUpRight size={16} /></Link>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};

export default NewsSection;
