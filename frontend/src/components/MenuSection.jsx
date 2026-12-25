import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { useQuery } from '@tanstack/react-query';
import { Coffee, Sparkles, UtensilsCrossed } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api.js';

const categories = ['All', 'Starters', 'Mains', 'Desserts', 'Beverages'];

function formatPrice(price) {
  return `PKR ${new Intl.NumberFormat('en-PK', {
    maximumFractionDigits: 0,
  }).format(price)}`;
}

function MenuSection() {
  const [activeCategory, setActiveCategory] = useState('All');
  const {
    data: menuItems = [],
    isPending,
    error,
  } = useQuery({
    queryKey: ['menu'],
    queryFn: async ({ signal }) => {
      const response = await api.get('/menu', { signal });
      if (!Array.isArray(response.data)) {
        throw new Error('The menu response was not in the expected format.');
      }
      return response.data;
    },
  });

  useEffect(() => {
    if (error) toast.error('The menu could not be loaded. Please try again later.');
  }, [error]);

  const visibleItems =
    activeCategory === 'All'
      ? menuItems
      : menuItems.filter((item) => item.category === activeCategory);

  return (
    <section className="site-section site-menu" id="menu">
      <div className="container">
        <motion.div
          className="site-section-heading"
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.4 }}
        >
          <span className="site-eyebrow">A considered selection</span>
          <h2 className="site-section-title">The Sarab <em>menu.</em></h2>
          <p className="site-section-copy">
            Seasonal plates, prepared with care and served at your table.
          </p>
        </motion.div>

        <div className="menu-filters" role="tablist" aria-label="Filter menu by category">
          {categories.map((category) => (
            <button
              className={`menu-filter ${activeCategory === category ? 'is-active' : ''}`}
              key={category}
              type="button"
              role="tab"
              aria-selected={activeCategory === category}
              onClick={() => setActiveCategory(category)}
            >
              {category}
            </button>
          ))}
        </div>

        {isPending && (
          <div className="menu-grid" aria-label="Loading menu">
            {Array.from({ length: 3 }, (_, index) => (
              <div className="menu-skeleton" key={index}>
                <div className="skeleton-shimmer" />
                <div className="menu-skeleton-copy">
                  <span className="skeleton-line short" />
                  <span className="skeleton-line" />
                  <span className="skeleton-line medium" />
                </div>
              </div>
            ))}
          </div>
        )}
        {!isPending && error && (
          <div className="site-empty-state" role="alert">
            <UtensilsCrossed size={23} />
            <p>The menu is temporarily unavailable. Please try again shortly.</p>
          </div>
        )}
        {!isPending && !error && visibleItems.length === 0 && (
          <div className="site-empty-state">
            <Coffee size={23} />
            <p>No dishes are listed in this category yet.</p>
          </div>
        )}
        {!isPending && !error && visibleItems.length > 0 && (
          <div className="menu-grid" id="mgrid">
            {visibleItems.map((item, index) => (
              <motion.article
                className="menu-card"
                key={item._id || item.name}
                initial={{ opacity: 0, y: 22 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.45, delay: (index % 3) * 0.07 }}
                whileHover={{ y: -5 }}
              >
                <div className="menu-card-image">
                  <img
                    src={item.image || `${import.meta.env.BASE_URL}img/menu/1.jpg`}
                    alt={item.name}
                    loading="lazy"
                    decoding="async"
                  />
                </div>
                <div className="menu-card-body">
                  <div className="menu-card-meta">
                    <span>{item.category}</span>
                    <Sparkles size={15} aria-hidden="true" />
                  </div>
                  <h3>{item.name}</h3>
                  <p>{item.description}</p>
                  <strong>{formatPrice(item.price)}</strong>
                </div>
              </motion.article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

export default MenuSection;
