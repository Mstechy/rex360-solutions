import { Helmet } from 'react-helmet-async';

const SITE_ORIGIN = 'https://www.rex360solutions.com';

const ROUTE_METADATA = {
  '/': {
    title: 'CAC Registration Nigeria | REX360 Solutions',
    description: 'Register your business name, company, NGO or trademark in Nigeria with REX360 Solutions, a CAC accredited agent.',
  },
  '/services': {
    title: 'CAC Registration Services Nigeria | REX360 Solutions',
    description: 'Explore CAC business name, company, NGO, trademark and compliance registration services in Nigeria.',
  },
  '/news': {
    title: 'CAC News & Business Registration Updates | REX360 Solutions',
    description: 'Read CAC registration guidance, business updates and practical tips for entrepreneurs in Nigeria.',
  },
  '/register': {
    title: 'Start CAC Registration | REX360 Solutions',
    description: 'Start your CAC business registration application with REX360 Solutions.',
  },
  '/apply': {
    title: 'Apply for CAC Registration | REX360 Solutions',
    description: 'Submit your CAC registration request and receive guidance from REX360 Solutions.',
  },
};

export default function RouteSEO({ pathname }) {
  const isAdmin = pathname === '/admin' || pathname.startsWith('/admin/');
  const basePath = pathname.startsWith('/register/') ? '/register' : pathname;
  const metadata = ROUTE_METADATA[basePath] || {
    title: 'REX360 Solutions | CAC Registration Nigeria',
    description: 'CAC registration and business support services for entrepreneurs and organisations in Nigeria.',
  };
  const canonical = isAdmin ? `${SITE_ORIGIN}/admin` : `${SITE_ORIGIN}${basePath === '/' ? '/' : basePath}`;

  return (
    <Helmet>
      <title>{isAdmin ? 'Admin | REX360 Solutions' : metadata.title}</title>
      <meta name="description" content={metadata.description} />
      <meta name="robots" content={isAdmin ? 'noindex, nofollow' : 'index, follow'} />
      <link rel="canonical" href={canonical} />
      <meta property="og:url" content={canonical} />
      <meta property="og:title" content={metadata.title} />
      <meta property="og:description" content={metadata.description} />
      <meta name="twitter:title" content={metadata.title} />
      <meta name="twitter:description" content={metadata.description} />
    </Helmet>
  );
}
