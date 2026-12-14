# 🛍️ ShopEase – Full Stack E-Commerce Web Application

<p align="center">
  <strong>A Modern Online Shopping Platform Built with the MERN Stack</strong>
</p>

<p align="center">
  A full-stack e-commerce application that allows customers to explore products, manage wishlists, add items to their shopping carts, place orders, and track purchases, while administrators manage products and customer orders.
</p>

---

## 📌 Project Overview

**ShopEase** is a full-stack e-commerce web application developed using the MERN stack (MongoDB, Express.js, React.js, and Node.js).

The application provides an online shopping experience with a responsive user interface, secure user authentication, product management, shopping cart functionality, order processing, and an administrative dashboard.

The backend uses MongoDB to store application data, while the React frontend communicates with the Express REST API to provide a smooth shopping experience.

This project demonstrates the practical implementation of frontend development, backend API development, database integration, authentication, authorization, and full-stack application architecture.

## ✨ Features and Functionality

### 👤 User Authentication
- Customer registration and login.
- Secure password hashing using bcrypt.
- JWT-based authentication.
- Protected routes for authenticated users.
- Role-based access control for administrators.
- Password validation.

### 🛒 Product Management
- 40 sample products across multiple categories.
- Product images and descriptions.
- Product details and pricing.
- Product search functionality.
- Category-based filtering.
- Price and name sorting.
- In-stock product filtering.
- Product detail view.
- Image loading fallback.

### ❤️ Wishlist
- Add products to a wishlist.
- Remove products from a wishlist.
- Persistent wishlist using browser local storage.

### 🛍️ Shopping Cart
- Add products to the cart.
- Remove products from the cart.
- Increase or decrease product quantities.
- Automatic total price calculation.
- Stock availability validation.
- Persistent cart data in browser local storage.

### 📦 Checkout and Order Management
- Customer checkout.
- Delivery address validation.
- Order creation and storage in MongoDB.
- Automatic stock reduction after successful order creation.
- Customer order history.
- Order status tracking.

### ⚙️ Admin Dashboard
- Administrator authentication.
- Add new products.
- Edit existing products.
- Delete products.
- View customer orders.
- Update order statuses.
- Manage product inventory.

### 🔐 Security Features
- Password hashing using bcrypt.
- JWT authentication.
- Role-based authorization.
- Express Helmet security headers.
- API rate limiting.
- Request validation.
- Centralized error handling.
- MongoDB schema validation.
- Protected administrative operations.

---

## 🧰 Technologies Used

| Technology | Purpose |
|---|---|
| React.js | Frontend user interface |
| Vite | Frontend development and build tool |
| Node.js | Backend runtime |
| Express.js | REST API development |
| MongoDB | NoSQL database |
| Mongoose | MongoDB object modeling |
| JavaScript | Application programming |
| HTML5 | Application structure |
| CSS3 | Styling and responsive layout |
| Axios | HTTP requests |
| React Router | Frontend navigation |
| JWT | User authentication |
| bcryptjs | Password hashing |
| Helmet | HTTP security headers |
| Express Validator | Input validation |
| Express Rate Limit | API request limiting |
| Supertest | API testing |
| MongoDB Memory Server | Isolated database testing |

---

## 🏗️ Application Architecture

ShopEase follows a client-server architecture.

The frontend and backend operate independently and communicate through REST API endpoints.

### Architecture Diagram

```text
              SHOP EASE APPLICATION
                       |
          +------------+------------+
          |                         |
     FRONTEND                    BACKEND
          |                         |
    React.js + Vite             Node.js
          |                         |
    React Router                Express.js
          |                         |
    Axios API Calls  -------->  REST API
                                    |
                         Authentication Middleware
                                    |
                         Validation & Authorization
                                    |
                                Mongoose
                                    |
                                MongoDB
                                    |
                         Users / Products / Orders
```

### Frontend

The frontend is developed using React.js and Vite.

