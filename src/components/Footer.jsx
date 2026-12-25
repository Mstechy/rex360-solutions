import React from 'react';
import { ArrowUpRight, Facebook, Instagram, Mail, MessageCircle, Phone } from 'lucide-react';
import { Link } from 'react-router-dom';

const Footer = () => {
  const year = new Date().getFullYear();
  const socialLinks = [
    { label: 'Instagram', href: 'https://www.instagram.com/rex360_solution?igsh=MW84MmwzNXF1MnNxOA==', icon: Instagram },
    { label: 'Facebook', href: 'https://www.facebook.com/rex360solutions', icon: Facebook },
    { label: 'WhatsApp', href: 'https://wa.me/2349048349548?text=Hello%20REX360%20Solutions%2C%20I%20want%20to%20register%20my%20business.', icon: MessageCircle },
  ];

  return (
    <footer id="contact-footer" className="site-footer">
      <div className="site-footer__cta content-shell">
        <div>
          <div className="eyebrow eyebrow--light"><span className="eyebrow-dot eyebrow-dot--light" /> Talk to a real team</div>
          <h2>Make the next step feel simple.</h2>
        </div>
        <a className="button button--green" href="https://wa.me/2349048349548?text=Hello%20REX360%20Solutions%2C%20I%20want%20to%20register%20my%20business." target="_blank" rel="noopener noreferrer" data-analytics-label="footer_whatsapp_cta">
          Start on WhatsApp <ArrowUpRight size={17} />
        </a>
      </div>

      <div className="site-footer__main content-shell">
        <div className="site-footer__brand">
          <img src="/logo.png" alt="REX360 Solutions" width="150" height="54" loading="lazy" />
          <p>Official business registration and compliance support for founders building in Nigeria.</p>
          <div className="site-footer__socials" aria-label="Social media links">
            {socialLinks.map(({ label, href, icon: Icon }) => (
              <a key={label} href={href} target="_blank" rel="noopener noreferrer" aria-label={`Follow REX360 on ${label}`} data-analytics-label={`footer_${label.toLowerCase()}`}>
                <Icon size={17} />
              </a>
            ))}
          </div>
        </div>

        <div>
          <h3>Explore</h3>
          <div className="site-footer__links">
            <Link to="/services">Services</Link>
            <Link to="/#how-it-works">How it works</Link>
            <Link to="/#about-doris">About the team</Link>
            <Link to="/news">News & updates</Link>
          </div>
        </div>

        <div>
          <h3>Contact</h3>
          <div className="site-footer__contact">
            <a href="tel:09048349548" data-analytics-label="footer_phone"><Phone size={16} /> 0904 834 9548</a>
            <a href="mailto:info@rex360solutions.com" data-analytics-label="footer_email"><Mail size={16} /> info@rex360solutions.com</a>
          </div>
        </div>

        <div className="site-footer__note">
          <span>REX360 / NIGERIA</span>
          <p>Clear process. Official channels. Human support from start to finish.</p>
          <a href="#contact-footer">Speak with us <ArrowUpRight size={15} /></a>
        </div>
      </div>

      <div className="site-footer__bottom content-shell">
        <span>© {year} REX360 SOLUTIONS. All rights reserved.</span>
        <span>Business registration • Compliance • Growth</span>
      </div>
    </footer>
  );
};

export default Footer;
