const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const { v4: uuidv4 } = require('uuid');
const fs = require('fs');
const path = require('path');
const net = require('net');

const app = express();
const PORT = process.env.PORT || 5000;

// Data file paths
const DATA_DIR = path.join(__dirname, 'data');
const ACTIVITIES_FILE = path.join(DATA_DIR, 'activities.json');
const CUSTOMERS_FILE = path.join(DATA_DIR, 'customers.json');
const TRANSACTIONS_FILE = path.join(DATA_DIR, 'transactions.json');
const SETTINGS_FILE = path.join(DATA_DIR, 'settings.json');
const CASHIERS_FILE = path.join(DATA_DIR, 'cashiers.json');
const SESSIONS_FILE = path.join(DATA_DIR, 'sessions.json');

// Ensure data directory exists
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

// Middleware
app.use(cors({
  origin: 'http://localhost:3000',
  credentials: true
}));
app.use(bodyParser.json({ limit: '10mb' }));
app.use(bodyParser.urlencoded({ extended: true, limit: '10mb' }));

// Request logging middleware
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
  if (req.body && Object.keys(req.body).length > 0) {
    console.log('Request body:', JSON.stringify(req.body, null, 2));
  }
  next();
});

// Data persistence functions
const loadData = (filePath, defaultData = []) => {
  try {
    if (fs.existsSync(filePath)) {
      const data = fs.readFileSync(filePath, 'utf8');
      return JSON.parse(data);
    }
  } catch (error) {
    console.error(`Error loading data from ${filePath}:`, error);
  }
  return defaultData;
};

