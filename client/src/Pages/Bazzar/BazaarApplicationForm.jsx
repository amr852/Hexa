import React, { useState } from 'react';
import './BazaarApplicationForm.css';

const MAX_ATTENDEES = 5;
const BOOTH_SIZES = [
  { label: '2x2', value: '2x2' },
  { label: '4x4', value: '4x4' }
];

const BazaarApplicationForm = ({ bazaarId, onSuccess }) => {
  const [attendees, setAttendees] = useState([
    { name: '', email: '' }
  ]);
  const [boothSize, setBoothSize] = useState('2x2');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  const handleAttendeeChange = (idx, field, value) => {
    const updated = attendees.map((a, i) =>
      i === idx ? { ...a, [field]: value } : a
    );
    setAttendees(updated);
  };

  const addAttendee = () => {
    if (attendees.length < MAX_ATTENDEES) {
      setAttendees([...attendees, { name: '', email: '' }]);
    }
  };

  const removeAttendee = (idx) => {
    setAttendees(attendees.filter((_, i) => i !== idx));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccess(null);
    try {
      const response = await fetch(`/api/bazaars/${bazaarId}/apply`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ attendees, boothSize })
      });
      if (!response.ok) throw new Error('Failed to submit application');
      setSuccess('Application submitted successfully!');
      setAttendees([{ name: '', email: '' }]);
      setBoothSize('2x2');
      if (onSuccess) onSuccess();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <form className="bazaar-application-form" onSubmit={handleSubmit}>
      <h2>Apply to Join Bazaar</h2>
      {attendees.map((attendee, idx) => (
        <div key={idx} className="attendee-fields">
          <input
            type="text"
            placeholder="Name"
            value={attendee.name}
            onChange={e => handleAttendeeChange(idx, 'name', e.target.value)}
            required
          />
          <input
            type="email"
            placeholder="Email"
            value={attendee.email}
            onChange={e => handleAttendeeChange(idx, 'email', e.target.value)}
            required
          />
          {attendees.length > 1 && (
            <button type="button" onClick={() => removeAttendee(idx)}>
              Remove
            </button>
          )}
        </div>
      ))}
      {attendees.length < MAX_ATTENDEES && (
        <button type="button" onClick={addAttendee}>
          Add Attendee
        </button>
      )}
      <div className="booth-size-select">
        <label>Booth Size:</label>
        <select value={boothSize} onChange={e => setBoothSize(e.target.value)}>
          {BOOTH_SIZES.map(size => (
            <option key={size.value} value={size.value}>{size.label}</option>
          ))}
        </select>
      </div>
      <button type="submit" disabled={loading}>
        {loading ? 'Submitting...' : 'Apply'}
      </button>
      {error && <div className="error">{error}</div>}
      {success && <div className="success">{success}</div>}
    </form>
  );
};

export default BazaarApplicationForm;
