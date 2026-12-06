export default function PageBanner({ eyebrow, title, image }) {
  return (
    <section className="page-banner" style={{ backgroundImage: `url(${image})` }}>
      <div>
        {eyebrow && <p className="eyebrow eyebrow-light">{eyebrow}</p>}
        <h1>{title}</h1>
      </div>
    </section>
  );
}