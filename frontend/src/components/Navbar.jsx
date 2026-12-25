import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, ArrowUp, CalendarDays, Menu, Utensils, X } from 'lucide-react';

const navigationLinks = [
  ['Home', '#hero'],
  ['About', '#about'],
  ['Menu', '#menu'],
  ['Gallery', '#gallery'],
  ['Chefs', '#chefs'],
  ['Hours', '#hours'],
  ['Contact', '#contact-section'],
];

function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [showBackToTop, setShowBackToTop] = useState(false);

  useEffect(() => {
    function updateScrollState() {
      setScrolled(window.scrollY > 24);
      setShowBackToTop(window.scrollY > 400);
    }

    updateScrollState();
    window.addEventListener('scroll', updateScrollState, { passive: true });
    return () => window.removeEventListener('scroll', updateScrollState);
  }, []);

  function closeMenu() {
    setMenuOpen(false);
  }

  return (
    <>
      <motion.header
        className={`site-navbar ${scrolled ? 'is-scrolled' : ''}`}
        id="nav"
        initial={{ y: -24, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.55, ease: 'easeOut' }}
      >
        <div className="site-nav-inner container">
          <a className="site-brand" href="#hero" onClick={closeMenu} aria-label="Sarab home">
            <span className="site-brand-mark"><Utensils size={19} strokeWidth={1.7} /></span>
            <span className="site-brand-copy">
              <strong>Sarab</strong>
              <small>Fine dining · Karachi</small>
            </span>
          </a>

          <nav className="site-desktop-nav" aria-label="Main navigation">
            {navigationLinks.map(([label, href]) => (
              <a className="site-nav-link" href={href} key={href} onClick={closeMenu}>
                {label}
              </a>
            ))}
          </nav>

          <div className="site-nav-actions">
            <a className="site-nav-cta" href="#reservation" onClick={closeMenu}>
              <CalendarDays size={16} />
              <span>Reserve a table</span>
              <ArrowRight size={15} />
            </a>
            <button
              className="site-nav-toggle"
              type="button"
              aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-controls="mobile-navigation"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((open) => !open)}
            >
              {menuOpen ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>
        </div>
        <AnimatePresence>
          {menuOpen && (
            <motion.nav
              className="site-mobile-nav"
              id="mobile-navigation"
              aria-label="Mobile navigation"
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
            >
              {navigationLinks.map(([label, href]) => (
                <a className="site-nav-link" href={href} key={href} onClick={closeMenu}>
                  {label}
                </a>
              ))}
              <a className="site-nav-cta" href="#reservation" onClick={closeMenu}>
                <CalendarDays size={16} />
                Reserve a table
              </a>
            </motion.nav>
          )}
        </AnimatePresence>
      </motion.header>
      <AnimatePresence>
        {showBackToTop && (
          <motion.button
            className="back-to-top is-visible"
            type="button"
            aria-label="Back to top"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          >
            <ArrowUp size={20} />
          </motion.button>
        )}
      </AnimatePresence>
    </>
  );
}

export default Navbar;
