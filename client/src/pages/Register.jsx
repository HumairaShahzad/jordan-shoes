import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (password !== confirm) {
      return setError('Passwords do not match.');
    }

    setSubmitting(true);
    try {
      await register(name, email, password);
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.error || 'Registration failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <aside className="auth-panel">
        <p className="eyebrow eyebrow-light">Join us</p>
        <h2>Create your account.</h2>
        <p>Save favorites, check out in seconds, and see every order in one place.</p>
      </aside>

      <section className="auth-form-wrap">
        <form className="auth-form" onSubmit={handleSubmit}>
          <p className="eyebrow">Register</p>
          <h1>Create account</h1>

          <label>
            Full name
            <input value={name} onChange={(e) => setName(e.target.value)} required />
          </label>
          <label>
            Email
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </label>
          <div className="form-row">
            <label>
              Password
              <input
                type="password" minLength={6} value={password}
                onChange={(e) => setPassword(e.target.value)} required
              />
            </label>
            <label>
              Confirm
              <input
                type="password" minLength={6} value={confirm}
                onChange={(e) => setConfirm(e.target.value)} required
              />
            </label>
          </div>
          <p className="hint">At least 6 characters.</p>

          {error && <p className="error">{error}</p>}

          <button className="btn-primary full-width" type="submit" disabled={submitting}>
            {submitting ? 'Creating account...' : 'Create account'}
          </button>

          <p className="hint auth-switch">
            Already have an account? <Link to="/login">Sign in</Link>
          </p>
        </form>
      </section>
    </div>
  );
}