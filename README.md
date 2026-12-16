ShopSphere – MERN Stack E-Commerce Application

Project Overview
ShopSphere is a full-stack e-commerce web application developed using the MERN stack (MongoDB, Express.js, React.js, and Node.js).

It allows customers to browse products, search and filter items, manage their shopping cart, place orders, and track order history. It also provides an admin dashboard to manage products, inventory, and customer orders.

Features

Customer Features
- User registration and login.
- Secure authentication using JWT.
- Browse and view products.
- Search products and filter by category and price.
- Add and remove products from the shopping cart.
- Update cart quantities.
- Checkout and place orders.
- View order history and track orders.

Admin Features
- Admin login and authentication.
- Add new products.
- Update and delete products.
- Manage product inventory.
- View customer orders.
- Update order status.

Technology Stack

Frontend
- React.js
- HTML
- CSS
- JavaScript
- Axios

Backend
- Node.js
- Express.js
- REST API

Database
- MongoDB Atlas

Authentication
- JSON Web Token (JWT)

Deployment
- GitHub
- Vercel
- AWS EC2 / aaPanel (backend deployment)

Project Architecture

The application follows a client-server architecture.

1. The React frontend provides the user interface.
2. Axios sends API requests to the backend.
3. The Node.js and Express.js backend processes requests.
4. MongoDB stores user, product, cart, and order information.
5. JWT authentication protects authorized routes.
6. The admin dashboard manages products and orders.

Project Structure

```text
ShopSphere/
│
├── backend/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── server.js
│   └── package.json
│
├── frontend/
│   ├── src/
│   ├── public/
│   ├── package.json
│   └── index.html
│
├── .gitignore
└── README.md
```

Installation and Setup

1. Clone the Repository

```bash
git clone https://github.com/lohita2004/ShopSphere.git
cd ShopSphere
```

2. Backend Setup

```bash
cd backend
npm install
```

Create a `.env` file inside the backend folder and configure the required environment variables:

```env
NODE_ENV=development
PORT=5000
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_secret_key
CORS_ORIGIN=http://localhost:5173
```

Start the backend:

```bash
npm run dev
```

3. Frontend Setup

Open another terminal:

```bash
cd frontend
npm install
```

Create a `.env` file inside the frontend folder:

```env
VITE_API_URL=http://localhost:5000/api
```

Start the frontend:

```bash
npm run dev
```

Open the local development URL shown in the terminal.

Testing

The application was tested for the following functionalities:

- User registration and login.
- Product listing and search.
- Product filtering.
- Shopping cart management.
- Checkout and order placement.
- Order history.
- Admin product management.
- Order status management.

Security

- JWT-based authentication.
- Protected customer and admin routes.
- Environment variables for sensitive configuration.
- Backend validation for important operations.
- MongoDB database integration.

Deployment Status

- Source code: Uploaded to GitHub.
- Frontend: Vercel deployment.
- Backend: AWS EC2 and aaPanel deployment.

Live URLs will be added after deployment is completed.

GitHub Repository

https://github.com/lohita2004/ShopSphere

Author

Lohita Sruti J C

