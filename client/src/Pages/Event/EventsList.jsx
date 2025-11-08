import React, { useEffect, useState, useCallback } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import EventCard from "../../components/EventCard";
import "./EventsList.css";

const EventsList = () => {
  const navigate = useNavigate();
  const [events, setEvents] = useState([]);
  const [filteredEvents, setFilteredEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [query, setQuery] = useState("");
  const [type, setType] = useState("");
  const user = JSON.parse(localStorage.getItem("user")) || {};

  const fetchEvents = useCallback(async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem("token");
      const headers = { Authorization: `Bearer ${token}` };
      const [trips, bazaars, conferences, workshops, booths] = await Promise.all([
        axios.get("http://localhost:3000/api/trips", { headers }),
        axios.get("http://localhost:3000/api/bazaar", { headers }),
        axios.get("http://localhost:3000/api/events-office/conference", { headers }),
        axios.get("http://localhost:3000/api/events-office/workshops", { headers }),
        axios.get("http://localhost:3000/api/events-office/booths", { headers }),
      ]);

      const allEvents = [
        ...(trips.data.data || []).map((e) => ({ ...e, type: "trip" })),
        ...(bazaars.data || []).map((e) => ({ ...e, type: "bazaar" })),
        ...(conferences.data.Conference || []).map((e) => ({ ...e, type: "conference" })),
        ...(workshops.data.data || [])
          .filter((e) => e.status === "approved")
          .map((e) => ({ ...e, type: "workshop" })),
        ...(booths.data.data || []).map((e) => ({ ...e, type: "booth" })),
      ].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

      setEvents(allEvents);
    } catch (err) {
      setError("Failed to fetch events. Please try again later.");
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchEvents();
  }, [fetchEvents]);

  useEffect(() => {
    const filtered = events.filter((event) => {
      const q = query.toLowerCase();
      const matchesTitle = event.title?.toLowerCase().includes(q);

      let matchesOrganizer = false;
      if (event.type === "workshop" && event.organizer) {
        const fullName = `${event.organizer.firstName} ${event.organizer.lastName}`.toLowerCase();
        matchesOrganizer = fullName.includes(q);
      }

      const matchesQuery = matchesTitle || matchesOrganizer;
      const matchesType = type ? event.type === type : true;
      return matchesQuery && matchesType;
    });
    setFilteredEvents(filtered);
  }, [query, type, events]);

  const handleEventDelete = () => fetchEvents();
  const handleEventUpdate = () => fetchEvents();

  const handleBackNavigation = () => {
    switch (user.role) {
      case "admin":
        navigate("/admin");
        break;
      case "events_office":
        navigate("/eventsofficedashboard");
        break;
      case "professor":
        navigate("/professor-dashboard");
        break;
      case "student":
        navigate("/student-dashboard");
        break;
      case "vendor":
        navigate("/vendor-dashboard");
        break;
      case "ta":
        navigate("/ta-dashboard");
        break;
      case "staff":
        navigate("/staff-dashboard");
        break;
      default:
        navigate(-1);
    }
  };

  if (loading)
    return (
      <div className="eventslist-container">
        <div className="eventslist-loading">
          <strong>Loading...</strong>
        </div>
      </div>
    );

  if (error)
    return (
      <div className="eventslist-container">
        <div className="eventslist-error">{error}</div>
      </div>
    );

  return (
    <div className="eventslist-container">
      <div className="eventslist-content">
        <button
          className="eventslist-backbtn"
          onClick={handleBackNavigation}
          aria-label="Go back"
        >
          ← Back
        </button>

        <h1 className="eventslist-title">Campus Events</h1>

        {/* Search Bar */}
        <div className="eventslist-searchbar">
          <input
            type="text"
            placeholder="Search by event name or professor..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="eventslist-input"
          />
          <select
            value={type}
            onChange={(e) => setType(e.target.value)}
            className="eventslist-filter"
          >
            <option value="">All Types</option>
            <option value="trip">Trip</option>
            <option value="bazaar">Bazaar</option>
            <option value="conference">Conference</option>
            <option value="workshop">Workshop</option>
            <option value="booth">Booth</option>
          </select>
        </div>

        <div className="eventslist-grid">
          {filteredEvents.length === 0 ? (
            <div className="eventslist-empty">No matching events found.</div>
          ) : (
            filteredEvents.map((event) => (
              <EventCard
                key={event._id}
                event={event}
                userRole={user.role}
                onDelete={handleEventDelete}
                onUpdate={handleEventUpdate}
              />
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default EventsList;
