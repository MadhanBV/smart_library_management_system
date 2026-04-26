# 📚 Smart Library Management System

A full-stack web application that enables university students to **reserve and manage library seats** in real time. Students can log in, browse seat availability by floor and type, scan a QR code to confirm their seat, and release it when they leave — all from a modern, mobile-friendly interface.

---

## ✨ Features

- 🔐 **Session-based Authentication** — Login with roll number; sessions expire after 8 hours
- 🪑 **Smart Seat Allocation** — Random seat assignment from available seats matching the student's preferred floor and type
- ⏱️ **Reservation Window** — Reserved seats are held for 2 minutes and auto-released if not confirmed
- 📷 **QR Code Scanning** — Confirm seat occupancy via QR scan using the device camera
- 📊 **Live Dashboard** — Real-time view of total, available, reserved, and occupied seats across all floors
- 🚪 **Easy Exit** — Students can release their seat at any time
- 🔄 **Auto-Cleanup** — Expired reservations are automatically cleared every 30 seconds

---

## 🏗️ Architecture

```
smart_library_management_system/
├── backend/          # Node.js + Express REST API (in-memory store)
└── frontend/         # React + Vite SPA with Tailwind CSS
```

### Seat Layout

| Floor   | Type           | Seats | Seat ID prefix |
|---------|----------------|-------|----------------|
| Ground  | Charging       | 8     | `GC`           |
| Ground  | Non-Charging   | 8     | `GNC`          |
| First   | Charging       | 8     | `FC`           |
| First   | Non-Charging   | 8     | `FNC`          |

**Total: 32 seats**

---

## 🛠️ Tech Stack

### Backend
| Technology | Purpose |
|---|---|
| Node.js | Runtime |
| Express | HTTP server & routing |
| CORS | Cross-origin request handling |

### Frontend
| Technology | Purpose |
|---|---|
| React 18 | UI framework |
| Vite | Build tool & dev server |
| React Router v6 | Client-side routing |
| Tailwind CSS | Utility-first styling |
| Axios | HTTP client |
| html5-qrcode | QR code scanning |

---

## 🚀 Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) v18 or later
- npm

### 1. Clone the repository

```bash
git clone https://github.com/MadhanBV/smart_library_management_system.git
cd smart_library_management_system
```

### 2. Set up the Backend

```bash
cd backend
cp .env.example .env
npm install
npm start
```

The backend API will start at **http://localhost:5000**.

#### Backend environment variables (`.env`)

| Variable      | Default                  | Description                              |
|---------------|--------------------------|------------------------------------------|
| `PORT`        | `5000`                   | Port the Express server listens on       |
| `CORS_ORIGIN` | `http://localhost:5173`  | Allowed frontend origin(s), comma-separated |

### 3. Set up the Frontend

Open a new terminal:

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

The frontend will start at **http://localhost:5173**.

#### Frontend environment variables (`.env`)

| Variable            | Default                  | Description               |
|---------------------|--------------------------|---------------------------|
| `VITE_API_BASE_URL` | `http://localhost:5000`  | Base URL of the backend API |

---

## 📡 API Reference

All endpoints are prefixed with `/api`.

### Authentication

| Method | Endpoint          | Description                          |
|--------|-------------------|--------------------------------------|
| POST   | `/login`          | Login with roll number & password    |
| POST   | `/logout`         | Invalidate the current session       |
| POST   | `/verify-session` | Check if a session is still valid    |
| POST   | `/get-student-info` | Fetch current seat info for a student |

### Seat Management

| Method | Endpoint         | Description                                              |
|--------|------------------|----------------------------------------------------------|
| POST   | `/allocate-seat` | Reserve a random available seat (2-minute hold)          |
| POST   | `/confirm-seat`  | Confirm occupancy of a reserved seat                     |
| POST   | `/exit`          | Release an occupied or reserved seat                     |
| GET    | `/dashboard`     | Get full seat availability summary and grouped seat list |

### Health

| Method | Endpoint  | Description        |
|--------|-----------|--------------------|
| GET    | `/health` | Server health check |

---

## 🗺️ Application Flow

```
Login ──► Home
           ├── Scan QR ──► Confirm seat (camera-based)
           ├── Enter    ──► Select floor & seat type
           │               ──► Registration form
           │               ──► Seat Result (confirm / cancel)
           ├── Dashboard ──► View live seat availability
           └── Exit      ──► Release current seat
```

---

## 📁 Project Structure

```
backend/
├── server.js          # All API routes and business logic
└── .env.example

frontend/
├── src/
│   ├── api/
│   │   └── client.js          # Axios instance
│   ├── components/
│   │   ├── Header.jsx          # Sticky nav header
│   │   ├── Button.jsx          # Reusable button (5 variants)
│   │   ├── Input.jsx           # Form input with error state
│   │   ├── CardContainer.jsx   # Wrapper card with header
│   │   ├── Alert.jsx           # Alert/notification component
│   │   ├── Badge.jsx           # Status badge
│   │   └── Skeleton.jsx        # Loading skeleton
│   ├── pages/
│   │   ├── LoginPage.jsx
│   │   ├── HomePage.jsx
│   │   ├── QRScannerPage.jsx
│   │   ├── EnterPage.jsx
│   │   ├── RegistrationPage.jsx
│   │   ├── SeatResultPage.jsx
│   │   ├── DashboardPage.jsx
│   │   └── ExitPage.jsx
│   ├── App.jsx                 # Routes + protected route guard
│   └── main.jsx
├── tailwind.config.js
├── vite.config.js
└── .env.example
```

---

## 🔒 Authentication Notes

> **Demo mode:** Any roll number (≥ 2 characters) and password (≥ 4 characters) are accepted. For production use, integrate a proper authentication service with a database and hashed credentials.

Sessions are stored in memory and expire after **8 hours**. Restarting the backend clears all sessions and seat data.

---

## 🌐 Deployment

### Frontend (Vercel)

A `vercel.json` is included in the `frontend/` directory. Set the `VITE_API_BASE_URL` environment variable in your Vercel project settings to point to your deployed backend.

### Backend

Deploy to any Node.js-compatible host (Railway, Render, Heroku, etc.). Set the `PORT` and `CORS_ORIGIN` environment variables to match your production URLs.

> ⚠️ The backend uses **in-memory storage**. All seat and session data resets on every restart. For persistence, integrate a database such as PostgreSQL or MongoDB.

---

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/your-feature`)
3. Commit your changes (`git commit -m 'Add your feature'`)
4. Push to the branch (`git push origin feature/your-feature`)
5. Open a Pull Request

---

## 📄 License

This project is open source. See the repository for licensing details.