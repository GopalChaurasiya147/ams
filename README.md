# Smart Wi-Fi Based Attendance System

A web-based attendance management system that automatically verifies students' attendance based on their Wi-Fi subnet/IP match with the teacher's network.

## 🎯 Features

### Admin Dashboard
- Add/remove teachers and students
- View all attendance reports and statistics
- Manage user accounts

### Teacher Dashboard
- Create class sessions (captures teacher's IP/subnet automatically)
- View active and past sessions
- Automatic attendance marking based on Wi-Fi subnet matching
- Manual override to mark students present/absent
- Download attendance reports as CSV
- View detailed attendance statistics

### Student Dashboard
- Mark attendance for active sessions
- Automatic Wi-Fi subnet verification
- View attendance history
- Track attendance percentage and statistics

## 🏗️ Tech Stack

- **Frontend**: React.js
- **Backend**: Node.js + Express.js
- **Database**: MySQL
- **Authentication**: JWT (JSON Web Tokens)
- **Password Hashing**: bcryptjs

## 📋 Prerequisites

Before you begin, ensure you have the following installed:
- Node.js (v14 or higher)
- MySQL (v5.7 or higher)
- npm or yarn

## 🚀 Installation & Setup

### 1. Database Setup

#### Start MySQL and create database:
```bash
mysql -u root -p
```

```sql
source server/database.sql
```

### 2. Backend Setup

```bash
cd server
npm install
cp .env.example .env
# Edit .env with your MySQL credentials
npm start
```

### 3. Frontend Setup

```bash
cd client
npm install
cp .env.example .env
npm start
```

## 👥 Default Credentials

**Admin:** admin@system.com / admin123

## 🔧 How It Works

1. **Teacher creates session** → Backend captures teacher's IP subnet (e.g., 10.102.146.x)
2. **Student marks attendance** → Backend captures student's IP
3. **Subnet comparison** → If match → Present ✅, else Rejected ❌
4. **Manual override** available for teachers

## 📁 Project Structure

```
server/          # Node.js + Express backend
client/          # React frontend
```

## 🚀 Deployment

- Backend: Render/Heroku
- Frontend: Vercel/Netlify
- Database: MySQL (AWS RDS/PlanetScale)

## 📝 License

MIT
