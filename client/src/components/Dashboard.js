import React, { useState, useEffect } from 'react';
import { Row, Col, Card } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

const API_BASE_URL = 'http://localhost:5000';

// Simple SVG icons for each section
const ActivitiesIcon = () => (
  <svg width="50" height="50" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M12 2C6.48 2 2 6.48 2 12C2 17.52 6.48 22 12 22C17.52 22 22 17.52 22 12C22 6.48 17.52 2 12 2ZM12 20C7.59 20 4 16.41 4 12C4 7.59 7.59 4 12 4C16.41 4 20 7.59 20 12C20 16.41 16.41 20 12 20Z" fill="#007bff"/>
    <path d="M12 17C14.76 17 17 14.76 17 12C17 9.24 14.76 7 12 7C9.24 7 7 9.24 7 12C7 14.76 9.24 17 12 17Z" fill="#007bff"/>
    <path d="M12 15C13.66 15 15 13.66 15 12C15 10.34 13.66 9 12 9C10.34 9 9 10.34 9 12C9 13.66 10.34 15 12 15Z" fill="white"/>
  </svg>
);

const CustomersIcon = () => (
  <svg width="50" height="50" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M16 4C16 2.9 16.9 2 18 2C19.1 2 20 2.9 20 4C20 5.1 19.1 6 18 6C16.9 6 16 5.1 16 4ZM18 8C15.79 8 14 6.21 14 4C14 1.79 15.79 0 18 0C20.21 0 22 1.79 22 4C22 6.21 20.21 8 18 8ZM4 12C4 9.79 5.79 8 8 8C10.21 8 12 9.79 12 12C12 14.21 10.21 16 8 16C5.79 16 4 14.21 4 12ZM8 14C9.1 14 10 13.1 10 12C10 10.9 9.1 10 8 10C6.9 10 6 10.9 6 12C6 13.1 6.9 14 8 14ZM20 12C20 9.79 18.21 8 16 8C13.79 8 12 9.79 12 12C12 14.21 13.79 16 16 16C18.21 16 20 14.21 20 12ZM16 14C14.9 14 14 13.1 14 12C14 10.9 14.9 10 16 10C17.1 10 18 10.9 18 12C18 13.1 17.1 14 16 14ZM8 18C5.33 18 0 19.34 0 22V24H16V22C16 19.34 10.67 18 8 18ZM8 20C9.66 20 12.43 20.67 14 22H2C3.57 20.67 6.34 20 8 20ZM16 18C18.33 18 22.67 19.33 24 22V24H18V22C18 19.34 18.67 18 16 18Z" fill="#28a745"/>
  </svg>
);

const TransactionsIcon = () => (
  <svg width="50" height="50" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M12 2L13.09 8.26L22 9L13.09 9.74L12 16L10.91 9.74L2 9L10.91 8.26L12 2Z" fill="#ffc107"/>
    <path d="M19 9.95L20.45 11.4L19 12.85L17.55 11.4L19 9.95Z" fill="#ffc107"/>
    <path d="M16.05 12.85L17.5 14.3L16.05 15.75L14.6 14.3L16.05 12.85Z" fill="#ffc107"/>
    <path d="M13.1 15.75L14.55 17.2L13.1 18.65L11.65 17.2L13.1 15.75Z" fill="#ffc107"/>
    <path d="M10.15 18.65L11.6 20.1L10.15 21.55L8.7 20.1L10.15 18.65Z" fill="#ffc107"/>
  </svg>
);

