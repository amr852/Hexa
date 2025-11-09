import React, { useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify"; // ✅ Import toast
import "./CreateWorkshop.css";

export default function CreateWorkshop() {
  const navigate = useNavigate();
  const token = localStorage.getItem("token");
  const [allowedRoles, setAllowedRoles] = useState([]);

  const [form, setForm] = useState({
    title: "",
    description: "",
    agenda: "",
    startDate: "",
    startTime: "",
    endDate: "",
    endTime: "",
    location: { campus: "GUC Cairo", room: "" },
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
    if (name.startsWith("location.")) {
      const field = name.split(".")[1];
      setForm((prev) => ({
        ...prev,
        location: { ...prev.location, [field]: value },
      }));
    } else {
      setForm((prev) => ({ ...prev, [name]: value }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      const formattedData = {
        ...form,
        allowedRoles: allowedRoles,
        startDate: `${form.startDate}T${form.startTime}:00`,
        endDate: `${form.endDate}T${form.endTime}:00`,
        professors: form.professors.split(",").map((p) => p.trim()),
      };

      await axios.post("http://localhost:3000/api/professor/workshops", formattedData, {
        headers: { Authorization: `Bearer ${token}` },
      });

      // ✅ Toast success message
      toast.success("✅ Workshop created successfully!", {
        position: "top-center",
      });

      // Redirect after 1.5 seconds so user sees the toast
      setTimeout(() => navigate("/professor/workshops"), 1500);
    } catch (err) {
      console.error("Error creating workshop:", err.response?.data || err.message);

      // ❌ Toast error message
      toast.error(err.response?.data?.message || "❌ Failed to create workshop", {
        position: "top-center",
      });
    }
  };

  return (
    <div className="createworkshop-container">
      <div className="createworkshop-card">
        {/* ✅ Back Button */}
        <button className="back-btn" onClick={() => navigate("/professor/workshops")}>
          ← Back to My Workshops
        </button>

        <h2 className="createworkshop-title">Create New Workshop</h2>

        <form className="createworkshop-form" onSubmit={handleSubmit}>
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

          <button type="submit" className="create-btn">
            Create Workshop
          </button>
        </form>
      </div>
    </div>
  );
}
