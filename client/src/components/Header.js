import React, { useState, useEffect } from 'react';
import { Navbar, Container, Nav, NavDropdown, Badge } from 'react-bootstrap';
import { LinkContainer } from 'react-router-bootstrap';
import axios from 'axios';

const API_BASE_URL = 'http://localhost:5000';

const Header = ({ currentCashier, onLogout }) => {
  const [settings, setSettings] = useState({
    restaurantName: 'Pond Fishing Resort POS', // Default fallback
    logoUrl: ''
  });

  useEffect(() => {
    fetchSettings();
    
    // Listen for settings updates
    const handleSettingsUpdate = () => {
      fetchSettings();
    };
    
    window.addEventListener('settingsUpdated', handleSettingsUpdate);
    
    return () => {
      window.removeEventListener('settingsUpdated', handleSettingsUpdate);
    };
  }, []);

  const fetchSettings = async () => {
    try {
      const response = await axios.get(`${API_BASE_URL}/api/settings`);
      setSettings({
        restaurantName: response.data.restaurantName || 'Pond Fishing Resort POS',
        logoUrl: response.data.logoUrl || ''
      });
    } catch (error) {
      console.error('Error fetching settings for header:', error);
      // Keep default values if fetch fails
    }
  };

  return (
    <Navbar bg="primary" variant="dark" expand="lg" className="shadow-sm navbar-compact">
      <Container>
        <LinkContainer to="/">
          <Navbar.Brand className="fw-bold navbar-brand-compact d-flex align-items-center">
            {settings.logoUrl ? (
              <img
                src={settings.logoUrl}
                alt="Logo"
                height="32"
                width="32"
                className="me-2"
                style={{ objectFit: 'cover', borderRadius: '4px' }}
              />
            ) : (
              <i className="fas fa-fish me-2"></i>
            )}
            {settings.restaurantName}
          </Navbar.Brand>
        </LinkContainer>
        <Navbar.Toggle aria-controls="basic-navbar-nav" className="navbar-toggle-compact" />
        <Navbar.Collapse id="basic-navbar-nav">
          <Nav className="me-auto">
            <LinkContainer to="/dashboard">
              <Nav.Link className="nav-link-compact">
                <i className="fas fa-tachometer-alt me-1"></i>
                Dashboard
              </Nav.Link>
            </LinkContainer>
            <LinkContainer to="/pos">
              <Nav.Link className="nav-link-compact">
                <i className="fas fa-cash-register me-1"></i>
                POS
              </Nav.Link>
            </LinkContainer>
            <LinkContainer to="/activities">
              <Nav.Link className="nav-link-compact">
                <i className="fas fa-swimming-pool me-1"></i>
                Activities
              </Nav.Link>
            </LinkContainer>
            <LinkContainer to="/customers">
              <Nav.Link className="nav-link-compact">
                <i className="fas fa-users me-1"></i>
                Customers
              </Nav.Link>
            </LinkContainer>
            <LinkContainer to="/transactions">
              <Nav.Link className="nav-link-compact">
                <i className="fas fa-receipt me-1"></i>
                Transactions
              </Nav.Link>
            </LinkContainer>
            <LinkContainer to="/settings">
              <Nav.Link className="nav-link-compact">
                <i className="fas fa-cog me-1"></i>
                Settings
              </Nav.Link>
            </LinkContainer>
            {currentCashier?.role === 'admin' && (
              <LinkContainer to="/cashiers">
                <Nav.Link className="nav-link-compact">
                  <i className="fas fa-users-cog me-1"></i>
                  Cashiers
                </Nav.Link>
              </LinkContainer>
            )}
          </Nav>
          
          {/* Cashier Info and Logout */}
          <Nav className="ms-auto">
            {currentCashier ? (
              <NavDropdown 
                title={
                  <span>
                    <i className="fas fa-user-circle me-1"></i>
                    {currentCashier?.name}
                    {currentCashier?.role === 'admin' && (
                      <Badge bg="warning" className="ms-1">Admin</Badge>
                    )}
                  </span>
                }
                id="cashier-dropdown"
                className="nav-link-compact"
                align="end"
              >
                <NavDropdown.Item disabled>
                  <div className="text-center">
                    <strong>{currentCashier?.name}</strong><br/>
                    <small className="text-muted">@{currentCashier?.username}</small><br/>
                    <Badge bg={currentCashier?.role === 'admin' ? 'danger' : 'primary'}>
                      {currentCashier?.role === 'admin' ? 'Administrator' : 'Cashier'}
                    </Badge>
                  </div>
                </NavDropdown.Item>
                <NavDropdown.Divider />
                <NavDropdown.Item onClick={onLogout}>
                  <i className="fas fa-sign-out-alt me-2"></i>
                  Logout
                </NavDropdown.Item>
              </NavDropdown>
            ) : (
              <Nav.Link className="nav-link-compact text-warning">
                <i className="fas fa-exclamation-triangle me-1"></i>
                Not Logged In
              </Nav.Link>
            )}
          </Nav>
        </Navbar.Collapse>
      </Container>
    </Navbar>
  );
};

export default Header;