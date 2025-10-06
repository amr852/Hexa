import React, { useEffect, useState } from 'react';
import './MyBazaars.css';

const MyBazaars = () => {
  const [bazaars, setBazaars] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetch('/api/my-bazaars') // Adjust endpoint as needed
      .then((res) => {
        if (!res.ok) throw new Error('You are not participating in any the available bazaars');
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

  if (loading) return <div>Loading your bazaars...</div>;
  if (error) return <div>Error: {error}</div>;

  return (
    <div className="my-bazaars-list">
      <h2>My Upcoming Bazaars & Booth Setups</h2>
      {bazaars.length === 0 ? (
        <p>You are not participating in any upcoming bazaars or booth setups.</p>
      ) : (
        <ul>
          {bazaars.map((bazaar) => (
            <li key={bazaar._id || bazaar.id} className="my-bazaar-item">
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

export default MyBazaars;
