import { motion } from 'framer-motion';
import { A11y, Keyboard, Pagination } from 'swiper/modules';
import { Swiper, SwiperSlide } from 'swiper/react';
import { Quote, Star } from 'lucide-react';
import 'swiper/css';
import 'swiper/css/pagination';

const testimonials = [
  {
    name: 'Mariam S.',
    role: 'Dinner guest',
    image: `${import.meta.env.BASE_URL}img/testimonial/1.jpg`,
    review: 'A beautiful evening from the first course to the last. The service felt warm and considered.',
  },
  {
    name: 'Usman R.',
    role: 'Regular guest',
    image: `${import.meta.env.BASE_URL}img/testimonial/2.jpg`,
    review: 'The seasonal menu is thoughtful, and every dish arrived with lovely attention to detail.',
  },
  {
    name: 'Amina K.',
    role: 'Celebration dinner',
    image: `${import.meta.env.BASE_URL}img/testimonial/3.jpg`,
    review: 'We celebrated with family at Sarab and felt looked after throughout the whole evening.',
  },
  {
    name: 'Daniyal A.',
    role: 'Karachi local',
    image: `${import.meta.env.BASE_URL}img/testimonial/4.jpg`,
    review: 'A calm dining room, beautiful flavours, and a team that makes you want to come back.',
  },
];

function Testimonials() {
  return (
    <section className="site-section site-testimonials" id="testimonials">
      <div className="container">
        <motion.div
          className="site-section-heading"
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.4 }}
        >
          <span className="site-eyebrow">Kind words from our guests</span>
          <h2 className="site-section-title">Shared around the <em>table.</em></h2>
          <p className="site-section-copy">The moments our guests take with them.</p>
        </motion.div>
        <Swiper
          className="testimonials-swiper"
          modules={[A11y, Keyboard, Pagination]}
          slidesPerView={1.08}
          spaceBetween={16}
          keyboard={{ enabled: true }}
          pagination={{ clickable: true }}
          breakpoints={{
            576: { slidesPerView: 2, spaceBetween: 18 },
            992: { slidesPerView: 3, spaceBetween: 22 },
          }}
        >
          {testimonials.map((testimonial) => (
            <SwiperSlide key={testimonial.name}>
              <motion.article
                className="testimonial-card"
                whileHover={{ y: -4 }}
                transition={{ duration: 0.25 }}
              >
                <Quote className="testimonial-quote-mark" size={30} aria-hidden="true" />
                <div className="testimonial-stars" aria-label="5 out of 5 stars">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star size={14} key={star} fill="currentColor" aria-hidden="true" />
                  ))}
                </div>
                <p className="testimonial-review">{testimonial.review}</p>
                <div className="testimonial-author">
                  <img
                    src={testimonial.image}
                    alt=""
                    loading="lazy"
                    decoding="async"
                  />
                  <div>
                    <h3>{testimonial.name}</h3>
                    <p>{testimonial.role}</p>
                  </div>
                </div>
              </motion.article>
            </SwiperSlide>
          ))}
        </Swiper>
      </div>
    </section>
  );
}

export default Testimonials;
