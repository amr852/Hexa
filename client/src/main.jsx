import App from './App.jsx';
import React, { useState, useMemo, createContext } from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { ThemeProvider } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import { getTheme } from './theme/theme.js';
import GlobalStyles from '@mui/material/GlobalStyles'; // <-- IMPORT THIS

// --- FONT DEFINITIONS ---
// We import the font files as URLs
import PoppinsLight from './assets/fonts/Poppins-Light.ttf';
import PoppinsExtraLight from './assets/fonts/Poppins-ExtraLight.ttf';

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
// -------------------------


// Create and EXPORT the context for the color mode toggle
export const ColorModeContext = createContext({ toggleColorMode: () => {} });

function Main() {
  const [mode, setMode] = useState('light'); // Default to light mode

  const colorMode = useMemo(
    () => ({
      toggleColorMode: () => {
        setMode((prevMode) => (prevMode === 'light' ? 'dark' : 'light'));
      },
    }),
    [],
  );

  // Get the theme object based on the current mode
  const theme = useMemo(() => getTheme(mode), [mode]);

  return (
    <React.StrictMode>
      <ColorModeContext.Provider value={colorMode}>
        <ThemeProvider theme={theme}>
          <CssBaseline />
          {fontStyles} {/* <-- ADD THE FONT STYLES HERE */}
          <BrowserRouter>
            <App />
          </BrowserRouter>
        </ThemeProvider>
      </ColorModeContext.Provider>
    </React.StrictMode>
  );
}

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(<Main />);