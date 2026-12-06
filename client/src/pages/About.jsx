import { Link } from 'react-router-dom';

const VALUES = [
  { title: 'Craft', text: 'Every pair is chosen for materials, fit, and finish, not just the latest trend.' },
  { title: 'Fit', text: 'Size-level stock shows exactly what is available, so you only see shoes you can buy.' },
  { title: 'Trust', text: 'Clear pricing, a transparent checkout, and a team that answers when you reach out.' },
];

export default function About() {
  return (
    <div className="editorial">
      <section className="editorial-hero">
        <p className="eyebrow">Our story</p>
        <h1>Built for every step.</h1>
        <p className="lede">
          Jordan Shoes brings together men's, women's, and kids' footwear from trusted brands,
          with a shopping experience designed to be simple, honest, and a little bit special.
        </p>
      </section>

      <section className="editorial-split">
        <div className="editorial-panel">
          <p className="eyebrow eyebrow-light">Why we exist</p>
          <h2>Good shoes should be easy to find.</h2>
          <p>
            We built this store to make choosing a pair feel effortless. Filter by brand, size,
            and price, see real stock levels, and get help from our shop assistant at any time.
          </p>
          <Link to="/men" className="btn-primary btn-light">Explore the collection</Link>
        </div>
        <div className="editorial-values">
          {VALUES.map((v, i) => (
            <div key={v.title} className="value-item">
              <span className="value-num">0{i + 1}</span>
              <div>
                <h3>{v.title}</h3>
                <p className="hint">{v.text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="editorial-cta">
        <h2>Ready when you are.</h2>
        <p className="hint">Questions about an order, a size, or a product? We're happy to help.</p>
        <Link to="/contact" className="btn-secondary">Contact us</Link>
      </section>
    </div>
  );
}