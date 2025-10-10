import React, { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import axios from "axios";

function Conferences() {
  const { id } = useParams();
  const [conference, setConference] = useState(null);
  const [loading, setLoading] = useState(true);
  const token = localStorage.getItem("token");

  useEffect(() => {
    const fetchConference = async () => {
      try {
        const res = await axios.get(`http://localhost:3000/api/events-office/conference/${id}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setConference(res.data.Conference || res.data);
      } catch (err) {
        console.error("Error fetching conference:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchConference();
  }, [id]);

  if (loading) return <h2>Loading...</h2>;
  if (!conference) return <h2>Conference not found</h2>;

  return (
    <div style={{ padding: "20px" , textAlign: "center"}}>
      <h1>{conference.title}</h1>
      <p>
        <strong>Start:</strong>{" "}
        {new Date(conference.startDate).toLocaleString()}
        <br />
        <strong>End:</strong>{" "}
        {new Date(conference.endDate).toLocaleString()}
      </p>
      <p><strong>Short Description:</strong> {conference.description}</p>
      <p><strong>Full Agenda:</strong> {conference.meta.fullAgenda}</p>
      <p><strong>Budget:</strong> {conference.meta.budget} EGP</p>
      <p><strong>Funding Source:</strong> {conference.meta.fundingSource}</p>
      <p><strong>Extra Resources:</strong> {conference.meta.extras}</p>
      <a href={conference.meta.link} target="_blank" rel="noopener noreferrer">
        Visit Official Conference Site
      </a>
      <br /><br />
      <Link to="/conferences">← Back to all conferences</Link>
    </div>
  );
}

export default Conferences;
