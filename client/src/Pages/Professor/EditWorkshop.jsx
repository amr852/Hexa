import React, { useState, useEffect } from "react";
import axios from "axios";
import { useParams, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import "./EditWorkshop.css";

export default function EditWorkshop() {
  const { id } = useParams();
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
    location: { campus: "GUC Cairo", room: "" },
    capacity: "",
    registrationDeadline: "",
    faculty: [],
    professors: [],
    budget: "",
    fundingSource: "GUC",
    resources: "",
  });

  const [professorList, setProfessorList] = useState([]);
  const faculties = ["MET", "IET", "EMS", "ARCH", "CIVIL", "PHARMA", "DENTISTRY", "MNGMNT", "BI"];

  // ✅ Fetch professors list
  useEffect(() => {
    const fetchProfessors = async () => {
      try {
        const res = await axios.get("http://localhost:3000/api/users/professors", {
          headers: { Authorization: `Bearer ${token}` },
        });
        setProfessorList(res.data || []);
      } catch (err) {
        console.error("Error fetching professors:", err);
        toast.error("Failed to load professors list");
      }
    };
    fetchProfessors();
  }, [token]);

  // ✅ Load existing workshop details
  useEffect(() => {
    const fetchWorkshop = async () => {
      try {
        const res = await axios.get(`http://localhost:3000/api/professor/workshops/${id}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const w = res.data.workshop;

        setForm({
          title: w.title || "",
          description: w.description || "",
          agenda: w.meta?.agenda || "",
          startDate: w.startDate?.slice(0, 10) || "",
          startTime: w.meta?.startTime || "",
          endDate: w.endDate?.slice(0, 10) || "",
          endTime: w.meta?.endTime || "",
          location: {
            campus: w.location?.campus || "GUC Cairo",
            room: w.location?.room || "",
          },
          capacity: w.capacity || "",
          registrationDeadline: w.meta?.registrationDeadline?.slice(0, 10) || "",
          faculty: w.meta?.faculty || [],
          professors: w.meta?.professors || [],
          budget: w.meta?.budget || "",
          fundingSource: w.meta?.fundingSource || "GUC",
          resources: w.meta?.resources || "",
        });
      } catch (err) {
        console.error("Error loading workshop:", err);
        toast.error("Failed to load workshop details");
      }
    };
    fetchWorkshop();
  }, [id, token]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;

    if (name.startsWith("location.")) {
      const field = name.split(".")[1];
      setForm((prev) => ({
        ...prev,
        location: { ...prev.location, [field]: value },
      }));
    } else if (name === "faculty") {
      const updated = checked
        ? [...form.faculty, value]
        : form.faculty.filter((f) => f !== value);
      setForm((prev) => ({ ...prev, faculty: updated }));
    } else if (name === "professors") {
      const updated = checked
        ? [...form.professors, value]
        : form.professors.filter((id) => id !== value);
      setForm((prev) => ({ ...prev, professors: updated }));
    } else {
      setForm((prev) => ({ ...prev, [name]: value }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const formattedData = {
        ...form,
        startDate: `${form.startDate}T${form.startTime}:00`,
        endDate: `${form.endDate}T${form.endTime}:00`,
      };

      await axios.put(
        `http://localhost:3000/api/professor/workshops/${id}`,
        formattedData,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      toast.success("✅ Workshop updated successfully!", { position: "top-center" });
      setTimeout(() => navigate("/professor/workshops"), 1500);
    } catch (err) {
      console.error("Error updating workshop:", err);
      toast.error(err.response?.data?.message || "❌ Failed to update workshop", {
        position: "top-center",
      });
    }
  };

  return (
    <div className="createworkshopdark-container">
      <div className="createworkshopdark-card">
        <button
          className="createworkshopdark-backbtn"
          onClick={() => navigate("/professor/workshops")}
        >
          ← Back to My Workshops
        </button>

        <h2 className="createworkshopdark-title">Edit Workshop</h2>

        <form className="createworkshopdark-form" onSubmit={handleSubmit}>
          {/* === LEFT COLUMN === */}
          <div className="createworkshopdark-column">
            <h3 className="createworkshopdark-sectiontitle">Workshop Info</h3>
            <input
              name="title"
              placeholder="Workshop Title"
              value={form.title}
              onChange={handleChange}
              required
            />
            <textarea
              name="description"
              placeholder="Short Description"
              value={form.description}
              onChange={handleChange}
              required
            />
            <textarea
              name="agenda"
              placeholder="Agenda / Topics"
              value={form.agenda}
              onChange={handleChange}
              required
            />

            <h3 className="createworkshopdark-sectiontitle">Schedule</h3>
            <div className="createworkshopdark-row">
              <div>
                <label>Start Date</label>
                <input
                  type="date"
                  name="startDate"
                  value={form.startDate}
                  onChange={handleChange}
                  required
                />
              </div>
              <div>
                <label>Start Time</label>
                <input
                  type="time"
                  name="startTime"
                  value={form.startTime}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>

            <div className="createworkshopdark-row">
              <div>
                <label>End Date</label>
                <input
                  type="date"
                  name="endDate"
                  value={form.endDate}
                  onChange={handleChange}
                  required
                />
              </div>
              <div>
                <label>End Time</label>
                <input
                  type="time"
                  name="endTime"
                  value={form.endTime}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>

            <label>Registration Deadline</label>
            <input
              type="date"
              name="registrationDeadline"
              value={form.registrationDeadline}
              onChange={handleChange}
              required
            />
          </div>

          {/* === RIGHT COLUMN === */}
          <div className="createworkshopdark-column">
            <h3 className="createworkshopdark-sectiontitle">Logistics</h3>
            <label>Campus</label>
            <select
              name="location.campus"
              value={form.location.campus}
              onChange={handleChange}
            >
              <option value="GUC Cairo">GUC Cairo</option>
              <option value="GUC Berlin">GUC Berlin</option>
            </select>

            <label>Room / Hall</label>
            <select
              name="location.room"
              value={form.location.room}
              onChange={handleChange}
              required
            >
              <option value="">Select Room / Hall</option>
              {Array.from({ length: 20 }, (_, i) => (
                <option key={i + 1} value={`H${i + 1}`}>
                  H{i + 1}
                </option>
              ))}
            </select>

            <input
              type="number"
              name="capacity"
              placeholder="Capacity"
              value={form.capacity}
              onChange={handleChange}
              required
            />

            <h3 className="createworkshopdark-sectiontitle">Management</h3>

            {/* ✅ Faculties Checklist */}
            <label>Faculties</label>
            <div className="faculty-checkboxes">
              {faculties.map((f) => (
                <label key={f} className="faculty-item">
                  <input
                    type="checkbox"
                    name="faculty"
                    value={f}
                    onChange={handleChange}
                    checked={form.faculty.includes(f)}
                  />
                  {f}
                </label>
              ))}
            </div>

            {/* ✅ Professors Checklist */}
            <label>Professors</label>
            <div className="faculty-checkboxes">
              {professorList.length > 0 ? (
                professorList.map((prof) => (
                  <label key={prof._id} className="faculty-item">
                    <input
                      type="checkbox"
                      name="professors"
                      value={prof._id}
                      onChange={handleChange}
                      checked={form.professors.includes(prof._id)}
                    />
                    {prof.name || `${prof.firstName} ${prof.lastName}`}
                  </label>
                ))
              ) : (
                <p className="loading-professors">Loading professors...</p>
              )}
            </div>

            <input
              type="number"
              name="budget"
              placeholder="Budget"
              value={form.budget}
              onChange={handleChange}
            />

            <label>Funding Source</label>
            <select
              name="fundingSource"
              value={form.fundingSource}
              onChange={handleChange}
            >
              <option value="GUC">GUC</option>
              <option value="external">External</option>
            </select>

            <textarea
              name="resources"
              placeholder="Resources / Equipment"
              value={form.resources}
              onChange={handleChange}
            />
          </div>

          <div className="createworkshopdark-footer">
            <button type="submit" className="createworkshopdark-createbtn">
              💾 Save Changes
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
