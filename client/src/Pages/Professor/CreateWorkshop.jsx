  import React, { useState, useEffect } from "react";
  import axios from "axios";
  import { useNavigate } from "react-router-dom";
  import { toast } from "react-toastify";
  import "./CreateWorkshop.css";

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
      location: { campus: "GUC Cairo", room: "" },
      capacity: "",
      registrationDeadline: "",
      faculty: [],
      professors: [], // ✅ now array, not string
      budget: "",
      fundingSource: "GUC",
      resources: "",
    });

    const [professorList, setProfessorList] = useState([]); // ✅ store fetched professors
    const faculties = [
      "MET",
      "IET",
      "EMS",
      "ARCH",
      "CIVIL",
      "PHARMA",
      "DENTISTRY",
      "MNGMNT",
      "BI",
    ];

    // ✅ Fetch professors from backend
    useEffect(() => {
      const fetchProfessors = async () => {
        try {
          const res = await axios.get("http://localhost:3000/api/users/professors", {
            headers: { Authorization: `Bearer ${token}` },
          });
          setProfessorList(res.data || []); // Expecting array of professors
        } catch (err) {
          console.error("Error fetching professors:", err);
          toast.error("Failed to load professors list");
        }
      };
      fetchProfessors();
    }, [token]);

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
        // ✅ handle professor checkbox selection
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

        await axios.post("http://localhost:3000/api/professor/workshops", formattedData, {
          headers: { Authorization: `Bearer ${token}` },
        });

        toast.success("✅ Workshop created successfully!", { position: "top-center" });
        setTimeout(() => navigate("/professor/workshops"), 1500);
      } catch (err) {
        console.error("Error creating workshop:", err.response?.data || err.message);
        toast.error(err.response?.data?.message || "❌ Failed to create workshop", {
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

          <h2 className="createworkshopdark-title">Create New Workshop</h2>

          <form className="createworkshopdark-form" onSubmit={handleSubmit}>
            {/* === LEFT COLUMN === */}
            <div className="createworkshopdark-column">
              <h3 className="createworkshopdark-sectiontitle">Workshop Info</h3>
              <input name="title" placeholder="Workshop Title" onChange={handleChange} required />
              <textarea
                name="description"
                placeholder="Short Description"
                onChange={handleChange}
                required
              />
              <textarea name="agenda" placeholder="Agenda / Topics" onChange={handleChange} required />

              <h3 className="createworkshopdark-sectiontitle">Schedule</h3>
              <div className="createworkshopdark-row">
                <div>
                  <label>Start Date</label>
                  <input type="date" name="startDate" onChange={handleChange} required />
                </div>
                <div>
                  <label>Start Time</label>
                  <input type="time" name="startTime" onChange={handleChange} required />
                </div>
              </div>

              <div className="createworkshopdark-row">
                <div>
                  <label>End Date</label>
                  <input type="date" name="endDate" onChange={handleChange} required />
                </div>
                <div>
                  <label>End Time</label>
                  <input type="time" name="endTime" onChange={handleChange} required />
                </div>
              </div>

              <label>Registration Deadline</label>
              <input type="date" name="registrationDeadline" onChange={handleChange} required />
            </div>

            {/* === RIGHT COLUMN === */}
            <div className="createworkshopdark-column">
              <h3 className="createworkshopdark-sectiontitle">Logistics</h3>
              <label>Campus</label>
              <select name="location.campus" onChange={handleChange}>
                <option value="GUC Cairo">GUC Cairo</option>
                <option value="GUC Berlin">GUC Berlin</option>
              </select>

              <label>Room / Hall</label>
              <select name="location.room" onChange={handleChange} required>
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

              {/* ✅ Professors Checklist (from DB) */}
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

              <input type="number" name="budget" placeholder="Budget" onChange={handleChange} />

              <label>Funding Source</label>
              <select name="fundingSource" onChange={handleChange}>
                <option value="GUC">GUC</option>
                <option value="external">External</option>
              </select>

              <textarea
                name="resources"
                placeholder="Resources / Equipment"
                onChange={handleChange}
              />
            </div>

            <div className="createworkshopdark-footer">
              <button type="submit" className="createworkshopdark-createbtn">
                Create Workshop
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }
