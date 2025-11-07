/* === MUI TEMPLATE IMPORTS === */
import * as React from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Checkbox from '@mui/material/Checkbox';
import CssBaseline from '@mui/material/CssBaseline';
import FormControlLabel from '@mui/material/FormControlLabel';
import Divider from '@mui/material/Divider';
import FormLabel from '@mui/material/FormLabel';
import FormControl from '@mui/material/FormControl';
import Link from '@mui/material/Link';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import Stack from '@mui/material/Stack';
import MuiCard from '@mui/material/Card';
import { styled } from '@mui/material/styles';
import Alert from '@mui/material/Alert'; // For showing errors

/* === YOUR ORIGINAL IMPORTS === */
import { useState } from "react";
import axios from "axios";
import { useNavigate, Link as RouterLink } from "react-router-dom"; 

/* === IMPORTS FOR NEW HELPER FILES === */
import ForgotPassword from './components/ForgotPassword';
import ColorModeSelect from '../theme/ColorModeSelect'; // Corrected path
import { GoogleIcon, FacebookIcon, SitemarkIcon } from './components/CustomIcons';

// --- STYLING FROM TEMPLATE (FIXED) ---
const Card = styled(MuiCard)(({ theme }) => ({
  display: 'flex',
  flexDirection: 'column',
  alignSelf: 'center',
  width: '100%',
  padding: theme.spacing(4),
  gap: theme.spacing(2),
  margin: 'auto',
  [theme.breakpoints.up('sm')]: {
    maxWidth: '450px',
  },
  
  // Default (light mode) styles
  boxShadow:
    'hsla(220, 30%, 5%, 0.05) 0px 5px 15px 0px, hsla(220, 25%, 10%, 0.05) 0px 15px 35px -5px',
  
  // *** THIS IS THE FIX ***
  // Standard MUI syntax for dark mode styles
  ...(theme.palette.mode === 'dark' && {
    boxShadow:
      'hsla(220, 30%, 5%, 0.5) 0px 5px 15px 0px, hsla(220, 25%, 10%, 0.08) 0px 15px 35px -5px',
  }),
}));

const SignInContainer = styled(Stack)(({ theme }) => ({
  height: '100dvh',
  minHeight: '100%',
  padding: theme.spacing(2),
  [theme.breakpoints.up('sm')]: {
    padding: theme.spacing(4),
  },
  '&::before': {
    content: '""',
    display: 'block',
    position: 'absolute',
    zIndex: -1,
    inset: 0,
    // Default (light mode) background
    backgroundImage:
      'radial-gradient(ellipse at 50% 50%, hsl(210, 100%, 97%), hsl(0, 0%, 100%))',
    backgroundRepeat: 'no-repeat',
    
    // *** THIS IS THE FIX ***
    // Standard MUI syntax for dark mode styles
    ...(theme.palette.mode === 'dark' && {
      backgroundImage:
        'radial-gradient(at 50% 50%, hsla(210, 100%, 16%, 0.5), hsl(220, 30%, 5%))',
    }),
  },
}));

// --- MERGED LOGIN COMPONENT ---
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
    // No <AppTheme> wrapper here, it's now in main.jsx
    <>
      <CssBaseline enableColorScheme />
      <SignInContainer direction="column" justifyContent="space-between">
        <ColorModeSelect sx={{ position: 'fixed', top: '1rem', right: '1rem' }} />
        <Card variant="outlined">
          <SitemarkIcon />
          <Typography
            component="h1"
            variant="h4"
            sx={{ width: '100%', fontSize: 'clamp(2rem, 10vw, 2.15rem)' }}
          >
            Sign in
          </Typography>
          <Box
            component="form"
            onSubmit={handleSubmit}
            noValidate
            sx={{
              display: 'flex',
              flexDirection: 'column',
              width: '100%',
              gap: 2,
            }}
          >
            {/* Display error message using MUI Alert */}
            {error && (
              <Alert severity="error" variant="outlined">
                {error}
              </Alert>
            )}

            <FormControl>
              <FormLabel htmlFor="email">Email</FormLabel>
              <TextField
                id="email"
                type="email"
                name="email"
                placeholder="your@email.com"
                autoComplete="email"
                autoFocus
                required
                fullWidth
                variant="outlined"
                value={form.email}
                onChange={handleChange}
              />
            </FormControl>
            <FormControl>
              <FormLabel htmlFor="password">Password</FormLabel>
              <TextField
                name="password"
                placeholder="••••••"
                type="password"
                id="password"
                autoComplete="current-password"
                required
                fullWidth
                variant="outlined"
                value={form.password}
                onChange={handleChange}
              />
            </FormControl>
            <FormControlLabel
              control={<Checkbox value="remember" color="primary" />}
              label="Remember me"
            />
            
            {/* Link to Forgot Password Modal */}
            <ForgotPassword open={open} handleClose={handleClose} />
            
            <Button
              type="submit"
              fullWidth
              variant="contained"
            >
              Sign in
            </Button>
            <Link
              component="button"
              type="button"
              onClick={handleClickOpen}
              variant="body2"
              sx={{ alignSelf: 'center' }}
            >
              Forgot your password?
            </Link> 
          </Box>
          <Divider>or</Divider>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <Button
              fullWidth
              variant="outlined"
              onClick={() => alert('Social logins are not implemented yet.')}
              startIcon={<GoogleIcon />}
            >
              Sign in with Google
            </Button>
            <Button
              fullWidth
              variant="outlined"
              onClick={() => alert('Social logins are not implemented yet.')}
              startIcon={<FacebookIcon />}
            >
              Sign in with Facebook
            </Button>
            <Typography sx={{ textAlign: 'center' }}>
              Don&apos;t have an account?{' '}
              <Link
                component={RouterLink} // Use React Router's Link
                to="/signup" // Point to your /signup route
                variant="body2"
                sx={{ alignSelf: 'center' }}
              >
                Sign up
              </Link> 
            </Typography>
          </Box>
        </Card>
      </SignInContainer>
    </>
  );
}

export default Login;