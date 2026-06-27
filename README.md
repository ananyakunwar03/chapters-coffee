# ☕ Chapters & Coffee — Cafe Management System

Welcome to **Chapters & Coffee**, an elegant web application designed to bring the cozy atmosphere of a book-and-brew cafe to the web. This project includes a Node/Express backend, automated MongoDB seeding, user authentication, event reservation tracking, and dynamic menu rendering.

---

## 🌟 Key Features

* **Dynamic Menu & Automatic Seeding**: On start, the server automatically reads `menu.json` and seeds your local MongoDB database with a structured selection of beverages, bites, sweets, and specials.
* **User Authentication**: Secure signup and login using **JSON Web Tokens (JWT)** and password hashing with **Bcrypt**. Includes refresh token mechanism.
* **Event Reservations**: Logged-in users can reserve seats for upcoming book readings, coffee tastings, or magical nights. Reservations are linked to their account.
* **Personal Dashboard**: A secure portal for users to view their account info and list of reserved cafe events.
* **Newsletter Subscription**: Instant newsletter sign-up verified via the backend.
* **Unified Local Hosting**: The Express server serves both the REST API and the frontend HTML files, avoiding any cross-origin (CORS) issues and simplifying local deployment.

---

## 🛠️ Technology Stack

* **Frontend**: HTML5, Tailwind CSS (via CDN), Vanilla JavaScript
* **Backend**: Node.js, Express.js
* **Database**: MongoDB (Mongoose ODM)
* **Auth & Security**: JSON Web Tokens (JWT), Bcrypt password hashing
* **Configuration**: Dotenv

---

## 🚀 Setup & Installation

### Prerequisites
Make sure you have **Node.js** and **MongoDB** installed and running on your local machine.

### 1. Clone & Configure Environment
Navigate to the project directory. In the `cafe/backend` folder, create a `.env` file containing the following variables:
```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/cafeDB
```

### 2. Start the Server
Navigate to the backend directory and run the application:
```bash
cd cafe/backend
npm start
```
The server will output:
```text
MongoDB connected
Seeding database from menu.json...
Successfully seeded 56 menu items.
Server running on port 5000
```

### 3. Open in Browser
Open your browser and navigate to:
👉 **[http://localhost:5000](http://localhost:5000)**

---

## 📁 Directory Structure

```text
├── cafe/
│   ├── backend/
│   │   ├── models/            # Mongoose Schemas (User, MenuItem, EventReservation)
│   │   ├── routes/            # Backend API Routing
│   │   ├── menu.json          # Seeding source database
│   │   ├── server.js          # Main Express server and static assets mounting
│   │   └── package.json       # Backend script dependencies
│   │
│   └── frontend/
│       ├── html/              # Static HTML files (index, menu, login, dashboard, event)
│       └── assests/           # Cafe images, banners, and favicon assets
│
└── .gitignore                 # Root Git ignore configuration
```

---

## 📤 Push Changes to GitHub

If you make modifications and want to push updates:
```bash
git add .
git commit -m "Update project files"
git push origin main
```