const SettingsIcon = () => (
  <svg width="50" height="50" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M12 15.5C13.9375 15.5 15.5 13.9375 15.5 12C15.5 10.0625 13.9375 8.5 12 8.5C10.0625 8.5 8.5 10.0625 8.5 12C8.5 13.9375 10.0625 15.5 12 15.5ZM19.43 12.98C19.47 12.66 19.5 12.34 19.5 12C19.5 11.66 19.47 11.34 19.43 11.02L21.54 9.37C21.73 9.22 21.78 8.95 21.66 8.73L19.66 5.27C19.54 5.05 19.27 4.97 19.05 5.05L16.56 6.05C16.04 5.65 15.48 5.32 14.87 5.07L14.49 2.42C14.46 2.18 14.25 2 14 2H10C9.75 2 9.54 2.18 9.51 2.42L9.13 5.07C8.52 5.32 7.96 5.66 7.44 6.05L4.95 5.05C4.72 4.96 4.46 5.05 4.34 5.27L2.34 8.73C2.21 8.95 2.27 9.22 2.46 9.37L4.57 11.02C4.53 11.34 4.5 11.67 4.5 12C4.5 12.33 4.53 12.66 4.57 12.98L2.46 14.63C2.27 14.78 2.21 15.05 2.34 15.27L4.34 18.73C4.46 18.95 4.73 19.03 4.95 18.95L7.44 17.95C7.96 18.35 8.52 18.68 9.13 18.93L9.51 21.58C9.54 21.82 9.75 22 10 22H14C14.25 22 14.46 21.82 14.49 21.58L14.87 18.93C15.48 18.68 16.04 18.34 16.56 17.95L19.05 18.95C19.28 19.04 19.54 18.95 19.66 18.73L21.66 15.27C21.78 15.05 21.73 14.78 21.54 14.63L19.43 12.98Z" fill="#6c757d"/>
  </svg>
);

const PosIcon = () => (
  <svg width="50" height="50" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M20 6H4C2.9 6 2 6.9 2 8V18C2 19.1 2.9 20 4 20H20C21.1 20 22 19.1 22 18V8C22 6.9 21.1 6 20 6ZM20 18H4V8H20V18Z" fill="#17a2b8"/>
    <path d="M12 11H14V13H12V11Z" fill="#17a2b8"/>
    <path d="M16 11H18V13H16V11Z" fill="#17a2b8"/>
    <path d="M8 11H10V13H8V11Z" fill="#17a2b8"/>
    <path d="M12 15H14V17H12V15Z" fill="#17a2b8"/>
    <path d="M16 15H18V17H16V15Z" fill="#17a2b8"/>
    <path d="M8 15H10V17H8V15Z" fill="#17a2b8"/>
    <path d="M2 4H22V6H2V4Z" fill="#17a2b8"/>
  </svg>
);

