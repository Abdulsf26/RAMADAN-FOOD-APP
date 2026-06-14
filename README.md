# 🌙 SSN SNU Muslims - Ramadan Food Management System

A comprehensive web-based food management system designed for SSN/SNU Muslim students to manage **Sahar food box orders, payments, and announcements during Ramadan**. The system provides a seamless interface for both students and administrators to coordinate food distribution, payment tracking, and communication efficiently.

---

# 🚀 Tech Stack

### Frontend

* React 19
* TypeScript
* Vite 7
* Tailwind CSS 3

### Backend

* Supabase

  * PostgreSQL Database
  * Realtime Subscriptions
  * Storage (Payment Screenshots)

### UI & Components

* shadcn/ui
* Radix UI Primitives
* Lucide Icons

### Utilities

* jsPDF (Bill Generation)
* xlsx (Excel Export)
* date-fns
* Recharts (Analytics & Reports)

---

# ✨ Features

## 👨‍🎓 Student Module

### 🏠 Home Dashboard

* View tomorrow's food box order status
* Check distribution schedules
* Track payment status

### 📅 Weekly Orders

* Calendar-based food box selection
* Configure daily box quantities
* Auto-save functionality

### 💳 Payments

* Upload payment screenshots
* View payment history
* Generate downloadable PDF bills

### 💬 Communication

* Real-time chat with administrators
* Submit feedback and suggestions
* Announcement board with emoji reactions

### 👤 Profile Management

* Update personal profile information
* Manage volunteer contact details

---

## 👨‍💼 Admin Module

### 📊 Analytics Dashboard

* Student statistics
* Order analytics
* Revenue tracking
* Visual charts and reports

### 📦 Distribution Management

* Manage daily distribution lists
* Mark food boxes as collected
* Monitor distribution progress

### 💰 Financial Management

* Approve or reject payments
* Create and manage payment periods
* Track pending transactions

### ⚙️ System Configuration

* Configure order lock timings
* Set food box prices
* Manage distribution venues

### 📤 Data Export

* Export student data to Excel
* Export order reports
* Export payment records

---

# 🏗️ System Architecture

The application is built as a **Single Page Application (SPA)** that communicates directly with Supabase services.

### Architecture Highlights

* No custom backend server required
* Direct Supabase client integration
* PostgreSQL-powered data storage
* Real-time updates using Supabase Realtime
* Static deployment support (Render, Vercel, Netlify, etc.)

---

# 🛠️ Installation & Setup

### 1. Clone the Repository

```bash
git clone <repository-url>
cd project-name
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure Environment Variables

Create a `.env` file in the project root:

```env
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

### 4. Start Development Server

```bash
npm run dev
```

---

# 📅 Order Locking Logic

To prevent last-minute modifications, orders are automatically locked under the following conditions:

### Orders Cannot Be Modified If:

* The selected date is in the past.
* The selected date is tomorrow and the current time has passed the configured lock time.

### Example

If the admin sets the lock time to **10:00 PM**, all orders for the next day become locked after **10:00 PM**.

---

# 📂 Project Structure

```text
app/
├── src/
│   ├── components/
│   │   └── ui/              # shadcn/ui components
│   ├── hooks/               # Auth & Settings contexts
│   ├── lib/                 # Supabase client & utilities
│   ├── sections/            # Student/Admin dashboards
│   ├── types/               # TypeScript interfaces
│   ├── App.tsx              # Root component & routing
│   └── main.tsx             # Application entry point
│
├── .env                     # Environment variables
└── tailwind.config.js       # Tailwind configuration
```

---

# ⚠️ Security Considerations & Known Limitations

## Authentication

Authentication is currently handled on the client side. For production deployments, implement **Supabase Row-Level Security (RLS)** policies to restrict unauthorized database access.

## Password Storage

Passwords are currently stored in plaintext format. Production deployments should use:

* Supabase Auth
* Supabase Edge Functions
* pgcrypto hashing

to securely store credentials.

## Session Management

User sessions are stored in **localStorage**. Consider using:

* Secure HTTP-only cookies
* Supabase Auth session management

for improved security.

---

# 🎯 Deployment

This application can be deployed on:

* Render
* Vercel
* Netlify
* GitHub Pages
* Any static hosting provider

Since all backend functionality is powered by Supabase, no dedicated backend server is required.

---

# 📜 License

This project is developed for the SSN/SNU Muslim Student Community to streamline Ramadan food distribution, payment management, and communication.
