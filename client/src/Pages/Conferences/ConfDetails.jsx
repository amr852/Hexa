import React, { useEffect, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";


function ConfDetails() {
  const [conferences, setConferences] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const token = localStorage.getItem("token");

  useEffect(() => {
    const fetchConferences = async () => {
      try {
        const res = await axios.get("http://localhost:3000/api/events-office/conference", {
          headers: { Authorization: `Bearer ${token}` },
        });
        setConferences(res.data.conferences || res.data.Conference || []);
      } catch (err) {
        console.error("Error fetching conferences:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchConferences();
  }, []);

  if (loading) return <h2>Loading...</h2>;

  return (
    <div style={{ padding: "20px" , textAlign: "center"}}>
      <h1>Conferences</h1>

      {conferences.length === 0 ? (
        <p>No conferences found.</p>
      ) : (
        <ul style={{ listStyle: "none", padding: 0 }}>
          {conferences.map((c) => (
            <li
              key={c._id}
              style={{
                marginBottom: "20px",
                padding: "15px",
                border: "1px solid #ccc",
                borderRadius: "8px",
              }}
            >
              <h3>{c.title || c.name}</h3>
              <p>
                {new Date(c.startDate || c.startdate).toLocaleDateString()} →{" "}
                {new Date(c.endDate || c.enddate).toLocaleDateString()}
              </p>
              <p>{c.conferenceDetails?.shortDescription || c.shortDesc}</p>
              <a
                href={c.conferenceDetails?.websiteLink || c.meta.link}
                target="_blank"
                rel="noopener noreferrer"
              >
                Visit Conference Website
              </a>
              <br />
              <button
                onClick={() => navigate(`/conference/${c._id}`)} // ✅ open new page
                style={{
                  marginTop: "10px",
                  padding: "8px 12px",
                  borderRadius: "5px",
                  cursor: "pointer",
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