const Dashboard = () => {
  const [activities, setActivities] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    // Fetch data from API
    const fetchData = async () => {
      try {
        const activitiesResponse = await axios.get(`${API_BASE_URL}/api/activities`);
        const customersResponse = await axios.get(`${API_BASE_URL}/api/customers`);
        const transactionsResponse = await axios.get(`${API_BASE_URL}/api/transactions`);
        
        setActivities(activitiesResponse.data);
        setCustomers(customersResponse.data);
        setTransactions(transactionsResponse.data);
      } catch (error) {
        console.error('Error fetching data:', error);
      }
    };

    fetchData();
  }, []);

  // Navigation functions
  const goToActivities = () => {
    navigate('/activities');
  };

  const goToCustomers = () => {
    navigate('/customers');
  };

  const goToTransactions = () => {
    navigate('/transactions');
  };

  const goToPOS = () => {
    navigate('/pos');
  };

  const goToSettings = () => {
    navigate('/settings');
  };

  return (
    <div className="dashboard-container">
      <div className="background-overlay"></div>
      <h1 className="text-center mb-4">Pond Fishing Resort Dashboard</h1>
      <Row className="flex-nowrap">
        <Col className="dashboard-card-col">
          <Card className="h-100 shadow-sm card-with-bg clickable-card" 
                style={{ backgroundImage: "url('/images/fishing-background.svg')" }}
                onClick={goToActivities}>
            <Card.Body className="text-center card-body-overlay">
              <ActivitiesIcon />
              <Card.Title className="mt-3">Activities</Card.Title>
              <div className="dashboard-card-content">
                <div className="dashboard-number text-primary">{activities.length}</div>
                <div className="dashboard-label text-muted">Total Activities</div>
              </div>
            </Card.Body>
          </Card>
        </Col>
        <Col className="dashboard-card-col">
          <Card className="h-100 shadow-sm card-with-bg clickable-card" 
                style={{ backgroundImage: "url('/images/cycling-background.svg')" }}
                onClick={goToCustomers}>
            <Card.Body className="text-center card-body-overlay">
              <CustomersIcon />
              <Card.Title className="mt-3">Customers</Card.Title>
              <div className="dashboard-card-content">
                <div className="dashboard-number text-success">{customers.length}</div>
                <div className="dashboard-label text-muted">Total Customers</div>
              </div>
            </Card.Body>
          </Card>
        </Col>
        <Col className="dashboard-card-col">
          <Card className="h-100 shadow-sm card-with-bg clickable-card" 
                style={{ backgroundImage: "url('/images/fishing-background.svg')" }}
                onClick={goToTransactions}>
            <Card.Body className="text-center card-body-overlay">
              <TransactionsIcon />
              <Card.Title className="mt-3">Transactions</Card.Title>
              <div className="dashboard-card-content">
                <div className="dashboard-number text-warning">{transactions.length}</div>
                <div className="dashboard-label text-muted">Total Transactions</div>
              </div>
            </Card.Body>
          </Card>
        </Col>
        <Col className="dashboard-card-col">
          <Card className="h-100 shadow-sm card-with-bg clickable-card" 
                style={{ backgroundImage: "url('/images/cycling-background.svg')" }}
                onClick={goToPOS}>
            <Card.Body className="text-center card-body-overlay">
              <PosIcon />
              <Card.Title className="mt-3">Point of Sale</Card.Title>
              <div className="dashboard-card-content">
                <div className="dashboard-number text-info">POS</div>
                <div className="dashboard-label text-muted">Process Transactions</div>
              </div>
            </Card.Body>
          </Card>
        </Col>
        <Col className="dashboard-card-col">
          <Card className="h-100 shadow-sm card-with-bg clickable-card" 
                style={{ backgroundImage: "url('/images/homestay-background.svg')" }}
                onClick={goToSettings}>
            <Card.Body className="text-center card-body-overlay">
              <SettingsIcon />
              <Card.Title className="mt-3">Settings</Card.Title>
              <div className="dashboard-card-content">
                <div className="dashboard-number text-secondary"><i className="fas fa-cog"></i></div>
                <div className="dashboard-label text-muted">System Configuration</div>
              </div>
            </Card.Body>
          </Card>
        </Col>
      </Row>
      
      <Row className="mt-4">
        <Col md={12}>
          <Card className="h-100 shadow-sm quick-actions-card card-with-bg" style={{ backgroundImage: "url('/images/quick-actions-background.svg')" }}>
            <Card.Body className="text-center card-body-overlay">
              <Card.Title>Quick Actions</Card.Title>
              <div className="d-flex flex-wrap justify-content-center gap-3 mt-3">
                <div className="clickable-card p-3 rounded" onClick={goToPOS}>
                  <PosIcon />
                  <div className="mt-2">New Transaction</div>
                </div>
                <div className="clickable-card p-3 rounded" onClick={goToActivities}>
                  <ActivitiesIcon />
                  <div className="mt-2">Add Activity</div>
                </div>
                <div className="clickable-card p-3 rounded" onClick={goToCustomers}>
                  <CustomersIcon />
                  <div className="mt-2">Add Customer</div>
                </div>
                <div className="clickable-card p-3 rounded" onClick={goToSettings}>
                  <SettingsIcon />
                  <div className="mt-2">System Settings</div>
                </div>
              </div>
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </div>
  );
};

export default Dashboard;