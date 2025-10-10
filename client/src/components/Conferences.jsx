import React, { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import axios from "axios";

function Conferences() {
  const { id } = useParams();
  const [conference, setConference] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchConference = async () => {
      try {
        const res = await axios.get(`http://localhost:3000/api/events-office/conference/${id}`);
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
    <div style={{ padding: "20px" }}>
      <h1>{conference.name}</h1>
      <p>
        <strong>Start:</strong>{" "}
        {new Date(conference.startdate).toLocaleString()}
        <br />
        <strong>End:</strong>{" "}
        {new Date(conference.enddate).toLocaleString()}
      </p>
      <p><strong>Short Description:</strong> {conference.shortDesc}</p>
      <p><strong>Full Agenda:</strong> {conference.fullAgenda}</p>
      <p><strong>Budget:</strong> {conference.budget} EGP</p>
      <p><strong>Funding Source:</strong> {conference.sourceFund}</p>
      <p><strong>Extra Resources:</strong> {conference.extras}</p>
      <a href={conference.link} target="_blank" rel="noopener noreferrer">
        Visit Official Conference Site
      </a>
      <br /><br />
      <Link to="/conferences">← Back to all conferences</Link>
    </div>
  );
}

export default Conferences;
