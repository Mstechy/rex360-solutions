import React, { useEffect, useState } from 'react';
import { ArrowUpRight, Building2, FileCheck, History, Landmark, Loader, Scale, ShieldCheck, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import { supabase } from '../SupabaseClient';

const iconMap = {
  'Business Name': Building2,
  'Company Registration': Landmark,
  'Company Name': Landmark,
  'NGO Registration': Users,
  Trademark: ShieldCheck,
  'Export Licence': FileCheck,
  Copyright: Scale,
  'Annual Returns': History,
};

const formatPrice = (value) => {
  const amount = Number.parseInt(value, 10);
  return Number.isFinite(amount) ? `₦${amount.toLocaleString('en-NG')}` : 'Request a quote';
};

const ServicesSection = () => {
  const [services, setServices] = useState([]);
  const [status, setStatus] = useState('loading');

  useEffect(() => {
    let mounted = true;
    const fetchServices = async () => {
      const { data, error } = await supabase
        .from('services')
        .select('id, name, description, price, old_price, display_order')
        .order('display_order', { ascending: true });

      if (!mounted) return;
      setServices(data || []);
      setStatus(error ? 'error' : data?.length ? 'ready' : 'empty');
    };

    void fetchServices();
    return () => { mounted = false; };
  }, []);

  return (
    <section id="services-section" className="surface-section services-section scroll-mt-24">
      <div className="content-shell">
        <div className="section-heading section-heading--split">
          <div>
            <div className="eyebrow"><span className="eyebrow-dot" /> What we do</div>
            <h2>One trusted partner for your next official step.</h2>
          </div>
          <div>
            <p>From your first business name to annual compliance, the essentials are here — clearly priced and guided by a real team.</p>
            <Link to="/services" className="inline-link" data-analytics-label="services_view_all">View all services <ArrowUpRight size={16} /></Link>
          </div>
        </div>

        {status === 'loading' && (
          <div className="services-loading" aria-live="polite"><Loader className="animate-spin" size={20} /> Loading live services…</div>
        )}

        {status === 'error' && (
          <div className="content-state" role="status">
            <strong>Services are taking a moment to load.</strong>
            <span>Please refresh shortly or message the team for a direct quote.</span>
          </div>
        )}

        {status === 'empty' && (
          <div className="content-state" role="status">
            <strong>New services are being published.</strong>
            <span>Reach out directly and we will guide you to the right filing path.</span>
          </div>
        )}

        {status === 'ready' && (
          <div className="service-grid">
            {services.map((service, index) => {
              const Icon = iconMap[service.name] || Building2;
              const oldPrice = Number.parseInt(service.old_price, 10);
              const currentPrice = Number.parseInt(service.price, 10);
              const hasDiscount = Number.isFinite(oldPrice) && Number.isFinite(currentPrice) && oldPrice > currentPrice;

              return (
                <Link
                  key={service.id}
                  to={`/services?service=${encodeURIComponent(service.name)}`}
                  className={`service-card ${index === 0 ? 'service-card--featured' : ''}`}
                  data-analytics-label={`service_${service.name}`}
                  data-analytics-service={service.name}
                  data-analytics-source="homepage_services"
                >
                  <div className="service-card__topline"><span>0{index + 1}</span><ArrowUpRight size={17} /></div>
                  <div className="service-card__icon"><Icon size={21} strokeWidth={1.8} /></div>
                  <h3>{service.name}</h3>
                  <p>{service.description || 'Professional filing support with clear next steps and responsive guidance.'}</p>
                  <div className="service-card__footer">
                    <div>
                      <span className="service-card__label">Starting from</span>
                      <strong>{formatPrice(service.price)}</strong>
                      {hasDiscount && <del>{formatPrice(service.old_price)}</del>}
                    </div>
                    <span className="service-card__arrow" aria-hidden="true"><ArrowUpRight size={16} /></span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};

export default ServicesSection;
