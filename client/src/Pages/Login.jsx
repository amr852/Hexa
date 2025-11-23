import React, { useState } from "react";
import axios from "axios";
import { useNavigate, Link } from "react-router-dom";
import "./Login.css";

function Login() {
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

 const handleSubmit = async (e) => {
  e.preventDefault();
  setError("");

  try {
    const res = await axios.post("/api/auth/login", form);

    // Save token + user in localStorage
    localStorage.setItem("token", res.data.token);
    localStorage.setItem("user", JSON.stringify(res.data.user));
    localStorage.setItem('userId', res.data.user._id); 
    localStorage.setItem("userRole", res.data.user.role);

    // Redirect based on role with full page reload
    const role = res.data.user.role;
    let redirectPath = "/";

    if (role === "admin") {
      redirectPath = "/admin";
    } else if (role === "professor") {
      redirectPath = "/professor-dashboard";
    } else if (role === "vendor") {
      redirectPath = "/vendor-dashboard";
    } else if (role === "events_office") {
      redirectPath = "/eventsofficedashboard";
    } else if (role === "student") {
      redirectPath = "/student-dashboard";
    } else if (role === "ta") {
      redirectPath = "/ta-dashboard";
    } else if (role === "staff") {
      redirectPath = "/staff-dashboard";
    }

    window.location.href = redirectPath;
    
  } catch (err) {
    // Check for the specific 'ACCOUNT_NOT_VERIFIED' error from the backend
    if (err.response?.status === 403 && err.response?.data?.code === 'ACCOUNT_NOT_VERIFIED') {
      navigate('/account-not-verified', { state: { email: form.email } });
    } else {
      console.error(err);
      setError(err.response?.data?.message || "Login failed");
    }
  }
};

  return (
    <div className="login-container">
      <form className="login-form" onSubmit={handleSubmit}>
        <h2>Login</h2>

        {error && <div className="error-message">{error}</div>}

        <div className="form-group">
          <label>Email Address</label>
          <input
            type="email"
            name="email"
            className="form-input"
            value={form.email}
            onChange={handleChange}
            required
          />
        </div>

        <div className="form-group">
          <label>Password</label>
          <input
            type="password"
            name="password"
            className="form-input"
            value={form.password}
            onChange={handleChange}
            required
          />
        </div>

        <button type="submit" className="login-btn">
          Login
        </button>
        <p className="redirect-link">
          Don't have an account? <Link to="/signup">Sign Up</Link>
        </p>
        <p className="redirect-link">
          <Link to="/forgot-password">Forgot Password?</Link>
        </p>

      </form>
    </div>
  );
}

export default Login;
