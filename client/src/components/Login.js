import React, { useState } from 'react';
import { Container, Row, Col, Card, Form, Button, Alert, InputGroup } from 'react-bootstrap';
import axios from 'axios';

const API_BASE_URL = 'http://localhost:5000';

const Login = ({ onLogin }) => {
  const [formData, setFormData] = useState({
    username: '',
    password: ''
  });
  const [showError, setShowError] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData({
      ...formData,
      [name]: value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setShowError(false);

    try {
      const response = await axios.post(`${API_BASE_URL}/api/auth/login`, formData);
      const { sessionId, cashier, expiresAt } = response.data;
      
      // Store session information
      localStorage.setItem('sessionId', sessionId);
      localStorage.setItem('cashier', JSON.stringify(cashier));
      localStorage.setItem('sessionExpires', expiresAt);
      
      console.log('Login successful:', cashier);
      onLogin(cashier, sessionId);
    } catch (error) {
      console.error('Login error:', error);
      setErrorMessage(
        error.response?.data?.message || 
        'Login failed. Please check your credentials and try again.'
      );
      setShowError(true);
    } finally {
      setIsLoading(false);
    }
  };

  const clearError = () => {
    setShowError(false);
  };

  return (
    <div className="login-page">
      <div className="login-background"></div>
      <Container>
        <Row className="justify-content-center align-items-center min-vh-100">
          <Col md={6} lg={4}>
            <Card className="login-card shadow-lg">
              <Card.Header className="text-center bg-primary text-white">
                <h3 className="mb-0">
                  <i className="fas fa-fish me-2"></i>
                  POS System Login
                </h3>
              </Card.Header>
              <Card.Body className="p-4">
                <div className="text-center mb-4">
                  <h5 className="text-muted">Pond Fishing Resort</h5>
                  <p className="small text-muted">Please sign in to continue</p>
                </div>

                {showError && (
                  <Alert variant="danger" onClose={clearError} dismissible>
                    <i className="fas fa-exclamation-circle me-2"></i>
                    {errorMessage}
                  </Alert>
                )}

                <Form onSubmit={handleSubmit}>
                  <Form.Group className="mb-3">
                    <Form.Label>
                      <i className="fas fa-user me-2"></i>Username
                    </Form.Label>
                    <InputGroup>
                      <InputGroup.Text>
                        <i className="fas fa-user"></i>
                      </InputGroup.Text>
                      <Form.Control
                        type="text"
                        name="username"
                        value={formData.username}
                        onChange={handleInputChange}
                        placeholder="Enter your username"
                        required
                        disabled={isLoading}
                      />
                    </InputGroup>
                  </Form.Group>

                  <Form.Group className="mb-4">
                    <Form.Label>
                      <i className="fas fa-lock me-2"></i>Password
                    </Form.Label>
                    <InputGroup>
                      <InputGroup.Text>
                        <i className="fas fa-lock"></i>
                      </InputGroup.Text>
                      <Form.Control
                        type="password"
                        name="password"
                        value={formData.password}
                        onChange={handleInputChange}
                        placeholder="Enter your password"
                        required
                        disabled={isLoading}
                      />
                    </InputGroup>
                  </Form.Group>

                  <Button 
                    variant="primary" 
                    type="submit" 
                    className="w-100 py-2"
                    disabled={isLoading}
                  >
                    {isLoading ? (
                      <>
                        <i className="fas fa-spinner fa-spin me-2"></i>
                        Signing In...
                      </>
                    ) : (
                      <>
                        <i className="fas fa-sign-in-alt me-2"></i>
                        Sign In
                      </>
                    )}
                  </Button>
                </Form>

                <div className="text-center mt-4">
                  <small className="text-muted">
                    <i className="fas fa-info-circle me-1"></i>
                    Default credentials: admin/admin123 or cashier1/cash123
                  </small>
                </div>
              </Card.Body>
            </Card>
          </Col>
        </Row>
      </Container>
    </div>
  );
};

export default Login;