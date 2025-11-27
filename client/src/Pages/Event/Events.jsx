import React, { useState, useEffect, useCallback } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";

import Header from "../../components/Header";
import EventCard from "../../components/EventCard";

import "./Events.css";

const Events = () => {
  const navigate = useNavigate();
  const [events, setEvents] = useState([]);
  const [filteredEvents, setFilteredEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [query, setQuery] = useState("");
  const [type, setType] = useState("");
  const [location, setLocation] = useState("");
  const [date, setDate] = useState("");
  const [sortOrder, setSortOrder] = useState("newest");

  const user = JSON.parse(localStorage.getItem("user")) || {};
  const allowedToFavorite = ["student", "staff", "ta", "professor"].includes(user?.role);

  const [favoriteIds, setFavoriteIds] = useState(new Set());

  const fetchEvents = useCallback(async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem("token");
      const headers = { Authorization: `Bearer ${token}` };

      const responses = await Promise.all([
        axios.get("http://localhost:3000/api/trips", { headers }),
        axios.get("http://localhost:3000/api/bazaar", { headers }),
        axios.get("http://localhost:3000/api/events-office/conference", { headers }),
        axios.get("http://localhost:3000/api/events-office/workshops", { headers }),
        axios.get("http://localhost:3000/api/events-office/booths", { headers }),
      ]);

      let favoritesPromise = Promise.resolve({ data: { favorites: [] } });
      if (allowedToFavorite) {
        favoritesPromise = axios
          .get("http://localhost:3000/api/users/favorites", { headers })
          .catch(() => ({ data: { favorites: [] } }));
      }

      const [favoritesRes] = await Promise.all([favoritesPromise]);

      const allEvents = [
        ...(responses[0].data.data || []).map((e) => ({ ...e, type: "trip" })),
        ...(responses[1].data || []).map((e) => ({ ...e, type: "bazaar" })),
        ...(responses[2].data.Conference || []).map((e) => ({ ...e, type: "conference" })),
        ...(responses[3].data.data || [])
          .filter((e) => e.status === "approved")
          .map((e) => ({ ...e, type: "workshop" })),
        ...(responses[4].data.data || []).map((e) => ({ ...e, type: "booth" })),
      ].filter((e) => !e.isArchived)
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

      setEvents(allEvents);
      setFavoriteIds(new Set(favoritesRes.data.favorites.map((f) => f._id)));
    } catch (err) {
      setError("Failed to fetch events. Try again.");
    } finally {
      setLoading(false);
    }
  }, [allowedToFavorite]);

  useEffect(() => {
    fetchEvents();
  }, [fetchEvents]);

  useEffect(() => {
    const filtered = events.filter((event) => {
      const q = query.toLowerCase();
      const loc = location.toLowerCase();

      const matchesTitle = event.title?.toLowerCase().includes(q);
      const matchesOrganizer =
        event.type === "workshop" &&
        event.organizer &&
        `${event.organizer.firstName} ${event.organizer.lastName}`
          .toLowerCase()
          .includes(q);

      const matchesQuery = matchesTitle || matchesOrganizer;
      const matchesType = type ? event.type === type : true;
      const matchesLocation = location
        ? event?.location?.campus?.toLowerCase() === loc ||
          event?.location?.city?.toLowerCase() === loc
        : true;
      const matchesDate = date
        ? event.startDate?.substring(0, 10) === date
        : true;

      return matchesQuery && matchesType && matchesLocation && matchesDate;
    });

    const sorted = filtered.sort((a, b) => {
      const dA = new Date(a.startDate || a.createdAt);
      const dB = new Date(b.startDate || b.createdAt);
      return sortOrder === "newest" ? dB - dA : dA - dB;
    });

    setFilteredEvents(sorted);
  }, [query, type, location, date, events, sortOrder]);

  const handleBack = () => navigate(-1);

  if (loading) {
    return (
      <div className="events-page">
        <Header />
        <div className="events-loading">Loading events...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="events-page">
        <Header />
        <div className="events-error">{error}</div>
      </div>
    );
  }

  return (
    <div className="events-page">
      <Header />

      <div className="events-wrapper">
        <button className="events-back" onClick={handleBack}>
          ← Back
        </button>

        <h1 className="events-title">Campus Events</h1>

        {/* FILTER BAR */}
        <div className="events-filter-box">
          <input
            className="events-input"
            placeholder="Search by name or professor..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />

          <select
            className="events-input"
            value={type}
            onChange={(e) => setType(e.target.value)}
          >
            <option value="">All Types</option>
            <option value="trip">Trip</option>
            <option value="bazaar">Bazaar</option>
            <option value="conference">Conference</option>
            <option value="workshop">Workshop</option>
            <option value="booth">Booth</option>
          </select>

          <input
            className="events-input"
            placeholder="Search by location"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
          />

          <input
            type="date"
            className="events-input"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />

          <button
            className="events-sort-btn"
            onClick={() => setSortOrder(sortOrder === "newest" ? "oldest" : "newest")}
          >
            Sort by date {sortOrder === "newest" ? "↓" : "↑"}
          </button>
        </div>

        {/* GRID */}
        <div className="events-grid">
          {filteredEvents.length === 0 ? (
            <div className="events-empty">No matching events found.</div>
          ) : (
            filteredEvents.map((e) => (
              <EventCard
                key={e._id}
                event={e}
                userRole={user.role}
                isInitiallyFavorite={favoriteIds.has(e._id)}
                onDelete={fetchEvents}
                onUpdate={fetchEvents}
              />
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default Events;
