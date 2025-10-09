import React, { useEffect, useState } from 'react';
import './BazaarsList.css';

const BazaarsList = () => {
  const [bazaars, setBazaars] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetch('/api/bazaars')
      .then((res) => {
        if (!res.ok) throw new Error('there is no upcoming bazaars');
        return res.json();
      })
      .then((data) => {
        setBazaars(data);
        setLoading(false);
      })
      .catch((err) => {
        setError(err.message);
        setLoading(false);
      });
  }, []);

  if (loading) return <div>Loading bazaars...</div>;
  if (error) return <div>Error: {error}</div>;

  return (
    <div className="bazaars-list">
      <h2>Upcoming Bazaars</h2>
      {bazaars.length === 0 ? (
        <p>No upcoming bazaars found.</p>
      ) : (
        <ul>
          {bazaars.map((bazaar) => (
            <li key={bazaar._id || bazaar.id} className="bazaar-item">
              <h3>{bazaar.name}</h3>
              <p>Date: {bazaar.date}</p>
              <p>Location: {bazaar.location}</p>
              {/* Add more fields as needed */}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default BazaarsList;
