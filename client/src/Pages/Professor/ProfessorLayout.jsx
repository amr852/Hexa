import * as React from 'react';
import { useState, useContext } from 'react';
import { useNavigate, Outlet } from 'react-router-dom';
import { styled, useTheme } from '@mui/material/styles';
import {
  Box,
  Drawer,
  AppBar as MuiAppBar,
  Toolbar,
  List,
  Typography,
  Divider,
  IconButton,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  CssBaseline,
  Avatar,
  Menu,
  MenuItem,
} from '@mui/material';

// --- Icons ---
import MenuIcon from '@mui/icons-material/Menu';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import DashboardIcon from '@mui/icons-material/Dashboard';
import WorkIcon from '@mui/icons-material/Work';
import FitnessCenterIcon from '@mui/icons-material/FitnessCenter';
import Brightness4Icon from '@mui/icons-material/Brightness4';
import Brightness7Icon from '@mui/icons-material/Brightness7';
import EventIcon from '@mui/icons-material/Event';
import ListAltIcon from '@mui/icons-material/ListAlt';
import StorefrontIcon from '@mui/icons-material/Storefront';
import FavoriteIcon from '@mui/icons-material/Favorite';
import NotificationsIcon from '@mui/icons-material/Notifications';
import AccountBalanceWalletIcon from '@mui/icons-material/AccountBalanceWallet';

// --- Theme Imports ---
// CORRECTED PATH: Go up two levels from src/Pages/Professor/
import { ColorModeContext } from '../../main.jsx';

const drawerWidth = 240;

// --- BACKGROUND COLOR FIX APPLIED HERE ---
const Main = styled('main', { shouldForwardProp: (prop) => prop !== 'open' })(
  ({ theme, open }) => ({
    flexGrow: 1,
    // Applied the dark gradient background
    background: 'linear-gradient(135deg, #020617 0%, #0a1744 100%)',
    color: '#e6f1ff', // Default text color for the main area
    padding: theme.spacing(3),
    transition: theme.transitions.create('margin', {
      easing: theme.transitions.easing.sharp,
      duration: theme.transitions.duration.leavingScreen,
    }),
    marginLeft: `-${drawerWidth}px`,
    ...(open && {
      transition: theme.transitions.create('margin', {
        easing: theme.transitions.easing.easeOut,
        duration: theme.transitions.duration.enteringScreen,
      }),
      marginLeft: 0,
    }),
  }),
);

// Style for the AppBar (frosted glass)
const AppBar = styled(MuiAppBar, {
  shouldForwardProp: (prop) => prop !== 'open',
})(({ theme, open }) => ({
  background: 'rgba(255, 255, 255, 0.08)', // This is the transparent frosted look
  backdropFilter: 'blur(10px) saturate(180%)',
  WebkitBackdropFilter: 'blur(10px) saturate(180%)',
  boxShadow: '0 2px 10px rgba(0, 0, 0, 0.3)',
  border: '1px solid rgba(255, 255, 255, 0.18)',
  transition: theme.transitions.create(['margin', 'width'], {
    easing: theme.transitions.easing.sharp,
    duration: theme.transitions.duration.leavingScreen,
  }),
  ...(open && {
    width: `calc(100% - ${drawerWidth}px)`,
    marginLeft: `${drawerWidth}px`,
    transition: theme.transitions.create(['margin', 'width'], {
      easing: theme.transitions.easing.easeOut,
      duration: theme.transitions.duration.enteringScreen,
    }),
  }),
}));

const DrawerHeader = styled('div')(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  padding: theme.spacing(0, 1),
  ...theme.mixins.toolbar,
  justifyContent: 'flex-end',
}));

