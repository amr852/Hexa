import React, { useMemo, useState, createContext, useContext } from 'react';
import { ThemeProvider, createTheme } from '@mui/material/styles';
//import { PaletteMode } from '@mui/material';

// Create a context for the color mode
export const ColorModeContext = createContext({ toggleColorMode: () => {} });

// This component will wrap your entire application
export default function AppTheme({ children }) {
  const [mode, setMode] = useState('light'); // Default mode

  const colorMode = useMemo(
    () => ({
      toggleColorMode: () => {
        setMode((prevMode) => (prevMode === 'light' ? 'dark' : 'light'));
      },
    }),
    [],
  );

  const theme = useMemo(
    () =>
      createTheme({
        palette: {
          mode: mode, // Use the state variable for the mode
          // You can define custom colors for light/dark here
          // primary: { main: '...' } 
        },
      }),
    [mode],
  );

  return (
    <ColorModeContext.Provider value={colorMode}>
      <ThemeProvider theme={theme}>{children}</ThemeProvider>
    </ColorModeContext.Provider>
  );
}

// Custom hook to use the color mode
export const useColorMode = () => useContext(ColorModeContext);