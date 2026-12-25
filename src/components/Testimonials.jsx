import { Check, FileText, MessageCircle } from 'lucide-react';

const expectations = [
  { icon: FileText, label: 'A clear brief before work begins' },
  { icon: MessageCircle, label: 'A direct answer when something changes' },
  { icon: Check, label: 'A usable record at the end of the process' }
];

const Testimonials = () => (
  <section className="expectations-section" aria-label="What to expect from REX360 Solutions">
    <div className="content-shell expectations-section__inner">
      <span className="section-kicker">What to expect</span>
      <h2>Professional support, without the theatre.</h2>
      <p>Every request should leave you with less uncertainty than when you arrived.</p>
      <div className="expectations-list">
        {expectations.map(({ icon: Icon, label }) => (
          <div className="expectation" key={label}>
            <Icon size={19} strokeWidth={1.8} aria-hidden="true" />
            <span>{label}</span>
          </div>
        ))}
      </div>
    </div>
  </section>
);

export default Testimonials;
