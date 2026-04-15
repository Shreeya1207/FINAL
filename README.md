# 🏥 HackFusionRx — AI-Powered Pharmacy Management System

HackFusionRx is a **full-stack, AI-augmented pharmacy management platform** designed to streamline operations for independent pharmacies and small medical stores.

It integrates **billing, stock management, AI prescription processing, alerts, and customer history** into a single web-based system.

---

## 🚀 Features

### 🔐 Authentication

* Firebase Email/Password Authentication
* Protected routes with session persistence

---

### 📊 Dashboard

* KPI Cards (Orders, Customers, Medicines, Revenue)
* Sales analytics (7 / 14 / 30 days)
* Recent transactions feed
* Real-time alert badge

---

### 🤖 AI Assistant (Core Feature)

* Voice/Text prescription input
* Handwritten prescription OCR
* Automatic medicine extraction using LLM
* Smart billing generation
* Stock-aware suggestions

---

### 🛎️ AI Alerts System

* Low stock alerts (≤ 25%)
* Expiry alerts (≤ 30 days)
* Smart predictions
* Direct navigation to reorder/disposal flows

---

### 💳 Billing & Sales

* Real-time transaction tracking
* Search & filter by patient/medicine
* Email bill functionality

---

### 📦 Purchase & Reorder

* Auto-generated reorder suggestions
* Voice input for orders
* PDF bill generation
* AI Alerts → Reorder integration

---

### 🧪 Product Mastery

* Full CRUD for medicines
* Fields: name, category, price, stock, supplier, etc.

---

### 📋 Stock Ledger

* Batch tracking
* Expiry monitoring
* Supplier + pricing details
* Source of truth for alerts

---

### 👥 Customer History

* Patient profiles
* Purchase history
* Stored prescriptions (OCR text)
* Allergy tracking

---

## 🧠 AI Capabilities

* **Prescription Parsing:** Ollama (LLaMA 3.2)
* **Handwriting OCR:** Claude Vision
* **Fuzzy Matching:** Smart medicine & patient matching
* **Automation:** Order creation + stock sync

---

## 🏗️ Tech Stack

### Frontend

* React (Vite)
* Vanilla CSS
* Recharts

### Backend

* Node.js
* Express.js

### Database

* Firebase Firestore (structured data)
* Firebase Realtime DB (live updates)

### AI Layer

* Ollama (local LLM)
* Claude Vision (OCR)

### Other

* Nodemailer (Email bills)
* Gmail SMTP

---

## ⚙️ Architecture

```
Frontend (React)
      ↓
Express API (Node.js)
      ↓
Firestore + Realtime DB
      ↓
AI Layer (Ollama + Claude Vision)
```

---

## 🔑 Key Highlights

* Bidirectional stock sync
* Real-time alerts
* OCR → AI → Structured data pipeline
* Local + cloud hybrid architecture
* Seamless module integration

---

## 🛠️ Setup Instructions

### 1. Clone the repositories

```bash
git clone <main-project-repo>
git clone <ai-assistant-repo>
```

---

### ⚠️ IMPORTANT

👉 You MUST run **both repositories simultaneously** for the system to work correctly.

---

### 2. Start Backend

```bash
cd backend
npm install
npm run dev
```

Runs on: `http://localhost:3001`

---

### 3. Start Main Frontend

```bash
cd frontend
npm install
npm run dev
```

Runs on: `http://localhost:5174`

---

### 4. Start AI Assistant (Separate App)

```bash
cd ai-assistant
npm install
npm run dev
```

Runs on: `http://localhost:5173`

---

## 📌 Note

* AI Assistant will NOT work unless backend + assistant app are running together
* Ensure Firebase credentials are configured
* Ollama must be running locally

---

## 🌟 Future Scope

* Mobile app integration
* Multi-store support
* AI demand forecasting
* Barcode scanning
* Supplier marketplace integration

---


