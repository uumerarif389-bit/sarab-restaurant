import About from '../components/About.jsx';
import Chefs from '../components/Chefs.jsx';
import Contact from '../components/Contact.jsx';
import Footer from '../components/Footer.jsx';
import Gallery from '../components/Gallery.jsx';
import Hero from '../components/Hero.jsx';
import Hours from '../components/Hours.jsx';
import MenuSection from '../components/MenuSection.jsx';
import Navbar from '../components/Navbar.jsx';
import ReservationSection from '../components/ReservationSection.jsx';
import Testimonials from '../components/Testimonials.jsx';

function HomePage() {
  return (
    <>
      <Navbar />
      <main>
        <Hero />
        <About />
        <MenuSection />
        <Gallery />
        <Chefs />
        <Hours />
        <Testimonials />
        <ReservationSection />
        <Contact />
      </main>
      <Footer />
    </>
  );
}

export default HomePage;
