import * as React from 'react';
import {
  Box,
  Button,
  CssBaseline,
  Link,
  TextField,
  Typography,
  Checkbox,
  FormControlLabel,
  Alert,
  Divider,
  CircularProgress // <--- Imported
} from '@mui/material';
import { styled } from '@mui/material/styles';
import { useState } from 'react';
import axios from 'axios';
import { useNavigate, Link as RouterLink } from 'react-router-dom';
import ForgotPassword from '../components/ForgotPassword'; 

// --- IMPORT IMAGE HERE ---
import hexaLogo from '../assets/logo.png'; 

// --- DASHBOARD COLOR PALETTE ---
const THEME = {
  bgStart: '#020617',
  bgEnd: '#0a1744',
  accent: '#64ffda', // Teal
  textMain: '#e6f1ff',
  textMuted: '#a8b2d1',
  inputBg: 'rgba(255, 255, 255, 0.03)',
  inputBorder: 'rgba(100, 255, 218, 0.2)',
};

// --- STYLED COMPONENTS ---

const RootContainer = styled('div')({
  height: '100vh',
  display: 'flex',
  overflow: 'hidden',
  background: `linear-gradient(135deg, ${THEME.bgStart} 0%, ${THEME.bgEnd} 100%)`,
  fontFamily: "'Poppins', sans-serif",
});

const LeftSection = styled(Box)(({ theme }) => ({
  flex: 1.2,
  position: 'relative',
  display: 'flex',
  flexDirection: 'column',
  justifyContent: 'center',
  padding: '4rem',
  background: `radial-gradient(circle at 50% 50%, #112240 0%, ${THEME.bgStart} 100%)`,
  overflow: 'hidden',
  [theme.breakpoints.down('md')]: {
    display: 'none',
  },
  '&::before': {
    content: '""',
    position: 'absolute',
    inset: 0,
    backgroundImage: `linear-gradient(rgba(100, 255, 218, 0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(100, 255, 218, 0.05) 1px, transparent 1px)`,
    backgroundSize: '50px 50px',
    opacity: 0.3,
    zIndex: 1,
  },
}));

// Hexa Brand Container (Top Left)
const BrandLogoContainer = styled(Box)({
  position: 'absolute',
  top: '2rem', // Slightly higher
  left: '2rem',
  display: 'flex',
  alignItems: 'center',
  gap: '0.8rem',
  zIndex: 10,
});

const FeatureItem = styled(Box)({
  marginBottom: '2rem',
  position: 'relative',
  zIndex: 2,
  paddingLeft: '1.5rem',
  borderLeft: `2px solid ${THEME.accent}`, 
  transition: 'transform 0.3s ease',
  '&:hover': {
      transform: 'translateX(10px)',
  }
});

const RightSection = styled(Box)(({ theme }) => ({
  flex: 1,
  display: 'flex',
  flexDirection: 'column',
  justifyContent: 'center',
  alignItems: 'center',
  padding: '2rem 4rem',
  backgroundColor: '#020617', 
  borderLeft: `1px solid rgba(255,255,255,0.02)`,
  position: 'relative',
  zIndex: 2,
  [theme.breakpoints.down('sm')]: {
    padding: '2rem',
  },
}));

const StyledInput = styled(TextField)({
  marginBottom: '1.5rem',
  '& .MuiOutlinedInput-root': {
    color: THEME.textMain,
    backgroundColor: THEME.inputBg,
    borderRadius: '12px',
    fontFamily: "'Poppins', sans-serif",
    transition: 'all 0.2s',
    '& fieldset': { borderColor: 'rgba(100, 255, 218, 0.1)' },
    '&:hover': { backgroundColor: 'rgba(100, 255, 218, 0.05)' },
    '&.Mui-focused': {
      backgroundColor: 'rgba(100, 255, 218, 0.05)',
      '& fieldset': { borderColor: THEME.accent },
    },
  },
  '& .MuiInputLabel-root': { color: THEME.textMuted, fontFamily: "'Poppins', sans-serif" },
  '& .MuiInputLabel-root.Mui-focused': { color: THEME.accent },
});

