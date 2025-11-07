import App from './App.jsx';
import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import CssBaseline from '@mui/material/CssBaseline';
import GlobalStyles from '@mui/material/GlobalStyles'; // <-- IMPORT THIS

// Import your new AppTheme provider
import AppTheme from './theme/AppTheme';

// Define the floating animation
const floatingAnimation = `
  @keyframes float {
    0% {
      transform: translateY(0px);
      box-shadow: 0 5px 15px 0px rgba(0,0,0,0.08);
    }
    50% {
      transform: translateY(-8px);
      box-shadow: 0 15px 25px 0px rgba(0,0,0,0.05);
    }
    100% {
      transform: translateY(0px);
      box-shadow: 0 5px 15px 0px rgba(0,0,0,0.08);
    }
  }
`;

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    <AppTheme>
      <CssBaseline />
      <GlobalStyles styles={floatingAnimation} /> {/* <-- ADD THIS LINE */}
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </AppTheme>
  </React.StrictMode>
);