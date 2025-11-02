# Quick Start Guide

## 🚀 Get Up and Running in 5 Minutes

### 1. Database Setup (2 minutes)
```bash
mysql -u root -p
source server/database.sql
exit
```

### 2. Backend Setup (1 minute)
```bash
cd server
npm install
cp .env.example .env
# Edit .env with your MySQL credentials
npm run setup
npm start
```

### 3. Frontend Setup (1 minute)
Open new terminal:
```bash
cd client
npm install
cp .env.example .env
npm start
```

### 4. Login & Test (1 minute)
- Open http://localhost:3000
- Login: `admin@system.com` / `admin123`
- Create teachers and students
- Test attendance marking!

---

## 📝 Essential Commands

### Backend
```bash
npm start          # Start server
npm run dev        # Start with auto-reload
npm run setup      # Create admin user
```

### Frontend
```bash
npm start          # Start React app
npm run build      # Build for production
```

### Database
```sql
mysql -u root -p
USE wifi_attendance;
SHOW TABLES;
SELECT * FROM users;
```

---

## ⚡ Default Credentials

- **Admin:** admin@system.com / admin123

---

## 🔗 Important URLs

- Frontend: http://localhost:3000
- Backend API: http://localhost:5000/api
- Health Check: http://localhost:5000/api/health

---

## 📖 Need More Help?

See [SETUP_GUIDE.md](./SETUP_GUIDE.md) for detailed instructions and troubleshooting.
