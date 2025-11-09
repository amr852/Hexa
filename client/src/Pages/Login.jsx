import * as React from 'react';
import {
  Box,
  Button,
  CssBaseline,
  FormLabel,
  FormControl,
  Link,
  TextField,
  Typography,
  Checkbox,
  FormControlLabel,
  Alert,
} from '@mui/material';
import { styled } from '@mui/material/styles';
import { useState } from 'react';
import axios from 'axios';
import { useNavigate, Link as RouterLink } from 'react-router-dom';
import ColorModeSelect from '../theme/ColorModeSelect';
import { SitemarkIcon } from './components/CustomIcons';
import ForgotPassword from './components/ForgotPassword'; // Import the modal

/* === PAGE BACKGROUND === */
const AuthPageContainer = styled('div')(({ theme }) => ({
  display: 'flex',
  justifyContent: 'center',
  alignItems: 'center',
  minHeight: '100vh',
  background: 'linear-gradient(135deg, #020617 0%, #0a1744 100%)',
  backgroundSize: 'cover',
  backgroundPosition: 'center',
  overflow: 'auto',
  padding: '2rem',
}));

/* === CARD WRAPPER (FROSTED LOOK) === */
const AuthCardWrapper = styled(Box)(({ theme }) => ({
  display: 'flex',
  flexDirection: 'row',
  width: 'min(1200px, 95%)',
  // Make login card a bit shorter than signup
  height: '700px', 
  background: 'rgba(255, 255, 255, 0.08)',
  backdropFilter: 'blur(20px) saturate(180%)',
  WebkitBackdropFilter: 'blur(20px) saturate(180%)',
  borderRadius: '28px',
  boxShadow: '0 12px 60px rgba(0, 0, 0, 0.6)',
  overflow: 'hidden',
  border: '1px solid rgba(255,255,255,0.2)',
  [theme.breakpoints.down('sm')]: {
    flexDirection: 'column',
    height: 'auto',
    // Make login card shorter on mobile too
    minHeight: '600px', 
  },
}));

/* === LEFT SIDE (Frosted Image Section) === */
const AuthImageSection = styled('div')(({ theme }) => ({
  flex: 0.8, // slightly smaller
  position: 'relative',
  // Different image for login page
  background:
    'url("https://images.unsplash.com/photo-1522199755839-a2bacb67c546?auto=format&fit=crop&w=900&q=80") center/cover no-repeat',
  '&::after': {
    content: '""',
    position: 'absolute',
    inset: 0,
    background:
      'linear-gradient(135deg, rgba(0,0,0,0.65), rgba(60,40,180,0.5))',
    backdropFilter: 'blur(8px)',
    WebkitBackdropFilter: 'blur(8px)',
  },
  [theme.breakpoints.down('sm')]: {
    height: '220px',
  },
}));

/* === RIGHT SIDE (Form Section, Wider) === */
const AuthFormSection = styled('div')(({ theme }) => ({
  flex: 1.7, // more space for the form
  backgroundColor:
    theme.palette.mode === 'dark'
      ? 'rgba(20,20,20,0.85)'
      : 'rgba(255,255,255,0.85)',
  backdropFilter: 'blur(15px) saturate(180%)',
  WebkitBackdropFilter: 'blur(15px) saturate(180%)',
  padding: '3.5rem 3.5rem',
  display: 'flex',
  flexDirection: 'column',
  justifyContent: 'center',
  overflowY: 'auto',
  maxHeight: '100%',
  '&::-webkit-scrollbar': {
    width: '6px',
  },
  '&::-webkit-scrollbar-thumb': {
    background: 'rgba(0,0,0,0.25)',
    borderRadius: '10px',
  },
}));

/* === TEXT === */
const StyledTitle = styled(Typography)(({ theme }) => ({
  fontSize: '2.5rem', 
  fontWeight: 600,
  textAlign: 'center',
  color: theme.palette.mode === 'dark' ? '#f9fafb' : '#0a0a0a',
  marginBottom: '0.75rem',
  marginTop: '1.5rem', 
  fontFamily: '"Poppins ExtraLight", "Poppins Light", sans-serif',
  letterSpacing: '1px',
  lineHeight: 1.1,
}));

const StyledSubtitle = styled(Typography)(({ theme }) => ({
  textAlign: 'center',
  color: theme.palette.mode === 'dark' ? '#cbd5e1' : '#4b5563',
  marginBottom: '2.5rem',
  fontSize: '1rem',
  fontFamily: '"Poppins Light", sans-serif',
}));

