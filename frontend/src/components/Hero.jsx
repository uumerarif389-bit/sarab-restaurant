import { motion } from 'framer-motion';
import { ArrowDown, ArrowRight, Sparkles } from 'lucide-react';

function Hero() {
  return (
    <section className="site-hero" id="hero">
      <motion.div
        className="site-hero-image"
        aria-hidden="true"
        initial={{ scale: 1.08 }}
        animate={{ scale: 1 }}
        transition={{ duration: 2.2, ease: 'easeOut' }}
      />
      <div className="site-hero-shade" aria-hidden="true" />
      <div className="container site-hero-content">
        <motion.div
          className="site-hero-copy"
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.15, ease: 'easeOut' }}
        >
          <span className="site-eyebrow site-hero-eyebrow">
            <Sparkles size={15} />
            An intimate dining experience in Karachi
          </span>
          <h1>
            A table for
            <br />
            <em>the memorable.</em>
          </h1>
          <p>
            Thoughtfully prepared, graciously served. Find your place at Sarab for
            unhurried evenings and food worth sharing.
          </p>
          <div className="site-hero-actions">
            <a className="site-button" href="#reservation">
              Book a table
              <ArrowRight size={17} />
            </a>
            <a className="site-text-link" href="#menu">
              Explore the menu
            </a>
          </div>
          <div className="site-hero-note">
            <span className="site-hero-note-line" />
            <span>Seasonal Pakistani cuisine · Asia/Karachi</span>
          </div>
        </motion.div>
        <a className="site-scroll-cue" href="#about" aria-label="Scroll to our story">
          <span>Discover Sarab</span>
          <ArrowDown size={16} />
        </a>
      </div>
    </section>
  );
}

export default Hero;
