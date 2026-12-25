import { motion } from 'framer-motion';

const chefs = [
  { name: 'Ayesha Khan', role: 'Executive Chef', years: '12 years of craft' },
  { name: 'Hamza Raza', role: 'Chef de Cuisine', years: 'Modern Pakistani cuisine' },
  { name: 'Sara Malik', role: 'Pastry Chef', years: 'Seasonal desserts' },
  { name: 'Bilal Ahmed', role: 'Sous Chef', years: 'From the open kitchen' },
];

function Chefs() {
  return (
    <section className="site-section site-chefs" id="chefs">
      <div className="container">
        <motion.div
          className="site-section-heading"
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.4 }}
        >
          <span className="site-eyebrow">The people behind each plate</span>
          <h2 className="site-section-title">Meet our <em>chefs.</em></h2>
          <p className="site-section-copy">
            A kitchen led by curiosity, craft, and a deep respect for ingredients.
          </p>
        </motion.div>
        <div className="row g-4 chef-grid">
          {chefs.map((chef, index) => (
            <div className="col-sm-6 col-lg-3" key={chef.name}>
              <motion.article
                className="chef-card"
                whileHover={{ y: -5 }}
                transition={{ duration: 0.25 }}
              >
                <div className="chef-image">
                  <img
                    src={`${import.meta.env.BASE_URL}img/chefs/${index + 1}.jpg`}
                    alt={chef.name}
                    loading="lazy"
                    decoding="async"
                  />
                </div>
                <div className="chef-card-body">
                  <span>{chef.role}</span>
                  <h3>{chef.name}</h3>
                  <p>{chef.years}</p>
                </div>
              </motion.article>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export default Chefs;
