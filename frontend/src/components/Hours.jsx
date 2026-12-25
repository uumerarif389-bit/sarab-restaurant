import { motion } from 'framer-motion';
import { ArrowRight, CalendarDays, Clock3 } from 'lucide-react';

const openingHours = [
  ['Monday – Tuesday', 'Closed', false],
  ['Wednesday – Thursday', '13:00 – 22:00 PKT', true],
  ['Friday – Saturday', '13:00 – 00:00 PKT', true],
  ['Sunday', '13:00 – 22:00 PKT', true],
];

function Hours() {
  return (
    <section className="site-section site-hours" id="hours">
      <div className="container">
        <motion.div
          className="site-section-heading"
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.4 }}
        >
          <span className="site-eyebrow">Asia/Karachi · PKT</span>
          <h2 className="site-section-title">Make time for <em>Sarab.</em></h2>
          <p className="site-section-copy">A little time set aside for a good meal.</p>
        </motion.div>
        <div className="row g-4 justify-content-center hours-grid">
          <div className="col-lg-7">
            <motion.div
              className="hours-card"
              initial={{ opacity: 0, x: -18 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, amount: 0.3 }}
            >
              <div className="hours-card-heading">
                <Clock3 size={19} />
                <span>Opening hours</span>
              </div>
              {openingHours.map(([day, hours, isOpen]) => (
                <div className="hours-row" key={day}>
                  <span><CalendarDays size={15} />{day}</span>
                  <strong className={isOpen ? '' : 'is-closed'}>{hours}</strong>
                </div>
              ))}
              <p className="hours-footnote">
                Reservations and service times are shown in Pakistan Standard Time (UTC+05:00).
              </p>
            </motion.div>
          </div>
          <div className="col-lg-4">
            <motion.div
              className="hours-invite"
              initial={{ opacity: 0, x: 18 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, amount: 0.3 }}
            >
              <span className="site-eyebrow">Your evening, well spent</span>
              <h3>Your table<br /><em>is waiting.</em></h3>
              <p>Join us for a thoughtful meal and a warm Karachi welcome.</p>
              <a href="#reservation">Reserve a table <ArrowRight size={16} /></a>
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default Hours;