It handles:
- User interface and navigation.
- Product listing and filtering.
- Authentication screens.
- Wishlist and shopping cart.
- Checkout and order history.
- Admin dashboard.

### Backend

The backend is developed using Node.js and Express.js.

It handles:
- User registration and login.
- Authentication and authorization.
- Product CRUD operations.
- Order creation and management.
- Stock availability and updates.
- API validation and security.

### Database

MongoDB is used as the database, with Mongoose managing three main collections:

1. **Users** – Stores customer and administrator information.
2. **Products** – Stores product details, prices, images, categories, and stock.
3. **Orders** – Stores customer purchases, quantities, totals, delivery addresses, and order statuses.

---

## 📁 Project Structure

```text
ShopEase/
│
├── backend/
│   ├── src/
│   │   ├── routes/
│   │   │   ├── auth.js
│   │   │   ├── products.js
│   │   │   └── orders.js
│   │   │
│   │   ├── models.js
│   │   ├── middleware.js
│   │   └── app.js
│   │
│   ├── tests/
│   │   └── api.test.js
│   │
│   ├── .env.example
│   ├── package.json
│   ├── seed.js
│   └── server.js
│
├── frontend/
│   ├── src/
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   ├── api.js
│   │   ├── store.jsx
│   │   └── style.css
│   │
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
│
├── docs/
│   ├── CODE0_ACTIVITY_LOG.md
│   ├── VERIFICATION.md
│   └── DATABASE_CHECK.md
│
├── .gitignore
├── ENHANCEMENTS.md
└── README.md
```

---

## ⚙️ Setup and Installation

Follow these instructions to run ShopEase on your local computer.

### Prerequisites

Install the following software:

