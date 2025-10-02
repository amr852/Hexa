import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import Signup from './pages/Signup.jsx';

function App() {
  return (
    <Routes>
      {/* Redirect base URL to the signup page for now */}
      <Route path="/" element={<Navigate to="/signup" />} />
      <Route path="/signup" element={<Signup />} />
      {/* You can add other routes like login here later */}
      {/* <Route path="/login" element={<Login />} /> */}
    </Routes>
  );
}

export default App;