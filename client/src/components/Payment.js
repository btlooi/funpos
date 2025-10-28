import React, { useState } from 'react';
import { Modal, Button, Row, Col, Card, Form, InputGroup, Alert } from 'react-bootstrap';

const Payment = ({ 
  show, 
  onHide, 
  cart, 
  selectedCustomer, 
  customers,
  settings,
  onPaymentComplete 
}) => {
  const [paymentMethod, setPaymentMethod] = useState('');
  const [cashAmount, setCashAmount] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [showChangeModal, setShowChangeModal] = useState(false);
  const [changeAmount, setChangeAmount] = useState(0);
  const [showChangeDisplay, setShowChangeDisplay] = useState(false);
  const [transactionComplete, setTransactionComplete] = useState(false);

  // Calculate totals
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

  const selectedCustomerData = customers.find(c => c.id === selectedCustomer);
  const total = calculateTotal();

  const paymentMethods = [
    { id: 'cash', name: 'Cash Payment', icon: 'fas fa-money-bill-wave', color: 'success' },
    { id: 'card', name: 'Credit/Debit Card', icon: 'fas fa-credit-card', color: 'primary' },
    { id: 'qr', name: 'QR Code Payment', icon: 'fas fa-qrcode', color: 'info' },
    { id: 'online', name: 'Online Banking', icon: 'fas fa-university', color: 'warning' },
    { id: 'ewallet', name: 'E-Wallet', icon: 'fas fa-mobile-alt', color: 'dark' }
  ];

  const handlePaymentMethodSelect = (method) => {
    setPaymentMethod(method);
    if (method === 'cash') {
      setCashAmount(total.toFixed(2));
    }
  };

  const handleCashAmountChange = (e) => {
    setCashAmount(e.target.value);
  };

  // Quick cash amount helpers
  const calculateQuickAmounts = () => {
    const exactAmount = total;
    const roundTo10 = Math.ceil(total / 10) * 10;
    const roundTo20 = Math.ceil(total / 20) * 20;
    const roundTo50 = Math.ceil(total / 50) * 50;
    
    return {
      exact: exactAmount,
      next10: roundTo10,
      next20: roundTo20,
      next50: roundTo50
    };
  };

  const handleQuickAmountSelect = (amount) => {
    setCashAmount(amount.toFixed(2));
  };

  const validateCashPayment = () => {
    const amount = parseFloat(cashAmount);
    return amount >= total;
  };

  const calculateChange = () => {
    const amount = parseFloat(cashAmount);
    return amount - total;
  };

  const handlePaymentSubmit = async () => {
    if (!paymentMethod) {
      alert('Please select a payment method');
      return;
    }

    if (paymentMethod === 'cash') {
      if (!cashAmount || !validateCashPayment()) {
        alert('Please enter a valid cash amount (must be equal to or greater than total)');
        return;
      }
    }

    setIsProcessing(true);

    try {
      const paymentData = {
        method: paymentMethod,
        amount: paymentMethod === 'cash' ? parseFloat(cashAmount) : total,
        total: total,
        change: paymentMethod === 'cash' ? calculateChange() : 0
      };

      console.log('Payment data prepared:', paymentData); // Debug log

      // Validate payment data before processing
      if (!paymentData.method) {
        throw new Error('Payment method validation failed');
      }

      // For cash payments, show change modal first
      if (paymentMethod === 'cash' && calculateChange() > 0) {
        setChangeAmount(calculateChange());
        setShowChangeModal(true);
        setIsProcessing(false);
        return;
      }

      // Process payment
      await processPayment(paymentData);
    } catch (error) {
      console.error('Payment error:', error);
      alert('Payment failed: ' + (error.message || 'Please try again.'));
      setIsProcessing(false);
    }
  };

  const processPayment = async (paymentData) => {
    try {
      // Validate payment method is properly set
      if (!paymentData.method) {
        throw new Error('Payment method is required');
      }

      // Validate cart items before processing
      if (!cart || cart.length === 0) {
        throw new Error('No items in cart to process');
      }

      // Validate each cart item has required data
      for (const item of cart) {
        if (!item.activityId) {
          console.error('Cart item missing activityId:', item);
          throw new Error(`Cart item "${item.activityName || 'Unknown'}" is missing activity ID. Please refresh and try again.`);
        }
        if (!item.activityName || item.price === undefined || !item.quantity) {
          console.error('Cart item missing required fields:', item);
          throw new Error(`Cart item "${item.activityName || 'Unknown'}" has incomplete data. Please refresh and try again.`);
        }
      }

      const subtotal = calculateSubtotal();
      const tax = calculateTax();
      const serviceCharge = calculateServiceCharge();
      
      const transactionData = {
        customerId: selectedCustomer,
        items: cart.map(item => ({
          activityId: item.activityId,
          activityName: item.activityName,
          quantity: item.quantity,
          price: item.price
        })),
        subtotal: subtotal,
        taxRate: settings.taxRate,
        serviceTaxRate: settings.serviceTaxRate,
        taxAmount: tax,
        serviceChargeAmount: serviceCharge,
        totalAmount: total,
        paymentMethod: paymentData.method, // Ensure method is explicitly set
        amountPaid: paymentData.amount,
        changeAmount: paymentData.change
      };

      // Additional validation
      console.log('Processing payment with data:', {
        customerId: transactionData.customerId,
        itemCount: transactionData.items.length,
        totalAmount: transactionData.totalAmount,
        paymentMethod: transactionData.paymentMethod
      });
      
      await onPaymentComplete(transactionData);
      
      // For cash payments with change, show the change display screen
      if (paymentData.method === 'cash' && paymentData.change > 0) {
        setTransactionComplete(true);
        setShowChangeDisplay(true);
        setShowChangeModal(false);
        setIsProcessing(false);
      } else {
        // For other payment methods, close immediately
        resetAndClose();
      }
    } catch (error) {
      console.error('Payment processing error:', error);
      console.error('Error details:', {
        message: error.message,
        stack: error.stack,
        cartLength: cart?.length,
        selectedCustomer,
        paymentMethod: paymentData?.method
      });
      setIsProcessing(false);
      throw error;
    }
  };

  const resetAndClose = () => {
    setPaymentMethod('');
    setCashAmount('');
    setShowChangeModal(false);
    setShowChangeDisplay(false);
    setTransactionComplete(false);
    setIsProcessing(false);
    onHide();
  };

  const handleChangeDisplayClose = () => {
    resetAndClose();
  };

  const handleChangeModalConfirm = async () => {
    try {
      if (!cashAmount || parseFloat(cashAmount) < total) {
        throw new Error('Invalid cash amount');
      }

      const paymentData = {
        method: 'cash',
        amount: parseFloat(cashAmount),
        total: total,
        change: changeAmount
      };
      
      console.log('Confirming cash payment with change:', {
        amount: paymentData.amount,
        total: paymentData.total,
        change: paymentData.change,
        cartItems: cart?.length
      }); // Debug log
      
      setShowChangeModal(false);
      setIsProcessing(true);
      await processPayment(paymentData);
    } catch (error) {
      console.error('Change modal confirmation error:', error);
      console.error('Error context:', {
        cashAmount,
        changeAmount,
        total,
        cartLength: cart?.length,
        selectedCustomer
      });
      setIsProcessing(false);
      setShowChangeModal(true); // Reopen modal on error
      
      // Provide specific error message
      let errorMessage = 'Payment confirmation failed. Please try again.';
      if (error.message && error.message !== 'Payment confirmation failed: Please try again.') {
        errorMessage = error.message;
      }
      
      alert(errorMessage);
    }
  };

  const formatCurrency = (amount) => {
    return `${settings.currency} ${amount.toFixed(2)}`;
  };

  return (
    <>
      <Modal 
        show={show} 
        onHide={onHide} 
        size="xl" 
        backdrop="static" 
        className="payment-processing-modal"
        centered
      >
        <Modal.Header closeButton>
          <Modal.Title>
            <i className="fas fa-credit-card me-2"></i>
            Payment Processing
          </Modal.Title>
        </Modal.Header>
        <Modal.Body className="p-4">
          <Row className="g-4">
            {/* Payment Summary */}
            <Col lg={5} xl={4}>
              <Card className="mb-3 h-100">
                <Card.Header>
                  <h5 className="mb-0">
                    <i className="fas fa-receipt me-2"></i>
                    Order Summary
                  </h5>
                </Card.Header>
                <Card.Body className="d-flex flex-column">
                  {selectedCustomerData && (
                    <div className="mb-3 p-2 bg-light rounded">
                      <strong>
                        <i className="fas fa-user me-2 text-primary"></i>
                        {selectedCustomerData.name}
                      </strong><br/>
                      <small className="text-muted">
                        <i className="fas fa-envelope me-1"></i>{selectedCustomerData.email} | 
                        <i className="fas fa-phone me-1"></i>{selectedCustomerData.phone}
                      </small>
                    </div>
                  )}
                  
                  <div className="order-items mb-3 flex-grow-1" style={{ maxHeight: 'calc(35vh - 120px)', overflowY: 'auto' }}>
                    {cart.map(item => (
                      <div key={item.id} className="d-flex justify-content-between align-items-center mb-2 p-2 border-bottom">
                        <div className="flex-grow-1">
                          <div className="fw-bold text-dark">{item.activityName}</div>
                          <div className="text-muted small">
                            <i className="fas fa-hashtag me-1"></i>
                            Qty: {item.quantity} × {formatCurrency(item.price)}
                          </div>
                        </div>
                        <div className="text-end">
                          <strong className="text-success">{formatCurrency(item.price * item.quantity)}</strong>
                        </div>
                      </div>
                    ))}
                  </div>
                  
                  <hr className="my-3" />
                  
                  <div className="payment-breakdown">
                    <div className="d-flex justify-content-between mb-2">
                      <span><i className="fas fa-calculator me-1 text-muted"></i>Subtotal:</span>
                      <span className="fw-semibold">{formatCurrency(calculateSubtotal())}</span>
                    </div>
                    <div className="d-flex justify-content-between mb-2">
                      <span><i className="fas fa-percent me-1 text-muted"></i>Tax ({settings.taxRate}%):</span>
                      <span className="fw-semibold">{formatCurrency(calculateTax())}</span>
                    </div>
                    <div className="d-flex justify-content-between mb-2">
                      <span><i className="fas fa-concierge-bell me-1 text-muted"></i>Service ({settings.serviceTaxRate}%):</span>
                      <span className="fw-semibold">{formatCurrency(calculateServiceCharge())}</span>
                    </div>
                    <hr className="my-2" />
                    <div className="d-flex justify-content-between">
                      <strong className="fs-5"><i className="fas fa-money-check-alt me-2 text-primary"></i>Total:</strong>
                      <strong className="text-primary fs-4">{formatCurrency(total)}</strong>
                    </div>
                  </div>
                </Card.Body>
              </Card>
            </Col>

            {/* Payment Methods */}
            <Col lg={7} xl={8}>
              <Card className="h-100">
                <Card.Header>
                  <h5 className="mb-0">
                    <i className="fas fa-credit-card me-2"></i>
                    Select Payment Method
                  </h5>
                </Card.Header>
                <Card.Body className="d-flex flex-column">
                  <div className="payment-methods mb-3">
                    <Row className="g-1">
                      {paymentMethods.map(method => (
                        <Col key={method.id} xs={12} sm={6} md={4} lg={2} xl={2}>
                          <Card 
                            className={`payment-method-card h-100 ${paymentMethod === method.id ? 'border-primary' : ''}`}
                            style={{ cursor: 'pointer' }}
                            onClick={() => handlePaymentMethodSelect(method.id)}
                          >
                            <Card.Body className="py-2 px-1 text-center">
                              <div className={`text-${method.color} mb-1`}>
                                <i className={method.icon}></i>
                              </div>
                              <div className="fw-bold small" style={{ fontSize: '0.7rem', lineHeight: '1.1' }}>
                                {method.name.replace('Credit/Debit Card', 'Card').replace('QR Code Payment', 'QR Pay').replace('Online Banking', 'Online').replace('E-Wallet', 'E-Wallet')}
                              </div>
                              <div className="mt-1">
                                <Form.Check
                                  type="radio"
                                  name="paymentMethod"
                                  checked={paymentMethod === method.id}
                                  onChange={() => handlePaymentMethodSelect(method.id)}
                                  className="d-flex justify-content-center"
                                  style={{ transform: 'scale(0.8)' }}
                                />
                              </div>
                            </Card.Body>
                          </Card>
                        </Col>
                      ))}
                    </Row>
                  </div>

                  {/* Cash Payment Details */}
                  {paymentMethod === 'cash' && (
                    <div className="mt-3">
                      <Card className="bg-light border-success">
                        <Card.Header className="bg-success text-white py-2">
                          <h6 className="mb-0" style={{ fontSize: '0.9rem' }}>
                            <i className="fas fa-money-bill-wave me-2"></i>
                            Cash Payment
                          </h6>
                        </Card.Header>
                        <Card.Body className="py-3">
                          <Row>
                            <Col lg={7}>
                              <Form.Group className="mb-3">
                                <Form.Label className="fw-bold" style={{ fontSize: '0.85rem' }}>
                                  <i className="fas fa-hand-holding-usd me-1"></i>
                                  Amount Received
                                </Form.Label>
                                <InputGroup>
                                  <InputGroup.Text className="bg-success text-white fw-bold">
                                    {settings.currency}
                                  </InputGroup.Text>
                                  <Form.Control
                                    type="number"
                                    step="0.01"
                                    min={total.toFixed(2)}
                                    value={cashAmount}
                                    onChange={handleCashAmountChange}
                                    placeholder="Enter amount"
                                    className="fw-bold text-center"
                                    autoFocus
                                  />
                                </InputGroup>
                                <Form.Text className="text-muted" style={{ fontSize: '0.75rem' }}>
                                  <i className="fas fa-info-circle me-1"></i>
                                  Min: {formatCurrency(total)}
                                </Form.Text>
                              </Form.Group>
                              
                              {/* Change Display */}
                              {cashAmount && parseFloat(cashAmount) >= total && (
                                <Alert variant="success" className="mb-0 py-2">
                                  <div className="d-flex justify-content-between align-items-center">
                                    <span style={{ fontSize: '0.85rem' }}>
                                      <i className="fas fa-check-circle me-1"></i>
                                      Change:
                                    </span>
                                    <strong className="fs-5 text-success">{formatCurrency(calculateChange())}</strong>
                                  </div>
                                  {calculateChange() === 0 && (
                                    <div className="mt-1 text-center">
                                      <small className="text-success" style={{ fontSize: '0.7rem' }}>
                                        <i className="fas fa-thumbs-up me-1"></i>
                                        Exact amount
                                      </small>
                                    </div>
                                  )}
                                </Alert>
                              )}
                              
                              {cashAmount && parseFloat(cashAmount) < total && (
                                <Alert variant="danger" className="mb-0 py-2">
                                  <small>
                                    <i className="fas fa-exclamation-triangle me-1"></i>
                                    Need {formatCurrency(total - parseFloat(cashAmount))} more
                                  </small>
                                </Alert>
                              )}
                            </Col>
                            
                            <Col lg={5}>
                              {/* Quick Amount Buttons */}
                              <div className="quick-amount-section">
                                <Form.Label className="mb-2 fw-bold" style={{ fontSize: '0.8rem' }}>
                                  <i className="fas fa-hand-pointer me-1"></i>
                                  Quick Selection
                                </Form.Label>
                                <div className="d-grid gap-1">
                                  <Row className="g-1">
                                    <Col xs={3}>
                                      <Button 
                                        variant="outline-success" 
                                        size="sm" 
                                        className="w-100 quick-amount-btn-compact"
                                        onClick={() => handleQuickAmountSelect(calculateQuickAmounts().exact)}
                                      >
                                        {formatCurrency(calculateQuickAmounts().exact)}
                                      </Button>
                                    </Col>
                                    <Col xs={3}>
                                      <Button 
                                        variant="outline-primary" 
                                        size="sm" 
                                        className="w-100 quick-amount-btn-compact"
                                        onClick={() => handleQuickAmountSelect(calculateQuickAmounts().next10)}
                                      >
                                        {formatCurrency(calculateQuickAmounts().next10)}
                                      </Button>
                                    </Col>
                                    <Col xs={3}>
                                      <Button 
                                        variant="outline-warning" 
                                        size="sm" 
                                        className="w-100 quick-amount-btn-compact"
                                        onClick={() => handleQuickAmountSelect(calculateQuickAmounts().next20)}
                                      >
                                        {formatCurrency(calculateQuickAmounts().next20)}
                                      </Button>
                                    </Col>
                                    <Col xs={3}>
                                      <Button 
                                        variant="outline-info" 
                                        size="sm" 
                                        className="w-100 quick-amount-btn-compact"
                                        onClick={() => handleQuickAmountSelect(calculateQuickAmounts().next50)}
                                      >
                                        {formatCurrency(calculateQuickAmounts().next50)}
                                      </Button>
                                    </Col>
                                  </Row>
                                </div>
                              </div>
                            </Col>
                          </Row>
                        </Card.Body>
                      </Card>
                    </div>
                  )}
                </Card.Body>
              </Card>
            </Col>
          </Row>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={onHide} disabled={isProcessing}>
            Cancel
          </Button>
          <Button 
            variant="primary" 
            onClick={handlePaymentSubmit}
            disabled={!paymentMethod || isProcessing || (paymentMethod === 'cash' && (!cashAmount || !validateCashPayment()))}
          >
            {isProcessing ? (
              <>
                <i className="fas fa-spinner fa-spin me-2"></i>
                Processing...
              </>
            ) : (
              <>
                <i className="fas fa-check me-2"></i>
                Process Payment - {formatCurrency(total)}
              </>
            )}
          </Button>
        </Modal.Footer>
      </Modal>

      {/* Change Confirmation Modal */}
      <Modal show={showChangeModal} backdrop="static" keyboard={false} centered>
        <Modal.Header>
          <Modal.Title className="text-success">
            <i className="fas fa-money-bill-wave me-2"></i>
            Change Due
          </Modal.Title>
        </Modal.Header>
        <Modal.Body className="text-center">
          <div className="py-4">
            <div className="mb-3">
              <h4>Cash Received: {formatCurrency(parseFloat(cashAmount))}</h4>
              <h4>Total Amount: {formatCurrency(total)}</h4>
              <hr />
              <h2 className="text-success">
                <strong>Change: {formatCurrency(changeAmount)}</strong>
              </h2>
            </div>
            <Alert variant="info">
              <i className="fas fa-info-circle me-2"></i>
              Please confirm to process payment and print receipt
            </Alert>
          </div>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="success" onClick={handleChangeModalConfirm} size="lg" className="w-100">
            <i className="fas fa-check me-2"></i>
            Confirm Payment & Complete Transaction
          </Button>
        </Modal.Footer>
      </Modal>

      {/* Change Display Screen - Shows after transaction completion */}
      <Modal 
        show={showChangeDisplay} 
        backdrop="static" 
        keyboard={false} 
        centered 
        size="lg"
        className="change-display-modal"
      >
        <Modal.Body className="text-center p-5">
          <div className="change-display-content">
            <div className="mb-4">
              <i className="fas fa-check-circle text-success" style={{ fontSize: '4rem' }}></i>
            </div>
            
            <h1 className="text-success mb-4">
              <i className="fas fa-receipt me-3"></i>
              Transaction Complete!
            </h1>
            
            <div className="payment-summary bg-light p-4 rounded mb-4">
              <div className="row mb-3">
                <div className="col-6 text-end">
                  <h4>Cash Received:</h4>
                </div>
                <div className="col-6 text-start">
                  <h4 className="text-primary">{formatCurrency(parseFloat(cashAmount))}</h4>
                </div>
              </div>
              
              <div className="row mb-3">
                <div className="col-6 text-end">
                  <h4>Total Amount:</h4>
                </div>
                <div className="col-6 text-start">
                  <h4 className="text-dark">{formatCurrency(total)}</h4>
                </div>
              </div>
              
              <hr className="my-3" />
              
              <div className="row">
                <div className="col-6 text-end">
                  <h2>Change Due:</h2>
                </div>
                <div className="col-6 text-start">
                  <h1 className="text-success fw-bold change-amount">
                    {formatCurrency(changeAmount)}
                  </h1>
                </div>
              </div>
            </div>
            
            <Alert variant="warning" className="mb-4">
              <h5 className="mb-2">
                <i className="fas fa-hand-holding-usd me-2"></i>
                Please Give Change to Customer
              </h5>
              <p className="mb-0">Hand over <strong>{formatCurrency(changeAmount)}</strong> to the customer</p>
            </Alert>
            
            <div className="d-flex gap-3 justify-content-center">
              <Button 
                variant="primary" 
                size="lg" 
                onClick={handleChangeDisplayClose}
                className="px-5"
              >
                <i className="fas fa-check me-2"></i>
                Change Given - Continue
              </Button>
            </div>
            
            <div className="mt-4">
              <small className="text-muted">
                <i className="fas fa-print me-1"></i>
                Receipt has been printed automatically
              </small>
            </div>
          </div>
        </Modal.Body>
      </Modal>
    </>
  );
};

export default Payment;