export default function ProfessorLayout() {
  const theme = useTheme();
  const colorMode = useContext(ColorModeContext);
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();

  // STATE FOR PROFILE MENU
  const [anchorEl, setAnchorEl] = useState(null);
  const isProfileMenuOpen = Boolean(anchorEl);

  const handleDrawerOpen = () => setOpen(true);
  const handleDrawerClose = () => setOpen(false);

  // HANDLERS FOR PROFILE MENU
  const handleProfileMenuOpen = (event) => {
    setAnchorEl(event.currentTarget);
  };
  const handleProfileMenuClose = () => {
    setAnchorEl(null);
  };

  // LOGOUT HANDLER (moved from dashboard)
  const handleLogout = () => {
    setAnchorEl(null); // Close the menu
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    localStorage.removeItem("userRole");
    navigate("/login");
  };

  // COMBINED NAVIGATION ITEMS
  const primaryMenuItems = [
    {
      text: 'Dashboard',
      icon: <DashboardIcon />,
      path: '/professor/dashboard'
    },
    {
      text: 'Manage Workshops',
      icon: <WorkIcon />,
      path: '/professor/workshops'
    },
    {
      text: 'Gym Schedule',
      icon: <FitnessCenterIcon />,
      path: '/gymsessions'
    },
  ];

  const secondaryMenuItems = [
    { text: 'All Campus Events', icon: <EventIcon />, path: '/events' },
    { text: 'My Registrations', icon: <ListAltIcon />, path: '/my-registrations' },
    { text: 'Vendor Polls', icon: <StorefrontIcon />, path: '/polls' },
    { text: 'My Favorites', icon: <FavoriteIcon />, path: '/my-favorites' },
  ];

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh' }}>
      <CssBaseline />
      <AppBar position="fixed" open={open}>
        <Toolbar>
          <IconButton
            color="inherit"
            aria-label="open drawer"
            onClick={handleDrawerOpen}
            edge="start"
            sx={{ mr: 2, ...(open && { display: 'none' }) }}
          >
            <MenuIcon />
          </IconButton>
          <Typography
            variant="h6"
            noWrap
            component="div"
            sx={{ flexGrow: 1, fontFamily: '"Poppins Light", sans-serif' }}
          >
            Professor Portal
          </Typography>

          {/* --- NEW ICONS ADDED HERE --- */}
          <IconButton
            color="inherit"
            aria-label="wallet"
            onClick={() => { /* Add wallet logic here */ }}
          >
            <AccountBalanceWalletIcon />
          </IconButton>
          <IconButton
            color="inherit"
            aria-label="notifications"
            onClick={() => { /* Add notification logic here */ }}
          >
            <NotificationsIcon />
          </IconButton>
          
          <IconButton sx={{ ml: 1 }} onClick={colorMode.toggleColorMode} color="inherit">
            {theme.palette.mode === 'dark' ? <Brightness7Icon /> : <Brightness4Icon />}
          </IconButton>

          <IconButton onClick={handleProfileMenuOpen} sx={{ p: 0, ml: 1.5 }}>
            <Avatar sx={{ bgcolor: '#64ffda', color: '#0a192f', fontWeight: 700 }}>
              P
            </Avatar>
          </IconButton>

          <Menu
            sx={{ mt: '45px' }}
            anchorEl={anchorEl}
            anchorOrigin={{
              vertical: 'top',
              horizontal: 'right',
            }}
            keepMounted
            transformOrigin={{
              vertical: 'top',
              horizontal: 'right',
            }}
            open={isProfileMenuOpen}
            onClose={handleProfileMenuClose}
          >
            <MenuItem onClick={handleLogout}>
              <Typography textAlign="center" sx={{ color: '#e74c3c' }}>
                Log Out
              </Typography>
            </MenuItem>
          </Menu>

        </Toolbar>
      </AppBar>
      <Drawer
        sx={{
          width: drawerWidth,
          flexShrink: 0,
          '& .MuiDrawer-paper': {
            width: drawerWidth,
            boxSizing: 'border-box',
            background: 'rgba(20, 20, 20, 0.7)',
            backdropFilter: 'blur(15px) saturate(180%)',
            borderRight: '1px solid rgba(255, 255, 255, 0.2)',
            color: '#e6f1ff'
          },
        }}
        variant="persistent"
        anchor="left"
        open={open}
      >
        <DrawerHeader>
          <IconButton onClick={handleDrawerClose} sx={{ color: '#e6f1ff' }}>
            {theme.direction === 'ltr' ? <ChevronLeftIcon /> : <ChevronRightIcon />}
          </IconButton>
        </DrawerHeader>
        <Divider sx={{ borderColor: 'rgba(255, 255, 255, 0.2)' }} />
        
        <List>
          {primaryMenuItems.map((item) => (
            <ListItem key={item.text} disablePadding>
              <ListItemButton onClick={() => navigate(item.path)}>
                <ListItemIcon sx={{ color: '#64ffda' }}>{item.icon}</ListItemIcon>
                <ListItemText primary={item.text} />
              </ListItemButton>
            </ListItem>
          ))}
        </List>
        <Divider sx={{ borderColor: 'rgba(255, 255, 255, 0.2)' }} />
        <List>
          {secondaryMenuItems.map((item) => (
            <ListItem key={item.text} disablePadding>
              <ListItemButton onClick={() => navigate(item.path)}>
                <ListItemIcon sx={{ color: '#a8b2d1' }}>{item.icon}</ListItemIcon>
                <ListItemText primary={item.text} sx={{ color: '#a8b2d1' }}/>
              </ListItemButton>
            </ListItem>
          ))}
        </List>

      </Drawer>
      <Main open={open}>
        <DrawerHeader /> {/* This is a spacer to push content below the AppBar */}
        
        <Outlet /> 
        
      </Main>
    </Box>
  );
}