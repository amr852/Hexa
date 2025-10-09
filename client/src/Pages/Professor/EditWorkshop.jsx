import React, { useEffect, useState } from "react";
import axios from "axios";
import { useParams, useNavigate } from "react-router-dom";
import "./ProfessorDashboard.css";

export default function EditWorkshop() {
  const { id } = useParams();
  const navigate = useNavigate();
  const token = localStorage.getItem("token");

  const [form, setForm] = useState(null);

  // Fetch existing workshop data
  useEffect(() => {
    axios
      .get(`http://localhost:3000/api/professor/workshops/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      .then((res) => {
        const workshop = res.data.workshop;

        setForm({
          title: workshop.title || "",
          description: workshop.description || "",
          agenda: workshop.meta?.agenda || "",
          startDate: workshop.startDate?.slice(0, 10) || "",
          startTime: workshop.meta?.startTime || "",
          endDate: workshop.endDate?.slice(0, 10) || "",
          endTime: workshop.meta?.endTime || "",
          location: {
            campus: workshop.location?.campus || "GUC Cairo",
            room: workshop.location?.room || "",
          },
          capacity: workshop.capacity || "",
          registrationDeadline: workshop.meta?.registrationDeadline?.slice(0, 10) || "",
          faculty: workshop.meta?.faculty || "",
          professors: (workshop.meta?.professors || []).join(", "),
          budget: workshop.meta?.budget || "",
          fundingSource: workshop.meta?.fundingSource || "GUC",
          resources: workshop.meta?.resources || "",
        });
      })
      .catch((err) => console.error("Error loading workshop:", err));
  }, [id, token]);

  if (!form) return <p>Loading workshop data...</p>;

  // Handle input change
  const handleChange = (e) => {
    const { name, value } = e.target;

    // Handle nested location fields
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

  // Handle form submit
  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const formattedData = {
        ...form,
        startDate: `${form.startDate}T${form.startTime}:00`,
        endDate: `${form.endDate}T${form.endTime}:00`,
        professors: form.professors.split(",").map((p) => p.trim()),
      };

      await axios.put(
        `http://localhost:3000/api/professor/workshops/${id}`,
        formattedData,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      alert("✅ Workshop updated successfully!");
      navigate("/professor/workshops");
    } catch (err) {
      console.error("Error updating workshop:", err);
      alert("❌ Failed to update workshop");
    }
  };

  return (
    <div className="professor-page">
      <h2 className="title">Edit Workshop</h2>
      <form className="professor-form" onSubmit={handleSubmit}>
        <label>Workshop Title</label>
        <input name="title" value={form.title} onChange={handleChange} required />

        <label>Description</label>
        <textarea name="description" value={form.description} onChange={handleChange} required />

        <label>Agenda / Topics</label>
        <textarea name="agenda" value={form.agenda} onChange={handleChange} required />

        <label>Start Date</label>
        <input type="date" name="startDate" value={form.startDate} onChange={handleChange} required />

        <label>Start Time</label>
        <input type="time" name="startTime" value={form.startTime} onChange={handleChange} required />

        <label>End Date</label>
        <input type="date" name="endDate" value={form.endDate} onChange={handleChange} required />

        <label>End Time</label>
        <input type="time" name="endTime" value={form.endTime} onChange={handleChange} required />

        <label>Campus</label>
        <select name="location.campus" value={form.location.campus} onChange={handleChange}>
          <option value="GUC Cairo">GUC Cairo</option>
          <option value="GUC Berlin">GUC Berlin</option>
        </select>

        <label>Room / Hall</label>
        <input name="location.room" value={form.location.room} onChange={handleChange} />

        <label>Capacity</label>
        <input type="number" name="capacity" value={form.capacity} onChange={handleChange} required />

        <label>Registration Deadline</label>
        <input
          type="date"
          name="registrationDeadline"
          value={form.registrationDeadline}
          onChange={handleChange}
          required
        />

        <label>Faculty</label>
        <input name="faculty" value={form.faculty} onChange={handleChange} required />

        <label>Professors (comma separated)</label>
        <input name="professors" value={form.professors} onChange={handleChange} required />

        <label>Budget</label>
        <input type="number" name="budget" value={form.budget} onChange={handleChange} />

        <label>Funding Source</label>
        <select name="fundingSource" value={form.fundingSource} onChange={handleChange}>
          <option value="GUC">GUC</option>
          <option value="external">External</option>
        </select>

        <label>Resources / Equipment</label>
        <textarea name="resources" value={form.resources} onChange={handleChange} />

        <button type="submit" className="edit-btn">💾 Save Changes</button>
      </form>
    </div>
  );
}
