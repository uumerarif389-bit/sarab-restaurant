import { motion } from 'framer-motion';
import { ArrowRight, Clock3, Mail, MapPin, Phone } from 'lucide-react';

const contactDetails = [
  { label: 'Address', value: 'Clifton, Karachi, Pakistan', icon: MapPin },
  { label: 'Phone', value: '+92 300 0000000', href: 'tel:+923000000000', icon: Phone },
  {
    label: 'Email',
    value: 'reservations@sarab.pk',
    href: 'mailto:reservations@sarab.pk',
    icon: Mail,
  },
  { label: 'Reservations', value: 'Wednesday – Sunday · 13:00–00:00 PKT', icon: Clock3 },
];

function Contact() {
  return (
    <section className="site-section site-contact" id="contact-section">
      <div className="container">
        <div className="contact-panel">
          <motion.div
            className="contact-details"
            initial={{ opacity: 0, x: -20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.25 }}
          >
            <span className="site-eyebrow">We would love to welcome you</span>
            <h2 className="site-section-title">Find <em>Sarab.</em></h2>
            <p className="contact-intro">
              For reservations or questions, our Karachi team is happy to help.
            </p>
            <div className="contact-detail-list">
              {contactDetails.map(({ label, value, href, icon: Icon }) => (
                <div className="contact-detail" key={label}>
                  <span className="contact-detail-icon"><Icon size={18} /></span>
                  <div>
                    <span>{label}</span>
                    {href ? <a href={href}>{value}</a> : <p>{value}</p>}
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
          <motion.div
            className="contact-invitation"
            initial={{ opacity: 0, x: 20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.25 }}
          >
            <span className="contact-invitation-number">01 / KARACHI</span>
            <span className="site-eyebrow">An evening to remember</span>
            <h2>The pleasure of a<br /><em>well-set table.</em></h2>
            <p>
              Gather with friends, celebrate something special, or simply enjoy a
              beautifully prepared meal.
            </p>
            <a className="site-button" href="#reservation">
              Plan your visit <ArrowRight size={17} />
            </a>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

export default Contact;
