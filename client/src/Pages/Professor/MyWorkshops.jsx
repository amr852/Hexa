import React, { useEffect, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import "./ProfessorDashboard.css";

export default function MyWorkshops() {
  const [workshops, setWorkshops] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const token = localStorage.getItem("token");

  useEffect(() => {
    axios
      .get("http://localhost:3000/api/professor/workshops/my", {
        headers: { Authorization: `Bearer ${token}` },
      })
      .then((res) => {
        console.log("Fetched workshops:", res.data);

        // 🧠 Safely handle any response shape
        if (Array.isArray(res.data)) {
          setWorkshops(res.data);
        } else if (Array.isArray(res.data.workshops)) {
          setWorkshops(res.data.workshops);
        } else if (Array.isArray(res.data.data)) {
          setWorkshops(res.data.data);
        } else {
          console.warn("Unexpected response:", res.data);
          setWorkshops([]);
        }
      })
      .catch((err) => {
        console.error("Error fetching workshops:", err);
        setWorkshops([]);
      })
      .finally(() => setLoading(false));
  }, [token]);

  if (loading) return <p>Loading workshops...</p>;

  return (
    <div className="professor-page">
      <h2 className="title">My Workshops</h2>
      <button
        className="create-btn"
        onClick={() => navigate("/professor/workshops/new")}
      >
        + Create New Workshop
      </button>

      <table className="professor-table">
        <thead>
          <tr>
            <th>Name</th>
            <th>Location</th>
            <th>Start</th>
            <th>End</th>
            <th>Capacity</th>
            <th>Edit</th>
          </tr>
        </thead>
        <tbody>
          {Array.isArray(workshops) && workshops.length > 0 ? (
            workshops.map((w) => (
              <tr key={w._id}>
  <td>{w.name}</td>
  <td>{w.location?.campus} - {w.location?.room}</td>
  <td>{new Date(w.startDate).toLocaleString()}</td>
  <td>{new Date(w.endDate).toLocaleString()}</td>
  <td>{w.capacity}</td>
  <td>
    <button
      className="edit-btn"
      onClick={() => navigate(`/professor/workshops/edit/${w._id}`)}
    >
      Edit
    </button>
  </td>
</tr>
              
            ))
          ) : (
            <tr>
              <td colSpan="6">No workshops found.</td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
