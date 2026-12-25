import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { A11y, Keyboard, Pagination } from 'swiper/modules';
import { Swiper, SwiperSlide } from 'swiper/react';
import { Maximize2, X } from 'lucide-react';
import 'swiper/css';
import 'swiper/css/pagination';

const galleryItems = [
  { image: `${import.meta.env.BASE_URL}img/portfolio/work1.jpg`, title: 'An evening at Sarab' },
  { image: `${import.meta.env.BASE_URL}img/portfolio/work2.jpg`, title: 'Seasonal ingredients' },
  { image: `${import.meta.env.BASE_URL}img/portfolio/work3.jpg`, title: 'Crafted at the pass' },
  { image: `${import.meta.env.BASE_URL}img/portfolio/work4.jpg`, title: 'A sweet finish' },
  { image: `${import.meta.env.BASE_URL}img/portfolio/work5.jpg`, title: 'The Sarab experience' },
];

function Gallery() {
  const [selectedImage, setSelectedImage] = useState(null);

  useEffect(() => {
    if (!selectedImage) return undefined;

    function closeOnEscape(event) {
      if (event.key === 'Escape') setSelectedImage(null);
    }

    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [selectedImage]);

  return (
    <section className="site-section site-gallery" id="gallery">
      <div className="container">
        <motion.div
          className="site-section-heading"
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.4 }}
        >
          <span className="site-eyebrow">A glimpse inside</span>
          <h2 className="site-section-title">The Sarab <em>experience.</em></h2>
          <p className="site-section-copy">
            A little of the atmosphere, craft, and care that make an evening here.
          </p>
        </motion.div>
        <Swiper
          className="gallery-swiper"
          modules={[A11y, Keyboard, Pagination]}
          slidesPerView={1.12}
          spaceBetween={16}
          keyboard={{ enabled: true }}
          pagination={{ clickable: true }}
          breakpoints={{
            576: { slidesPerView: 2, spaceBetween: 18 },
            900: { slidesPerView: 3, spaceBetween: 22 },
          }}
        >
          {galleryItems.map((item) => (
            <SwiperSlide key={item.image}>
              <motion.button
                className="gallery-slide"
                type="button"
                aria-label={`View ${item.title}`}
                onClick={() => setSelectedImage(item)}
                whileHover={{ y: -5 }}
                transition={{ duration: 0.25 }}
              >
                <img
                  src={item.image}
                  alt={item.title}
                  loading="lazy"
                  decoding="async"
                />
                <span className="gallery-slide-caption">
                  <span>{item.title}</span>
                  <Maximize2 size={17} aria-hidden="true" />
                </span>
              </motion.button>
            </SwiperSlide>
          ))}
        </Swiper>
      </div>

      <AnimatePresence>
        {selectedImage && (
          <motion.div
            className="gallery-lightbox"
            role="presentation"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={(event) => {
              if (event.target === event.currentTarget) setSelectedImage(null);
            }}
          >
            <motion.div
              className="gallery-lightbox-dialog"
              role="dialog"
              aria-modal="true"
              aria-label={selectedImage.title}
              initial={{ opacity: 0, y: 16, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.98 }}
            >
              <button
                className="gallery-lightbox-close"
                type="button"
                aria-label="Close image"
                onClick={() => setSelectedImage(null)}
              >
                <X size={20} />
              </button>
              <img src={selectedImage.image} alt={selectedImage.title} />
              <p>{selectedImage.title}</p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}

export default Gallery;
