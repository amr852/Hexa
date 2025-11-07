/* === MUI TEMPLATE IMPORTS === */
import * as React from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import CssBaseline from '@mui/material/CssBaseline';
import FormLabel from '@mui/material/FormLabel';
import FormControl from '@mui/material/FormControl';
import Link from '@mui/material/Link';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import Stack from '@mui/material/Stack';
import MuiCard from '@mui/material/Card';
import { styled } from '@mui/material/styles';
import Alert from '@mui/material/Alert'; // For showing messages
import Select from '@mui/material/Select'; // For Role dropdown
import MenuItem from '@mui/material/MenuItem'; // For Role dropdown
import InputLabel from '@mui/material/InputLabel'; // For Role dropdown
import ToggleButton from '@mui/material/ToggleButton'; // For User Type
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup'; // For User Type

/* === YOUR ORIGINAL IMPORTS === */
import { useState } from "react";
import axios from "axios"; // Using axios instead of fetch
import { useNavigate, Link as RouterLink } from "react-router-dom"; 

/* === IMPORTS FOR NEW HELPER FILES === */
import ColorModeSelect from '../theme/ColorModeSelect'; 
import { SitemarkIcon } from './components/CustomIcons'; // Only need the logo

// --- STYLING (Same as Login, with scroll fix) ---
const Card = styled(MuiCard)(({ theme }) => ({
  display: 'flex',
  flexDirection: 'column',
  alignSelf: 'center',
  width: '100%',
  padding: theme.spacing(4),
  gap: theme.spacing(2),
  margin: '2rem auto', // Added margin for scrolling
  [theme.breakpoints.up('sm')]: {
    maxWidth: '450px',
  },
  boxShadow:
    'hsla(220, 30%, 5%, 0.05) 0px 5px 15px 0px, hsla(220, 25%, 10%, 0.05) 0px 15px 35px -5px',
  ...(theme.palette.mode === 'dark' && {
    boxShadow:
      'hsla(220, 30%, 5%, 0.5) 0px 5px 15px 0px, hsla(220, 25%, 10%, 0.08) 0px 15px 35px -5px',
  }),
}));

// Renamed to SignUpContainer
const SignUpContainer = styled(Stack)(({ theme }) => ({
  minHeight: '100dvh', // Changed to minHeight for scrolling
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
    backgroundImage:
      'radial-gradient(ellipse at 50% 50%, hsl(210, 100%, 97%), hsl(0, 0%, 100%))',
    backgroundRepeat: 'no-repeat',
    ...(theme.palette.mode === 'dark' && {
      backgroundImage:
        'radial-gradient(at 50% 50%, hsla(210, 100%, 16%, 0.5), hsl(220, 30%, 5%))',
    }),
  },
}));

