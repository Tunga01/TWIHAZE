# Online Farm Products Management System

A modern full-stack web application designed for the **Twihaze mu biribwa cooperative** in Rulindo district, Cyinzuzi sector, to modernize their farm product inventory, customer directories, order checkouts, delivery logs, and sales statistics.

## Project Features
- **Dashboard & Analytics**: Track total sales, available products, pending shipments, and customers.
- **Product Module**: Add, edit, and delete products, filter by stock availability, and upload product images.
- **Customer Directory**: Track customer addresses, telephone numbers, and order histories.
- **Order Checkout Cart**: Atomic inventory validations during checkouts, automatic order total calculation, and delivery dispatch creation.
- **Invoice Generator**: Clean print layout for orders.
- **Delivery Tracking**: Track order shipment states (`pending` ➔ `in transit` ➔ `delivered` / `failed`) with automatic status synchronization.
- **Security & Authorization**: Secure login with JWT headers and bcrypt password hashing.

---

## Tech Stack
- **Frontend**: React.js (Vite scaffolded), Vanilla CSS, Lucide icons
- **Backend**: Node.js, Express.js
- **Database**: MySQL relational database (3NF design)

---

## Repository Structure
```
prj2/
├── backend/                  # Node.js + Express API server
│   ├── config/               # Database pool configuration
│   ├── middleware/           # JWT auth validation
│   ├── routes/               # RESTful API endpoints
│   ├── uploads/              # Local product images
│   └── server.js             # Express server startup file
├── frontend/                 # React SPA application
│   ├── src/                  
│   │   ├── pages/            # Dashboard, Products, Customers, Orders, Deliveries, Login
│   │   ├── App.jsx           # Main state management and tab routing
│   │   └── App.css           # Styling system
│   └── index.html
├── farm_products_db.sql      # MySQL schema and initial seed data
└── README.md                 # Project documentation
```

---

## Installation & Setup

### Prerequisites
- Node.js (v18 or higher)
- MySQL Server (e.g., via XAMPP, Laragon, or standalone)

### 1. Database Setup
1. Open your MySQL client (e.g. phpMyAdmin or MySQL CLI).
2. Create a database named `farm_products_db`:
   ```sql
   CREATE DATABASE farm_products_db;
   ```
3. Import the `farm_products_db.sql` schema and seed data file from the root folder:
   ```bash
   # If you use standard command line
   mysql -u root -p farm_products_db < farm_products_db.sql
   ```

### 2. Backend Installation
1. Navigate to the `backend` folder:
   ```bash
   cd backend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Create a `.env` file in the `backend` folder:
   ```env
   PORT=5000
   DB_HOST=localhost
   DB_USER=root
   DB_PASSWORD=your_mysql_password
   DB_NAME=farm_products_db
   JWT_SECRET=your_jwt_secret_key
   ```
4. Start the backend server:
   ```bash
   npm start
   ```
   The backend server runs on `http://localhost:5000`.

### 3. Frontend Installation
1. Navigate to the `frontend` folder:
   ```bash
   cd ../frontend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the Vite development server:
   ```bash
   npm run dev
   ```
   Open the application in your browser at `http://localhost:5173/`.

### 4. Default Login Credentials
- **Username**: `admin`
- **Password**: `admin123`
