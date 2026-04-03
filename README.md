# 💰 Finance Dashboard Backend API

## 📌 Overview
This is a backend system for a Finance Dashboard that allows users to manage financial records with role-based access control.

The system supports user management, financial record operations, and summary analytics.

---

## 🚀 Features

### 👤 User & Role Management
- Register & Login users
- Roles:
  - Viewer → Read-only access
  - Analyst → View + insights
  - Admin → Full access (CRUD + user management)

---

### 💳 Financial Records
- Create, update, delete records (Admin only)
- Fields:
  - Amount
  - Type (income / expense)
  - Category
  - Date
  - Description
- Filtering support

---

### 📊 Dashboard Summary APIs
- Total income
- Total expenses
- Net balance
- Category-wise totals
- Monthly & weekly trends
- Recent transactions

---

### 🔐 Authentication & Authorization
- JWT-based authentication
- Role-based access control using middleware

---

### ⚙️ Validation & Error Handling
- Input validation using express-validator
- Centralized error handling
- Proper HTTP status codes

---

## 🛠️ Tech Stack

- Node.js
- Express.js
- MongoDB (Mongoose)
- JWT Authentication

---

## 📁 Project Structure
