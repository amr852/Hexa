import React, { useMemo, createContext } from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { ThemeProvider } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import GlobalStyles from '@mui/material/GlobalStyles';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

// --- Imports from your 'main' branch ---
import { loadStripe } from "@stripe/stripe-js";
import { Elements } from "@stripe/react-stripe-js";
import App from "./App.jsx";

// --- Imports for our new design ---
import { getTheme } from './theme/theme.js';
import PoppinsLight from './assets/fonts/Poppins-Light.ttf';
import PoppinsExtraLight from './assets/fonts/Poppins-ExtraLight.ttf';

// --- Stripe Setup (from your 'main' branch) ---
const stripePromise = loadStripe(import.meta.env.VITE_STRIPE_PUBLIC_KEY); 

// --- Font Definitions ---
const fontStyles = (
  <GlobalStyles
    styles={`
      @font-face {
        font-family: 'Poppins Light';
        font-style: normal;
        font-weight: 300;
        src: url(${PoppinsLight}) format('truetype');
      }
      @font-face {
        font-family: 'Poppins ExtraLight';
        font-style: normal;
        font-weight: 200;
        src: url(${PoppinsExtraLight}) format('truetype');
      }
    `}
  />
);

// --- Global Body Styles ---
const globalBodyStyles = (
  <GlobalStyles
    styles={{
      body: {
        backgroundColor: '#020617',
        color: '#e6f1ff',
      },
    }}
  />
);

// --- Custom Toast Styles ---
const customToastStyles = (
  <GlobalStyles
    styles={{
      // Toast Container
      '.Toastify__toast-container': {
        width: 'auto',
        maxWidth: '500px',
        minWidth: '320px',
        zIndex: '99999 !important',
      },
      '.Toastify__toast-container--top-center': {
        top: '2rem',
        left: '50%',
        transform: 'translateX(-50%)',
      },
      // Toast Base
      '.Toastify__toast': {
        background: 'rgba(10, 25, 47, 0.98) !important',
        color: '#e6f1ff !important',
        borderRadius: '12px !important',
        border: '1px solid rgba(100, 255, 218, 0.3) !important',
        boxShadow: '0 8px 32px rgba(0, 0, 0, 0.4) !important',
        backdropFilter: 'blur(10px) !important',
        fontFamily: "'Poppins', sans-serif !important",
        padding: '1rem 1.25rem !important',
        minHeight: '64px !important',
      },
      // Toast Types
      '.Toastify__toast--success': {
        borderColor: 'rgba(52, 211, 153, 0.5) !important',
      },
      '.Toastify__toast--error': {
        borderColor: 'rgba(239, 68, 68, 0.5) !important',
      },
      '.Toastify__toast--warning': {
        borderColor: 'rgba(251, 191, 36, 0.5) !important',
      },
      '.Toastify__toast--info': {
        borderColor: 'rgba(100, 255, 218, 0.5) !important',
      },
      // Toast Body
      '.Toastify__toast-body': {
        padding: '0 !important',
        color: '#e6f1ff !important',
        fontSize: '0.95rem !important',
        lineHeight: '1.5 !important',
      },
      // Progress Bar
      '.Toastify__progress-bar': {
        height: '3px !important',
      },
      '.Toastify__progress-bar--success': {
        background: '#34d399 !important',
      },
      '.Toastify__progress-bar--error': {
        background: '#ef4444 !important',
      },
      '.Toastify__progress-bar--warning': {
        background: '#fbbf24 !important',
      },
      '.Toastify__progress-bar--info': {
        background: '#64ffda !important',
      },
      // Close Button
      '.Toastify__close-button': {
        color: '#a8b2d1 !important',
        opacity: '0.7 !important',
        transition: 'opacity 0.2s ease !important',
        '&:hover': {
          opacity: '1 !important',
          color: '#64ffda !important',
        },
      },
      // Toast Icons
      '.Toastify__toast-icon': {
        width: '20px !important',
        marginRight: '0.75rem !important',
      },
      '.Toastify__toast--success .Toastify__toast-icon svg': {
        fill: '#34d399 !important',
      },
      '.Toastify__toast--error .Toastify__toast-icon svg': {
        fill: '#ef4444 !important',
      },
      '.Toastify__toast--warning .Toastify__toast-icon svg': {
        fill: '#fbbf24 !important',
      },
      '.Toastify__toast--info .Toastify__toast-icon svg': {
        fill: '#64ffda !important',
      },
      // Animation
      '@keyframes toastSlideIn': {
        from: {
          transform: 'translate3d(-50%, -100%, 0)',
          opacity: 0,
        },
        to: {
          transform: 'translate3d(-50%, 0, 0)',
          opacity: 1,
        },
      },
      '.Toastify__toast--top-center': {
        animation: 'toastSlideIn 0.3s ease-out !important',
      },
      // Responsive
      '@media (max-width: 768px)': {
        '.Toastify__toast-container': {
          width: '90%',
          minWidth: 'unset',
          maxWidth: '90%',
        },
        '.Toastify__toast': {
          marginBottom: '0.5rem !important',
        },
      },
    }}
  />
);

// --- Color Mode Context ---
export const ColorModeContext = createContext({ toggleColorMode: () => {} });

function Main() {
  const theme = useMemo(() => getTheme('light'), []);

  return (
    <React.StrictMode>
      <ColorModeContext.Provider value={{ toggleColorMode: () => {} }}>
        <ThemeProvider theme={theme}>
          <CssBaseline />
          {fontStyles}
          {globalBodyStyles}
          {customToastStyles}
          <BrowserRouter>
            <Elements stripe={stripePromise}> 
              <App />
              <ToastContainer
                position="top-center"
                autoClose={3000}
                hideProgressBar={false}
                newestOnTop={false}
                closeOnClick
                rtl={false}
                pauseOnFocusLoss
                draggable
                pauseOnHover
                theme="dark"
              />
            </Elements>
          </BrowserRouter>
        </ThemeProvider>
      </ColorModeContext.Provider>
    </React.StrictMode>
  );
}

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(<Main />);
