import { createTheme } from '@mui/material/styles';

// Define your color palettes
const lightPalette = {
  mode: 'light',
  primary: {
    main: '#1976d2', // A standard, strong blue
  },
  background: {
    default: '#f4f7f6', // A very light grey
    paper: '#ffffff',
  },
};

const darkPalette = {
  mode: 'dark',
  primary: {
    main: '#42a5f5', // A brighter blue that pops on dark
  },
  background: {
    default: '#0D1B2A', // Deep, rich navy
    paper: '#1B263B', // Slightly lighter navy for cards
  },
  text: {
    primary: '#E0E1DD',
    secondary: '#B0B3B8',
  },
};

// A function to get the theme based on the mode
export const getTheme = (mode) =>
  createTheme({
    palette: mode === 'light' ? lightPalette : darkPalette,
    typography: {
      fontFamily: ['"Segoe UI"', 'Roboto', '"Helvetica Neue"', 'Arial', 'sans-serif'].join(','),
      h5: {
        fontWeight: 700,
      },
    },
    components: {
      // Style overrides for components
      MuiButton: {
        styleOverrides: {
          root: {
            borderRadius: 8,
            textTransform: 'none',
            padding: '10px 16px',
            fontWeight: 600,
          },
        },
      },
      MuiTextField: {
        styleOverrides: {
          root: {
            '& .MuiOutlinedInput-root': {
              borderRadius: 8,
            },
          },
        },
      },
    },
  });