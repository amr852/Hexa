import React, { useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import "./ProfessorDashboard.css";

export default function CreateWorkshop() {
  const navigate = useNavigate();
  const token = localStorage.getItem("token");

  const [form, setForm] = useState({
    title: "",
    description: "",
    agenda: "",
    startDate: "",
    startTime: "",
    endDate: "",
    endTime: "",
    location: {
      campus: "GUC Cairo",
      room: "",
    },
    capacity: "",
    registrationDeadline: "",
    faculty: "",
    professors: "",
    budget: "",
    fundingSource: "GUC",
    resources: "",
  });

  const handleChange = (e) => {
    const { name, value } = e.target;

    // Handle nested location fields
    if (name.startsWith("location.")) {
      const field = name.split(".")[1];
      setForm((prev) => ({
        ...prev,
        location: {
          ...prev.location,
          [field]: value,
        },
      }));
    } else {
      setForm((prev) => ({ ...prev, [name]: value }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      // ✅ FIX: Combine date and time fields into a single ISO-like string
      // The backend (Mongoose Event model) expects a single Date field.
      // We keep the separate time fields in the 'form' object to be sent
      // for the 'meta' object on the backend.
      const formattedData = {
        ...form,
        // Combine date and time to be stored as the Mongoose Date type
        startDate: `${form.startDate}T${form.startTime}:00`,
        endDate: `${form.endDate}T${form.endTime}:00`,
        
        // Convert professors field (string) → array
        professors: form.professors.split(",").map((p) => p.trim()),
      };

      await axios.post("http://localhost:3000/api/professor/workshops", formattedData, {
        headers: { Authorization: `Bearer ${token}` },
      });

      alert("✅ Workshop created successfully!");
      navigate("/professor/workshops");
    } catch (err) {
      console.error("Error creating workshop:", err.response?.data || err.message);
      alert(err.response?.data?.message || "❌ Failed to create workshop");
    }
  };

  return (
    <div className="professor-page">
      <h2 className="title">Create New Workshop</h2>
      <form className="professor-form" onSubmit={handleSubmit}>
        <input name="title" placeholder="Workshop Title" onChange={handleChange} required />
        <textarea name="description" placeholder="Short Description" onChange={handleChange} required />
        <textarea name="agenda" placeholder="Agenda / Topics" onChange={handleChange} required />

        <label>Start Date</label>
        <input type="date" name="startDate" onChange={handleChange} required />

        <label>Start Time</label>
        <input type="time" name="startTime" onChange={handleChange} required />

        <label>End Date</label>
        <input type="date" name="endDate" onChange={handleChange} required />

        <label>End Time</label>
        <input type="time" name="endTime" onChange={handleChange} required />

        <label>Campus</label>
        <select name="location.campus" onChange={handleChange}>
          <option value="GUC Cairo">GUC Cairo</option>
          <option value="GUC Berlin">GUC Berlin</option>
        </select>

        <input name="location.room" placeholder="Room / Hall" onChange={handleChange} />

        <input type="number" name="capacity" placeholder="Capacity" onChange={handleChange} required />

        <label>Registration Deadline</label>
        <input type="date" name="registrationDeadline" onChange={handleChange} required />

        <input name="faculty" placeholder="Faculty" onChange={handleChange} required />

        <input
          name="professors"
          placeholder="Professors (comma separated)"
          onChange={handleChange}
          required
        />

        <input type="number" name="budget" placeholder="Budget" onChange={handleChange} />

        <label>Funding Source</label>
        <select name="fundingSource" onChange={handleChange}>
          <option value="GUC">GUC</option>
          <option value="external">External</option>
        </select>

        <textarea name="resources" placeholder="Resources / Equipment" onChange={handleChange} />

        <button type="submit" className="create-btn">Create</button>
      </form>
    </div>
  );
}