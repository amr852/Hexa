import * as React from 'react';
import {
  Box,
  Button,
  CssBaseline,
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
  Avatar,
  Paper,
  Grid,
  CircularProgress // <--- Imported
} from '@mui/material';
import { styled } from '@mui/material/styles';
import { useState } from 'react';
import { useNavigate, Link as RouterLink } from 'react-router-dom';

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
  top: '2rem',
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

/* === FORM SIDE === */
const RightSection = styled(Box)(({ theme }) => ({
  flex: 1,
  display: 'flex',
  flexDirection: 'column',
  justifyContent: 'center',
  alignItems: 'center',
  padding: '1.5rem 2rem', 
  backgroundColor: '#020617', 
  borderLeft: `1px solid rgba(255,255,255,0.02)`,
  position: 'relative',
  zIndex: 2,
  overflowY: 'auto',
  [theme.breakpoints.down('sm')]: {
    padding: '1.5rem',
  },
}));

const StyledInput = styled(TextField)({
  '& .MuiOutlinedInput-root': {
    color: THEME.textMain,
    backgroundColor: THEME.inputBg,
    borderRadius: '10px', 
    fontFamily: "'Poppins', sans-serif",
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
  padding: '10px', 
  borderRadius: '10px',
  fontSize: '0.95rem',
  fontWeight: 600,
  textTransform: 'none',
  fontFamily: "'Poppins', sans-serif",
  background: THEME.accent,
  color: '#0a192f',
  marginTop: '0.5rem',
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

const StyledToggleButtonGroup = styled(ToggleButtonGroup)({
    width: '100%',
    backgroundColor: 'rgba(17, 34, 64, 0.4)',
    padding: '4px',
    borderRadius: '10px',
    border: '1px solid rgba(100, 255, 218, 0.1)',
});
  
const StyledToggleButton = styled(ToggleButton)({
    flex: 1,
    color: THEME.textMuted,
    fontFamily: "'Poppins', sans-serif",
    borderRadius: '8px !important',
    textTransform: 'none',
    fontWeight: 600,
    border: 'none',
    padding: '6px', 
    '&.Mui-selected': {
      backgroundColor: THEME.accent,
      color: '#0a192f', 
      '&:hover': { backgroundColor: '#4cdbb9' },
    },
});

const VisuallyHiddenInput = styled('input')({
    clip: 'rect(0 0 0 0)',
    clipPath: 'inset(50%)',
    height: 1,
    overflow: 'hidden',
    position: 'absolute',
    bottom: 0,
    left: 0,
    whiteSpace: 'nowrap',
    width: 1,
});

/* === LOGIC === */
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
  const [files, setFiles] = useState({ taxCard: null, logo: null });
  const [previews, setPreviews] = useState({ taxCard: null, logo: null });
  const [message, setMessage] = useState({ type: '', text: '' });
  const [loading, setLoading] = useState(false); // <--- Loading State
  const navigate = useNavigate();

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleUserTypeChange = (event, newUserType) => {
    if (newUserType !== null) setUserType(newUserType);
  };

  const handleFileChange = (e) => {
    const { name, files } = e.target;
    const file = files[0];
    if (!file) return;
    setFiles((prev) => ({ ...prev, [name]: file }));
    if (name === 'logo' && file.type.startsWith('image/')) {
      setPreviews((prev) => ({ ...prev, [name]: URL.createObjectURL(file) }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage({ type: '', text: '' });
    setLoading(true); // <--- Start loading

    try {
      let response;
      if (userType === 'guc') {
        response = await fetch('/api/auth/signup', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: formData.email,
            password: formData.password,
            firstName: formData.firstName,
            lastName: formData.lastName,
            gucId: formData.gucId,
            role: formData.role,
          }),
        });
      } else {
        const vendorData = new FormData();
        vendorData.append('email', formData.email);
        vendorData.append('password', formData.password);
        vendorData.append('companyName', formData.companyName);
        if (files.taxCard) vendorData.append('taxCard', files.taxCard);
        if (files.logo) vendorData.append('logo', files.logo);
        response = await fetch('/api/auth/signup', {
          method: 'POST',
          body: vendorData, 
        });
      }
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Failed to sign up.');
      setMessage({ type: 'success', text: data.message || 'Registration successful!' });
      setTimeout(() => navigate('/login'), 2000);
    } catch (error) {
      setMessage({ type: 'error', text: error.message });
    } finally {
        setLoading(false); // <--- End loading
    }
  };

  return (
    <>
      <CssBaseline />
      <RootContainer>
        {/* === VISUAL SIDE === */}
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
            <Box sx={{ position: 'absolute', bottom: -100, right: -100, width: 400, height: 400, background: '#d946ef', filter: 'blur(120px)', opacity: 0.1 }} />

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

        {/* === FORM SIDE === */}
        <RightSection>
          <Box sx={{ width: '100%', maxWidth: '450px', my: 'auto' }}>
            <Typography variant="h4" sx={{ color: '#fff', fontWeight: 700, fontFamily: "'Poppins', sans-serif", mb: 0.5 }}>
              Join the Platform
            </Typography>
            <Typography variant="body2" sx={{ color: THEME.textMuted, fontFamily: "'Poppins', sans-serif", mb: 3 }}>
              Select your affiliation to begin registration.
            </Typography>

            {message.text && <Alert severity={message.type === 'success' ? 'success' : 'error'} sx={{ mb: 2, borderRadius: '10px', bgcolor: message.type === 'success' ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.1)', color: message.type === 'success' ? '#6ee7b7' : '#fca5a5', border: '1px solid transparent' }}>{message.text}</Alert>}

            <Box 
                component="form" 
                onSubmit={handleSubmit} 
                noValidate 
                encType="multipart/form-data"
                sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}
            >
              
              <StyledToggleButtonGroup value={userType} exclusive onChange={handleUserTypeChange}>
                <StyledToggleButton value="guc">GUC Member</StyledToggleButton>
                <StyledToggleButton value="vendor">Vendor</StyledToggleButton>
              </StyledToggleButtonGroup>

              {/* COMMON FIELDS */}
              <StyledInput name="email" label="Email Address" type="email" size="small" required fullWidth value={formData.email} onChange={handleChange} />
              <StyledInput name="password" label="Password" type="password" size="small" required fullWidth value={formData.password} onChange={handleChange} />

              {/* DYNAMIC FIELDS */}
              {userType === 'guc' ? (
                <>
                  <StyledInput name="firstName" label="First Name" size="small" required fullWidth value={formData.firstName} onChange={handleChange} />
                  <StyledInput name="lastName" label="Last Name" size="small" required fullWidth value={formData.lastName} onChange={handleChange} />

                  <StyledInput name="gucId" label="GUC ID" size="small" required fullWidth value={formData.gucId} onChange={handleChange} />
                  
                  <FormControl fullWidth required>
                    <InputLabel id="role-select-label" sx={{ color: THEME.textMuted, fontFamily: "'Poppins', sans-serif", top: '-7px', '&.MuiInputLabel-shrink': { top: 0 }, '&.Mui-focused': { color: THEME.accent } }}>Role</InputLabel>
                    <Select
                      labelId="role-select-label"
                      id="role"
                      name="role"
                      value={formData.role}
                      label="Role"
                      size="small" 
                      onChange={handleChange}
                      sx={{ 
                        borderRadius: '10px', 
                        color: THEME.textMain, 
                        backgroundColor: THEME.inputBg,
                        fontFamily: "'Poppins', sans-serif",
                        '& .MuiOutlinedInput-notchedOutline': { borderColor: 'rgba(100, 255, 218, 0.1)' },
                        '&:hover': { backgroundColor: 'rgba(100, 255, 218, 0.05)' },
                        '&.Mui-focused': {
                          backgroundColor: 'rgba(100, 255, 218, 0.05)',
                          '& .MuiOutlinedInput-notchedOutline': { borderColor: THEME.accent }
                        },
                        '& .MuiSvgIcon-root': { color: THEME.textMuted }
                      }}
                      MenuProps={{
                        PaperProps: {
                          sx: {
                            bgcolor: '#0a1744',
                            borderRadius: '10px',
                            border: '1px solid rgba(100, 255, 218, 0.1)',
                            mt: 0.5,
                            '& .MuiMenuItem-root': {
                              color: THEME.textMain,
                              fontFamily: "'Poppins', sans-serif",
                              '&:hover': {
                                backgroundColor: 'rgba(100, 255, 218, 0.1)',
                              },
                              '&.Mui-selected': {
                                backgroundColor: 'rgba(100, 255, 218, 0.15)',
                                '&:hover': {
                                  backgroundColor: 'rgba(100, 255, 218, 0.2)',
                                }
                              }
                            }
                          }
                        }
                      }}
                    >
                      <MenuItem value="student">Student</MenuItem>
                      <MenuItem value="ta">TA</MenuItem>
                      <MenuItem value="professor">Professor</MenuItem>
                      <MenuItem value="staff">Staff</MenuItem>
                    </Select>
                  </FormControl>
                </>
              ) : (
                <>
                  <StyledInput name="companyName" label="Company Name" size="small" required fullWidth value={formData.companyName} onChange={handleChange} />
                  
                  <Button component="label" variant="outlined" fullWidth sx={{ borderRadius: '10px', py: 1, borderColor: 'rgba(100, 255, 218, 0.1)', color: THEME.textMuted, fontFamily: "'Poppins', sans-serif", '&:hover': {borderColor: THEME.accent, color: '#fff'} }}>
                    {files.taxCard ? `Tax Card: ${files.taxCard.name}` : "Upload Tax Card*"}
                    <VisuallyHiddenInput type="file" name="taxCard" onChange={handleFileChange} accept="image/*" required />
                  </Button>
                  
                  <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
                      <Button component="label" variant="outlined" fullWidth sx={{ flex: 1, borderRadius: '10px', py: 1, borderColor: 'rgba(100, 255, 218, 0.1)', color: THEME.textMuted, fontFamily: "'Poppins', sans-serif", '&:hover': {borderColor: THEME.accent, color: '#fff'} }}>
                        {files.logo ? `Logo: ${files.logo.name}` : "Upload Company Logo*"}
                        <VisuallyHiddenInput type="file" name="logo" onChange={handleFileChange} accept="image/*" required />
                      </Button>
                      {previews.logo && <Avatar src={previews.logo} variant="rounded" sx={{ width: 45, height: 45, border: '1px solid rgba(100, 255, 218, 0.2)' }} />}
                  </Box>
                </>
              )}

              <AccentButton type="submit" fullWidth disabled={loading}>
                {loading ? (
                    <CircularProgress size={24} sx={{ color: '#0a192f' }} />
                ) : (
                    "Create Account"
                )}
              </AccentButton>

              <Box sx={{ textAlign: 'center', mt: 1 }}>
                <Typography variant="body2" sx={{ color: THEME.textMuted, fontFamily: "'Poppins', sans-serif", fontSize: '0.85rem' }}>
                  Already have an account? <Link component={RouterLink} to="/login" sx={{ color: THEME.accent, fontWeight: 600, textDecoration: 'none' }}>Log in</Link>
                </Typography>
              </Box>
            </Box>
          </Box>
        </RightSection>
      </RootContainer>
    </>
  );
}

export default Signup;