const AccentButton = styled(Button)({
  padding: '12px',
  borderRadius: '12px',
  fontSize: '1rem',
  fontWeight: 600,
  textTransform: 'none',
  fontFamily: "'Poppins', sans-serif",
  background: THEME.accent,
  color: '#0a192f',
  marginTop: '1rem',
  boxShadow: '0 4px 20px rgba(100, 255, 218, 0.15)',
  '&:hover': {
    background: '#4cdbb9',
    transform: 'translateY(-2px)',
    boxShadow: '0 6px 25px rgba(100, 255, 218, 0.25)',
  },
  '&:disabled': {
    background: 'rgba(100, 255, 218, 0.3)',
    color: 'rgba(10, 25, 47, 0.5)',
  }
});

function Login() {
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false); // <--- Loading State
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  const handleClickOpen = () => setOpen(true);
  const handleClose = () => setOpen(false);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true); // <--- Start loading

    try {
      const res = await axios.post("/api/auth/login", form);
      localStorage.setItem("token", res.data.token);
      localStorage.setItem("user", JSON.stringify(res.data.user));
      localStorage.setItem('userId', res.data.user._id); 
      localStorage.setItem("userRole", res.data.user.role);

      const role = res.data.user.role;
      let redirectPath = "/";

      if (role === "admin") redirectPath = "/admin";
      else if (role === "professor") redirectPath = "/professor/dashboard"; 
      else if (role === "vendor") redirectPath = "/vendor-dashboard";
      else if (role === "events_office") redirectPath = "/eventsofficedashboard";
      else if (role === "student") redirectPath = "/student-dashboard";
      else if (role === "ta") redirectPath = "/ta-dashboard";
      else if (role === "staff") redirectPath = "/staff-dashboard";

      window.location.href = redirectPath; 
    } catch (err) {
      setLoading(false); // <--- Stop loading only on error
      if (err.response?.status === 403 && err.response?.data?.code === 'ACCOUNT_NOT_VERIFIED') {
        navigate('/account-not-verified', { state: { email: form.email } });
      } else {
        setError(err.response?.data?.message || "Login failed");
      }
    }
  };

  return (
    <>
      <CssBaseline />
      <RootContainer>
        {/* === LEFT SIDE (Visuals) === */}
        <LeftSection>
            <BrandLogoContainer>
                <img 
                    src={hexaLogo} 
                    alt="Hexa Logo" 
                    style={{ width: 50, height: 50, objectFit: 'contain' }} 
                />
                <Box sx={{ lineHeight: 1 }}>
                    <Typography variant="h5" sx={{ color: THEME.textMain, fontWeight: 700, fontFamily: "'Poppins', sans-serif", letterSpacing: '2px', mb: -0.5, fontSize: '1.5rem' }}>
                        HEXA
                    </Typography>
                    <Typography variant="caption" sx={{ color: THEME.accent, fontWeight: 600, fontFamily: "'Poppins', sans-serif", fontSize: '0.65rem', letterSpacing: '2px' }}>
                        SYSTEM
                    </Typography>
                </Box>
            </BrandLogoContainer>

            <Box sx={{ position: 'absolute', top: -100, left: -100, width: 400, height: 400, background: '#7c3aed', filter: 'blur(120px)', opacity: 0.15 }} />
            <Box sx={{ position: 'absolute', bottom: -100, right: -100, width: 400, height: 400, background: THEME.accent, filter: 'blur(120px)', opacity: 0.1 }} />

            <Typography variant="h2" fontWeight="800" sx={{ color: '#fff', mb: 1, letterSpacing: '-2px', zIndex: 2, fontFamily: "'Poppins', sans-serif" }}>
                One Portal. <br/>
                <span style={{ color: THEME.accent }}>Every Experience.</span>
            </Typography>
            <Typography variant="h6" sx={{ color: THEME.textMuted, mb: 6, fontWeight: 300, zIndex: 2, fontFamily: "'Poppins', sans-serif" }}>
                Streamlining campus life from academic conferences to international trips.
            </Typography>

            <FeatureItem>
                <Typography variant="h6" sx={{ color: '#fff', fontWeight: 700, fontFamily: "'Poppins', sans-serif" }}>Trips & Bazaars</Typography>
                <Typography variant="body2" sx={{ color: THEME.textMuted, fontFamily: "'Poppins', sans-serif" }}>Register for Berlin/Cairo trips or book stalls for campus bazaars.</Typography>
            </FeatureItem>
            
            <FeatureItem sx={{ borderLeftColor: '#d946ef' }}> 
                <Typography variant="h6" sx={{ color: '#fff', fontWeight: 700, fontFamily: "'Poppins', sans-serif" }}>Academic Workshops</Typography>
                <Typography variant="body2" sx={{ color: THEME.textMuted, fontFamily: "'Poppins', sans-serif" }}>Doctors can propose conferences; Students can track approval.</Typography>
            </FeatureItem>

            <FeatureItem sx={{ borderLeftColor: '#8b5cf6' }}> 
                <Typography variant="h6" sx={{ color: '#fff', fontWeight: 700, fontFamily: "'Poppins', sans-serif" }}>Unified Management</Typography>
                <Typography variant="body2" sx={{ color: THEME.textMuted, fontFamily: "'Poppins', sans-serif" }}>TAs, Staff, and Events Office on a single synchronized dashboard.</Typography>
            </FeatureItem>
        </LeftSection>

        {/* === RIGHT SIDE (Form) === */}
        <RightSection>
          <Box sx={{ width: '100%', maxWidth: '400px' }}>
            <Typography variant="h4" sx={{ color: '#fff', fontWeight: 700, fontFamily: "'Poppins', sans-serif", mb: 1 }}>
                Welcome Back
            </Typography>
            <Typography variant="body2" sx={{ color: THEME.textMuted, fontFamily: "'Poppins', sans-serif", mb: 4 }}>
                Enter your credentials to access the dashboard.
            </Typography>

            {error && <Alert severity="error" sx={{ mb: 3, borderRadius: '10px', bgcolor: 'rgba(239, 68, 68, 0.1)', color: '#fca5a5', border: '1px solid rgba(239, 68, 68, 0.2)' }}>{error}</Alert>}

            <Box component="form" onSubmit={handleSubmit} noValidate>
              <StyledInput name="email" label="Email Address" type="email" required fullWidth value={form.email} onChange={handleChange} />
              <StyledInput name="password" label="Password" type="password" required fullWidth value={form.password} onChange={handleChange} />

              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 4 }}>
                <FormControlLabel 
                    control={<Checkbox value="remember" sx={{ color: THEME.textMuted, '&.Mui-checked': { color: THEME.accent } }} />} 
                    label={<Typography sx={{ color: THEME.textMuted, fontSize: '0.9rem', fontFamily: "'Poppins', sans-serif" }}>Remember me</Typography>} 
                />
                <Link component="button" type="button" onClick={handleClickOpen} variant="body2" sx={{ color: THEME.accent, textDecoration: 'none', fontFamily: "'Poppins', sans-serif", '&:hover':{textDecoration: 'underline'} }}>Forgot password?</Link>
              </Box>

              <AccentButton type="submit" fullWidth disabled={loading}>
                {loading ? (
                    <CircularProgress size={24} sx={{ color: '#0a192f' }} />
                ) : (
                    "Sign In"
                )}
              </AccentButton>

              <Box sx={{ mt: 4, textAlign: 'center' }}>
                 <Divider sx={{ borderColor: 'rgba(255,255,255,0.05)', mb: 3 }}>
                    <Typography variant="caption" sx={{ color: THEME.textMuted, px: 1, fontFamily: "'Poppins', sans-serif" }}>NO ACCOUNT?</Typography>
                 </Divider>
                <Typography variant="body2" sx={{ color: THEME.textMuted, fontFamily: "'Poppins', sans-serif" }}>
                  Join the platform. <Link component={RouterLink} to="/signup" sx={{ color: THEME.accent, fontWeight: 600, textDecoration: 'none' }}>Register Here</Link>
                </Typography>
              </Box>
            </Box>
          </Box>
        </RightSection>
      </RootContainer>
      
      <ForgotPassword open={open} handleClose={handleClose} />
    </>
  );
}

export default Login;
