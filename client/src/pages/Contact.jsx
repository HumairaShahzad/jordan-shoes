import { useState } from 'react';

const EMPTY = { name: '', email: '', subject: '', message: '' };

export default function Contact() {
  const [form, setForm] = useState(EMPTY);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  const update = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');
    if (form.message.trim().length < 10) {
      return setError('Please write at least 10 characters so we can help you properly.');
    }
    // Demo only: there is no contact endpoint on the server yet
    setSent(true);
    setForm(EMPTY);
  };

  return (
    <div className="editorial">
      <section className="editorial-hero editorial-hero-compact">
        <p className="eyebrow">Get in touch</p>
        <h1>We'd love to hear from you.</h1>
      </section>

      <section className="contact-wrap">
        <aside className="contact-info">
          <div>
            <p className="eyebrow">Email</p>
            <p className="contact-value">support@jordan.local</p>
          </div>
          <div>
            <p className="eyebrow">Hours</p>
            <p className="contact-value">Monday to Saturday<br />9:00 to 18:00</p>
          </div>
          <div>
            <p className="eyebrow">Need faster help?</p>
            <p className="hint">Tap the chat button at the bottom right of any page.</p>
          </div>
        </aside>

        {sent ? (
          <div className="contact-success">
            <p className="eyebrow">Message received</p>
            <h2>Thank you.</h2>
            <p className="hint">We'll reply to your email soon.</p>
            <button className="btn-secondary" onClick={() => setSent(false)}>Send another message</button>
          </div>
        ) : (
          <form className="contact-form" onSubmit={handleSubmit}>
            <div className="form-row">
              <label>Name<input value={form.name} onChange={update('name')} required /></label>
              <label>Email<input type="email" value={form.email} onChange={update('email')} required /></label>
            </div>
            <label>Subject<input value={form.subject} onChange={update('subject')} required /></label>
            <label>
              Message
              <textarea rows={6} value={form.message} onChange={update('message')} required />
            </label>
            {error && <p className="error">{error}</p>}
            <button className="btn-primary" type="submit">Send message</button>
          </form>
        )}
      </section>
    </div>
  );
}