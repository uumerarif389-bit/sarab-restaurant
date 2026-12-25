import { motion } from 'framer-motion';
import { ArrowUpRight, Leaf, Sparkles, Wine } from 'lucide-react';

function About() {
  return (
    <section className="site-section site-story" id="about">
      <div className="container">
        <div className="row align-items-center gx-4 gy-5">
          <motion.div
            className="col-lg-6"
            initial={{ opacity: 0, x: -28 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.7 }}
          >
            <div className="story-visual">
              <img
                className="story-image-main"
                src={`${import.meta.env.BASE_URL}img/about1.jpg`}
                alt="The warm, intimate dining room at Sarab"
                loading="lazy"
                decoding="async"
              />
              <img
                className="story-image-detail"
                src={`${import.meta.env.BASE_URL}img/about2.jpg`}
                alt="A carefully plated Sarab dish"
                loading="lazy"
                decoding="async"
              />
              <div className="story-stamp">
                <Sparkles size={18} />
                <span>Made with<br />care</span>
              </div>
            </div>
          </motion.div>
          <motion.div
            className="col-lg-6"
            initial={{ opacity: 0, x: 28 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.7, delay: 0.1 }}
          >
            <span className="site-eyebrow">Our story</span>
            <h2 className="site-section-title">
              A Karachi table,
              <br />
              <em>made to be shared.</em>
            </h2>
            <p className="site-section-copy">
              Sarab brings the warmth of Pakistani hospitality to a considered fine-dining
              experience. We pair seasonal produce with carefully crafted menus, then serve
              every course with the welcome of a familiar table.
            </p>
            <div className="story-points">
              <div className="story-point">
                <span className="story-point-icon"><Leaf size={18} /></span>
                <div>
                  <h3>Ingredients with a sense of place</h3>
                  <p>Thoughtfully selected produce, prepared fresh for every service.</p>
                </div>
              </div>
              <div className="story-point">
                <span className="story-point-icon"><Wine size={18} /></span>
                <div>
                  <h3>Hospitality, down to the detail</h3>
                  <p>A gracious team makes every gathering feel personal.</p>
                </div>
              </div>
            </div>
            <a className="site-text-link story-link" href="#menu">
              Discover our menu <ArrowUpRight size={16} />
            </a>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

export default About;
