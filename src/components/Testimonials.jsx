import { Star, Quote } from 'lucide-react';

const testimonials = [
  { name: 'Chioma Adekunle', role: 'Business owner', company: 'C & K Ventures', text: 'REX360 made my CAC registration easy to follow. I received the certificate within three days.', image: '/testmo1.webp' },
  { name: 'Emmanuel Okafor', role: 'Entrepreneur', company: 'EmaLink Ltd', text: 'Professional from start to finish. I always knew what information was needed next.', image: '/testmo2.webp' },
  { name: 'Adaeze Okonkwo', role: 'NGO founder', company: 'Grace & Mercy Ltd', text: 'The team guided us through the registration and kept the process moving clearly.', image: '/testmo3.webp' }
];

const Testimonials = () => (
  <section className="testimonial-section" aria-label="Client feedback">
    <div className="content-shell">
      <div className="testimonial-section__header">
        <div>
          <span className="section-kicker">Client notes</span>
          <h2>Clear enough to recommend.</h2>
        </div>
        <p>Short feedback from people who wanted the paperwork handled without unnecessary friction.</p>
      </div>

      <div className="testimonial-grid">
        {testimonials.map((testimonial) => (
          <article className="testimonial-card" key={testimonial.name}>
            <Quote className="testimonial-card__quote" size={24} aria-hidden="true" />
            <p className="testimonial-card__text">“{testimonial.text}”</p>
            <div className="testimonial-card__person">
              <img src={testimonial.image} alt="" width="80" height="80" loading="lazy" decoding="async" />
              <div>
                <strong>{testimonial.name}</strong>
                <span>{testimonial.role} · {testimonial.company}</span>
                <span className="testimonial-card__stars" aria-label="5 out of 5 stars">
                  {[1, 2, 3, 4, 5].map((star) => <Star key={star} size={13} fill="currentColor" aria-hidden="true" />)}
                </span>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  </section>
);

export default Testimonials;
