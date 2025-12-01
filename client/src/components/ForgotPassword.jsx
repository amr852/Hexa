import React, { useState } from "react";
import axios from 'axios';
import {
  Button,
  TextField,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  Alert,
  CircularProgress,
  Box,
} from '@mui/material';

export default function ForgotPassword({ open, handleClose }) {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Theme variables from vendor-dashboard.css
  const themeColors = {
    accent: '#64ffda',
    muted: '#a8b2d1',
    lightText: '#ccd6f6',
    bgDark: '#0a192f',
    bgMid: '#172a45',
    bgLight: '#233554',
    bgStart: '#020617',
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');
    setError('');

    try {
      // NOTE: This uses the route defined in your authController.js
      const res = await axios.post('/api/auth/forgot-password', { email });
      setMessage(res.data.message || 'If an account exists, a reset link has been sent.');
      setLoading(false);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to send reset email.');
      setLoading(false);
    }
  };

  // Reset state when closing
  const handleOnClose = () => {
    handleClose();
    // Wait a moment to reset the form state after the modal transition ends
    setTimeout(() => {
      setMessage('');
      setError('');
      setEmail('');
    }, 300);
  };

  return (
    <Dialog
      open={open}
      onClose={handleOnClose}
      PaperProps={{
        sx: {
          background: themeColors.bgLight,
          color: themeColors.lightText,
          borderRadius: '16px',
          border: `1px solid ${themeColors.accent}20`,
          boxShadow: '0 10px 30px rgba(0, 0, 0, 0.7)',
        },
      }}
    >
      <DialogTitle
        sx={{
          color: themeColors.accent,
          fontWeight: 700,
          borderBottom: `1px solid ${themeColors.accent}20`,
        }}
      >
        Forgot Password
      </DialogTitle>
      <DialogContent sx={{ pt: '20px !important' }}>
        {message ? (
          <Alert
            severity="success"
            sx={{
              backgroundColor: 'rgba(100, 255, 218, 0.1)',
              color: themeColors.accent,
              border: `1px solid ${themeColors.accent}`,
              '.MuiAlert-icon': { color: themeColors.accent },
            }}
          >
            {message}
          </Alert>
        ) : (
          <>
            <DialogContentText sx={{ mb: 2, color: themeColors.muted }}>
              Enter your email address, and we will send you a link to reset your password.
            </DialogContentText>
            {error && (
              <Alert
                severity="error"
                sx={{
                  mb: 2,
                  backgroundColor: 'rgba(239, 68, 68, 0.1)',
                  color: '#ef4444',
                  border: '1px solid #ef4444',
                  '.MuiAlert-icon': { color: '#ef4444' },
                }}
              >
                {error}
              </Alert>
            )}
            <TextField
              autoFocus
              margin="dense"
              id="email-reset"
              label="Email Address"
              type="email"
              fullWidth
              variant="outlined"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              sx={{
                '& .MuiOutlinedInput-root': {
                  '& fieldset': { borderColor: `${themeColors.accent}50` },
                  '&:hover fieldset': { borderColor: themeColors.accent },
                  '&.Mui-focused fieldset': { borderColor: themeColors.accent },
                  color: themeColors.lightText,
                  backgroundColor: themeColors.bgDark,
                },
                '& .MuiInputLabel-root': { color: themeColors.muted },
                '& .MuiInputLabel-root.Mui-focused': { color: themeColors.accent },
              }}
            />
          </>
        )}
      </DialogContent>
      <DialogActions sx={{ p: '16px 24px', borderTop: `1px solid ${themeColors.accent}20` }}>
        <Button
          onClick={handleOnClose}
          sx={{
            color: themeColors.muted,
            borderColor: `${themeColors.muted}80`,
            '&:hover': {
              backgroundColor: 'rgba(168, 178, 209, 0.1)',
              borderColor: themeColors.muted,
            },
          }}
        >
          Cancel
        </Button>
        <Button
          onClick={handleSubmit}
          variant="contained"
          disabled={loading || !!message}
          sx={{
            backgroundColor: themeColors.accent,
            color: themeColors.bgDark,
            fontWeight: 700,
            '&:hover': { backgroundColor: '#50e3c2' },
            '&.Mui-disabled': {
              backgroundColor: themeColors.muted,
              color: `${themeColors.bgDark}90`,
            },
          }}
        >
          {loading ? <CircularProgress size={24} sx={{ color: themeColors.bgDark }} /> : 'Send Reset Link'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}