/* === INPUTS & BUTTONS === */
const StyledInput = styled(TextField)(({ theme }) => ({
  '& .MuiOutlinedInput-root': {
    borderRadius: '12px',
    backgroundColor:
      theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.7)',
    backdropFilter: 'blur(5px)',
  },
  '& .MuiInputLabel-root': {
    color: theme.palette.mode === 'dark' ? '#d1d5db' : '#111827',
  },
  '& .MuiOutlinedInput-input': {
    color: theme.palette.mode === 'dark' ? '#f3f4f6' : '#111827',
  },
}));

const StyledButton = styled(Button)(({ theme }) => ({
  marginTop: '1.75rem',
  borderRadius: '12px',
  padding: '0.9rem',
  fontSize: '1.05rem',
  textTransform: 'none',
  fontWeight: 600,
  fontFamily: '"Poppins Light", sans-serif',
  background: 'linear-gradient(90deg, #6366f1, #3b82f6)',
  boxShadow: '0 4px 20px rgba(99,102,241,0.4)',
  '&:hover': {
    background: 'linear-gradient(90deg, #4f46e5, #2563eb)',
  },
}));

/* === COMPONENT === */
function Login() {
  // === YOUR ORIGINAL STATE ===
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const navigate = useNavigate();

  // === STATE FOR FORGOT PASSWORD MODAL ===
  const [open, setOpen] = useState(false);

  const handleClickOpen = () => setOpen(true);
  const handleClose = () => setOpen(false);

  // === YOUR ORIGINAL HANDLERS ===
  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    try {
      const res = await axios.post("/api/auth/login", form);

      localStorage.setItem("token", res.data.token);
      localStorage.setItem("user", JSON.stringify(res.data.user));
      localStorage.setItem("userRole", res.data.user.role);

      // Redirect based on role
      const role = res.data?.user?.role;
      if (role === "admin") navigate("/admin");
      else if (role === "professor") navigate("/professor-dashboard");
      else if (role === "vendor") navigate("/vendor-dashboard");
      else if (role === "events_office") navigate("/eventsofficedashboard");
      else if (role === "student") navigate("/student-dashboard");
      else if (role === "ta") navigate("/ta-dashboard");
      else if (role === "staff") navigate("/staff-dashboard");
      else navigate("/"); // Fallback
      
    } catch (err) {
      if (err.response?.status === 403 && err.response?.data?.code === 'ACCOUNT_NOT_VERIFIED') {
        navigate('/account-not-verified', { state: { email: form.email } });
      } else {
        console.error(err);
        setError(err.response?.data?.message || "Login failed. Please check your credentials.");
      }
    }
  };

  return (
    <>
      <CssBaseline enableColorScheme />
      <AuthPageContainer>
        <ColorModeSelect sx={{ position: 'fixed', top: '1rem', right: '1rem' }} />
        <AuthCardWrapper>
          <AuthImageSection />
          <AuthFormSection>
            {/* <SitemarkIcon sx={{ mx: 'auto', mb: 1.5 }} /> */}
            <StyledTitle>Sign In</StyledTitle>
            <StyledSubtitle>
              Don't have an account?{' '}
              <Link component={RouterLink} to="/signup" underline="hover">
                Sign up
              </Link>
            </StyledSubtitle>

            <Box
              component="form"
              onSubmit={handleSubmit}
              noValidate
              sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}
            >
              {error && (
                <Alert
                  severity="error"
                  variant="outlined"
                >
                  {error}
                </Alert>
              )}

              <StyledInput
                name="email"
                label="Email Address"
                type="email"
                required
                fullWidth
                autoComplete="email"
                autoFocus
                value={form.email}
                onChange={handleChange}
              />
              <StyledInput
                name="password"
                label="Password"
                type="password"
                required
                fullWidth
                autoComplete="current-password"
                value={form.password}
                onChange={handleChange}
              />
              
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <FormControlLabel
                  control={<Checkbox value="remember" color="primary" />}
                  label="Remember me"
                />
                <Link
                  component="button"
                  type="button"
                  onClick={handleClickOpen}
                  variant="body2"
                >
                  Forgot your password?
                </Link>
              </Box>

              {/* Link to Forgot Password Modal */}
              <ForgotPassword open={open} handleClose={handleClose} />
              
              <StyledButton type="submit" variant="contained" fullWidth>
                Sign In
              </StyledButton>
            </Box>
          </AuthFormSection>
        </AuthCardWrapper>
      </AuthPageContainer>
    </>
  );
}

export default Login;