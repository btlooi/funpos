import React, { useState, useEffect } from 'react';
import { Row, Col, Card, Form, Button, Alert, InputGroup, Image } from 'react-bootstrap';
import axios from 'axios';

const API_BASE_URL = 'http://localhost:5000';

const Settings = () => {
  const [settings, setSettings] = useState({
    restaurantName: '',
    address: '',
    ssmNumber: '',
    phone: '',
    email: '',
    website: '',
    logoUrl: '',
    taxRate: 0,
    serviceTaxRate: 0,
    currency: 'RM',
    receiptFooter: '',
    timezone: 'Asia/Kuala_Lumpur',
    dateFormat: 'DD/MM/YYYY',
    timeFormat: '24-hour',
    autoBackup: true,
    printReceipts: true,
    soundEnabled: true,
    theme: 'light',
    printerIP: '',
    printerPort: 9100
  });
  
  const [showSuccess, setShowSuccess] = useState(false);
  const [showError, setShowError] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [logoPreview, setLogoPreview] = useState('');
  const [isPrintTesting, setIsPrintTesting] = useState(false);

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      console.log('Fetching settings from:', `${API_BASE_URL}/api/settings`);
      const response = await axios.get(`${API_BASE_URL}/api/settings`);
      console.log('Settings fetched successfully:', response.data);
      setSettings(response.data);
      setLogoPreview(response.data.logoUrl);
    } catch (error) {
      console.error('Error fetching settings:', error);
      if (error.code === 'ECONNREFUSED') {
        setErrorMessage('Cannot connect to server. Please make sure the server is running on port 5000.');
        setShowError(true);
      }
      // If settings don't exist, use defaults
    }
  };

  // Test connection function
  const testConnection = async () => {
    try {
      console.log('Testing connection to:', `${API_BASE_URL}/api/settings/test`);
      const response = await axios.get(`${API_BASE_URL}/api/settings/test`);
      console.log('Connection test successful:', response.data);
      alert('Connection test successful! Server is responding.');
    } catch (error) {
      console.error('Connection test failed:', error);
      alert(`Connection test failed: ${error.message}`);
    }
  };

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setSettings({
      ...settings,
      [name]: type === 'checkbox' ? checked : value
    });
  };

  const handleLogoChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        setLogoPreview(e.target.result);
        setSettings({
          ...settings,
          logoUrl: e.target.result
        });
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Basic validation
    if (!settings.restaurantName || settings.restaurantName.trim() === '') {
      setErrorMessage('Restaurant name is required.');
      setShowError(true);
      setShowSuccess(false);
      setTimeout(() => setShowError(false), 5000);
      return;
    }
    
    try {
      console.log('Saving settings:', settings);
      const response = await axios.post(`${API_BASE_URL}/api/settings`, settings);
      console.log('Settings saved successfully:', response.data);
      
      setShowSuccess(true);
      setShowError(false);
      
      // Notify header component to refresh settings
      window.dispatchEvent(new CustomEvent('settingsUpdated'));
      
      // Hide success message after 3 seconds
      setTimeout(() => setShowSuccess(false), 3000);
    } catch (error) {
      console.error('Error saving settings:', error);
      
      if (error.response && error.response.data && error.response.data.message) {
        setErrorMessage(error.response.data.message);
      } else if (error.message) {
        setErrorMessage(`Network error: ${error.message}`);
      } else {
        setErrorMessage('Error saving settings. Please check your connection and try again.');
      }
      
      setShowError(true);
      setShowSuccess(false);
      
      // Hide error message after 5 seconds
      setTimeout(() => setShowError(false), 5000);
    }
  };

  const resetToDefaults = () => {
    if (window.confirm('Are you sure you want to reset all settings to defaults? This action cannot be undone.')) {
      setSettings({
        restaurantName: 'Pond Fishing Resort',
        address: '',
        ssmNumber: '',
        phone: '',
        email: '',
        website: '',
        logoUrl: '',
        taxRate: 6,
        serviceTaxRate: 10,
        currency: 'RM',
        receiptFooter: 'Thank you for visiting!',
        timezone: 'Asia/Kuala_Lumpur',
        dateFormat: 'DD/MM/YYYY',
        timeFormat: '24-hour',
        autoBackup: true,
        printReceipts: true,
        soundEnabled: true,
        theme: 'light',
        printerIP: '192.168.1.100',
        printerPort: 9100
      });
      setLogoPreview('');
    }
  };

  const testPrinter = async () => {
    if (!settings.printerIP) {
      setErrorMessage('Please enter a printer IP address first.');
      setShowError(true);
      return;
    }

    setIsPrintTesting(true);
    setShowError(false);

    try {
      const sessionId = localStorage.getItem('sessionId');
      const response = await axios.post(`${API_BASE_URL}/api/print/test`, {}, {
        headers: { 'x-session-id': sessionId }
      });
      
      if (response.data.success) {
        setShowSuccess(true);
        setTimeout(() => setShowSuccess(false), 3000);
      }
    } catch (error) {
      console.error('Printer test error:', error);
      setErrorMessage(
        error.response?.data?.message || 
        'Failed to test printer connection. Please check the IP address and ensure the printer is online.'
      );
      setShowError(true);
      setTimeout(() => setShowError(false), 5000);
    } finally {
      setIsPrintTesting(false);
    }
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <Row>
          <Col>
            <h1>System Settings</h1>
            <p className="text-muted">Configure your POS system settings and business information</p>
          </Col>
          <Col className="text-end">
            <Button variant="outline-secondary" onClick={resetToDefaults} className="me-2">
              <i className="fas fa-undo me-2"></i>Reset to Defaults
            </Button>
            <Button variant="primary" onClick={handleSubmit}>
              <i className="fas fa-save me-2"></i>Save Settings
            </Button>
          </Col>
        </Row>
        
        {showSuccess && (
          <Alert variant="success" className="mt-3" onClose={() => setShowSuccess(false)} dismissible>
            <i className="fas fa-check-circle me-2"></i>Settings saved successfully!
          </Alert>
        )}
        
        {showError && (
          <Alert variant="danger" className="mt-3" onClose={() => setShowError(false)} dismissible>
            <i className="fas fa-exclamation-circle me-2"></i>{errorMessage}
          </Alert>
        )}
      </div>
      
      <div className="settings-content">
        <Form onSubmit={handleSubmit}>
          <Row>
            {/* Business Information */}
            <Col lg={6} className="mb-4">
              <Card className="h-100">
                <Card.Header>
                  <h5><i className="fas fa-building me-2"></i>Business Information</h5>
                </Card.Header>
                <Card.Body>
                  <Form.Group className="mb-3">
                    <Form.Label>Restaurant/Business Name *</Form.Label>
                    <Form.Control
                      type="text"
                      name="restaurantName"
                      value={settings.restaurantName}
                      onChange={handleInputChange}
                      placeholder="Enter business name"
                      required
                    />
                  </Form.Group>
                  
                  <Form.Group className="mb-3">
                    <Form.Label>Address</Form.Label>
                    <Form.Control
                      as="textarea"
                      rows={3}
                      name="address"
                      value={settings.address}
                      onChange={handleInputChange}
                      placeholder="Enter complete business address"
                    />
                  </Form.Group>
                  
                  <Form.Group className="mb-3">
                    <Form.Label>SSM Number</Form.Label>
                    <Form.Control
                      type="text"
                      name="ssmNumber"
                      value={settings.ssmNumber}
                      onChange={handleInputChange}
                      placeholder="Enter SSM registration number"
                    />
                  </Form.Group>
                  
                  <Row>
                    <Col md={6}>
                      <Form.Group className="mb-3">
                        <Form.Label>Phone Number</Form.Label>
                        <Form.Control
                          type="text"
                          name="phone"
                          value={settings.phone}
                          onChange={handleInputChange}
                          placeholder="e.g., +60123456789"
                        />
                      </Form.Group>
                    </Col>
                    <Col md={6}>
                      <Form.Group className="mb-3">
                        <Form.Label>Email</Form.Label>
                        <Form.Control
                          type="email"
                          name="email"
                          value={settings.email}
                          onChange={handleInputChange}
                          placeholder="business@example.com"
                        />
                      </Form.Group>
                    </Col>
                  </Row>
                  
                  <Form.Group className="mb-3">
                    <Form.Label>Website</Form.Label>
                    <Form.Control
                      type="url"
                      name="website"
                      value={settings.website}
                      onChange={handleInputChange}
                      placeholder="https://www.yourwebsite.com"
                    />
                  </Form.Group>
                </Card.Body>
              </Card>
            </Col>
            
            {/* Logo and Branding */}
            <Col lg={6} className="mb-4">
              <Card className="h-100">
                <Card.Header>
                  <h5><i className="fas fa-image me-2"></i>Logo and Branding</h5>
                </Card.Header>
                <Card.Body>
                  <Form.Group className="mb-3">
                    <Form.Label>Business Logo</Form.Label>
                    <Form.Control
                      type="file"
                      accept="image/*"
                      onChange={handleLogoChange}
                    />
                    <Form.Text className="text-muted">
                      Upload your business logo (PNG, JPG, or SVG recommended)
                    </Form.Text>
                  </Form.Group>
                  
                  {logoPreview && (
                    <div className="text-center mb-3">
                      <Image 
                        src={logoPreview} 
                        alt="Logo Preview" 
                        style={{ maxWidth: '200px', maxHeight: '150px' }}
                        className="border rounded"
                      />
                      <div className="mt-2">
                        <small className="text-muted">Logo Preview</small>
                      </div>
                    </div>
                  )}
                  
                  <Form.Group className="mb-3">
                    <Form.Label>Receipt Footer Message</Form.Label>
                    <Form.Control
                      as="textarea"
                      rows={2}
                      name="receiptFooter"
                      value={settings.receiptFooter}
                      onChange={handleInputChange}
                      placeholder="Thank you for visiting!"
                    />
                    <Form.Text className="text-muted">
                      This message will appear at the bottom of receipts
                    </Form.Text>
                  </Form.Group>
                </Card.Body>
              </Card>
            </Col>
          </Row>
          
          <Row>
            {/* Tax and Financial Settings */}
            <Col lg={6} className="mb-4">
              <Card className="h-100">
                <Card.Header>
                  <h5><i className="fas fa-percentage me-2"></i>Tax and Financial Settings</h5>
                </Card.Header>
                <Card.Body>
                  <Row>
                    <Col md={6}>
                      <Form.Group className="mb-3">
                        <Form.Label>Tax Rate (%)</Form.Label>
                        <InputGroup>
                          <Form.Control
                            type="number"
                            step="0.01"
                            min="0"
                            max="100"
                            name="taxRate"
                            value={settings.taxRate}
                            onChange={handleInputChange}
                          />
                          <InputGroup.Text>%</InputGroup.Text>
                        </InputGroup>
                      </Form.Group>
                    </Col>
                    <Col md={6}>
                      <Form.Group className="mb-3">
                        <Form.Label>Service Tax (%)</Form.Label>
                        <InputGroup>
                          <Form.Control
                            type="number"
                            step="0.01"
                            min="0"
                            max="100"
                            name="serviceTaxRate"
                            value={settings.serviceTaxRate}
                            onChange={handleInputChange}
                          />
                          <InputGroup.Text>%</InputGroup.Text>
                        </InputGroup>
                      </Form.Group>
                    </Col>
                  </Row>
                  
                  <Form.Group className="mb-3">
                    <Form.Label>Currency</Form.Label>
                    <Form.Select
                      name="currency"
                      value={settings.currency}
                      onChange={handleInputChange}
                    >
                      <option value="RM">RM (Malaysian Ringgit)</option>
                      <option value="USD">USD (US Dollar)</option>
                      <option value="SGD">SGD (Singapore Dollar)</option>
                      <option value="EUR">EUR (Euro)</option>
                    </Form.Select>
                  </Form.Group>
                </Card.Body>
              </Card>
            </Col>
            
            {/* System Preferences */}
            <Col lg={6} className="mb-4">
              <Card className="h-100">
                <Card.Header>
                  <h5><i className="fas fa-cogs me-2"></i>System Preferences</h5>
                </Card.Header>
                <Card.Body>
                  <Row>
                    <Col md={6}>
                      <Form.Group className="mb-3">
                        <Form.Label>Date Format</Form.Label>
                        <Form.Select
                          name="dateFormat"
                          value={settings.dateFormat}
                          onChange={handleInputChange}
                        >
                          <option value="DD/MM/YYYY">DD/MM/YYYY</option>
                          <option value="MM/DD/YYYY">MM/DD/YYYY</option>
                          <option value="YYYY-MM-DD">YYYY-MM-DD</option>
                        </Form.Select>
                      </Form.Group>
                    </Col>
                    <Col md={6}>
                      <Form.Group className="mb-3">
                        <Form.Label>Time Format</Form.Label>
                        <Form.Select
                          name="timeFormat"
                          value={settings.timeFormat}
                          onChange={handleInputChange}
                        >
                          <option value="24-hour">24-hour</option>
                          <option value="12-hour">12-hour (AM/PM)</option>
                        </Form.Select>
                      </Form.Group>
                    </Col>
                  </Row>
                  
                  <Form.Group className="mb-3">
                    <Form.Label>Timezone</Form.Label>
                    <Form.Select
                      name="timezone"
                      value={settings.timezone}
                      onChange={handleInputChange}
                    >
                      <option value="Asia/Kuala_Lumpur">Asia/Kuala_Lumpur (GMT+8)</option>
                      <option value="Asia/Singapore">Asia/Singapore (GMT+8)</option>
                      <option value="Asia/Bangkok">Asia/Bangkok (GMT+7)</option>
                      <option value="UTC">UTC (GMT+0)</option>
                    </Form.Select>
                  </Form.Group>
                  
                  <hr />
                  
                  {/* Printer Configuration */}
                  <h6 className="text-muted mb-3">
                    <i className="fas fa-print me-2"></i>Thermal Printer Settings
                  </h6>
                  
                  <Row>
                    <Col md={8}>
                      <Form.Group className="mb-3">
                        <Form.Label>Printer IP Address</Form.Label>
                        <Form.Control
                          type="text"
                          name="printerIP"
                          value={settings.printerIP}
                          onChange={handleInputChange}
                          placeholder="192.168.1.100"
                        />
                        <Form.Text className="text-muted">
                          IP address of your thermal printer (80mm width)
                        </Form.Text>
                      </Form.Group>
                    </Col>
                    <Col md={4}>
                      <Form.Group className="mb-3">
                        <Form.Label>Printer Port</Form.Label>
                        <Form.Control
                          type="number"
                          name="printerPort"
                          value={settings.printerPort}
                          onChange={handleInputChange}
                          placeholder="9100"
                        />
                        <Form.Text className="text-muted">
                          Usually 9100
                        </Form.Text>
                      </Form.Group>
                    </Col>
                  </Row>
                  
                  <Row>
                    <Col md={12}>
                      <Button 
                        variant="outline-primary" 
                        size="sm"
                        onClick={testPrinter}
                        disabled={!settings.printerIP || isPrintTesting}
                        className="mb-3"
                      >
                        {isPrintTesting ? (
                          <>
                            <i className="fas fa-spinner fa-spin me-2"></i>
                            Testing Printer...
                          </>
                        ) : (
                          <>
                            <i className="fas fa-print me-2"></i>
                            Test Printer Connection
                          </>
                        )}
                      </Button>
                      <Form.Text className="text-muted ms-3">
                        Send a test print to verify connection
                      </Form.Text>
                    </Col>
                  </Row>
                  
                  <hr />
                  
                  <Form.Check
                    type="checkbox"
                    id="autoBackup"
                    name="autoBackup"
                    label="Enable automatic data backup"
                    checked={settings.autoBackup}
                    onChange={handleInputChange}
                    className="mb-3"
                  />
                  
                  <Form.Check
                    type="checkbox"
                    id="printReceipts"
                    name="printReceipts"
                    label="Auto-print receipts after transactions"
                    checked={settings.printReceipts}
                    onChange={handleInputChange}
                    className="mb-3"
                  />
                  
                  <Form.Check
                    type="checkbox"
                    id="soundEnabled"
                    name="soundEnabled"
                    label="Enable system sounds"
                    checked={settings.soundEnabled}
                    onChange={handleInputChange}
                    className="mb-3"
                  />
                </Card.Body>
              </Card>
            </Col>
          </Row>
        </Form>
      </div>
    </div>
  );
};

export default Settings;