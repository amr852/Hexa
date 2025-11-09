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
  Select,
  MenuItem,
  InputLabel,
  ToggleButton,
  ToggleButtonGroup,
  Alert,
} from '@mui/material';
import { styled } from '@mui/material/styles';
import { useState } from 'react';
import axios from 'axios';
import { useNavigate, Link as RouterLink } from 'react-router-dom';
import ColorModeSelect from '../theme/ColorModeSelect';
// import { SitemarkIcon } from './components/CustomIcons'; // <-- Removed Icon Import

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
  height: '760px',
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
  },
}));

/* === LEFT SIDE (Frosted Image Section) === */
const AuthImageSection = styled('div')(({ theme }) => ({
  flex: 0.8, // slightly smaller
  position: 'relative',
  background:
    'url("https://images.unsplash.com/photo-1675865438754-9ebd8c219f6e?auto=format&fit=crop&w=900&q=80") center/cover no-repeat',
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
  fontSize: '2.5rem', // <-- SMALLER FONT
  fontWeight: 600,
  textAlign: 'center',
  color: theme.palette.mode === 'dark' ? '#f9fafb' : '#0a0a0a',
  marginBottom: '0.75rem',
  marginTop: '1.5rem', // <-- PUSHED LOWER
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
function Signup() {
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

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleUserTypeChange = (event, newUserType) => {
    if (newUserType !== null) setUserType(newUserType);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage({ type: '', text: '' });

    let payload =
      userType === 'guc'
        ? {
            email: formData.email,
            password: formData.password,
            firstName: formData.firstName,
            lastName: formData.lastName,
            gucId: formData.gucId,
            role: formData.role,
          }
        : {
            email: formData.email,
            password: formData.password,
            companyName: formData.companyName,
            role: 'vendor',
          };

    try {
      const response = await axios.post('/api/auth/signup', payload);
      setMessage({
        type: 'success',
        text: response.data.message || 'Registration successful!',
      });
      setTimeout(() => navigate('/login'), 2000);
    } catch (error) {
      setMessage({
        type: 'error',
        text: error.response?.data?.message || 'Failed to sign up.',
      });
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
            {/* <SitemarkIcon sx={{ mx: 'auto', mb: 1.5 }} />  <-- REMOVED ICON */}
            <StyledTitle>Create an Account</StyledTitle>
            <StyledSubtitle>
              Already have an account?{' '}
              <Link component={RouterLink} to="/login" underline="hover">
                Log in
              </Link>
            </StyledSubtitle>

            <Box
              component="form"
              onSubmit={handleSubmit}
              noValidate
              sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}
            >
              {message.text && (
                <Alert
                  severity={message.type === 'success' ? 'success' : 'error'}
                  variant="outlined"
                >
                  {message.text}
                </Alert>
              )}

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

              <StyledInput
                name="email"
                label="Email Address"
                type="email"
                required
                fullWidth
                value={formData.email}
                onChange={handleChange}
              />
              <StyledInput
                name="password"
                label="Password"
                type="password"
                required
                fullWidth
                value={formData.password}
                onChange={handleChange}
              />

              {userType === 'guc' ? (
                <>
                  <StyledInput
                    name="firstName"
                    label="First Name"
                    required
                    fullWidth
                    value={formData.firstName}
                    onChange={handleChange}
                  />
                  <StyledInput
                    name="lastName"
                    label="Last Name"
                    required
                    fullWidth
                    value={formData.lastName}
                    onChange={handleChange}
                  />
                  <StyledInput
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
                <StyledInput
                  name="companyName"
                  label="Company Name"
                  required
                  fullWidth
                  value={formData.companyName}
                  onChange={handleChange}
                />
              )}

              <StyledButton type="submit" variant="contained" fullWidth>
                Create Account
              </StyledButton>
            </Box>
          </AuthFormSection>
        </AuthCardWrapper>
      </AuthPageContainer>
    </>
  );
}

export default Signup;