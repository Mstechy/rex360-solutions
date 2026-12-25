import { ClipboardCheck, MessageCircle, ShieldCheck, ArrowUpRight } from 'lucide-react';

const reasons = [
  {
    icon: ClipboardCheck,
    title: 'Requirements checked first',
    description: 'We identify the information and documents needed before the filing starts.'
  },
  {
    icon: MessageCircle,
    title: 'A real person at each handoff',
    description: 'Questions go to the team handling your request, not a generic queue.'
  },
  {
    icon: ShieldCheck,
    title: 'Official records, clearly delivered',
    description: 'You receive the result and the next action in a format you can keep.'
  }
];

export function WhyChooseUs() {
  return (
    <section className="trust-section">
      <div className="content-shell trust-section__grid">
        <div className="trust-section__intro">
          <span className="section-kicker">The REX360 standard</span>
          <h2>Good service is visible in the handoffs.</h2>
          <p>
            The value is not a louder promise. It is knowing what is required, who is
            responsible, and what happens next.
          </p>
          <a className="text-link" href="/services">
            View the service desk <ArrowUpRight size={16} aria-hidden="true" />
          </a>
        </div>

        <div className="trust-section__list">
          {reasons.map(({ icon: Icon, title, description }, index) => (
            <article className="trust-item" key={title}>
              <span className="trust-item__number">0{index + 1}</span>
              <Icon size={20} strokeWidth={1.8} aria-hidden="true" />
              <div>
                <h3>{title}</h3>
                <p>{description}</p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

export default WhyChooseUs;
