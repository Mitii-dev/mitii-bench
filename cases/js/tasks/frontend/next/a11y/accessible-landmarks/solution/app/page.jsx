export default function Page() {
  return (
    <>
      <header>
        <h1>Northstar Studio</h1>
      </header>

      <nav aria-label="Main navigation">
        <a href="#overview">Overview</a>
        <a href="#services">Services</a>
        <a href="#contact">Contact</a>
      </nav>

      <main id="overview">
        <h2>Welcome to Northstar Studio</h2>
        <p>We help businesses create meaningful digital experiences.</p>

        <section id="services">
          <h2>Our Services</h2>
          <p>Explore our services and solutions.</p>
        </section>

        <section id="contact">
          <h2>Contact</h2>
          <p>Get in touch with our team.</p>
        </section>
      </main>

      <aside>
        <h2>Related Information</h2>
        <p>Explore additional resources and updates.</p>
      </aside>
    </>
  );
}