- [Node.js (20 LTS or newer)](https://nodejs.org/)
- [MongoDB Community Server](https://www.mongodb.com/try/download/community) or MongoDB Atlas.
- [MongoDB Compass](https://www.mongodb.com/products/tools/compass)
- [Visual Studio Code](https://code.visualstudio.com/)
- [Git](https://git-scm.com/)

### Step 1: Clone the Repository

```bash
git clone https://github.com/YOUR_USERNAME/ShopEase.git
```

Navigate to the project directory:

```bash
cd ShopEase
```

### Step 2: Configure the Backend

Open the terminal:

```bash
cd backend
```

Install dependencies:

```bash
npm install
```

Create a `.env` file by copying `.env.example`.

On Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

Update the `.env` file:

```env
PORT=5000
NODE_ENV=development

MONGO_URI=mongodb://127.0.0.1:27017/shopease

CLIENT_ORIGIN=http://localhost:5173

JWT_SECRET=replace-with-a-random-secret-of-at-least-32-characters

JWT_EXPIRES_IN=30m

ADMIN_EMAIL=admin@shopease.local
ADMIN_PASSWORD=ChangeThisAdminPassword123!
```

**Important:**
- Replace the JWT secret with a unique, randomly generated secret.
- Configure your MongoDB connection string.
- Change the default administrator password.
- Never upload your actual `.env` file to GitHub.

### Step 3: Seed the Product Catalog

Make sure MongoDB is running and your `.env` configuration is correct.

Execute:

```bash
npm run seed
```

This command adds or updates the 40 sample products in MongoDB.

The seed operation uses upserts and does not delete unrelated products, existing users, or orders.

### Step 4: Start the Backend Server

From the backend directory:

```bash
npm run dev
```

The backend API runs on:

```text
http://localhost:5000
```

Check the API health:

```text
http://localhost:5000/api/health
```

Check the MongoDB connection:

```text
http://localhost:5000/api/health/db
```

### Step 5: Start the Frontend

Open a second terminal in VS Code.

Navigate to the frontend directory:

```bash
cd frontend
```

Install dependencies:

```bash
npm install
```

Start the frontend:

```bash
npm run dev
```

Open the local URL printed by Vite, normally:

```text
http://localhost:5173
```

**ShopEase is now ready to run locally.**

---

## 🔗 API Endpoints

The backend exposes REST API endpoints for authentication, products, and orders.

### Authentication

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/register` | Register a new customer |
| POST | `/api/auth/login` | Login |
| GET | `/api/auth/me` | Get current user |

### Products

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/products` | Get all products |
| GET | `/api/products/:id` | Get product details |
| POST | `/api/products` | Create a product (Admin) |
| PUT | `/api/products/:id` | Update a product (Admin) |
| DELETE | `/api/products/:id` | Delete a product (Admin) |

### Orders

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/orders` | Place an order |
| GET | `/api/orders/my` | Get customer order history |
| GET | `/api/orders` | Get all orders (Admin) |
| PATCH | `/api/orders/:id/status` | Update order status (Admin) |

### Health Checks

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/health` | Check API status |
| GET | `/api/health/db` | Check database connection |

---

## 🧪 Testing

The backend includes automated API tests using Node.js test runner, Supertest, and MongoDB Memory Server.

To execute the tests:

```bash
cd backend
npm install
npm test
```

The automated tests use an isolated in-memory MongoDB database rather than your actual development database.

For live database verification, check the MongoDB connection and verify that registered users, products, and orders are stored in MongoDB Compass.

---

## 📸 Screenshots and Demonstration

Screenshots of the running application will be added here.

### Application Screenshots

| Section | Screenshot |
|---|---|
| Home Page | Add homepage screenshot |
| Product Listing | Add product listing screenshot |
| Product Details | Add product details screenshot |
| Login and Registration | Add authentication screenshot |
| Shopping Cart | Add cart screenshot |
| Wishlist | Add wishlist screenshot |
| Checkout | Add checkout screenshot |
| Admin Dashboard | Add admin dashboard screenshot |

To add screenshots, create a folder named `screenshots` in the project root and place your images inside it.

Example:

```markdown
![ShopEase Homepage](screenshots/homepage.png)

![ShopEase Products](screenshots/products.png)

![ShopEase Admin Dashboard](screenshots/admin-dashboard.png)
```

### Project Demonstration Video

**Demo Video:** [Add your YouTube or Google Drive demonstration link here]

**Live Application:** [Add your deployed application link here, if available]

---

## 🤖 AI Development Experience – Code0

Code0 was included in the development workflow as an AI-assisted coding tool for understanding application structure, exploring implementation approaches, reviewing code, and identifying possible improvements.

AI-assisted development helped organize development tasks and explore solutions across the frontend, backend, and database layers.

### Specific Development Tasks

The following are the five project tasks to document with your actual Code0 interactions:

**1. Application Architecture and Code Understanding**

- Understanding the React frontend and Express backend communication.
- Exploring the MongoDB models and API route structure.
- Understanding how data moves through the application.

**2. Frontend Development and Improvements**

- Reviewing React components.
- Improving product listing and shopping interface functionality.
- Exploring validation, loading states, and error handling.

**3. Backend API and MongoDB Integration**

- Reviewing REST API implementation.
- Understanding database models and CRUD operations.
- Exploring order creation and stock management.

**4. Authentication and Security**

- Reviewing JWT authentication.
- Understanding bcrypt password hashing.
- Reviewing admin authorization and protected routes.
- Exploring API validation and rate limiting.

**5. Debugging and Testing**

- Identifying possible frontend and backend errors.
- Reviewing API test cases.
- Exploring edge cases in product and order management.
- Reviewing application reliability.

### AI Development Reflection

AI-assisted development provides a useful way to understand unfamiliar code, explore implementation approaches, identify potential bugs, and improve development productivity.

However, AI-generated suggestions must be reviewed and tested before being integrated into an application.

For this project, the Code0 activity log documents the tasks, observations, actual outputs, and independent verification.

**Note:** Complete the Code0 activity log with your genuine prompts, outputs, dates, and screenshots before presenting these activities as completed Code0 work.

---

## ⚠️ Current Project
