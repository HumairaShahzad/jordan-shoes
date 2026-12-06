import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

export default function ImageSearch({ onClose }) {
  const navigate = useNavigate();
  const [preview, setPreview] = useState('');
  const [hint, setHint] = useState('');
  const [error, setError] = useState('');

  // Free the preview URL when the panel closes
  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  const handleFile = (e) => {
    const file = e.target.files?.[0];
    setError('');
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Please choose an image file (JPG, PNG, or WebP).');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('Image must be smaller than 5 MB.');
      return;
    }
    setPreview(URL.createObjectURL(file));
  };

  const handleSearch = (e) => {
    e.preventDefault();
    if (!preview) return setError('Choose a photo first.');
    if (!hint.trim()) return setError('Add a few words describing the shoe, such as brand or style.');
    navigate(`/search?q=${encodeURIComponent(hint.trim())}`);
    onClose();
  };

  return (
    <div className="image-search-panel" role="dialog" aria-label="Search by image">
      <div className="image-search-header">
        <strong>Search by image</strong>
        <button type="button" className="link-btn" onClick={onClose}>Close</button>
      </div>

      <form onSubmit={handleSearch} className="image-search-form">
        <label className="image-drop">
          {preview ? (
            <img src={preview} alt="Your photo" />
          ) : (
            <span>Click to choose a photo</span>
          )}
          <input type="file" accept="image/*" onChange={handleFile} hidden />
        </label>

        <input
          className="image-search-hint"
          placeholder="Describe it, e.g. Jordan red high-top"
          value={hint}
          onChange={(e) => setHint(e.target.value)}
        />

        {error && <p className="error">{error}</p>}
        <button className="btn-primary full-width" type="submit">Search</button>
      </form>
    </div>
  );
}