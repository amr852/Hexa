import React, { useState } from 'react';
import './BoothApplicationForm.css';

const MAX_ATTENDEES = 5;
const BOOTH_SIZES = [
  { label: '2x2', value: '2x2' },
  { label: '4x4', value: '4x4' }
];
const DURATIONS = [1, 2, 3, 4]; // weeks

// Dummy map locations for selection (replace with real map integration as needed)
const MAP_LOCATIONS = [
  { label: 'North Wing', value: 'north-wing' },
  { label: 'South Wing', value: 'south-wing' },
  { label: 'East Hall', value: 'east-hall' },
  { label: 'West Hall', value: 'west-hall' }
];

const BoothApplicationForm = ({ onSuccess }) => {
  const [attendees, setAttendees] = useState([{ name: '', email: '' }]);
  const [duration, setDuration] = useState(1);
  const [location, setLocation] = useState(MAP_LOCATIONS[0].value);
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
      const response = await fetch('/api/booth/apply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ attendees, duration, location, boothSize })
      });
      if (!response.ok) throw new Error('Failed to submit booth application');
      setSuccess('Booth application submitted successfully!');
      setAttendees([{ name: '', email: '' }]);
      setDuration(1);
      setLocation(MAP_LOCATIONS[0].value);
      setBoothSize('2x2');
      if (onSuccess) onSuccess();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <form className="booth-application-form" onSubmit={handleSubmit}>
      <h2>Apply for a Booth in Platform</h2>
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
      <div className="duration-select">
        <label>Duration (weeks):</label>
        <select value={duration} onChange={e => setDuration(Number(e.target.value))}>
          {DURATIONS.map(week => (
            <option key={week} value={week}>{week} week{week > 1 ? 's' : ''}</option>
          ))}
        </select>
      </div>
      <div className="location-select">
        <label>Location in Platform:</label>
        <select value={location} onChange={e => setLocation(e.target.value)}>
          {MAP_LOCATIONS.map(loc => (
            <option key={loc.value} value={loc.value}>{loc.label}</option>
          ))}
        </select>
        {/* Replace with a map UI for real map selection if available */}
      </div>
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

export default BoothApplicationForm;
