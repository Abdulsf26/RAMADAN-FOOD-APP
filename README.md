SSN SNU Muslims - Ramadan Food Management System
A comprehensive web-based food management system designed for SSN/SNU Muslim students to manage Sahar food box orders, payments, and announcements during Ramadan
. The system provides a seamless interface for both students and administrators to coordinate distribution and tracking
.
🚀 Tech Stack
Frontend: React 19, TypeScript, Vite 7, Tailwind CSS 3
Backend: Supabase (PostgreSQL, Realtime subscriptions, and Storage for payment screenshots)
UI Components: shadcn/ui (Radix primitives), Lucide icons
Utilities: jsPDF (billing), xlsx (Excel export), date-fns, and recharts for analytics
✨ Key Features
Student Module
Home Dashboard: View tomorrow's order status and schedules
.
Weekly Orders: A calendar-based selector for box counts with auto-save functionality
.
Payments: Upload payment screenshots and generate PDF bills
.
Communication: Real-time group chat with admins, feedback submission, and an announcement board with emoji reactions
.
Profile Management: Edit profiles and manage volunteer contact information
.
Admin Module
Analytics: A central dashboard with statistics on students, orders, and revenue, plus detailed report charts
.
Distribution Management: Manage daily distribution lists and mark boxes as collected
.
Financial Oversight: Approve or reject payments and create specific payment periods
.
System Controls: Configure order lock times, food prices, and distribution venues
.
Data Export: Export students, orders, and payment data to Excel format
.
🏗️ Architecture
The project is built as a Single Page Application (SPA) that interacts directly with the Supabase client
.
No custom backend: All data operations are handled via the Supabase JS client
.
Realtime: Uses Supabase Realtime for chat, settings, and order updates
.
Deployment: Designed to be served as a static site (e.g., via Render)
.
🛠️ Installation & Setup
Clone the repository.
Install dependencies:
Environment Variables: Create a .env file in the root directory and add your Supabase credentials
:
Run the development server:
📅 Order Locking Logic
The system includes built-in logic to prevent last-minute order changes
. Orders for a specific date are automatically locked if:
The date is in the past
.
The date is "tomorrow" and the current time has passed the configurable lock time (e.g., 10:00 PM) set in Admin Settings
.
📂 Project Structure
app/
├── src/
│   ├── components/ui/   # shadcn/ui components
│   ├── hooks/           # Auth and Settings contexts
│   ├── lib/             # Supabase client and utilities
│   ├── sections/        # Student and Admin dashboard components
│   ├── types/           # TypeScript interfaces
│   ├── App.tsx          # Root component & auth routing
│   └── main.tsx         # Entry point
├── .env                 # Environment variables
└── tailwind.config.js   # Tailwind configuration
⚠️ Known Limitations & Security
Authentication: Authentication is currently handled on the client side
. It is recommended to implement Supabase Row-Level Security (RLS) policies to properly restrict database access
.
Passwords: Currently stored as plaintext. For production use, server-side hashing using Supabase Edge Functions or pgcrypto is strongly advised
.
Session Management: Sessions are stored in localStorage
