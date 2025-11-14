import React, { useState } from "react";
import Stepper from "./Stepper";
import "./CreateEventPage.css";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";

const CreateEventPage = () => {
  const [activeStep, setActiveStep] = useState(0);
  const navigate = useNavigate();
  const [eventType, setEventType] = useState("");

  // Define initial state for clarity and reusability
  // Standardize frontend state to be more consistent.
  const initialConferenceState = {
    title: "",
    startDate: "",
    endDate: "",
    time: "",
    description: "", // Standardized from shortDescription
    fullAgenda: "",
    link: "",
    budget: "",
    fundingSource: "",
    extras: ""
  };

  const initialTripState = {
    title: "", // Standardized from name
    location: "",
    price: "",
    startDate: "",
    endDate: "",
    description: "",
    capacity: "",
    registrationDeadline: ""
  };

  const initialBazaarState = {
    title: "", // Standardized from name
    startDate: "", // Standardized from startdate
    endDate: "", // Standardized from enddate
    startTime: "",
    endTime: "",
    location: "",
    description: "", // Standardized from short_description
    registrationDeadline: "" // Standardized from registrationdeadline
  };

  // Store form data per event type
  const [formData, setFormData] = useState({
    conference: { ...initialConferenceState, allowedRoles: [] },
    trip: { ...initialTripState, allowedRoles: [] },
    bazaar: { ...initialBazaarState, allowedRoles: [] },
  });

  const handleChange = (type, field, value) => {
    setFormData((prev) => ({
      ...prev,
      [type]: {
        ...prev[type],
        [field]: value,
      },
    }));
  };

  const handleRoleChange = (type, e) => {
    const { value, checked } = e.target;
    setFormData((prev) => {
      const currentRoles = prev[type].allowedRoles;
      const newRoles = checked
        ? [...currentRoles, value]
        : currentRoles.filter((role) => role !== value);
      
      return {
        ...prev,
        [type]: { ...prev[type], allowedRoles: newRoles },
      };
    });
  };

  const handleNext = () => {
    if (activeStep === 0 && !eventType) {
      toast.warn("Please select an event type to continue.");
      return;
    }
    setActiveStep((prev) => prev + 1);
  };

  const handleBack = () => setActiveStep((prev) => prev - 1);

  // 🧠 Helper to remove empty fields recursively
  const cleanObject = (obj) =>
    Object.fromEntries(
      Object.entries(obj)
        .filter(([_, v]) => v != null && v !== "" && v !== undefined)
        .map(([k, v]) => [
          k,
          typeof v === "object" && !Array.isArray(v) ? cleanObject(v) : v,
        ])
    );

  // ✨ Helper to validate required fields
  const validateForm = (data, requiredFields) => {
    for (const field of requiredFields) {
      // Check if the field is null, undefined, or an empty string
      if (data[field] == null || data[field] === "") {
        // Convert camelCase to Title Case for the error message
        const fieldName = field.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase());
        toast.warn(`Please fill out the "${fieldName}" field.`);
        return false; // Validation failed
      }
    }
    return true; // Validation passed
  };

  // ✨ Helper to validate start and end dates
  const validateDates = (startDateStr, endDateStr) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0); // Normalize to the start of the day

    const startDate = new Date(startDateStr);
    const endDate = new Date(endDateStr);

    if (startDate < today) {
      toast.warn("Start date cannot be in the past.");
      return false;
    }

    if (endDate < startDate) {
      toast.warn("End date cannot be before the start date.");
      return false;
    }

    return true; // Dates are valid
  };


  const handleSubmit = async () => {
  try {
    const token = localStorage.getItem("token");
    if (!token) {
      toast.error("You must be logged in to create an event.");
      return;
    }

    let payload;
    let url;
    let eventName;

    if (eventType === "conference") {
      // (no registration deadline here, unchanged)
      const data = formData.conference;
      eventName = "Conference";
      const requiredFields = [
        "title", "startDate", "endDate", "time", "description", 
        "fullAgenda", "link", "budget", "fundingSource", "extras"
      ];
      if (!validateForm(data, requiredFields)) return;
      if (!validateDates(data.startDate, data.endDate)) return;

      url = "http://localhost:3000/api/events-office/conference";
      payload = cleanObject({
        title: data.title.trim(),
        startdate: data.startDate,
        enddate: data.endDate,
        time: data.time?.trim(),
        shortDesc: data.description?.trim(),
        fullAgenda: data.fullAgenda?.trim(),
        link: data.link?.trim(),
        budget: data.budget ? Number(data.budget) : undefined,
        sourceFund: data.fundingSource?.trim(),
        extras: data.extras?.trim(),
        allowedRoles: data.allowedRoles.length > 0 ? data.allowedRoles : undefined,
      });

    } else if (eventType === "trip") {
      const data = formData.trip;
      eventName = "Trip";

      const requiredFields = [
        "title", "location", "price", "startDate", 
        "endDate", "description", "capacity", "registrationDeadline"
      ];
      if (!validateForm(data, requiredFields)) return;
      if (!validateDates(data.startDate, data.endDate)) return;

      url = "http://localhost:3000/api/trips";
      payload = cleanObject({
        name: data.title.trim(),
        location: data.location.trim(),
        price: data.price ? Number(data.price) : undefined,
        startDate: data.startDate,
        endDate: data.endDate,
        description: data.description.trim(),
        capacity: data.capacity ? Number(data.capacity) : undefined,

        // ⚡ Wrap registration deadline in meta (backend expects it there)
        meta: {
          registrationDeadline: data.registrationDeadline,
        },
        allowedRoles: data.allowedRoles.length > 0 ? data.allowedRoles : undefined,
      });

    } else if (eventType === "bazaar") {
      const data = formData.bazaar;
      eventName = "Bazaar";

      const requiredFields = [
        "title", "startDate", "endDate", "startTime", 
        "endTime", "location", "description", "registrationDeadline"
      ];
      if (!validateForm(data, requiredFields)) return;
      if (!validateDates(data.startDate, data.endDate)) return;

      url = "http://localhost:3000/api/bazaar";
      payload = cleanObject({
        name: data.title.trim(),
        startdate: data.startDate,
        enddate: data.endDate,
        startTime: data.startTime?.trim(),
        endTime: data.endTime?.trim(),
        location: data.location.trim(),
        short_description: data.description.trim(),

        // ⚡ Same fix for bazaar
        meta: {
          registrationDeadline: data.registrationDeadline,
        },
        allowedRoles: data.allowedRoles.length > 0 ? data.allowedRoles : undefined,
      });
    } else {
      toast.error("Invalid event type selected.");
      return;
    }

    console.log("📤 Submitting:", payload);

    const res = await axios.post(url, payload, {
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    });

    if (res.status === 201 || res.status === 200) {
      toast.success(`✅ ${eventName} created successfully!`);
      navigate("/events");
    } else {
      toast.error("Something went wrong. Please try again.");
    }
  } catch (error) {
    console.error("❌ Error submitting form:", error.response?.data || error);
    toast.error(`Failed to create ${eventType}. Check console for details.`);
  }
};


  // --- Step 1 ---
  const StepOne = (
    <div className="step-content">
      <h2>Select Event Type</h2>
      <div className="event-type-options">
        {["conference", "trip", "bazaar"].map((type) => (
          <button
            key={type}
            className={`event-type-btn ${eventType === type ? "active" : ""}`}
            onClick={() => setEventType(type)}
          >
            {type.charAt(0).toUpperCase() + type.slice(1)}
          </button>
        ))}
      </div>
    </div>
  );

  // --- Step 2 ---
  const StepTwo = (
    <div className="step-content">
      {eventType === "conference" && (
        <>
          <h2>Create Conference</h2>
          <div className="form-grid">
            <div className="form-field">
              <label>Conference Title</label>
              <input
                type="text"
                placeholder="Conference Title"
                value={formData.conference.title}
                onChange={(e) =>
                  handleChange("conference", "title", e.target.value)
                }
              />
            </div>
            <div className="form-field">
              <label>Start Date</label>
              <input
                type="date"
                value={formData.conference.startDate}
                onChange={(e) =>
                  handleChange("conference", "startDate", e.target.value)
                }
              />
            </div>
            <div className="form-field">
              <label>End Date</label>
              <input
                type="date"
                value={formData.conference.endDate}
                onChange={(e) =>
                  handleChange("conference", "endDate", e.target.value)
                }
              />
            </div>
            <div className="form-field">
              <label>Time</label>
              <input
                type="time"
                value={formData.conference.time}
                onChange={(e) =>
                  handleChange("conference", "time", e.target.value)
                }
              />
            </div>
            <div className="form-field full-width">
              <label>Description</label>
              <textarea
                placeholder="Description"
                value={formData.conference.description}
                onChange={(e) =>
                  handleChange("conference", "description", e.target.value)
                }
              />
            </div>
            <div className="form-field full-width">
              <label>Full Agenda</label>
              <textarea
                placeholder="Full Agenda"
                value={formData.conference.fullAgenda}
                onChange={(e) =>
                  handleChange("conference", "fullAgenda", e.target.value)
                }
              />
            </div>
            <div className="form-field">
              <label>Conference Website Link</label>
              <input
                type="text"
                placeholder="Conference Website Link"
                value={formData.conference.link}
                onChange={(e) => handleChange("conference", "link", e.target.value)}
              />
            </div>
            <div className="role-options">
              <input type="checkbox" id="role-student" value="student" onChange={(e) => handleRoleChange("conference", e)} />
              <label htmlFor="role-student">
                Student
              </label>
              <input type="checkbox" id="role-ta" value="ta" onChange={(e) => handleRoleChange("conference", e)} />
              <label htmlFor="role-ta">
                TA
              </label>
              <input type="checkbox" id="role-staff" value="staff" onChange={(e) => handleRoleChange("conference", e)} />
              <label htmlFor="role-staff">
                Staff
              </label>
              <input type="checkbox" id="role-professor" value="professor" onChange={(e) => handleRoleChange("conference", e)} />
              <label htmlFor="role-professor">
                Professor
              </label>
            </div>
            <div className="form-field">
              <label>Required Budget (EGP)</label>
              <input
                type="number"
                placeholder="Required Budget"
                value={formData.conference.budget}
                onChange={(e) =>
                  handleChange("conference", "budget", e.target.value)
                }
              />
            </div>
            <div className="form-field">
              <label>Funding Source</label>
              <select
                value={formData.conference.fundingSource}
                onChange={(e) =>
                  handleChange("conference", "fundingSource", e.target.value)
                }
              >
                <option value="">Select Funding Source</option>
                <option value="external">External</option>
                <option value="GUC">GUC</option>
              </select>
            </div>
            <div className="form-field full-width">
              <label>Extra Required Resources</label>
              <textarea
                placeholder="e.g., Projector, Whiteboard, Speakers"
                value={formData.conference.extras}
                onChange={(e) =>
                  handleChange("conference", "extras", e.target.value)
                }
              />
            </div>
          </div>
        </>
      )}
      {eventType === "trip" && (
        <>
          <h2>Create Trip</h2>
          <div className="form-grid">
            <div className="form-field">
              <label>Trip Name</label>
              <input
                type="text"
                placeholder="Trip Name"
                value={formData.trip.title}
                onChange={(e) => handleChange("trip", "title", e.target.value)}
              />
            </div>
            <div className="form-field">
              <label>Location</label>
              <input
                type="text"
                placeholder="Location"
                value={formData.trip.location}
                onChange={(e) => handleChange("trip", "location", e.target.value)}
              />
            </div>
            <div className="form-field">
              <label>Price (EGP)</label>
              <input
                type="number"
                placeholder="Price (EGP)"
                value={formData.trip.price}
                onChange={(e) => handleChange("trip", "price", e.target.value)}
              />
            </div>
            <div className="form-field">
              <label>Capacity</label>
              <input
                type="number"
                placeholder="Capacity"
                value={formData.trip.capacity}
                onChange={(e) => handleChange("trip", "capacity", e.target.value)}
              />
            </div>
            <div className="form-field">
              <label>Start Date</label>
              <input
                type="date"
                value={formData.trip.startDate}
                onChange={(e) => handleChange("trip", "startDate", e.target.value)}
              />
            </div>
            <div className="form-field">
              <label>End Date</label>
              <input
                type="date"
                value={formData.trip.endDate}
                onChange={(e) => handleChange("trip", "endDate", e.target.value)}
              />
            </div>
            <div className="form-field full-width">
              <label>Registration Deadline</label>
              <input
                type="datetime-local"
                value={formData.trip.registrationDeadline}
                onChange={(e) => handleChange("trip", "registrationDeadline", e.target.value)}
              />
            </div>
            <div className="form-field full-width">
              <label>Description</label>
              <textarea
                placeholder="Description"
                value={formData.trip.description}
                onChange={(e) => handleChange("trip", "description", e.target.value)}
              />
            </div>
            <div className="form-field full-width">
              <label>Allowed Roles</label>
              <div className="role-options">
                <input type="checkbox" id="trip-role-student" value="student" onChange={(e) => handleRoleChange("trip", e)} />
                <label htmlFor="trip-role-student">
                  Student
                </label>
                <input type="checkbox" id="trip-role-ta" value="ta" onChange={(e) => handleRoleChange("trip", e)} />
                <label htmlFor="trip-role-ta">
                  TA
                </label>
                <input type="checkbox" id="trip-role-staff" value="staff" onChange={(e) => handleRoleChange("trip", e)} />
                <label htmlFor="trip-role-staff">
                  Staff
                </label>
                <input type="checkbox" id="trip-role-professor" value="professor" onChange={(e) => handleRoleChange("trip", e)} />
                <label htmlFor="trip-role-professor">
                  Professor
                </label>
              </div>
            </div>
          </div>
        </>
      )}
      {eventType === "bazaar" && (
        <>
          <h2>Create Bazaar</h2>
          <div className="form-grid">
            <div className="form-field"><label>Bazaar Name</label><input type="text" placeholder="Bazaar Name" value={formData.bazaar.title} onChange={(e) => handleChange("bazaar", "title", e.target.value)} /></div>
            <div className="form-field"><label>Location</label><input type="text" placeholder="e.g., H-Area" value={formData.bazaar.location} onChange={(e) => handleChange("bazaar", "location", e.target.value)} /></div>
            <div className="form-field"><label>Start Date</label><input type="date" value={formData.bazaar.startDate} onChange={(e) => handleChange("bazaar", "startDate", e.target.value)} /></div>
            <div className="form-field"><label>End Date</label><input type="date" value={formData.bazaar.endDate} onChange={(e) => handleChange("bazaar", "endDate", e.target.value)} /></div>
            <div className="form-field"><label>Start Time</label><input type="time" value={formData.bazaar.startTime} onChange={(e) => handleChange("bazaar", "startTime", e.target.value)} /></div>
            <div className="form-field"><label>End Time</label><input type="time" value={formData.bazaar.endTime} onChange={(e) => handleChange("bazaar", "endTime", e.target.value)} /></div>
            <div className="form-field full-width"><label>Registration Deadline</label><input type="datetime-local" value={formData.bazaar.registrationDeadline} onChange={(e) => handleChange("bazaar", "registrationDeadline", e.target.value)} /></div>
            <div className="form-field full-width"><label>Short Description</label><textarea placeholder="Short Description" value={formData.bazaar.description} onChange={(e) => handleChange("bazaar", "description", e.target.value)} /></div>
            <div className="form-field full-width">
              <label>Allowed Roles</label>
              <div className="role-options">
                <input type="checkbox" id="bazaar-role-student" value="student" onChange={(e) => handleRoleChange("bazaar", e)} />
                <label htmlFor="bazaar-role-student">
                  Student
                </label>
                <input type="checkbox" id="bazaar-role-ta" value="ta" onChange={(e) => handleRoleChange("bazaar", e)} />
                <label htmlFor="bazaar-role-ta">
                  TA
                </label>
                <input type="checkbox" id="bazaar-role-staff" value="staff" onChange={(e) => handleRoleChange("bazaar", e)} />
                <label htmlFor="bazaar-role-staff">
                  Staff
                </label>
                <input type="checkbox" id="bazaar-role-professor" value="professor" onChange={(e) => handleRoleChange("bazaar", e)} />
                <label htmlFor="bazaar-role-professor">
                  Professor
                </label>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );

  return (
    <div className="outer-container">
      <div className="stepper-container">
        <button onClick={() => navigate(-1)} className="page-back-button">
          &larr; Back
        </button>
        <Stepper activeStep={activeStep} setActiveStep={setActiveStep} />
        <div className="step-body">
          {activeStep === 0 && StepOne}
          {activeStep === 1 && StepTwo}
        </div>
        <div className={`footer-nav ${activeStep > 0 ? "spread" : ""}`}>
          {activeStep > 0 && (
            <button className="back-button" onClick={handleBack}>
              Back
            </button>
          )}
          {activeStep < 1 && (
            <button className="next-button" onClick={handleNext}>
              Next
            </button>
          )}
          {activeStep === 1 && (
            <button className="next-button" onClick={handleSubmit}>
              Submit
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default CreateEventPage;
