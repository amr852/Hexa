import React, { useEffect, useState } from 'react';
import './MyBazaarRequests.css';

const MyBazaarRequests = () => {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetch('/api/my-bazaar-requests') // Adjust endpoint as needed
      .then((res) => {
        if (!res.ok) throw new Error('you have no bazaar requests');
        return res.json();
      })
      .then((data) => {
        setRequests(data);
        setLoading(false);
      })
      .catch((err) => {
        setError(err.message);
        setLoading(false);
      });
  }, []);

  if (loading) return <div>Loading your bazaar requests...</div>;
  if (error) return <div>Error: {error}</div>;

  return (
    <div className="my-bazaar-requests-list">
      <h2>My Bazaar/Booth Requests (Pending or Rejected)</h2>
      {requests.length === 0 ? (
        <p>You have no pending or rejected requests for upcoming bazaars or booth setups.</p>
      ) : (
        <ul>
          {requests.map((req) => (
            <li key={req._id || req.id} className="my-bazaar-request-item">
              <h3>{req.bazaarName}</h3>
              <p>Date: {req.date}</p>
              <p>Location: {req.location}</p>
              <p>Status: {req.status}</p>
              {/* Add more fields as needed */}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default MyBazaarRequests;