const saveData = (filePath, data) => {
  try {
    // Ensure directory exists
    const dir = path.dirname(filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
    console.log(`Data saved to ${filePath}`);
    return true;
  } catch (error) {
    console.error(`Error saving data to ${filePath}:`, error.message);
    return false;
  }
};

// Thermal Printer Utility Functions
const ESC = '\x1B';
const GS = '\x1D';

// ESC/POS Commands for 80mm thermal printer
const PRINTER_COMMANDS = {
  INIT: ESC + '@',                    // Initialize printer
  ALIGN_CENTER: ESC + 'a' + '\x01',  // Center alignment
  ALIGN_LEFT: ESC + 'a' + '\x00',    // Left alignment
  ALIGN_RIGHT: ESC + 'a' + '\x02',   // Right alignment
  BOLD_ON: ESC + 'E' + '\x01',       // Bold text on
  BOLD_OFF: ESC + 'E' + '\x00',      // Bold text off
  DOUBLE_HEIGHT: GS + '!' + '\x01',  // Double height
  NORMAL_SIZE: GS + '!' + '\x00',    // Normal size
  UNDERLINE_ON: ESC + '-' + '\x01',  // Underline on
  UNDERLINE_OFF: ESC + '-' + '\x00', // Underline off
  CUT_PAPER: GS + 'V' + '\x00',      // Cut paper
  FEED_LINE: '\n',                   // Line feed
  DOUBLE_FEED: '\n\n'                // Double line feed
};

// Format text for thermal printer (80mm width ≈ 48 characters)
const formatReceiptLine = (left, right = '', width = 48) => {
  const totalLength = left.length + right.length;
  if (totalLength >= width) {
    return left.substring(0, width - right.length) + right;
  }
  const spaces = ' '.repeat(width - totalLength);
  return left + spaces + right;
};

// Generate receipt content
const generateReceiptContent = (transaction, transactionSettings, cashierInfo) => {
  let receipt = '';
  
  // Initialize printer
  receipt += PRINTER_COMMANDS.INIT;
  
  // Header - Company Info
  receipt += PRINTER_COMMANDS.ALIGN_CENTER;
  receipt += PRINTER_COMMANDS.BOLD_ON;
  receipt += PRINTER_COMMANDS.DOUBLE_HEIGHT;
  receipt += (transactionSettings.restaurantName || 'POS System') + PRINTER_COMMANDS.FEED_LINE;
  receipt += PRINTER_COMMANDS.NORMAL_SIZE;
  receipt += PRINTER_COMMANDS.BOLD_OFF;
  
  if (transactionSettings.address) {
    receipt += transactionSettings.address + PRINTER_COMMANDS.FEED_LINE;
  }
  if (transactionSettings.phone) {
    receipt += 'Tel: ' + transactionSettings.phone + PRINTER_COMMANDS.FEED_LINE;
  }
  if (transactionSettings.ssmNumber) {
    receipt += 'SSM: ' + transactionSettings.ssmNumber + PRINTER_COMMANDS.FEED_LINE;
  }
  
  receipt += PRINTER_COMMANDS.DOUBLE_FEED;
  
  // Transaction Info
  receipt += PRINTER_COMMANDS.ALIGN_LEFT;
  receipt += '='.repeat(48) + PRINTER_COMMANDS.FEED_LINE;
  receipt += formatReceiptLine('Receipt No:', transaction.id.substring(0, 8)) + PRINTER_COMMANDS.FEED_LINE;
  receipt += formatReceiptLine('Date:', new Date(transaction.timestamp).toLocaleString()) + PRINTER_COMMANDS.FEED_LINE;
  receipt += formatReceiptLine('Customer:', transaction.customerName) + PRINTER_COMMANDS.FEED_LINE;
  receipt += formatReceiptLine('Cashier:', cashierInfo.name) + PRINTER_COMMANDS.FEED_LINE;
  receipt += '='.repeat(48) + PRINTER_COMMANDS.FEED_LINE;
  receipt += PRINTER_COMMANDS.FEED_LINE;
  
  // Items Header
  receipt += PRINTER_COMMANDS.BOLD_ON;
  receipt += formatReceiptLine('Item', 'Qty  Price   Total') + PRINTER_COMMANDS.FEED_LINE;
  receipt += PRINTER_COMMANDS.BOLD_OFF;
  receipt += '-'.repeat(48) + PRINTER_COMMANDS.FEED_LINE;
  
  // Items List
  transaction.items.forEach(item => {
    // Item name (may wrap to multiple lines)
    const itemName = item.activityName;
    if (itemName.length > 48) {
      receipt += itemName.substring(0, 48) + PRINTER_COMMANDS.FEED_LINE;
      receipt += itemName.substring(48) + PRINTER_COMMANDS.FEED_LINE;
    } else {
      receipt += itemName + PRINTER_COMMANDS.FEED_LINE;
    }
    
    // Quantity, price, and total on next line
    const qtyStr = item.quantity.toString();
    const priceStr = (transactionSettings.currency || 'RM') + item.price.toFixed(2);
    const totalStr = (transactionSettings.currency || 'RM') + (item.price * item.quantity).toFixed(2);
    const detailLine = formatReceiptLine(`  ${qtyStr} x ${priceStr}`, totalStr);
    receipt += detailLine + PRINTER_COMMANDS.FEED_LINE;
  });
  
  receipt += '-'.repeat(48) + PRINTER_COMMANDS.FEED_LINE;
  
  // Totals
  const currency = transactionSettings.currency || 'RM';
  receipt += formatReceiptLine('Subtotal:', currency + (transaction.subtotal || transaction.totalAmount).toFixed(2)) + PRINTER_COMMANDS.FEED_LINE;
  
  if (transaction.taxAmount && transaction.taxAmount > 0) {
    receipt += formatReceiptLine(`Tax (${transaction.taxRate}%):`, currency + transaction.taxAmount.toFixed(2)) + PRINTER_COMMANDS.FEED_LINE;
  }
  
  if (transaction.serviceChargeAmount && transaction.serviceChargeAmount > 0) {
    receipt += formatReceiptLine(`Service (${transaction.serviceTaxRate}%):`, currency + transaction.serviceChargeAmount.toFixed(2)) + PRINTER_COMMANDS.FEED_LINE;
  }
  
  receipt += '='.repeat(48) + PRINTER_COMMANDS.FEED_LINE;
  receipt += PRINTER_COMMANDS.BOLD_ON;
  receipt += formatReceiptLine('TOTAL:', currency + transaction.totalAmount.toFixed(2)) + PRINTER_COMMANDS.FEED_LINE;
  receipt += PRINTER_COMMANDS.BOLD_OFF;
  receipt += '='.repeat(48) + PRINTER_COMMANDS.FEED_LINE;
  
  // Payment Information
  receipt += PRINTER_COMMANDS.FEED_LINE;
  receipt += PRINTER_COMMANDS.BOLD_ON;
  receipt += 'PAYMENT DETAILS' + PRINTER_COMMANDS.FEED_LINE;
  receipt += PRINTER_COMMANDS.BOLD_OFF;
  receipt += '-'.repeat(48) + PRINTER_COMMANDS.FEED_LINE;
  
  // Payment method
  let paymentMethodDisplay = '';
  switch(transaction.paymentMethod) {
    case 'cash': paymentMethodDisplay = 'Cash Payment'; break;
    case 'card': paymentMethodDisplay = 'Credit/Debit Card'; break;
    case 'qr': paymentMethodDisplay = 'QR Code Payment'; break;
    case 'online': paymentMethodDisplay = 'Online Banking'; break;
    case 'ewallet': paymentMethodDisplay = 'E-Wallet'; break;
    default: paymentMethodDisplay = 'Cash Payment'; break;
  }
  receipt += formatReceiptLine('Payment Method:', paymentMethodDisplay) + PRINTER_COMMANDS.FEED_LINE;
  
  // Amount paid and change (for cash payments)
  if (transaction.paymentMethod === 'cash') {
    const amountPaid = transaction.amountPaid || transaction.totalAmount;
    receipt += formatReceiptLine('Amount Paid:', currency + amountPaid.toFixed(2)) + PRINTER_COMMANDS.FEED_LINE;
    const changeAmount = transaction.changeAmount || 0;
    if (changeAmount > 0) {
      receipt += PRINTER_COMMANDS.BOLD_ON;
      receipt += formatReceiptLine('Change:', currency + changeAmount.toFixed(2)) + PRINTER_COMMANDS.FEED_LINE;
      receipt += PRINTER_COMMANDS.BOLD_OFF;
    }
  } else {
    const amountPaid = transaction.amountPaid || transaction.totalAmount;
    receipt += formatReceiptLine('Amount Paid:', currency + amountPaid.toFixed(2)) + PRINTER_COMMANDS.FEED_LINE;
  }
  
  receipt += '-'.repeat(48) + PRINTER_COMMANDS.FEED_LINE;
  
  receipt += PRINTER_COMMANDS.DOUBLE_FEED;
  
  // Footer
  receipt += PRINTER_COMMANDS.ALIGN_CENTER;
  if (transactionSettings.receiptFooter) {
    receipt += transactionSettings.receiptFooter + PRINTER_COMMANDS.FEED_LINE;
  }
  receipt += 'Thank you for your visit!' + PRINTER_COMMANDS.FEED_LINE;
  receipt += new Date().toLocaleDateString() + PRINTER_COMMANDS.FEED_LINE;
  
  receipt += PRINTER_COMMANDS.DOUBLE_FEED;
  receipt += PRINTER_COMMANDS.CUT_PAPER;
  
  return receipt;
};

// Send data to thermal printer via TCP
const printReceipt = (receiptContent, printerIP, printerPort) => {
  return new Promise((resolve, reject) => {
    const client = new net.Socket();
    
    client.setTimeout(5000); // 5 second timeout
    
    client.connect(printerPort, printerIP, () => {
      console.log(`Connected to printer at ${printerIP}:${printerPort}`);
      client.write(receiptContent, 'binary');
    });
    
    client.on('data', (data) => {
      console.log('Printer response:', data.toString());
    });
    
    client.on('close', () => {
      console.log('Printer connection closed');
      resolve('Receipt sent to printer successfully');
    });
    
    client.on('error', (err) => {
      console.error('Printer connection error:', err);
      reject(err);
    });
    
    client.on('timeout', () => {
      console.error('Printer connection timeout');
      client.destroy();
      reject(new Error('Printer connection timeout'));
    });
    
    // Close connection after sending
    setTimeout(() => {
      client.end();
    }, 1000);
  });
};

// Load initial data from files or use defaults
let activities = loadData(ACTIVITIES_FILE, [
  { id: '1', name: 'Fishing', price: 25.00, description: 'Pond fishing session' },
  { id: '2', name: 'Prawning', price: 20.00, description: 'Prawn catching activity' },
  { id: '3', name: 'Cycling', price: 15.00, description: 'Bicycle rental for resort trails' },
  { id: '4', name: 'Home Stay', price: 80.00, description: 'Overnight accommodation' },
  { id: '5', name: 'Restaurant Set A', price: 35.00, description: 'Basic meal set' },
  { id: '6', name: 'Restaurant Set B', price: 50.00, description: 'Premium meal set' },
]);

let customers = loadData(CUSTOMERS_FILE, [
  { id: '1', name: 'John Doe', email: 'john@example.com', phone: '123-456-7890' },
  { id: '2', name: 'Jane Smith', email: 'jane@example.com', phone: '098-765-4321' },
]);

let transactions = loadData(TRANSACTIONS_FILE, []);
let cashiers = loadData(CASHIERS_FILE, [
  {
    id: '1',
    username: 'admin',
    password: 'admin123', // In production, this should be hashed
    name: 'Administrator',
    role: 'admin',
    isActive: true,
    createdAt: new Date().toISOString()
  },
  {
    id: '2', 
    username: 'cashier1',
    password: 'cash123', // In production, this should be hashed
    name: 'Cashier One',
    role: 'cashier',
    isActive: true,
    createdAt: new Date().toISOString()
  }
]);
let activeSessions = new Map(); // In-memory sessions for performance
let settings = loadData(path.join(DATA_DIR, 'settings.json'), {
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

// Save initial data if files don't exist
if (!fs.existsSync(ACTIVITIES_FILE)) {
  saveData(ACTIVITIES_FILE, activities);
}
if (!fs.existsSync(CUSTOMERS_FILE)) {
  saveData(CUSTOMERS_FILE, customers);
}
if (!fs.existsSync(TRANSACTIONS_FILE)) {
  saveData(TRANSACTIONS_FILE, transactions);
}
if (!fs.existsSync(SETTINGS_FILE)) {
  saveData(SETTINGS_FILE, settings);
}
if (!fs.existsSync(CASHIERS_FILE)) {
  saveData(CASHIERS_FILE, cashiers);
}

// Authentication middleware
const authenticateSession = (req, res, next) => {
  const sessionId = req.headers['x-session-id'];
  if (!sessionId || !activeSessions.has(sessionId)) {
    return res.status(401).json({ message: 'Unauthorized - Please login' });
  }
  
  const session = activeSessions.get(sessionId);
  if (session.expiresAt < new Date()) {
    activeSessions.delete(sessionId);
    return res.status(401).json({ message: 'Session expired - Please login again' });
  }
  
  // Extend session
  session.expiresAt = new Date(Date.now() + 8 * 60 * 60 * 1000); // 8 hours
  req.cashier = session.cashier;
  next();
};

// Optional authentication (for operations that work with or without auth)
const optionalAuth = (req, res, next) => {
  const sessionId = req.headers['x-session-id'];
  if (sessionId && activeSessions.has(sessionId)) {
    const session = activeSessions.get(sessionId);
    if (session.expiresAt >= new Date()) {
      session.expiresAt = new Date(Date.now() + 8 * 60 * 60 * 1000);
      req.cashier = session.cashier;
    }
  }
  next();
};

// Routes

// Authentication Routes
// Login cashier
app.post('/api/auth/login', (req, res) => {
  const { username, password } = req.body;
  
  console.log(`Login attempt - Username: ${username}, Password length: ${password?.length}`);
  console.log(`Available cashiers:`, cashiers.map(c => ({ username: c.username, isActive: c.isActive })));
  
  // Find cashier
  const cashier = cashiers.find(c => c.username === username && c.isActive);
  console.log(`Found cashier:`, cashier ? { username: cashier.username, role: cashier.role } : 'Not found');
  
  if (!cashier || cashier.password !== password) {
    console.log(`Login failed - Cashier found: ${!!cashier}, Password match: ${cashier?.password === password}`);
    return res.status(401).json({ message: 'Invalid username or password' });
  }
  
  // Create session
  const sessionId = uuidv4();
  const session = {
    id: sessionId,
    cashier: {
      id: cashier.id,
      username: cashier.username,
      name: cashier.name,
      role: cashier.role
    },
    loginAt: new Date(),
    expiresAt: new Date(Date.now() + 8 * 60 * 60 * 1000) // 8 hours
  };
  
  activeSessions.set(sessionId, session);
  
  console.log(`Cashier logged in: ${cashier.name} (${cashier.username})`);
  
  res.json({
    sessionId,
    cashier: session.cashier,
    expiresAt: session.expiresAt
  });
});

// Logout cashier
app.post('/api/auth/logout', authenticateSession, (req, res) => {
  const sessionId = req.headers['x-session-id'];
  activeSessions.delete(sessionId);
  
  console.log(`Cashier logged out: ${req.cashier.name}`);
  
  res.json({ message: 'Logged out successfully' });
});

// Get current session info
app.get('/api/auth/session', authenticateSession, (req, res) => {
  const sessionId = req.headers['x-session-id'];
  const session = activeSessions.get(sessionId);
  
  res.json({
    cashier: session.cashier,
    loginAt: session.loginAt,
    expiresAt: session.expiresAt
  });
});

// Cashier Management Routes (Admin only)
// Get all cashiers
app.get('/api/cashiers', authenticateSession, (req, res) => {
  if (req.cashier.role !== 'admin') {
    return res.status(403).json({ message: 'Admin access required' });
  }
  
  // Return cashiers without passwords
  const safeCashiers = cashiers.map(c => ({
    id: c.id,
    username: c.username,
    name: c.name,
    role: c.role,
    isActive: c.isActive,
    createdAt: c.createdAt
  }));
  
  res.json(safeCashiers);
});

// Add new cashier
app.post('/api/cashiers', authenticateSession, (req, res) => {
  if (req.cashier.role !== 'admin') {
    return res.status(403).json({ message: 'Admin access required' });
  }
  
  const { username, password, name, role } = req.body;
  
  // Check if username already exists
  if (cashiers.find(c => c.username === username)) {
    return res.status(400).json({ message: 'Username already exists' });
  }
  
  const newCashier = {
    id: uuidv4(),
    username,
    password, // In production, hash this
    name,
    role: role || 'cashier',
    isActive: true,
    createdAt: new Date().toISOString(),
    createdBy: req.cashier.id
  };
  
  cashiers.push(newCashier);
  saveData(CASHIERS_FILE, cashiers);
  
  // Return without password
  const safeCashier = {
    id: newCashier.id,
    username: newCashier.username,
    name: newCashier.name,
    role: newCashier.role,
    isActive: newCashier.isActive,
    createdAt: newCashier.createdAt
  };
  
  res.status(201).json(safeCashier);
});

// Update cashier
app.put('/api/cashiers/:id', authenticateSession, (req, res) => {
  if (req.cashier.role !== 'admin') {
    return res.status(403).json({ message: 'Admin access required' });
  }
  
  const cashier = cashiers.find(c => c.id === req.params.id);
  if (!cashier) {
    return res.status(404).json({ message: 'Cashier not found' });
  }
  
  const { name, role, isActive, password } = req.body;
  
  if (name) cashier.name = name;
  if (role) cashier.role = role;
  if (typeof isActive === 'boolean') cashier.isActive = isActive;
  if (password) cashier.password = password; // In production, hash this
  
  saveData(CASHIERS_FILE, cashiers);
  
  // Return without password
  const safeCashier = {
    id: cashier.id,
    username: cashier.username,
    name: cashier.name,
    role: cashier.role,
    isActive: cashier.isActive,
    createdAt: cashier.createdAt
  };
  
  res.json(safeCashier);
});

// Activity Routes (with optional authentication)

// Get all activities
app.get('/api/activities', optionalAuth, (req, res) => {
  res.json(activities);
});

// Get activity by ID
app.get('/api/activities/:id', (req, res) => {
  const activity = activities.find(a => a.id === req.params.id);
  if (!activity) {
    return res.status(404).json({ message: 'Activity not found' });
  }
  res.json(activity);
});

// Add new activity
app.post('/api/activities', (req, res) => {
  const { name, price, description } = req.body;
  const newActivity = {
    id: uuidv4(),
    name,
    price: parseFloat(price),
    description
  };
  activities.push(newActivity);
  saveData(ACTIVITIES_FILE, activities);
  res.status(201).json(newActivity);
});

// Update activity
app.put('/api/activities/:id', (req, res) => {
  const activity = activities.find(a => a.id === req.params.id);
  if (!activity) {
    return res.status(404).json({ message: 'Activity not found' });
  }
  
  const { name, price, description } = req.body;
  activity.name = name || activity.name;
  activity.price = price ? parseFloat(price) : activity.price;
  activity.description = description || activity.description;
  
  saveData(ACTIVITIES_FILE, activities);
  res.json(activity);
});

// Delete activity
app.delete('/api/activities/:id', (req, res) => {
  const activityIndex = activities.findIndex(a => a.id === req.params.id);
  if (activityIndex === -1) {
    return res.status(404).json({ message: 'Activity not found' });
  }
  
  activities.splice(activityIndex, 1);
  saveData(ACTIVITIES_FILE, activities);
  res.status(204).send();
});

// Get all customers
app.get('/api/customers', (req, res) => {
  res.json(customers);
});

// Get customer by ID
app.get('/api/customers/:id', (req, res) => {
  const customer = customers.find(c => c.id === req.params.id);
  if (!customer) {
    return res.status(404).json({ message: 'Customer not found' });
  }
  res.json(customer);
});

// Add new customer
app.post('/api/customers', (req, res) => {
  const { name, email, phone } = req.body;
  const newCustomer = {
    id: uuidv4(),
    name,
    email,
    phone
  };
  customers.push(newCustomer);
  saveData(CUSTOMERS_FILE, customers);
  res.status(201).json(newCustomer);
});

// Update customer
app.put('/api/customers/:id', (req, res) => {
  const customer = customers.find(c => c.id === req.params.id);
  if (!customer) {
    return res.status(404).json({ message: 'Customer not found' });
  }
  
  const { name, email, phone } = req.body;
  customer.name = name || customer.name;
  customer.email = email || customer.email;
  customer.phone = phone || customer.phone;
  
  saveData(CUSTOMERS_FILE, customers);
  res.json(customer);
});

// Delete customer
app.delete('/api/customers/:id', (req, res) => {
  const customerIndex = customers.findIndex(c => c.id === req.params.id);
  if (customerIndex === -1) {
    return res.status(404).json({ message: 'Customer not found' });
  }
  
  customers.splice(customerIndex, 1);
  saveData(CUSTOMERS_FILE, customers);
  res.status(204).send();
});

// Get all transactions
app.get('/api/transactions', (req, res) => {
  res.json(transactions);
});

// Create new transaction
app.post('/api/transactions', authenticateSession, (req, res) => {
  try {
    const { customerId, items, totalAmount } = req.body;
    
    console.log('Transaction request received:', {
      customerId,
      itemCount: items?.length,
      totalAmount,
      paymentMethod: req.body.paymentMethod
    });
    
    // Validate customer exists
    const customer = customers.find(c => c.id === customerId);
    if (!customer) {
      console.error('Customer not found:', customerId);
      return res.status(400).json({ message: `Customer with ID ${customerId} not found` });
    }
    
    // Validate items
    if (!items || items.length === 0) {
      return res.status(400).json({ message: 'No items provided for transaction' });
    }
    
    const validItems = [];
    for (const item of items) {
      console.log('Validating item:', {
        activityId: item.activityId,
        activityName: item.activityName,
        quantity: item.quantity
      });
      
      const activity = activities.find(a => a.id === item.activityId);
      if (!activity) {
        console.error('Activity not found:', {
          activityId: item.activityId,
          activityName: item.activityName,
          availableActivities: activities.map(a => ({ id: a.id, name: a.name }))
        });
        return res.status(400).json({ 
          message: `Activity "${item.activityName}" (ID: ${item.activityId}) not found. Please refresh the page and try again.` 
        });
      }
      
      validItems.push({
        id: uuidv4(),
        activityId: activity.id,
        activityName: activity.name,
        quantity: parseInt(item.quantity) || 1,
        price: activity.price,
        subtotal: activity.price * (parseInt(item.quantity) || 1)
      });
    }
    
    console.log('All items validated successfully:', validItems.length);
    
    const newTransaction = {
      id: uuidv4(),
      customerId,
      customerName: customer.name,
      items: validItems,
      subtotal: req.body.subtotal || totalAmount,
      taxRate: req.body.taxRate || 0,
      serviceTaxRate: req.body.serviceTaxRate || 0,
      taxAmount: req.body.taxAmount || 0,
      serviceChargeAmount: req.body.serviceChargeAmount || 0,
      totalAmount: parseFloat(totalAmount),
      // Payment information - ensure we capture the exact values sent
      paymentMethod: req.body.paymentMethod || 'cash',
      amountPaid: parseFloat(req.body.amountPaid) || parseFloat(totalAmount),
      changeAmount: parseFloat(req.body.changeAmount) || 0,
      // Cashier information
      cashierId: req.cashier.id,
      cashierName: req.cashier.name,
      cashierUsername: req.cashier.username,
      timestamp: new Date().toISOString()
    };
    
    transactions.push(newTransaction);
    const saveSuccess = saveData(TRANSACTIONS_FILE, transactions);
    
    if (!saveSuccess) {
      console.error('Failed to save transaction to file');
      return res.status(500).json({ message: 'Failed to save transaction' });
    }
    
    console.log('Transaction created successfully:', newTransaction.id);
    res.status(201).json(newTransaction);
  } catch (error) {
    console.error('Transaction creation error:', error);
    res.status(500).json({ 
      message: 'Internal server error while creating transaction: ' + error.message 
    });
  }
});

// Print receipt endpoint
app.post('/api/print/receipt', authenticateSession, (req, res) => {
  try {
    const { transactionId } = req.body;
    
    // Find the transaction
    const transaction = transactions.find(t => t.id === transactionId);
    if (!transaction) {
      return res.status(404).json({ message: 'Transaction not found' });
    }
    
    // Check if printing is enabled in settings
    if (!settings.printReceipts) {
      return res.status(400).json({ message: 'Receipt printing is disabled in settings' });
    }
    
    // Check if printer IP is configured
    if (!settings.printerIP) {
      return res.status(400).json({ message: 'Printer IP address not configured in settings' });
    }
    
    // Generate receipt content
    const receiptContent = generateReceiptContent(transaction, settings, req.cashier);
    
    // Send to printer
    printReceipt(receiptContent, settings.printerIP, settings.printerPort)
      .then((result) => {
        console.log('Receipt printed successfully:', result);
        res.json({ 
          success: true, 
          message: 'Receipt sent to printer successfully',
          printerIP: settings.printerIP,
          transactionId: transaction.id
        });
      })
      .catch((error) => {
        console.error('Print receipt error:', error);
        res.status(500).json({ 
          success: false, 
          message: 'Failed to print receipt: ' + error.message,
          printerIP: settings.printerIP
        });
      });
      
  } catch (error) {
    console.error('Print receipt error:', error);
    res.status(500).json({ message: 'Internal server error while printing receipt' });
  }
});

// Test printer connection
app.post('/api/print/test', authenticateSession, (req, res) => {
  try {
    if (!settings.printerIP) {
      return res.status(400).json({ message: 'Printer IP address not configured' });
    }
    
    // Generate test receipt
    const testReceipt = PRINTER_COMMANDS.INIT +
                       PRINTER_COMMANDS.ALIGN_CENTER +
                       PRINTER_COMMANDS.BOLD_ON +
                       'PRINTER TEST' + PRINTER_COMMANDS.FEED_LINE +
                       PRINTER_COMMANDS.BOLD_OFF +
                       PRINTER_COMMANDS.ALIGN_LEFT +
                       'Date: ' + new Date().toLocaleString() + PRINTER_COMMANDS.FEED_LINE +
                       'Cashier: ' + req.cashier.name + PRINTER_COMMANDS.FEED_LINE +
                       'Status: Connection OK' + PRINTER_COMMANDS.FEED_LINE +
                       PRINTER_COMMANDS.DOUBLE_FEED +
                       PRINTER_COMMANDS.CUT_PAPER;
    
    printReceipt(testReceipt, settings.printerIP, settings.printerPort)
      .then((result) => {
        res.json({ 
          success: true, 
          message: 'Test print successful',
          printerIP: settings.printerIP
        });
      })
      .catch((error) => {
        res.status(500).json({ 
          success: false, 
          message: 'Test print failed: ' + error.message,
          printerIP: settings.printerIP
        });
      });
      
  } catch (error) {
    console.error('Test print error:', error);
    res.status(500).json({ message: 'Internal server error while testing printer' });
  }
});

// Get transaction by ID
app.get('/api/transactions/:id', (req, res) => {
  const transaction = transactions.find(t => t.id === req.params.id);
  if (!transaction) {
    return res.status(404).json({ message: 'Transaction not found' });
  }
  res.json(transaction);
});

// Test endpoint for settings
app.get('/api/settings/test', (req, res) => {
  res.json({ 
    message: 'Settings API is working',
    timestamp: new Date().toISOString(),
    settingsFileExists: fs.existsSync(SETTINGS_FILE),
    dataDirectoryExists: fs.existsSync(DATA_DIR)
  });
});

// Settings routes
// Get system settings
app.get('/api/settings', (req, res) => {
  try {
    console.log('Fetching settings:', settings);
    res.json(settings);
  } catch (error) {
    console.error('Error fetching settings:', error);
    res.status(500).json({ message: 'Error fetching settings' });
  }
});

// Update system settings
app.post('/api/settings', (req, res) => {
  try {
    // Validate required fields
    if (!req.body.restaurantName || req.body.restaurantName.trim() === '') {
      return res.status(400).json({ message: 'Restaurant name is required' });
    }
    
    // Validate numeric fields
    if (req.body.taxRate !== undefined && (isNaN(req.body.taxRate) || req.body.taxRate < 0 || req.body.taxRate > 100)) {
      return res.status(400).json({ message: 'Tax rate must be a number between 0 and 100' });
    }
    
    if (req.body.serviceTaxRate !== undefined && (isNaN(req.body.serviceTaxRate) || req.body.serviceTaxRate < 0 || req.body.serviceTaxRate > 100)) {
      return res.status(400).json({ message: 'Service tax rate must be a number between 0 and 100' });
    }
    
    const updatedSettings = {
      ...settings,
      ...req.body,
      updatedAt: new Date().toISOString()
    };
    
    settings = updatedSettings;
    const saveSuccess = saveData(SETTINGS_FILE, settings);
    
    if (!saveSuccess) {
      return res.status(500).json({ message: 'Failed to save settings to file' });
    }
    
    console.log('Settings updated successfully');
    res.json(settings);
  } catch (error) {
    console.error('Error updating settings:', error);
    res.status(500).json({ message: 'Internal server error while saving settings' });
  }
});

// Reset settings to defaults
app.post('/api/settings/reset', (req, res) => {
  const defaultSettings = {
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
    printerPort: 9100,
    updatedAt: new Date().toISOString()
  };
  
  settings = defaultSettings;
  saveData(SETTINGS_FILE, settings);
  res.json(settings);
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'Pond Fishing Resort POS API is running' });
});

// Debug endpoint to check cashiers
app.get('/api/debug/cashiers', (req, res) => {
  const safeCashiers = cashiers.map(c => ({
    username: c.username,
    name: c.name,
    role: c.role,
    isActive: c.isActive
  }));
  res.json({ cashiers: safeCashiers, count: cashiers.length });
});

// Start server
app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
  console.log(`Data persistence enabled - files saved to: ${DATA_DIR}`);
});

// Graceful shutdown handling
process.on('SIGINT', () => {
  console.log('\nReceived SIGINT. Saving data before shutdown...');
  saveData(ACTIVITIES_FILE, activities);
  saveData(CUSTOMERS_FILE, customers);
  saveData(TRANSACTIONS_FILE, transactions);
  saveData(SETTINGS_FILE, settings);
  saveData(CASHIERS_FILE, cashiers);
  console.log('Data saved. Shutting down gracefully.');
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.log('\nReceived SIGTERM. Saving data before shutdown...');
  saveData(ACTIVITIES_FILE, activities);
  saveData(CUSTOMERS_FILE, customers);
  saveData(TRANSACTIONS_FILE, transactions);
  saveData(SETTINGS_FILE, settings);
  saveData(CASHIERS_FILE, cashiers);
  console.log('Data saved. Shutting down gracefully.');
  process.exit(0);
});

module.exports = app;