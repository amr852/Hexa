import React, { useEffect, useState, useCallback } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import Header from '../../components/Header';
import EventCard from '../../components/EventCard';
import './Events.css'; // This CSS file now contains all our dark styles

const MyFavorites = () => {
  const navigate = useNavigate();
  const [favoriteEvents, setFavoriteEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const user = JSON.parse(localStorage.getItem("user")) || {};

  const fetchFavoriteEvents = useCallback(async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem("token");
      // This endpoint needs to be created in the backend
      const res = await axios.get('http://localhost:3000/api/users/favorites', {
        headers: { Authorization: `Bearer ${token}` },
      });
      setFavoriteEvents(res.data.favorites || []);
    } catch (err) {
      setError('Failed to fetch your favorite events.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchFavoriteEvents();
  }, [fetchFavoriteEvents]);

  // This function will be called from the EventCard to remove it from the UI
  const handleUnfavorite = (eventId) => {
    setFavoriteEvents((prevEvents) => prevEvents.filter((event) => event._id !== eventId));
  };

  if (loading) {
    return (
      <div className="events-dark-container">
        <Header />
        <div className="events-dark-loading"><strong>Loading Favorites...</strong></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="events-dark-container">
        <Header />
        <div className="events-dark-error">{error}</div>
      </div>
    );
  }

  return (
    <div className="events-dark-container">
      <Header />
      <div className="events-dark-content">
        <button className="events-dark-backbtn" onClick={() => navigate(-1)}>← Back</button>
        <h1 className="events-dark-title">My Favorite Events</h1>
        <div className="events-dark-grid">
          {favoriteEvents.length === 0 ? (
            <div className="events-dark-empty">You haven't favorited any events yet.</div>
          ) : (
            favoriteEvents.map((event) => (
              <EventCard 
                key={event._id} 
                event={event} 
                userRole={user.role} 
                isInitiallyFavorite={true}
                onUnfavorite={handleUnfavorite} />
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default MyFavorites;