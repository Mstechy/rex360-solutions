import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowUpRight, Menu, X } from 'lucide-react';

const navLinks = [
  { name: 'Services', path: '/#services-section' },
  { name: 'How it works', path: '/#how-it-works' },
  { name: 'About', path: '/#about-doris' },
  { name: 'News', path: '/news' },
];

const Navbar = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const location = useLocation();

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 12);
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    setIsOpen(false);
  }, [location.pathname, location.hash]);

  const renderLink = (link, mobile = false) => (
    <Link
      key={link.name}
      to={link.path}
      onClick={() => mobile && setIsOpen(false)}
      data-analytics-label={`nav_${link.name.toLowerCase().replace(/\s+/g, '_')}`}
      className={mobile ? 'mobile-nav-link' : 'site-nav-link'}
    >
      {link.name}
    </Link>
  );

  return (
    <>
      <div className="site-announcement" role="status">
        <div className="site-announcement__inner">
          <span className="site-status-dot" aria-hidden="true" />
          <span>Official CAC registration support for ambitious Nigerian businesses</span>
          <a href="tel:09048349548" data-analytics-label="announcement_call">Call the team <ArrowUpRight size={13} /></a>
        </div>
      </div>

      <nav className={`site-nav ${isScrolled ? 'site-nav--scrolled' : ''}`} aria-label="Primary navigation">
        <div className="site-nav__inner">
          <Link to="/" className="site-brand" aria-label="REX360 Solutions home" data-analytics-label="nav_home">
            <img src="/logo.png" alt="REX360 Solutions" width="150" height="54" />
          </Link>

          <div className="site-nav__links" aria-label="Desktop navigation">
            {navLinks.map((link) => renderLink(link))}
          </div>

          <Link
            to="/services"
            className="button button--dark site-nav__cta"
            data-analytics-label="nav_get_started"
          >
            Get started <ArrowUpRight size={16} />
          </Link>

          <button
            type="button"
            className="site-menu-toggle"
            onClick={() => setIsOpen((open) => !open)}
            aria-expanded={isOpen}
            aria-controls="mobile-menu"
            aria-label={isOpen ? 'Close menu' : 'Open menu'}
          >
            {isOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>

        {isOpen && (
          <div id="mobile-menu" className="site-mobile-menu">
            <div className="site-mobile-menu__links">
              {navLinks.map((link) => renderLink(link, true))}
              <Link
                to="/services"
                onClick={() => setIsOpen(false)}
                className="button button--green site-mobile-menu__cta"
                data-analytics-label="mobile_get_started"
              >
                Explore services <ArrowUpRight size={17} />
              </Link>
            </div>
          </div>
        )}
      </nav>
    </>
  );
};

export default Navbar;
