# Pond Fishing Resort POS System

A Point of Sale system for Pond Fishing Resort to bill customers for various activities.

## Features

- Manage activities (Fishing, Prawning, Cycling, Home Stay, Restaurant sets, etc.)
- Customer management
- Transaction processing
- Sales reporting

## Technologies Used

- Frontend: React.js with Bootstrap
- Backend: Node.js with Express
- Database: In-memory storage (can be extended to use MongoDB, PostgreSQL, etc.)

## Prerequisites

- Node.js (v14 or higher)
- npm (v6 or higher)

## Installation

1. Clone the repository
2. Install backend dependencies:
   ```bash
   cd server
   npm install
   ```

3. Install frontend dependencies:
   ```bash
   cd client
   npm install
   ```

## Running the Application

### Development Mode

1. Start the backend server:
   ```bash
   cd server
   npm run dev
   ```

2. In a new terminal, start the frontend:
   ```bash
   cd client
   npm start
   ```

### Production Mode

1. Build the frontend:
   ```bash
   cd client
   npm run build
   ```

2. Start the backend server:
   ```bash
   cd server
   npm start
   ```

The application will be available at:
- Frontend: http://localhost:3000
- Backend API: http://localhost:5000

## API Endpoints

### Activities
- `GET /api/activities` - Get all activities
- `GET /api/activities/:id` - Get activity by ID
- `POST /api/activities` - Create new activity
- `PUT /api/activities/:id` - Update activity
- `DELETE /api/activities/:id` - Delete activity

### Customers
- `GET /api/customers` - Get all customers
- `GET /api/customers/:id` - Get customer by ID
- `POST /api/customers` - Create new customer
- `PUT /api/customers/:id` - Update customer
- `DELETE /api/customers/:id` - Delete customer

### Transactions
- `GET /api/transactions` - Get all transactions
- `GET /api/transactions/:id` - Get transaction by ID
- `POST /api/transactions` - Create new transaction

## Usage

1. Navigate to the POS system at http://localhost:3000/pos
2. Select a customer from the dropdown
3. Add activities to the cart by clicking "Add to Cart"
4. Adjust quantities as needed
5. Click "Process Payment" to complete the transaction

## Project Structure

```
pos-system/
├── client/          # React frontend
│   ├── public/
│   └── src/
│       ├── components/
│       └── ...
├── server/          # Node.js backend
│   ├── server.js
│   └── package.json
└── package.json     # Root package.json
```

## Future Enhancements

- Database integration (MongoDB/PostgreSQL)
- User authentication and authorization
- Reporting and analytics
- Inventory management
- Payment gateway integration
- Mobile-responsive design