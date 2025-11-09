import React, { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import axios from "axios";
import "./Conferences.css";

function Conferences() {
  const { id } = useParams();
  const [conference, setConference] = useState(null);
  const [loading, setLoading] = useState(true);
  const token = localStorage.getItem("token");

  useEffect(() => {
    const fetchConference = async () => {
      try {
        const res = await axios.get(
          `http://localhost:3000/api/events-office/conference/${id}`,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        setConference(res.data.Conference || res.data);
      } catch (err) {
        console.error("Error fetching conference:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchConference();
  }, [id]);

  if (loading) return <div className="events-loading"><h2>Loading...</h2></div>
  if (!conference) return <h2>Conference not found</h2>;

  return (
    <div className="conference-container">
      <div className="conference-card">
        <Link to="/events" className="back-link">
          ← Back
        </Link>
        <h1>{conference.title}</h1>
        
        <p>
          <strong>Start:</strong>{" "}
          {new Date(conference.startDate).toLocaleString()}
        </p>
        <p>
          <strong>End:</strong>{" "}
          {new Date(conference.endDate).toLocaleString()}
        </p>
        <p><strong>Short Description:</strong> {conference.description}</p>
        <p><strong>Full Agenda:</strong> {conference.meta.fullAgenda}</p>
        <p><strong>Budget:</strong> {conference.meta.budget} EGP</p>
        <p><strong>Funding Source:</strong> {conference.meta.fundingSource}</p>
        <p><strong>Extra Resources:</strong> {conference.meta.extras}</p>
        <p><strong>Availlable For:</strong> {conference.allowedRoles.join(", ")}</p>

        <a href={conference.meta.link} target="_blank" rel="noopener noreferrer">
          Visit Official Conference Site
        </a>

        <br />
        
      </div>
    </div>
  );
}

export default Conferences;
