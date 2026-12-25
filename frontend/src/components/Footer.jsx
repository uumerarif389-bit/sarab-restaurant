import { ArrowRight, ArrowUp, Utensils } from 'lucide-react';

function Footer() {
  return (
    <footer className="site-footer premium-footer">
      <div className="container">
        <div className="footer-main row gx-4 gy-5">
          <div className="col-lg-5">
            <a className="footer-brand" href="#hero">
              <span className="site-brand-mark"><Utensils size={18} /></span>
              <span>Sarab<em>.</em></span>
            </a>
            <p className="footer-description">
              Fine dining, thoughtful hospitality, and a table worth gathering around in Karachi.
            </p>
          </div>
          <div className="col-lg-6 footer-links">
            <a href="#about">Our story <ArrowRight size={14} /></a>
            <a href="#menu">Menu <ArrowRight size={14} /></a>
            <a href="#hours">Opening hours <ArrowRight size={14} /></a>
            <a href="#contact-section">Contact <ArrowRight size={14} /></a>
            <a href="#reservation">Reserve a table <ArrowRight size={14} /></a>
          </div>
        </div>
        <div className="footer-bottom">
          <p>
            &copy; 2026 Sarab Restaurant. All Rights Reserved by{' '}
            <a href="https://bestwpware.com/" target="_blank" rel="noreferrer">Bestwpware</a>.
            {' '}Made with <span aria-label="love">♥</span>. Distributed by{' '}
            <a href="https://themewagon.com" target="_blank" rel="noreferrer">ThemeWagon</a>.
          </p>
          <a className="footer-top-link" href="#hero">
            Back to top <ArrowUp size={15} />
          </a>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
