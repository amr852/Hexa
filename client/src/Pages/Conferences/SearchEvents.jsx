import React, { useEffect, useState } from "react";
import axios from "axios";

export default function SearchEvents() {
  const [query, setQuery] = useState(""); // search text
  const [type, setType] = useState("");   // selected event type
  const [results, setResults] = useState([]);

  // Fetch filtered events when query or type changes
  useEffect(() => {
    const fetchResults = async () => {
      try {
        const res = await axios.get("http://localhost:3000/api/events/search", {
            params: { q: query, type },
        });
        setResults(res.data.events || []);
      } catch (err) {
        console.error("Error fetching events:", err);
      }
    };

    fetchResults();
  }, [query, type]);

  return (
    <div style={{ padding: "20px" }}>
      <h2>Search Events</h2>
      <input
        type="text"
        placeholder="Search by name or professor..."
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        style={{ padding: "8px", width: "60%", marginRight: "10px" }}
      />
      <select value={type} onChange={(e) => setType(e.target.value)}>
        <option value="">All Types</option>
        <option value="conference">Conference</option>
        <option value="workshop">Workshop</option>
        <option value="trip">Trip</option>
        <option value="bazaar">Bazaar</option>
      </select>

      <ul style={{ marginTop: "20px" }}>
        {results.map((event) => (
          <li key={event._id}>
            <h4>{event.title}</h4>
            <p>Type: {event.type}</p>
            <p>{event.description}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
