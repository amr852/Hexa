import React, { useState } from 'react';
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
} from '@mui/material';

export default function ForgotPassword({ open, handleClose }) {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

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
    <Dialog open={open} onClose={handleOnClose}>
      <DialogTitle>Forgot Password</DialogTitle>
      <DialogContent>
        {message ? (
          <Alert severity="success">{message}</Alert>
        ) : (
          <>
            <DialogContentText sx={{ mb: 2 }}>
              Enter your email address, and we will send you a link to reset your password.
            </DialogContentText>
            {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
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
            />
          </>
        )}
      </DialogContent>
      <DialogActions sx={{ p: 3, pt: 0 }}>
        <Button onClick={handleOnClose}>Cancel</Button>
        <Button 
          onClick={handleSubmit} 
          variant="contained" 
          disabled={loading || !!message}
        >
          {loading ? <CircularProgress size={24} /> : 'Send Reset Link'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}