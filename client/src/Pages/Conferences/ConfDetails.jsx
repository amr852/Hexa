import React, { useEffect, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";

function ConfDetails() {
  const [events, setEvents] = useState([]); // all combined data
  const [filteredEvents, setFilteredEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const navigate = useNavigate();
  const token = localStorage.getItem("token");

  // Helper function for formatting dates
  const formatDate = (date) => (date ? new Date(date).toLocaleDateString() : "N/A");

  // Fetch all events (conference, trip, bazaar)
  useEffect(() => {
    const fetchAllEvents = async () => {
      try {
        const headers = { Authorization: `Bearer ${token}` };

        // Fetch data concurrently
        const [confRes, tripRes, bazaarRes] = await Promise.all([
          axios.get("http://localhost:3000/api/events-office/conference", { headers }),
          axios.get("http://localhost:3000/api/trips", { headers }),
          axios.get("http://localhost:3000/api/bazaar", { headers }),
        ]);
        console.log("Conference API:", confRes.data);
        console.log("Trip API:", tripRes.data);
        console.log("Bazaar API:", bazaarRes.data);
        // Extract and tag events
        const conferences = confRes.data.Conference || confRes.data.conferences || [];
        const trips = tripRes.data.data || tripRes.data.Trips || tripRes.data.trips || [];
        const bazaars = Array.isArray(bazaarRes.data)
          ? bazaarRes.data
          : bazaarRes.data.Bazaar || bazaarRes.data.bazaars || [];


        const allEvents = [...conferences, ...trips, ...bazaars];
        setEvents(allEvents);
        setFilteredEvents(allEvents);
      } catch (err) {
        console.error("Error fetching events:", err);
        if (err.response?.status === 401) {
          localStorage.removeItem("token");
          navigate("/login");
        }
      } finally {
        setLoading(false);
      }
    };

    fetchAllEvents();
  }, [token, navigate]);

  // 🔍 Search logic
  useEffect(() => {
    if (searchTerm.trim() === "") {
      setFilteredEvents(events);
      return;
    }

    const term = searchTerm.toLowerCase();
    const filtered = events.filter((e) => {
      const values = [e.title, e.name, e.organizerName, e.type]
        .filter(Boolean)
        .map((v) => v.toLowerCase());
      return values.some((v) => v.includes(term));
    });

    setFilteredEvents(filtered);
  }, [searchTerm, events]);

  if (loading) return <h2 style={{ textAlign: "center" }}>Loading events...</h2>;

  return (
    <div style={{ padding: "20px", textAlign: "center", maxWidth: "900px", margin: "auto" }}>
      <h1>All Events</h1>

      {/* 🔍 Search Bar */}
      <div style={{ marginBottom: "15px" }}>
        <input
          type="text"
          placeholder="Search by name, professor, or type..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          style={{
            padding: "10px",
            width: "60%",
            borderRadius: "8px",
            border: "1px solid #ccc",
            fontSize: "16px",
          }}
        />
      </div>

      {/* 🧭 Type Filter Buttons */}
      <div style={{ marginBottom: "25px" }}>
        {["all", "conference", "trip", "bazaar"].map((type) => (
          <button
            key={type}
            onClick={() => setSearchTerm(type === "all" ? "" : type)}
            style={{
              margin: "0 8px",
              padding: "8px 14px",
              borderRadius: "6px",
              border: "1px solid #aaa",
              backgroundColor:
                searchTerm.toLowerCase() === type ? "#007bff" : "#f8f9fa",
              color: searchTerm.toLowerCase() === type ? "#fff" : "#000",
              cursor: "pointer",
            }}
          >
            {type.charAt(0).toUpperCase() + type.slice(1)}
          </button>
        ))}
      </div>

      {/* 📋 Event List */}
      {filteredEvents.length === 0 ? (
        <p>No events found.</p>
      ) : (
        <ul style={{ listStyle: "none", padding: 0 }}>
          {filteredEvents.map((e) => (
            <li
              key={e._id}
              style={{
                marginBottom: "20px",
                padding: "15px",
                border: "1px solid #ddd",
                borderRadius: "10px",
                background: "#fafafa",
                textAlign: "left",
              }}
            >
              <h3>{e.title || e.name}</h3>
              <p>
                 {formatDate(e.startDate || e.startdate)} →{" "}
                {formatDate(e.endDate || e.enddate)}
              </p>
              <p>{e.shortDesc || e.description || "No description available."}</p>
              <p>
                <strong>Type:</strong> {e.type}
              </p>

              {e.meta?.link || e.link ? (
                <a
                  href={e.meta?.link || e.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ color: "#007bff" }}
                >
                  Visit Event Website
                </a>
              ) : null}

              <br />
              <button
                onClick={() => navigate(`/${e.type}/${e._id}`)}
                style={{
                  marginTop: "10px",
                  padding: "8px 12px",
                  borderRadius: "5px",
                  cursor: "pointer",
                  border: "none",
                  backgroundColor: "#007bff",
                  color: "#fff",
                }}
              >
                Show More Details
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default ConfDetails;