// --- MERGED SIGNUP COMPONENT ---
function Signup() {
  // === YOUR ORIGINAL STATE ===
  const [userType, setUserType] = useState('guc');
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    firstName: '',
    lastName: '',
    gucId: '',
    role: 'student',
    companyName: '',
  });
  const [message, setMessage] = useState({ type: '', text: '' });
  const navigate = useNavigate();

  // === YOUR ORIGINAL HANDLERS (Adapted) ===
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleUserTypeChange = (event, newUserType) => {
    if (newUserType !== null) { // Prevent unselecting all
      setUserType(newUserType);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage({ type: '', text: '' });

    let payload;
    if (userType === 'guc') {
      payload = {
        email: formData.email,
        password: formData.password,
        firstName: formData.firstName,
        lastName: formData.lastName,
        gucId: formData.gucId,
        role: formData.role,
      };
    } else {
      payload = {
        email: formData.email,
        password: formData.password,
        companyName: formData.companyName,
        role: 'vendor', // Explicitly set vendor role
      };
    }

    try {
      // Use Axios, which you already have
      const response = await axios.post('/api/auth/signup', payload);
      
      setMessage({ type: 'success', text: response.data.message || 'Registration successful!' });

      // Redirect to login page after a 2-second delay
      setTimeout(() => {
        navigate('/login');
      }, 2000);

    } catch (error) {
      setMessage({ type: 'error', text: error.response?.data?.message || 'Failed to sign up.' });
    }
  };


  return (
    <>
      <CssBaseline enableColorScheme />
      <SignUpContainer direction="column" justifyContent="center">
        <ColorModeSelect sx={{ position: 'fixed', top: '1rem', right: '1rem' }} />
        <Card variant="outlined">
          <SitemarkIcon />
          <Typography
            component="h1"
            variant="h4"
            sx={{ width: '100%', fontSize: 'clamp(2rem, 10vw, 2.15rem)' }}
          >
            Create Account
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
            {/* Display message using MUI Alert */}
            {message.text && (
              <Alert 
                severity={message.type === 'success' ? 'success' : 'error'} 
                variant="outlined"
              >
                {message.text}
              </Alert>
            )}

            {/* NEW: User Type Toggle */}
            <FormControl fullWidth>
              <FormLabel sx={{ mb: 1 }}>Account Type</FormLabel>
              <ToggleButtonGroup
                color="primary"
                value={userType}
                exclusive
                onChange={handleUserTypeChange}
                fullWidth
              >
                <ToggleButton value="guc">GUC Member</ToggleButton>
                <ToggleButton value="vendor">Vendor</ToggleButton>
              </ToggleButtonGroup>
            </FormControl>

            <TextField
              id="email"
              type="email"
              name="email"
              label="Email Address"
              placeholder="your@email.com"
              autoComplete="email"
              required
              fullWidth
              variant="outlined"
              value={formData.email}
              onChange={handleChange}
            />
            <TextField
              name="password"
              label="Password"
              placeholder="••••••"
              type="password"
              id="password"
              autoComplete="new-password"
              required
              fullWidth
              variant="outlined"
              value={formData.password}
              onChange={handleChange}
            />

            {/* Conditional Fields */}
            {userType === 'guc' ? (
              <>
                <TextField
                  id="firstName"
                  name="firstName"
                  label="First Name"
                  autoComplete="given-name"
                  required
                  fullWidth
                  value={formData.firstName}
                  onChange={handleChange}
                />
                <TextField
                  id="lastName"
                  name="lastName"
                  label="Last Name"
                  autoComplete="family-name"
                  required
                  fullWidth
                  value={formData.lastName}
                  onChange={handleChange}
                />
                <TextField
                  id="gucId"
                  name="gucId"
                  label="GUC ID"
                  required
                  fullWidth
                  value={formData.gucId}
                  onChange={handleChange}
                />
                <FormControl fullWidth required>
                  <InputLabel id="role-select-label">Role</InputLabel>
                  <Select
                    labelId="role-select-label"
                    id="role"
                    name="role"
                    value={formData.role}
                    label="Role"
                    onChange={handleChange}
                  >
                    <MenuItem value="student">Student</MenuItem>
                    <MenuItem value="pending">Staff (request approval)</MenuItem>
                  </Select>
                </FormControl>
              </>
            ) : (
              <TextField
                id="companyName"
                name="companyName"
                label="Company Name"
                required
                fullWidth
                value={formData.companyName}
                onChange={handleChange}
              />
            )}
            
            <Button
              type="submit"
              fullWidth
              variant="contained"
              sx={{ mt: 2 }} // Added margin top
            >
              Sign Up
            </Button>
            
            <Typography sx={{ textAlign: 'center' }}>
              Already have an account?{' '}
              <Link
                component={RouterLink} // Use React Router's Link
                to="/login" // Point to your /login route
                variant="body2"
                sx={{ alignSelf: 'center' }}
              >
                Sign in
              </Link> 
            </Typography>
          </Box>
        </Card>
      </SignUpContainer>
    </>
  );
}

export default Signup;