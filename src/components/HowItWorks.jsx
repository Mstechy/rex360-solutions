import { ArrowRight, ClipboardList, FileCheck2, Send, CircleCheck } from 'lucide-react';

const steps = [
  { icon: ClipboardList, title: 'Tell us what you need', description: 'Choose the service and share the essentials about your business.' },
  { icon: FileCheck2, title: 'We check the brief', description: 'The team reviews the requirements so avoidable gaps are caught early.' },
  { icon: Send, title: 'The filing moves', description: 'Your request is prepared and handled through the appropriate official channel.' },
  { icon: CircleCheck, title: 'You receive the record', description: 'We share the outcome and explain the next useful action.' }
];

const HowItWorks = () => (
  <section className="process-section" id="how-it-works" aria-labelledby="how-it-works-title">
    <div className="content-shell">
      <div className="process-section__header">
        <div>
          <span className="section-kicker">The workflow</span>
          <h2 id="how-it-works-title">A simple route from request to record.</h2>
        </div>
        <p>Four deliberate handoffs keep the work easy to follow without making the process feel heavy.</p>
      </div>

      <div className="process-grid">
        {steps.map(({ icon: Icon, title, description }, index) => (
          <article className="process-step" key={title}>
            <div className="process-step__top">
              <span>0{index + 1}</span>
              <Icon size={21} strokeWidth={1.8} aria-hidden="true" />
              {index < steps.length - 1 && <ArrowRight className="process-step__arrow" size={18} aria-hidden="true" />}
            </div>
            <h3>{title}</h3>
            <p>{description}</p>
          </article>
        ))}
      </div>

      <div className="process-section__footer">
        <span>Ready when you are.</span>
        <a className="button button--primary" href="/services">Start with a service <ArrowRight size={17} aria-hidden="true" /></a>
      </div>
    </div>
  </section>
);

export default HowItWorks;
