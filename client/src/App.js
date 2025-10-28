import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import 'bootstrap/dist/css/bootstrap.min.css';
import './App.css';
import Header from './components/Header';
import Dashboard from './components/Dashboard';
import Activities from './components/Activities';
import Customers from './components/Customers';
import Transactions from './components/Transactions';
import PosSystem from './components/PosSystem';
import Settings from './components/Settings';
import Login from './components/Login';
import CashierManagement from './components/CashierManagement';
import axios from 'axios';

const API_BASE_URL = 'http://localhost:5000';

function App() {
  const [currentCashier, setCurrentCashier] = useState(null);
  const [sessionId, setSessionId] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Check for existing session on app load
    checkExistingSession();
  }, []);

  const checkExistingSession = async () => {
    try {
      const storedSessionId = localStorage.getItem('sessionId');
      const storedCashier = localStorage.getItem('cashier');
      const sessionExpires = localStorage.getItem('sessionExpires');

      if (storedSessionId && storedCashier && sessionExpires) {
        // Check if session is still valid
        if (new Date(sessionExpires) > new Date()) {
          // Verify session with server
          const response = await axios.get(`${API_BASE_URL}/api/auth/session`, {
            headers: { 'x-session-id': storedSessionId }
          });
          
          setCurrentCashier(JSON.parse(storedCashier));
          setSessionId(storedSessionId);
          console.log('Session restored for:', JSON.parse(storedCashier).name);
        } else {
          // Session expired, clear storage
          clearSession();
        }
      }
    } catch (error) {
      console.error('Session validation failed:', error);
      clearSession();
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogin = (cashier, sessionId) => {
    setCurrentCashier(cashier);
    setSessionId(sessionId);
  };

  const handleLogout = async () => {
    try {
      if (sessionId) {
        await axios.post(`${API_BASE_URL}/api/auth/logout`, {}, {
          headers: { 'x-session-id': sessionId }
        });
      }
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      clearSession();
    }
  };

  const clearSession = () => {
    localStorage.removeItem('sessionId');
    localStorage.removeItem('cashier');
    localStorage.removeItem('sessionExpires');
    setCurrentCashier(null);
    setSessionId(null);
  };

  if (isLoading) {
    return (
      <div className="App">
        <div className="app-background"></div>
        <div className="d-flex justify-content-center align-items-center min-vh-100">
          <div className="text-center">
            <i className="fas fa-spinner fa-spin fa-3x text-primary mb-3"></i>
            <h5>Loading POS System...</h5>
          </div>
        </div>
      </div>
    );
  }

  if (!currentCashier) {
    return (
      <div className="App">
        <Login onLogin={handleLogin} />
      </div>
    );
  }
  return (
    <Router>
      <div className="App">
        <div className="app-background"></div>
        <Header currentCashier={currentCashier} onLogout={handleLogout} />
        <div className="container mt-4">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/activities" element={<Activities />} />
            <Route path="/customers" element={<Customers />} />
            <Route path="/transactions" element={<Transactions />} />
            <Route path="/pos" element={<PosSystem currentCashier={currentCashier} sessionId={sessionId} />} />
            <Route path="/settings" element={<Settings />} />
            {currentCashier?.role === 'admin' && (
              <Route path="/cashiers" element={<CashierManagement currentCashier={currentCashier} sessionId={sessionId} />} />
            )}
          </Routes>
        </div>
      </div>
    </Router>
  );
}

export default App;