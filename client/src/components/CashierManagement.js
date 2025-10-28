import React, { useState, useEffect } from 'react';
import { Row, Col, Card, Table, Button, Modal, Form, Alert, Badge } from 'react-bootstrap';
import axios from 'axios';

const API_BASE_URL = 'http://localhost:5000';

const CashierManagement = ({ currentCashier, sessionId }) => {
  const [cashiers, setCashiers] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [editingCashier, setEditingCashier] = useState(null);
  const [showSuccess, setShowSuccess] = useState(false);
  const [showError, setShowError] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [formData, setFormData] = useState({
    username: '',
    password: '',
    name: '',
    role: 'cashier',
    isActive: true
  });

  useEffect(() => {
    if (currentCashier?.role === 'admin') {
      fetchCashiers();
    }
  }, [currentCashier]);

  const getAxiosConfig = () => ({
    headers: {
      'x-session-id': sessionId
    }
  });

  const fetchCashiers = async () => {
    try {
      const response = await axios.get(`${API_BASE_URL}/api/cashiers`, getAxiosConfig());
      setCashiers(response.data);
    } catch (error) {
      console.error('Error fetching cashiers:', error);
      if (error.response?.status === 403) {
        setErrorMessage('Access denied. Admin privileges required.');
        setShowError(true);
      }
    }
  };

  const handleShowModal = (cashier = null) => {
    if (cashier) {
      setEditingCashier(cashier);
      setFormData({
        username: cashier.username,
        password: '', // Don't pre-fill password for security
        name: cashier.name,
        role: cashier.role,
        isActive: cashier.isActive
      });
    } else {
      setEditingCashier(null);
      setFormData({
        username: '',
        password: '',
        name: '',
        role: 'cashier',
        isActive: true
      });
    }
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setEditingCashier(null);
    setShowError(false);
  };

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData({
      ...formData,
      [name]: type === 'checkbox' ? checked : value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    try {
      if (editingCashier) {
        // Update existing cashier
        const updateData = { ...formData };
        if (!updateData.password) {
          delete updateData.password; // Don't update password if empty
        }
        
        await axios.put(
          `${API_BASE_URL}/api/cashiers/${editingCashier.id}`, 
          updateData,
          getAxiosConfig()
        );
      } else {
        // Create new cashier
        if (!formData.password) {
          setErrorMessage('Password is required for new cashiers.');
          setShowError(true);
          return;
        }
        
        await axios.post(`${API_BASE_URL}/api/cashiers`, formData, getAxiosConfig());
      }
      
      fetchCashiers();
      handleCloseModal();
      setShowSuccess(true);
      setTimeout(() => setShowSuccess(false), 3000);
    } catch (error) {
      console.error('Error saving cashier:', error);
      setErrorMessage(
        error.response?.data?.message || 
        'Error saving cashier. Please try again.'
      );
      setShowError(true);
    }
  };

  if (currentCashier?.role !== 'admin') {
    return (
      <div className="cashier-management-page-container">
        <div className="text-center p-5">
          <i className="fas fa-lock fa-3x text-muted mb-3"></i>
          <h3>Access Denied</h3>
          <p className="text-muted">Administrator privileges required to access cashier management.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="cashier-management-page-container">
      <Row>
        <Col>
          <h1>Cashier Management</h1>
          <p className="text-muted">Manage cashier accounts and permissions</p>
        </Col>
        <Col className="text-end">
          <Button variant="primary" onClick={() => handleShowModal()}>
            <i className="fas fa-plus me-2"></i>Add New Cashier
          </Button>
        </Col>
      </Row>

      {showSuccess && (
        <Alert variant="success" onClose={() => setShowSuccess(false)} dismissible>
          <i className="fas fa-check-circle me-2"></i>Cashier saved successfully!
        </Alert>
      )}

      <Card className="mt-3">
        <Card.Header>
          <h5 className="mb-0">Cashier Accounts</h5>
        </Card.Header>
        <Card.Body>
          <Table striped bordered hover>
            <thead>
              <tr>
                <th>Username</th>
                <th>Name</th>
                <th>Role</th>
                <th>Status</th>
                <th>Created</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {cashiers.map(cashier => (
                <tr key={cashier.id}>
                  <td>
                    <strong>{cashier.username}</strong>
                    {cashier.id === currentCashier.id && (
                      <Badge bg="info" className="ms-2">You</Badge>
                    )}
                  </td>
                  <td>{cashier.name}</td>
                  <td>
                    <Badge bg={cashier.role === 'admin' ? 'danger' : 'primary'}>
                      {cashier.role === 'admin' ? 'Administrator' : 'Cashier'}
                    </Badge>
                  </td>
                  <td>
                    <Badge bg={cashier.isActive ? 'success' : 'secondary'}>
                      {cashier.isActive ? 'Active' : 'Inactive'}
                    </Badge>
                  </td>
                  <td>{new Date(cashier.createdAt).toLocaleDateString()}</td>
                  <td>
                    <Button
                      variant="outline-primary"
                      size="sm"
                      className="me-2"
                      onClick={() => handleShowModal(cashier)}
                    >
                      <i className="fas fa-edit me-1"></i>Edit
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
        </Card.Body>
      </Card>

      {/* Cashier Modal */}
      <Modal show={showModal} onHide={handleCloseModal}>
        <Modal.Header closeButton>
          <Modal.Title>
            {editingCashier ? 'Edit Cashier' : 'Add New Cashier'}
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {showError && (
            <Alert variant="danger" onClose={() => setShowError(false)} dismissible>
              <i className="fas fa-exclamation-circle me-2"></i>{errorMessage}
            </Alert>
          )}

          <Form onSubmit={handleSubmit}>
            <Form.Group className="mb-3">
              <Form.Label>Username</Form.Label>
              <Form.Control
                type="text"
                name="username"
                value={formData.username}
                onChange={handleInputChange}
                disabled={editingCashier} // Can't change username when editing
                required
              />
              {editingCashier && (
                <Form.Text className="text-muted">
                  Username cannot be changed after creation
                </Form.Text>
              )}
            </Form.Group>
            
            <Form.Group className="mb-3">
              <Form.Label>Password</Form.Label>
              <Form.Control
                type="password"
                name="password"
                value={formData.password}
                onChange={handleInputChange}
                placeholder={editingCashier ? "Leave blank to keep current password" : "Enter password"}
                required={!editingCashier}
              />
              {editingCashier && (
                <Form.Text className="text-muted">
                  Leave blank to keep current password
                </Form.Text>
              )}
            </Form.Group>
            
            <Form.Group className="mb-3">
              <Form.Label>Full Name</Form.Label>
              <Form.Control
                type="text"
                name="name"
                value={formData.name}
                onChange={handleInputChange}
                required
              />
            </Form.Group>
            
            <Form.Group className="mb-3">
              <Form.Label>Role</Form.Label>
              <Form.Select
                name="role"
                value={formData.role}
                onChange={handleInputChange}
                required
              >
                <option value="cashier">Cashier</option>
                <option value="admin">Administrator</option>
              </Form.Select>
            </Form.Group>
            
            <Form.Group className="mb-3">
              <Form.Check
                type="checkbox"
                name="isActive"
                label="Active Account"
                checked={formData.isActive}
                onChange={handleInputChange}
              />
            </Form.Group>
            
            <div className="d-flex justify-content-end">
              <Button variant="secondary" onClick={handleCloseModal} className="me-2">
                Cancel
              </Button>
              <Button variant="primary" type="submit">
                {editingCashier ? 'Update Cashier' : 'Create Cashier'}
              </Button>
            </div>
          </Form>
        </Modal.Body>
      </Modal>
    </div>
  );
};

export default CashierManagement;