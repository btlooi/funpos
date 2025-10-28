import React, { useState, useEffect } from 'react';
import { Row, Col, Card, Form, Button, Table, Alert, InputGroup, Modal } from 'react-bootstrap';
import axios from 'axios';
import Payment from './Payment';

const API_BASE_URL = 'http://localhost:5000';

const PosSystem = ({ currentCashier, sessionId }) => {
  const [activities, setActivities] = useState([]);
  const [filteredActivities, setFilteredActivities] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [filteredCustomers, setFilteredCustomers] = useState([]);
  const [selectedCustomer, setSelectedCustomer] = useState('');
  const [cart, setCart] = useState([]);
  const [showSuccess, setShowSuccess] = useState(false);
  const [showPayment, setShowPayment] = useState(false);
  const [lastTransactionId, setLastTransactionId] = useState(null);
  const [isPrinting, setIsPrinting] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [activitySearchTerm, setActivitySearchTerm] = useState('');
  const [showAddCustomerModal, setShowAddCustomerModal] = useState(false);
  const [isCartLoaded, setIsCartLoaded] = useState(false); // Flag to track if cart has been loaded from storage
  const [searchInputRef, setSearchInputRef] = useState(null); // Reference to search input for positioning
  const [dropdownKey, setDropdownKey] = useState(0); // Force re-render dropdown position
  const [settings, setSettings] = useState({
    taxRate: 6,
    serviceTaxRate: 10,
    currency: 'RM',
    printReceipts: false,
    printerIP: '',
    printerPort: 9100
  });
  const [newCustomerData, setNewCustomerData] = useState({
    name: '',
    email: '',
    phone: ''
  });
  const [showEditCartItemModal, setShowEditCartItemModal] = useState(false);
  const [editingCartItem, setEditingCartItem] = useState(null);
  const [editCartItemData, setEditCartItemData] = useState({
    quantity: 1,
    price: 0,
    notes: '',
    customPrice: false
  });
  const [showClearAllModal, setShowClearAllModal] = useState(false);

  // Helper function to get axios config with session
  const getAxiosConfig = () => ({
    headers: {
      'x-session-id': sessionId
    }
  });

  useEffect(() => {
    fetchActivities();
    fetchCustomers();
    fetchSettings();
    loadCartFromStorage();
    
    // Listen for settings updates
    const handleSettingsUpdate = () => {
      fetchSettings();
    };
    
    window.addEventListener('settingsUpdated', handleSettingsUpdate);
    
    return () => {
      window.removeEventListener('settingsUpdated', handleSettingsUpdate);
    };
  }, []);

  // Save cart to localStorage whenever cart changes (but not on initial load)
  useEffect(() => {
    if (isCartLoaded) {
      saveCartToStorage();
    }
  }, [cart, isCartLoaded]);

  // Save selected customer to localStorage whenever it changes (but not on initial load)
  useEffect(() => {
    if (isCartLoaded) {
      saveCustomerToStorage();
    }
  }, [selectedCustomer, isCartLoaded]);

  useEffect(() => {
    // Filter activities based on search term
    if (activitySearchTerm.trim() === '') {
      setFilteredActivities(activities);
    } else {
      const term = activitySearchTerm.toLowerCase();
      const filtered = activities.filter(activity => 
        activity.name.toLowerCase().includes(term) ||
        activity.description.toLowerCase().includes(term) ||
        activity.price.toString().includes(term)
      );
      setFilteredActivities(filtered);
    }
  }, [activitySearchTerm, activities]);

  useEffect(() => {
    // Filter customers based on search term
    console.log('Filtering customers with search term:', searchTerm); // Debug log
    console.log('Available customers:', customers); // Debug log
    if (searchTerm.trim() === '') {
      setFilteredCustomers(customers);
    } else {
      const term = searchTerm.toLowerCase();
      const filtered = customers.filter(customer => 
        customer.name.toLowerCase().includes(term) ||
        customer.email.toLowerCase().includes(term) ||
        customer.phone.toLowerCase().includes(term)
      );
      console.log('Filtered customers:', filtered); // Debug log
      setFilteredCustomers(filtered);
    }
  }, [searchTerm, customers]);

  const fetchActivities = async () => {
    try {
      const response = await axios.get(`${API_BASE_URL}/api/activities`);
      setActivities(response.data);
      setFilteredActivities(response.data);
    } catch (error) {
      console.error('Error fetching activities:', error);
    }
  };

  const fetchCustomers = async () => {
    try {
      console.log('Fetching customers from API...'); // Debug log
      const response = await axios.get(`${API_BASE_URL}/api/customers`);
      console.log('Customers loaded:', response.data); // Debug log
      setCustomers(response.data);
      setFilteredCustomers(response.data);
    } catch (error) {
      console.error('Error fetching customers:', error);
    }
  };

  const fetchSettings = async () => {
    try {
      const response = await axios.get(`${API_BASE_URL}/api/settings`);
      setSettings({
        taxRate: response.data.taxRate || 6,
        serviceTaxRate: response.data.serviceTaxRate || 10,
        currency: response.data.currency || 'RM',
        printReceipts: response.data.printReceipts || false,
        printerIP: response.data.printerIP || '',
        printerPort: response.data.printerPort || 9100
      });
      console.log('Settings loaded for POS:', {
        printReceipts: response.data.printReceipts,
        printerIP: response.data.printerIP,
        printerPort: response.data.printerPort
      });
    } catch (error) {
      console.error('Error fetching settings:', error);
      // Keep default values if fetch fails
    }
  };

  // Local storage functions for cart persistence
  const saveCartToStorage = () => {
    try {
      console.log('Saving cart to storage:', cart.length, 'items'); // Debug log
      localStorage.setItem('posCart', JSON.stringify(cart));
    } catch (error) {
      console.error('Error saving cart to storage:', error);
    }
  };

  const loadCartFromStorage = () => {
    try {
      const savedCart = localStorage.getItem('posCart');
      const savedCustomer = localStorage.getItem('posSelectedCustomer');
      
      console.log('Loading cart from storage:', savedCart); // Debug log
      console.log('Loading customer from storage:', savedCustomer); // Debug log
      
      if (savedCart) {
        const parsedCart = JSON.parse(savedCart);
        // Convert timestamp strings back to Date objects
        const cartWithDates = parsedCart.map(item => ({
          ...item,
          timestamp: new Date(item.timestamp)
        }));
        console.log('Setting cart with', cartWithDates.length, 'items'); // Debug log
        setCart(cartWithDates);
      }
      
      if (savedCustomer) {
        console.log('Setting customer:', savedCustomer); // Debug log
        setSelectedCustomer(savedCustomer);
      }
      
      // Mark cart as loaded to enable saving
      setIsCartLoaded(true);
    } catch (error) {
      console.error('Error loading cart from storage:', error);
      setIsCartLoaded(true); // Still mark as loaded even if there was an error
    }
  };

  const saveCustomerToStorage = () => {
    try {
      if (selectedCustomer) {
        localStorage.setItem('posSelectedCustomer', selectedCustomer);
      } else {
        localStorage.removeItem('posSelectedCustomer');
      }
    } catch (error) {
      console.error('Error saving customer to storage:', error);
    }
  };

  const clearCartStorage = () => {
    try {
      console.log('Clearing cart storage'); // Debug log
      localStorage.removeItem('posCart');
      localStorage.removeItem('posSelectedCustomer');
    } catch (error) {
      console.error('Error clearing cart storage:', error);
    }
  };

  // Function to get background image based on activity name
  const getActivityBackground = (activityName) => {
    const name = activityName.toLowerCase();
    
    if (name.includes('fishing') || name.includes('fish')) {
      return '/images/activity-fishing.svg';
    } else if (name.includes('cycling') || name.includes('bike') || name.includes('bicycle')) {
      return '/images/activity-cycling.svg';
    } else if (name.includes('homestay') || name.includes('accommodation') || name.includes('lodging')) {
      return '/images/activity-homestay.svg';
    } else if (name.includes('restaurant') || name.includes('dining') || name.includes('food') || name.includes('meal')) {
      return '/images/activity-restaurant.svg';
    } else if (name.includes('prawning') || name.includes('prawn') || name.includes('shrimp')) {
      return '/images/activity-prawning.svg';
    } else if (name.includes('boating') || name.includes('boat') || name.includes('sailing') || name.includes('cruise')) {
      return '/images/activity-boating.svg';
    } else {
      // Default to fishing background for unknown activities
      return '/images/activity-fishing.svg';
    }
  };

  const addToCart = (activity) => {
    // Create a new cart item with timestamp for each addition
    const newCartItem = {
      id: Date.now() + Math.random(), // Unique ID for each line item
      activityId: activity.id,
      activityName: activity.name,
      price: activity.price,
      quantity: 1,
      timestamp: new Date(),
      addedAt: new Date().toLocaleTimeString('en-US', {
        hour12: false,
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
      })
    };
    
    // Always add as a new line item, don't merge with existing items
    setCart([...cart, newCartItem]);
  };

  const updateQuantity = (itemId, quantity) => {
    if (quantity <= 0) {
      // Remove item if quantity is 0 or less
      setCart(cart.filter(item => item.id !== itemId));
    } else {
      // Update quantity for specific line item
      setCart(cart.map(item => 
        item.id === itemId 
          ? { ...item, quantity: parseInt(quantity) }
          : item
      ));
    }
  };

  const removeFromCart = (itemId) => {
    setCart(cart.filter(item => item.id !== itemId));
  };

  const clearAllCart = () => {
    setShowClearAllModal(true);
  };

  const handleClearAllConfirm = () => {
    console.log('Clearing all cart items'); // Debug log
    setCart([]);
    setSelectedCustomer('');
    clearCartStorage();
    setShowClearAllModal(false);
  };

  const handleClearAllCancel = () => {
    setShowClearAllModal(false);
  };

  const calculateSubtotal = () => {
    return cart.reduce((total, item) => total + (item.price * item.quantity), 0);
  };

  const calculateTax = () => {
    const subtotal = calculateSubtotal();
    return (subtotal * settings.taxRate) / 100;
  };

  const calculateServiceCharge = () => {
    const subtotal = calculateSubtotal();
    return (subtotal * settings.serviceTaxRate) / 100;
  };

  const calculateTotal = () => {
    const subtotal = calculateSubtotal();
    const tax = calculateTax();
    const serviceCharge = calculateServiceCharge();
    return subtotal + tax + serviceCharge;
  };

  const handleSearchChange = (e) => {
    console.log('Customer search changed:', e.target.value); // Debug log
    setSearchTerm(e.target.value);
    setDropdownKey(prev => prev + 1); // Force position recalculation
  };

  // Calculate dropdown position based on input field
  const getDropdownStyle = () => {
    if (!searchInputRef || !searchTerm) return { display: 'none' };
    
    try {
      const rect = searchInputRef.getBoundingClientRect();
      console.log('Input field position:', rect); // Debug log
      const dropdownStyle = {
        position: 'fixed',
        top: `${rect.bottom + 4}px`, // Just below the input with 4px gap
        left: `${rect.left}px`, // Aligned with left edge of input
        width: `${Math.max(rect.width, 300)}px`, // Match input width or minimum 300px
        zIndex: 1070, // Higher than modals
        display: 'block'
      };
      console.log('Dropdown style:', dropdownStyle); // Debug log
      return dropdownStyle;
    } catch (error) {
      console.error('Error calculating dropdown position:', error);
      return { display: 'none' };
    }
  };

  const handleActivitySearchChange = (e) => {
    setActivitySearchTerm(e.target.value);
  };

  const clearActivitySearch = () => {
    setActivitySearchTerm('');
  };

  const handleCustomerSelect = (customerId) => {
    setSelectedCustomer(customerId);
    setSearchTerm(''); // Clear search term after selection
  };

  const handleAddCustomerClick = () => {
    setShowAddCustomerModal(true);
  };

  const handleCloseAddCustomerModal = () => {
    setShowAddCustomerModal(false);
    setNewCustomerData({
      name: '',
      email: '',
      phone: ''
    });
  };

  const handleNewCustomerInputChange = (e) => {
    const { name, value } = e.target;
    setNewCustomerData({
      ...newCustomerData,
      [name]: value
    });
  };

  const handleSaveNewCustomer = async (e) => {
    e.preventDefault();
    
    try {
      const response = await axios.post(`${API_BASE_URL}/api/customers`, newCustomerData);
      const newCustomer = response.data;
      
      // Add new customer to the list
      setCustomers([...customers, newCustomer]);
      setFilteredCustomers([...filteredCustomers, newCustomer]);
      
      // Select the newly added customer
      setSelectedCustomer(newCustomer.id);
      
      // Close the modal and reset form
      handleCloseAddCustomerModal();
    } catch (error) {
      console.error('Error adding customer:', error);
      alert('Error adding customer. Please try again.');
    }
  };

  const handleEditCartItem = (item) => {
    setEditingCartItem(item);
    setEditCartItemData({
      quantity: item.quantity,
      price: item.customPrice ? item.price : item.originalPrice || item.price,
      notes: item.notes || '',
      customPrice: item.customPrice || false
    });
    setShowEditCartItemModal(true);
  };

  const handleCloseEditCartItemModal = () => {
    setShowEditCartItemModal(false);
    setEditingCartItem(null);
    setEditCartItemData({
      quantity: 1,
      price: 0,
      notes: '',
      customPrice: false
    });
  };

  const handleEditCartItemInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setEditCartItemData({
      ...editCartItemData,
      [name]: type === 'checkbox' ? checked : value
    });
  };

  const handleSaveCartItemEdit = () => {
    if (!editingCartItem) return;
    
    const updatedCart = cart.map(item => {
      if (item.id === editingCartItem.id) {
        return {
          ...item,
          quantity: parseInt(editCartItemData.quantity),
          price: editCartItemData.customPrice ? parseFloat(editCartItemData.price) : (item.originalPrice || item.price),
          originalPrice: item.originalPrice || item.price, // Store original price if not already stored
          customPrice: editCartItemData.customPrice,
          notes: editCartItemData.notes
        };
      }
      return item;
    });
    
    setCart(updatedCart);
    handleCloseEditCartItemModal();
  };

  const handleCheckout = () => {
    if (!selectedCustomer) {
      alert('Please select a customer');
      return;
    }

    if (cart.length === 0) {
      alert('Please add items to the cart');
      return;
    }

    // Open payment modal
    setShowPayment(true);
  };

  const handlePaymentComplete = async (transactionData) => {
    try {
      // Validate transaction data before sending
      if (!transactionData.customerId) {
        throw new Error('Customer ID is required');
      }
      if (!transactionData.paymentMethod) {
        throw new Error('Payment method is required');
      }
      if (!transactionData.items || transactionData.items.length === 0) {
        throw new Error('Cart items are required');
      }
      
      // Additional validation: ensure all cart items have valid activityId
      for (const item of transactionData.items) {
        if (!item.activityId) {
          console.error('Invalid cart item missing activityId:', item);
          throw new Error(`Cart item "${item.activityName}" is missing activity ID. Please refresh the page and try again.`);
        }
        if (!item.activityName || !item.price || !item.quantity) {
          console.error('Invalid cart item missing required fields:', item);
          throw new Error(`Cart item "${item.activityName || 'Unknown'}" has missing data. Please refresh the page and try again.`);
        }
      }
      
      console.log('Sending transaction data:', {
        customerId: transactionData.customerId,
        items: transactionData.items.map(item => ({
          activityId: item.activityId,
          activityName: item.activityName,
          quantity: item.quantity,
          price: item.price
        })),
        totalAmount: transactionData.totalAmount,
        paymentMethod: transactionData.paymentMethod
      }); // Debug log
      
      const response = await axios.post(`${API_BASE_URL}/api/transactions`, transactionData, getAxiosConfig());
      
      console.log('Transaction response:', response.data); // Debug log
      
      // Store transaction ID for manual printing
      setLastTransactionId(response.data.id);
      
      // Reset form after successful transaction
      setCart([]);
      setSelectedCustomer('');
      clearCartStorage(); // Clear localStorage as well
      setShowSuccess(true);
      
      // Auto-print receipt if enabled in settings
      console.log('Checking auto-print conditions:', {
        printReceipts: settings.printReceipts,
        printerIP: settings.printerIP,
        shouldPrint: settings.printReceipts && settings.printerIP
      });
      
      if (settings.printReceipts && settings.printerIP) {
        try {
          console.log('Auto-printing receipt for transaction:', response.data.id);
          const printResponse = await axios.post(`${API_BASE_URL}/api/print/receipt`, 
            { transactionId: response.data.id }, 
            getAxiosConfig()
          );
          console.log('Receipt print response:', printResponse.data);
          
          // Show success message for printing
          if (printResponse.data.success) {
            console.log('Receipt sent to printer successfully');
          }
        } catch (printError) {
          console.error('Auto-print failed:', printError);
          console.error('Print error details:', printError.response?.data);
          // Don't show error to user for auto-print failure, but log it
        }
      } else {
        console.log('Auto-print skipped - printReceipts:', settings.printReceipts, 'printerIP:', settings.printerIP);
      }
      
      // Hide success message after 3 seconds
      setTimeout(() => setShowSuccess(false), 3000);
    } catch (error) {
      console.error('Error processing transaction:', error);
      console.error('Error details:', error.response?.data);
      console.error('Full error object:', {
        message: error.message,
        status: error.response?.status,
        statusText: error.response?.statusText,
        data: error.response?.data
      });
      
      // Provide more specific error message
      let errorMessage = 'Error processing transaction. Please try again.';
      if (error.message && !error.message.includes('Network Error')) {
        errorMessage = error.message;
      } else if (error.response?.data?.message) {
        errorMessage = error.response.data.message;
      } else if (error.response?.status === 401) {
        errorMessage = 'Authentication failed. Please login again.';
      } else if (error.response?.status === 400) {
        errorMessage = 'Invalid transaction data. Please check your inputs.';
      } else if (error.response?.status === 500) {
        errorMessage = 'Server error. Please try again or contact support.';
      } else if (error.message.includes('Network Error')) {
        errorMessage = 'Network connection error. Please check your connection and try again.';
      }
      
      throw new Error(errorMessage);
    }
  };

  const handleManualPrint = async () => {
    if (!lastTransactionId) {
      alert('No recent transaction to print');
      return;
    }

    if (!settings.printerIP) {
      alert('Printer IP not configured. Please check settings.');
      return;
    }

    setIsPrinting(true);
    try {
      console.log('Manual print for transaction:', lastTransactionId);
      const response = await axios.post(`${API_BASE_URL}/api/print/receipt`, 
        { transactionId: lastTransactionId }, 
        getAxiosConfig()
      );
      
      if (response.data.success) {
        alert('Receipt sent to printer successfully!');
      } else {
        alert('Failed to print receipt: ' + response.data.message);
      }
    } catch (error) {
      console.error('Manual print failed:', error);
      alert('Print failed: ' + (error.response?.data?.message || error.message));
    } finally {
      setIsPrinting(false);
    }
  };

  return (
    <div className="page-container">
      <h1>Point of Sale</h1>
      
      {showSuccess && (
        <Alert variant="success" onClose={() => setShowSuccess(false)} dismissible>
          <div className="d-flex justify-content-between align-items-center">
            <span>Transaction completed successfully!</span>
            {lastTransactionId && settings.printerIP && (
              <Button 
                variant="outline-success" 
                size="sm"
                onClick={handleManualPrint}
                disabled={isPrinting}
              >
                {isPrinting ? (
                  <>
                    <i className="fas fa-spinner fa-spin me-1"></i>
                    Printing...
                  </>
                ) : (
                  <>
                    <i className="fas fa-print me-1"></i>
                    Print Receipt
                  </>
                )}
              </Button>
            )}
          </div>
        </Alert>
      )}
      
      <Row>
        <Col md={7}>
          <Card className="activities-card">
            <Card.Header>
              <Row>
                <Col>
                  <h5>Activities</h5>
                </Col>
                <Col className="text-end">
                  {/* Customer Search and Selection */}
                  <div className="d-flex align-items-center">
                    <div className="position-relative" style={{ width: '300px' }}>
                      <InputGroup>
                        <Form.Control
                          ref={setSearchInputRef}
                          type="text"
                          placeholder="Search customer..."
                          value={searchTerm}
                          onChange={handleSearchChange}
                        />
                        <Button 
                          variant="outline-secondary" 
                          onClick={handleAddCustomerClick}
                        >
                          <i className="fas fa-plus"></i> Add
                        </Button>
                      </InputGroup>
                      {/* Dropdown will be rendered at page level, not here */}
                    </div>
                    
                    {selectedCustomer && (
                      <div className="ms-2">
                        <span className="badge bg-primary">
                          {customers.find(c => c.id === selectedCustomer)?.name}
                          <button 
                            type="button" 
                            className="btn-close btn-close-white ms-2" 
                            aria-label="Close"
                            onClick={() => setSelectedCustomer('')}
                            style={{ fontSize: '0.5rem' }}
                          ></button>
                        </span>
                      </div>
                    )}
                  </div>
                </Col>
              </Row>
              
              {/* Activity Search */}
              <Row className="mt-3">
                <Col md={6}>
                  <InputGroup>
                    <InputGroup.Text>
                      <i className="fas fa-search"></i>
                    </InputGroup.Text>
                    <Form.Control
                      type="text"
                      placeholder="Search activities by name, description, or price..."
                      value={activitySearchTerm}
                      onChange={handleActivitySearchChange}
                    />
                    {activitySearchTerm && (
                      <Button 
                        variant="outline-secondary"
                        onClick={clearActivitySearch}
                        title="Clear search"
                      >
                        <i className="fas fa-times"></i>
                      </Button>
                    )}
                  </InputGroup>
                </Col>
                <Col md={6} className="text-end">
                  <small className="text-muted">
                    <i className="fas fa-info-circle me-1"></i>
                    {filteredActivities.length} of {activities.length} activities shown
                  </small>
                </Col>
              </Row>
            </Card.Header>
            <Card.Body>
              <div className="activities-scroll-container">
                {filteredActivities.length > 0 ? (
                  <Row>
                    {filteredActivities.map(activity => (
                      <Col md={6} lg={4} key={activity.id} className="mb-3">
                        <Card 
                          className="clickable-card activity-card h-100"
                          onClick={() => addToCart(activity)}
                          style={{ 
                            cursor: 'pointer',
                            backgroundImage: `url(${getActivityBackground(activity.name)})`,
                            backgroundSize: 'cover',
                            backgroundPosition: 'center',
                            backgroundRepeat: 'no-repeat'
                          }}
                        >
                          <Card.Body className="text-center activity-card-body">
                            <Card.Title className="activity-title">{activity.name}</Card.Title>
                            <div className="activity-price">
                              <strong>RM {activity.price.toFixed(2)}</strong>
                            </div>
                            <div className="activity-description text-muted mt-2">
                              {activity.description}
                            </div>
                            <div className="activity-instruction text-success mt-2">
                              <small><i className="fas fa-hand-pointer me-1"></i>Click to add to cart</small>
                            </div>
                          </Card.Body>
                        </Card>
                      </Col>
                    ))}
                  </Row>
                ) : (
                  <div className="empty-activities-state">
                    <div className="text-center">
                      <i className="fas fa-search fa-3x mb-3 text-muted"></i>
                      <h5 className="text-muted">No activities found</h5>
                      <p className="text-muted mb-0">
                        {activitySearchTerm 
                          ? `No activities match "${activitySearchTerm}". Try a different search term.`
                          : 'No activities available at the moment.'
                        }
                      </p>
                      {activitySearchTerm && (
                        <Button 
                          variant="outline-primary" 
                          size="sm" 
                          className="mt-2"
                          onClick={clearActivitySearch}
                        >
                          <i className="fas fa-times me-1"></i>Clear Search
                        </Button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </Card.Body>
          </Card>
        </Col>
        
        <Col md={5}>
          <Card className="cart-card">
            <Card.Header>
              <div className="d-flex justify-content-between align-items-center">
                <div className="d-flex align-items-center">
                  <h5 className="mb-0 me-2">Cart</h5>
                  {cart.length > 0 && (
                    <small className="text-muted">
                      <i className="fas fa-save me-1" title="Cart automatically saved"></i>
                      {cart.length} item{cart.length !== 1 ? 's' : ''}
                    </small>
                  )}
                </div>
                {cart.length > 0 && (
                  <>
                    <Button 
                      variant="outline-danger" 
                      size="sm"
                      onClick={clearAllCart}
                      title="Clear all items from cart"
                    >
                      <i className="fas fa-trash-alt me-1"></i>Clear All
                    </Button>
                    {/* Debug button - remove in production */}
                    <Button 
                      variant="outline-info" 
                      size="sm"
                      className="ms-1"
                      onClick={() => {
                        console.log('Current cart:', cart);
                        console.log('localStorage cart:', localStorage.getItem('posCart'));
                        console.log('isCartLoaded:', isCartLoaded);
                      }}
                      title="Debug cart state"
                    >
                      <i className="fas fa-bug"></i>
                    </Button>
                  </>
                )}
              </div>
            </Card.Header>
            <Card.Body>
              {cart.length === 0 ? (
                <div className="cart-empty-state">
                  <div className="text-center">
                    <i className="fas fa-shopping-cart fa-3x mb-3 text-muted"></i>
                    <p className="mb-0">Your cart is empty</p>
                    <small className="text-muted">
                      Click on activities to add them to cart<br/>
                      <i className="fas fa-info-circle me-1"></i>
                      Cart items are automatically saved while you navigate
                    </small>
                  </div>
                </div>
              ) : (
                <>
                  <div className="cart-content">
                    <Table striped bordered size="sm">
                      <thead>
                        <tr>
                          <th>Item</th>
                          <th>Time Added</th>
                          <th>Qty</th>
                          <th>Price</th>
                          <th>Total</th>
                          <th>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {cart.map(item => (
                          <tr 
                            key={item.id} 
                            style={{ cursor: 'pointer' }}
                            onClick={() => handleEditCartItem(item)}
                            title="Click to edit item details"
                          >
                            <td title={item.activityName}>
                              <div>
                                <strong>{item.activityName}</strong>
                                {item.customPrice && (
                                  <div className="text-warning small">
                                    <i className="fas fa-edit me-1"></i>Custom Price
                                  </div>
                                )}
                                {item.notes && (
                                  <div className="text-info small">
                                    <i className="fas fa-sticky-note me-1"></i>{item.notes}
                                  </div>
                                )}
                              </div>
                            </td>
                            <td>
                              <small className="text-muted time-stamp">
                                <i className="fas fa-clock me-1"></i>
                                {item.addedAt}
                              </small>
                            </td>
                            <td onClick={(e) => e.stopPropagation()}>
                              <Form.Control
                                type="number"
                                min="1"
                                value={item.quantity}
                                onChange={(e) => updateQuantity(item.id, e.target.value)}
                                style={{ width: '100%', minWidth: '60px' }}
                              />
                            </td>
                            <td style={{ whiteSpace: 'nowrap' }}>
                              <span className={item.customPrice ? 'text-warning fw-bold' : ''}>
                                RM {item.price.toFixed(2)}
                              </span>
                              {item.customPrice && item.originalPrice && (
                                <div className="small text-muted text-decoration-line-through">
                                  RM {item.originalPrice.toFixed(2)}
                                </div>
                              )}
                            </td>
                            <td style={{ whiteSpace: 'nowrap' }}>
                              RM {(item.price * item.quantity).toFixed(2)}
                            </td>
                            <td onClick={(e) => e.stopPropagation()}>
                              <div className="d-flex gap-1">
                                <Button 
                                  variant="outline-primary" 
                                  size="sm"
                                  onClick={() => handleEditCartItem(item)}
                                  title="Edit item details"
                                >
                                  <i className="fas fa-edit"></i>
                                </Button>
                                <Button 
                                  variant="outline-danger" 
                                  size="sm"
                                  onClick={() => removeFromCart(item.id)}
                                  title="Remove item"
                                >
                                  <i className="fas fa-trash-alt"></i>
                                </Button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </Table>
                  </div>
                  
                  <div className="cart-total-section">
                    <div className="text-end">
                      {/* Subtotal */}
                      <div className="d-flex justify-content-between mb-2">
                        <span>Subtotal:</span>
                        <span>{settings.currency} {calculateSubtotal().toFixed(2)}</span>
                      </div>
                      
                      {/* Tax */}
                      <div className="d-flex justify-content-between mb-2">
                        <span>Tax ({settings.taxRate}%):</span>
                        <span>{settings.currency} {calculateTax().toFixed(2)}</span>
                      </div>
                      
                      {/* Service Charge */}
                      <div className="d-flex justify-content-between mb-2">
                        <span>Service Charge ({settings.serviceTaxRate}%):</span>
                        <span>{settings.currency} {calculateServiceCharge().toFixed(2)}</span>
                      </div>
                      
                      <hr className="my-2" />
                      
                      {/* Final Total */}
                      <div className="d-flex justify-content-between mb-3">
                        <h4 className="mb-0"><strong>Total:</strong></h4>
                        <h4 className="mb-0"><strong>{settings.currency} {calculateTotal().toFixed(2)}</strong></h4>
                      </div>
                      
                      <Button 
                        variant="success" 
                        size="lg" 
                        onClick={handleCheckout}
                        disabled={!selectedCustomer || cart.length === 0}
                        className="w-100"
                      >
                        <i className="fas fa-credit-card me-2"></i>
                        Process Payment
                      </Button>
                      {!selectedCustomer && (
                        <small className="text-muted d-block mt-2">
                          Please select a customer to proceed
                        </small>
                      )}
                    </div>
                  </div>
                </>
              )}
            </Card.Body>
          </Card>
        </Col>
      </Row>
      
      {/* Add Customer Modal */}
      <Modal show={showAddCustomerModal} onHide={handleCloseAddCustomerModal}>
        <Modal.Header closeButton>
          <Modal.Title>Add New Customer</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <Form onSubmit={handleSaveNewCustomer}>
            <Form.Group className="mb-3">
              <Form.Label>Name</Form.Label>
              <Form.Control
                type="text"
                name="name"
                value={newCustomerData.name}
                onChange={handleNewCustomerInputChange}
                required
              />
            </Form.Group>
            
            <Form.Group className="mb-3">
              <Form.Label>Email</Form.Label>
              <Form.Control
                type="email"
                name="email"
                value={newCustomerData.email}
                onChange={handleNewCustomerInputChange}
              />
            </Form.Group>
            
            <Form.Group className="mb-3">
              <Form.Label>Phone</Form.Label>
              <Form.Control
                type="text"
                name="phone"
                value={newCustomerData.phone}
                onChange={handleNewCustomerInputChange}
              />
            </Form.Group>
            
            <div className="d-flex justify-content-end">
              <Button variant="secondary" onClick={handleCloseAddCustomerModal} className="me-2">
                Cancel
              </Button>
              <Button variant="primary" type="submit">
                Save Customer
              </Button>
            </div>
          </Form>
        </Modal.Body>
      </Modal>
      
      {/* Payment Modal */}
      <Payment
        show={showPayment}
        onHide={() => setShowPayment(false)}
        cart={cart}
        selectedCustomer={selectedCustomer}
        customers={customers}
        settings={settings}
        onPaymentComplete={handlePaymentComplete}
      />
      
      {/* Edit Cart Item Modal */}
      <Modal show={showEditCartItemModal} onHide={handleCloseEditCartItemModal} size="lg">
        <Modal.Header closeButton>
          <Modal.Title>
            <i className="fas fa-edit me-2"></i>
            Edit Cart Item
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {editingCartItem && (
            <Form>
              <div className="mb-3 p-3 bg-light rounded">
                <h5 className="mb-2">
                  <i className="fas fa-tag me-2 text-primary"></i>
                  {editingCartItem.activityName}
                </h5>
                <div className="text-muted small">
                  Added at: {editingCartItem.addedAt}
                </div>
              </div>
              
              <Row>
                <Col md={6}>
                  <Form.Group className="mb-3">
                    <Form.Label className="fw-bold">
                      <i className="fas fa-hashtag me-1"></i>
                      Quantity
                    </Form.Label>
                    <Form.Control
                      type="number"
                      name="quantity"
                      min="1"
                      value={editCartItemData.quantity}
                      onChange={handleEditCartItemInputChange}
                    />
                  </Form.Group>
                </Col>
                
                <Col md={6}>
                  <Form.Group className="mb-3">
                    <div className="d-flex align-items-center mb-2">
                      <Form.Check
                        type="checkbox"
                        name="customPrice"
                        checked={editCartItemData.customPrice}
                        onChange={handleEditCartItemInputChange}
                        className="me-2"
                      />
                      <Form.Label className="fw-bold mb-0">
                        <i className="fas fa-dollar-sign me-1"></i>
                        Custom Price
                      </Form.Label>
                    </div>
                    <Form.Control
                      type="number"
                      name="price"
                      step="0.01"
                      min="0"
                      value={editCartItemData.price}
                      onChange={handleEditCartItemInputChange}
                      disabled={!editCartItemData.customPrice}
                      placeholder={`Original: RM ${(editingCartItem.originalPrice || editingCartItem.price)?.toFixed(2) || '0.00'}`}
                    />
                    {!editCartItemData.customPrice && (
                      <Form.Text className="text-muted">
                        Original price: RM {(editingCartItem.originalPrice || editingCartItem.price)?.toFixed(2) || '0.00'}
                      </Form.Text>
                    )}
                  </Form.Group>
                </Col>
              </Row>
              
              <Form.Group className="mb-3">
                <Form.Label className="fw-bold">
                  <i className="fas fa-sticky-note me-1"></i>
                  Notes / Special Instructions
                </Form.Label>
                <Form.Control
                  as="textarea"
                  name="notes"
                  rows={3}
                  value={editCartItemData.notes}
                  onChange={handleEditCartItemInputChange}
                  placeholder="Add any special instructions, dietary requirements, or notes for this item..."
                />
              </Form.Group>
              
              <div className="mt-4 p-3 bg-info bg-opacity-10 rounded">
                <h6 className="text-info mb-2">
                  <i className="fas fa-calculator me-2"></i>
                  Updated Total
                </h6>
                <div className="d-flex justify-content-between">
                  <span>Quantity:</span>
                  <span>{editCartItemData.quantity}</span>
                </div>
                <div className="d-flex justify-content-between">
                  <span>Unit Price:</span>
                  <span>RM {parseFloat(editCartItemData.customPrice ? editCartItemData.price : (editingCartItem.originalPrice || editingCartItem.price)).toFixed(2)}</span>
                </div>
                <hr className="my-2" />
                <div className="d-flex justify-content-between fw-bold">
                  <span>Item Total:</span>
                  <span className="text-success">
                    RM {(parseFloat(editCartItemData.quantity) * parseFloat(editCartItemData.customPrice ? editCartItemData.price : (editingCartItem.originalPrice || editingCartItem.price))).toFixed(2)}
                  </span>
                </div>
              </div>
            </Form>
          )}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={handleCloseEditCartItemModal}>
            Cancel
          </Button>
          <Button variant="primary" onClick={handleSaveCartItemEdit}>
            <i className="fas fa-save me-2"></i>
            Save Changes
          </Button>
        </Modal.Footer>
      </Modal>
      
      {/* Clear All Confirmation Modal */}
      <Modal show={showClearAllModal} onHide={handleClearAllCancel} centered>
        <Modal.Header className="bg-danger text-white">
          <Modal.Title>
            <i className="fas fa-exclamation-triangle me-2"></i>
            Clear Cart Confirmation
          </Modal.Title>
        </Modal.Header>
        <Modal.Body className="text-center py-4">
          <div className="mb-4">
            <i className="fas fa-trash-alt fa-4x text-danger mb-3"></i>
            <h4 className="text-danger mb-3">Clear All Items?</h4>
            <p className="text-muted mb-2">
              You are about to remove <strong>{cart.length}</strong> item{cart.length !== 1 ? 's' : ''} from your cart.
            </p>
            <p className="text-muted mb-0">
              This action cannot be undone and will also clear the selected customer.
            </p>
          </div>
          
          {cart.length > 0 && (
            <div className="bg-light p-3 rounded mb-3">
              <div className="d-flex justify-content-between align-items-center mb-2">
                <span className="fw-bold">Current Cart Total:</span>
                <span className="text-success fw-bold fs-5">
                  {settings.currency} {calculateTotal().toFixed(2)}
                </span>
              </div>
              {selectedCustomer && (
                <div className="d-flex justify-content-between align-items-center">
                  <span>Customer:</span>
                  <span className="text-primary">
                    {customers.find(c => c.id === selectedCustomer)?.name || 'Unknown'}
                  </span>
                </div>
              )}
            </div>
          )}
          
          <Alert variant="warning" className="mb-0">
            <i className="fas fa-info-circle me-2"></i>
            <strong>Note:</strong> All cart items and customer selection will be permanently removed.
          </Alert>
        </Modal.Body>
        <Modal.Footer className="justify-content-center">
          <Button 
            variant="outline-secondary" 
            onClick={handleClearAllCancel}
            className="px-4 me-3"
          >
            <i className="fas fa-times me-2"></i>
            Cancel
          </Button>
          <Button 
            variant="danger" 
            onClick={handleClearAllConfirm}
            className="px-4"
          >
            <i className="fas fa-trash-alt me-2"></i>
            Clear All
          </Button>
        </Modal.Footer>
      </Modal>
      
      {/* Customer Search Dropdown - Rendered at page level to avoid clipping */}
      {searchTerm && (
        <div 
          key={dropdownKey} // Force re-render on position change
          className="customer-search-dropdown" 
          style={getDropdownStyle()}
        >
          {filteredCustomers.length > 0 ? (
            filteredCustomers.map(customer => (
              <div 
                key={customer.id}
                className="p-2 border-bottom hover-bg-light cursor-pointer"
                onClick={() => handleCustomerSelect(customer.id)}
                style={{ cursor: 'pointer' }}
              >
                <div className="fw-bold">{customer.name}</div>
                <div className="small text-muted">
                  {customer.email} | {customer.phone}
                </div>
              </div>
            ))
          ) : (
            <div className="p-2 text-center text-muted">
              No customers found
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default PosSystem;