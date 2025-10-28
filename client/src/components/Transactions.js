import React, { useState, useEffect } from 'react';
import { Table, Button, Modal, Row, Col } from 'react-bootstrap';
import axios from 'axios';

const API_BASE_URL = 'http://localhost:5000';

const Transactions = () => {
  const [transactions, setTransactions] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [selectedTransaction, setSelectedTransaction] = useState(null);
  const [isPrinting, setIsPrinting] = useState(false);
  const [settings, setSettings] = useState({});
  const [currentCashier, setCurrentCashier] = useState(null);

  useEffect(() => {
    fetchTransactions();
    fetchSettings();
    loadCurrentCashier();
  }, []);

  const fetchTransactions = async () => {
    try {
      const response = await axios.get(`${API_BASE_URL}/api/transactions`);
      // Sort transactions by timestamp descending (latest first)
      const sortedTransactions = response.data.sort((a, b) => 
        new Date(b.timestamp) - new Date(a.timestamp)
      );
      setTransactions(sortedTransactions);
    } catch (error) {
      console.error('Error fetching transactions:', error);
    }
  };

  const fetchSettings = async () => {
    try {
      const response = await axios.get(`${API_BASE_URL}/api/settings`);
      setSettings(response.data);
    } catch (error) {
      console.error('Error fetching settings:', error);
    }
  };

  const loadCurrentCashier = () => {
    try {
      const cashierData = localStorage.getItem('cashier');
      if (cashierData) {
        setCurrentCashier(JSON.parse(cashierData));
      }
    } catch (error) {
      console.error('Error loading cashier:', error);
    }
  };

  const getAxiosConfig = () => ({
    headers: {
      'x-session-id': localStorage.getItem('sessionId')
    }
  });

  const handleShowModal = (transaction) => {
    setSelectedTransaction(transaction);
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setSelectedTransaction(null);
  };

  const formatDate = (dateString) => {
    const options = { year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' };
    return new Date(dateString).toLocaleDateString(undefined, options);
  };

  const handlePrintReceipt = async () => {
    console.log('Print receipt button clicked');
    console.log('Selected transaction:', selectedTransaction);
    console.log('Settings:', settings);
    console.log('Current cashier:', currentCashier);
    
    if (!selectedTransaction) {
      alert('No transaction selected');
      return;
    }

    if (!settings.printerIP) {
      alert('Printer IP not configured. Please check settings.');
      return;
    }

    if (!currentCashier) {
      alert('Please login to print receipts.');
      return;
    }

    setIsPrinting(true);
    try {
      console.log('Sending print request for transaction:', selectedTransaction.id);
      const response = await axios.post(
        `${API_BASE_URL}/api/print/receipt`,
        { transactionId: selectedTransaction.id },
        getAxiosConfig()
      );

      console.log('Print response:', response.data);
      
      if (response.data.success) {
        alert('Receipt sent to printer successfully!');
      } else {
        alert('Failed to print receipt: ' + response.data.message);
      }
    } catch (error) {
      console.error('Print receipt failed:', error);
      const errorMessage = error.response?.data?.message || error.message;
      
      if (error.response?.status === 401) {
        alert('Authentication required. Please login again.');
      } else if (error.response?.status === 404) {
        alert('Transaction not found.');
      } else {
        alert('Print failed: ' + errorMessage);
      }
    } finally {
      setIsPrinting(false);
    }
  };

  const handleQuickPrint = async (transaction) => {
    console.log('Quick print button clicked for transaction:', transaction);
    console.log('Settings:', settings);
    console.log('Current cashier:', currentCashier);
    
    if (!settings.printerIP) {
      alert('Printer IP not configured. Please check settings.');
      return;
    }

    if (!currentCashier) {
      alert('Please login to print receipts.');
      return;
    }

    setIsPrinting(true);
    try {
      console.log('Sending quick print request for transaction:', transaction.id);
      const response = await axios.post(
        `${API_BASE_URL}/api/print/receipt`,
        { transactionId: transaction.id },
        getAxiosConfig()
      );

      console.log('Quick print response:', response.data);
      
      if (response.data.success) {
        alert('Receipt sent to printer successfully!');
      } else {
        alert('Failed to print receipt: ' + response.data.message);
      }
    } catch (error) {
      console.error('Quick print receipt failed:', error);
      const errorMessage = error.response?.data?.message || error.message;
      
      if (error.response?.status === 401) {
        alert('Authentication required. Please login again.');
      } else if (error.response?.status === 404) {
        alert('Transaction not found.');
      } else {
        alert('Print failed: ' + errorMessage);
      }
    } finally {
      setIsPrinting(false);
    }
  };

  return (
    <div className="transactions-page-container">
      <div className="page-header">
        <Row>
          <Col>
            <h1>Transactions</h1>
          </Col>
          <Col className="text-end">
            <Button variant="outline-secondary" onClick={fetchTransactions}>
              <i className="fas fa-sync-alt me-2"></i>Refresh
            </Button>
          </Col>
        </Row>
        
        {/* Summary Stats */}
        <Row className="mt-3">
          <Col md={3}>
            <div className="stats-card">
              <div className="stats-number">{transactions.length}</div>
              <div className="stats-label">Total Transactions</div>
            </div>
          </Col>
          <Col md={3}>
            <div className="stats-card">
              <div className="stats-number">
                RM {transactions.reduce((sum, t) => sum + t.totalAmount, 0).toFixed(2)}
              </div>
              <div className="stats-label">Total Revenue</div>
            </div>
          </Col>
          <Col md={3}>
            <div className="stats-card">
              <div className="stats-number">
                {transactions.reduce((sum, t) => sum + t.items.length, 0)}
              </div>
              <div className="stats-label">Total Items Sold</div>
            </div>
          </Col>
          <Col md={3}>
            <div className="stats-card">
              <div className="stats-number">
                RM {transactions.length > 0 ? (transactions.reduce((sum, t) => sum + t.totalAmount, 0) / transactions.length).toFixed(2) : '0.00'}
              </div>
              <div className="stats-label">Average Sale</div>
            </div>
          </Col>
        </Row>
      </div>
      
      {/* Transactions Table Container */}
      <div className="table-container">
        <div className="table-scroll-content">
          <Table striped bordered hover className="transactions-table">
            <thead>
              <tr>
                <th>Transaction ID</th>
                <th>Customer</th>
                <th>Cashier</th>
                <th>Payment Method</th>
                <th>Items</th>
                <th>Total (RM)</th>
                <th>Date</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {transactions.length > 0 ? (
                transactions.map(transaction => (
                  <tr key={transaction.id}>
                    <td>
                      <code className="transaction-id">{transaction.id.substring(0, 8)}...</code>
                    </td>
                    <td>
                      <div className="customer-info">
                        <i className="fas fa-user me-2 text-muted"></i>
                        {transaction.customerName}
                      </div>
                    </td>
                    <td>
                      <div className="transaction-cashier-info">
                        <i className="fas fa-user-tie me-1 text-primary"></i>
                        <strong>{transaction.cashierName || 'N/A'}</strong>
                        {transaction.cashierUsername && (
                          <><br/><small className="text-muted">@{transaction.cashierUsername}</small></>
                        )}
                      </div>
                    </td>
                    <td>
                      <div className="payment-method-info">
                        {transaction.paymentMethod === 'cash' && (
                          <><i className="fas fa-money-bill-wave text-success me-1"></i><span className="badge bg-success">Cash</span></>
                        )}
                        {transaction.paymentMethod === 'card' && (
                          <><i className="fas fa-credit-card text-primary me-1"></i><span className="badge bg-primary">Card</span></>
                        )}
                        {transaction.paymentMethod === 'qr' && (
                          <><i className="fas fa-qrcode text-info me-1"></i><span className="badge bg-info">QR Code</span></>
                        )}
                        {transaction.paymentMethod === 'online' && (
                          <><i className="fas fa-university text-warning me-1"></i><span className="badge bg-warning text-dark">Online</span></>
                        )}
                        {transaction.paymentMethod === 'ewallet' && (
                          <><i className="fas fa-mobile-alt text-dark me-1"></i><span className="badge bg-dark">E-Wallet</span></>
                        )}
                        {!transaction.paymentMethod && (
                          <><i className="fas fa-question-circle text-muted me-1"></i><span className="badge bg-secondary">Legacy</span></>
                        )}
                        {transaction.paymentMethod === 'cash' && transaction.changeAmount > 0 && (
                          <><br/><small className="text-muted">Change: RM {transaction.changeAmount.toFixed(2)}</small></>
                        )}
                        {transaction.paymentMethod === 'cash' && transaction.changeAmount === 0 && transaction.amountPaid && (
                          <><br/><small className="text-muted">Exact amount</small></>
                        )}
                      </div>
                    </td>
                    <td>
                      <span className="badge bg-secondary">
                        {transaction.items.length} items
                      </span>
                    </td>
                    <td>
                      <strong className="amount">RM {transaction.totalAmount.toFixed(2)}</strong>
                    </td>
                    <td>
                      <div className="date-info">
                        <i className="fas fa-calendar me-2 text-muted"></i>
                        {formatDate(transaction.timestamp)}
                      </div>
                    </td>
                    <td>
                      <Button 
                        variant="outline-primary" 
                        size="sm"
                        className="me-2"
                        onClick={() => handleShowModal(transaction)}
                      >
                        <i className="fas fa-eye me-1"></i>View Details
                      </Button>
                      <Button 
                        variant="outline-success" 
                        size="sm"
                        onClick={() => {
                          console.log('Quick print button clicked for transaction:', transaction.id);
                          handleQuickPrint(transaction);
                        }}
                        disabled={isPrinting || !settings.printerIP}
                        title={settings.printerIP ? 'Print Receipt' : 'Configure printer IP in settings'}
                      >
                        {isPrinting ? (
                          <i className="fas fa-spinner fa-spin"></i>
                        ) : (
                          <i className="fas fa-print"></i>
                        )}
                      </Button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="8" className="text-center">
                    <div className="empty-state">
                      <i className="fas fa-receipt fa-3x mb-3 text-muted"></i>
                      <p className="mb-0">No transactions found</p>
                      <small className="text-muted">Transactions will appear here after sales are processed</small>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </Table>
        </div>
      </div>

      <Modal show={showModal} onHide={handleCloseModal} size="lg">
        <Modal.Header closeButton>
          <Modal.Title>Transaction Details</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {selectedTransaction && (
            <div>
              <Row>
                <Col md={6}>
                  <h5>Transaction Information</h5>
                  <p><strong>ID:</strong> {selectedTransaction.id}</p>
                  <p><strong>Customer:</strong> {selectedTransaction.customerName}</p>
                  <p><strong>Date:</strong> {formatDate(selectedTransaction.timestamp)}</p>
                  {selectedTransaction.cashierName && (
                    <p><strong>Cashier:</strong> {selectedTransaction.cashierName}</p>
                  )}
                </Col>
                <Col md={6} className="text-end">
                  <h5>Payment Summary</h5>
                  {selectedTransaction.subtotal && (
                    <div className="mb-2">
                      <div className="d-flex justify-content-between">
                        <span>Subtotal:</span>
                        <span>RM {selectedTransaction.subtotal.toFixed(2)}</span>
                      </div>
                      {selectedTransaction.taxAmount && selectedTransaction.taxAmount > 0 && (
                        <div className="d-flex justify-content-between">
                          <span>Tax ({selectedTransaction.taxRate}%):</span>
                          <span>RM {selectedTransaction.taxAmount.toFixed(2)}</span>
                        </div>
                      )}
                      {selectedTransaction.serviceChargeAmount && selectedTransaction.serviceChargeAmount > 0 && (
                        <div className="d-flex justify-content-between">
                          <span>Service ({selectedTransaction.serviceTaxRate}%):</span>
                          <span>RM {selectedTransaction.serviceChargeAmount.toFixed(2)}</span>
                        </div>
                      )}
                      <hr />
                    </div>
                  )}
                  <h3><strong>Total: RM {selectedTransaction.totalAmount.toFixed(2)}</strong></h3>
                  
                  {/* Payment Information */}
                  <div className="mt-3 p-3 border rounded bg-light">
                    <h6 className="text-primary mb-2">
                      <i className="fas fa-credit-card me-2"></i>
                      Payment Details
                    </h6>
                    <div className="d-flex justify-content-between mb-1">
                      <span>Method:</span>
                      <span className="text-end">
                        <strong>
                          {selectedTransaction.paymentMethod === 'cash' && (
                            <><i className="fas fa-money-bill-wave text-success me-1"></i>Cash Payment</>
                          )}
                          {selectedTransaction.paymentMethod === 'card' && (
                            <><i className="fas fa-credit-card text-primary me-1"></i>Credit/Debit Card</>
                          )}
                          {selectedTransaction.paymentMethod === 'qr' && (
                            <><i className="fas fa-qrcode text-info me-1"></i>QR Code Payment</>
                          )}
                          {selectedTransaction.paymentMethod === 'online' && (
                            <><i className="fas fa-university text-warning me-1"></i>Online Banking</>
                          )}
                          {selectedTransaction.paymentMethod === 'ewallet' && (
                            <><i className="fas fa-mobile-alt text-dark me-1"></i>E-Wallet</>
                          )}
                          {!selectedTransaction.paymentMethod && (
                            <><i className="fas fa-question-circle text-muted me-1"></i>Legacy Transaction</>
                          )}
                        </strong>
                      </span>
                    </div>
                    <div className="d-flex justify-content-between mb-1">
                      <span>Amount Paid:</span>
                      <span><strong>RM {(selectedTransaction.amountPaid || selectedTransaction.totalAmount).toFixed(2)}</strong></span>
                    </div>
                    {selectedTransaction.paymentMethod === 'cash' && selectedTransaction.changeAmount > 0 && (
                      <div className="d-flex justify-content-between">
                        <span>Change Given:</span>
                        <span className="text-success"><strong>RM {selectedTransaction.changeAmount.toFixed(2)}</strong></span>
                      </div>
                    )}
                    {!selectedTransaction.paymentMethod && (
                      <div className="mt-2">
                        <small className="text-muted">
                          <i className="fas fa-info-circle me-1"></i>
                          This is a legacy transaction created before payment tracking was implemented.
                        </small>
                      </div>
                    )}
                  </div>
                </Col>
              </Row>
              
              <h5 className="mt-4">Items</h5>
              <Table striped bordered>
                <thead>
                  <tr>
                    <th>Activity</th>
                    <th>Quantity</th>
                    <th>Price (RM)</th>
                    <th>Subtotal (RM)</th>
                  </tr>
                </thead>
                <tbody>
                  {selectedTransaction.items.map(item => (
                    <tr key={item.id}>
                      <td>{item.activityName}</td>
                      <td>{item.quantity}</td>
                      <td>{item.price.toFixed(2)}</td>
                      <td>{(item.price * item.quantity).toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </div>
          )}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={handleCloseModal}>
            Close
          </Button>
          <Button 
            variant="primary"
            onClick={() => {
              console.log('Print Receipt button clicked in modal');
              handlePrintReceipt();
            }}
            disabled={isPrinting || !settings.printerIP}
          >
            {isPrinting ? (
              <>
                <i className="fas fa-spinner fa-spin me-2"></i>
                Printing...
              </>
            ) : (
              <>
                <i className="fas fa-print me-2"></i>
                Print Receipt
              </>
            )}
          </Button>
          {!settings.printerIP && (
            <small className="text-muted ms-2">
              Configure printer IP in settings to enable printing
            </small>
          )}
        </Modal.Footer>
      </Modal>
    </div>
  );
};

export default Transactions;