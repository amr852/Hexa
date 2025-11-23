import React, { useMemo, createContext } from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { ThemeProvider } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import GlobalStyles from '@mui/material/GlobalStyles';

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

// --- Font Definitions (from our new design) ---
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

// --- 1. ADD THIS STYLES OBJECT FOR THE BODY ---
const globalBodyStyles = (
  <GlobalStyles
    styles={{
      body: {
        backgroundColor: '#020617', // Your theme's darkest color
        color: '#e6f1ff',          // A sensible default text color
      },
    }}
  />
);
// ---------------------------------------------


// --- Color Mode Context (This is still needed, but doesn't do anything) ---
export const ColorModeContext = createContext({ toggleColorMode: () => {} });

function Main() {
  // --- REMOVED THEME SWITCHING LOGIC ---
  // const [mode, setMode] = useState('light'); 
  // const colorMode = useMemo(...)

  // --- FORCED LIGHT THEME ---
  const theme = useMemo(() => getTheme('light'), []); // Always get the light theme

  return (
    <React.StrictMode>
      {/* The context is still provided, but its function does nothing */}
      <ColorModeContext.Provider value={{ toggleColorMode: () => {} }}>
        <ThemeProvider theme={theme}>
          <CssBaseline />
          {fontStyles} 
          {globalBodyStyles} {/* <--- 2. ADD THIS LINE HERE */}
          <BrowserRouter>
            <Elements stripe={stripePromise}> 
              <App />
            </Elements>
          </BrowserRouter>
        </ThemeProvider>
      </ColorModeContext.Provider>
    </React.StrictMode>
  );
}

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(<Main />);