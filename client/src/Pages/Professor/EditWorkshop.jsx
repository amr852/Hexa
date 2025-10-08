import React, { useEffect, useState } from "react";
import axios from "axios";
import { useParams, useNavigate } from "react-router-dom";
import "./ProfessorDashboard.css";

export default function EditWorkshop() {
  const { id } = useParams();
  const navigate = useNavigate();
  const token = localStorage.getItem("token");

  const [form, setForm] = useState(null);

  useEffect(() => {
    axios
      .get(`http://localhost:3000/api/professor/workshops/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      .then((res) => setForm(res.data))
      .catch((err) => console.error("Error loading workshop:", err));
  }, [id, token]);

  if (!form) return <p>Loading...</p>;

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await axios.put(`http://localhost:3000/api/professor/workshops/${id}`, form, {
        headers: { Authorization: `Bearer ${token}` },
      });
      alert("Workshop updated successfully!");
      navigate("/professor/workshops");
    } catch (err) {
      console.error(err);
      alert("Failed to update workshop");
    }
  };

  return (
    <div className="professor-page">
      <h2 className="title">Edit Workshop</h2>
      <form className="professor-form" onSubmit={handleSubmit}>
        <input name="name" value={form.name} onChange={handleChange} required />
        <input name="location" value={form.location} onChange={handleChange} required />
        <input
          type="datetime-local"
          name="startDate"
          value={form.startDate ? form.startDate.slice(0, 16) : ""}
          onChange={handleChange}
          required
        />
        <input
          type="datetime-local"
          name="endDate"
          value={form.endDate ? form.endDate.slice(0, 16) : ""}
          onChange={handleChange}
          required
        />
        <textarea name="description" value={form.description} onChange={handleChange} required />
        <input name="capacity" value={form.capacity} onChange={handleChange} required />
        <button type="submit" className="edit-btn">Save Changes</button>
      </form>
    </div>
  );
}