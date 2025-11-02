# Smart Wi-Fi Based Attendance System - Complete Setup Guide

## 📖 Table of Contents
1. [Prerequisites](#prerequisites)
2. [Database Setup](#database-setup)
3. [Backend Setup](#backend-setup)
4. [Frontend Setup](#frontend-setup)
5. [Testing the Application](#testing-the-application)
6. [Troubleshooting](#troubleshooting)

---

## Prerequisites

### Required Software

1. **Node.js** (v14 or higher)
   - Download: https://nodejs.org/
   - Verify installation: `node --version`

2. **MySQL** (v5.7 or higher)
   - Download: https://dev.mysql.com/downloads/
   - Or use XAMPP/WAMP/MAMP
   - Verify installation: `mysql --version`

3. **npm** (comes with Node.js)
   - Verify installation: `npm --version`

---

## Database Setup

### Step 1: Start MySQL Server

**Windows (XAMPP):**
- Open XAMPP Control Panel
- Start MySQL service

**Windows (Standalone):**
- Start MySQL from Services or run `mysqld`

**Mac/Linux:**
```bash
sudo service mysql start
```

### Step 2: Create Database

Open MySQL command line or phpMyAdmin:

```bash
mysql -u root -p
```

Enter your MySQL password when prompted.

### Step 3: Run Database Script

**Option A: Using MySQL Command Line**
```sql
source C:/path/to/project/server/database.sql
```

**Option B: Copy and Paste**
1. Open `server/database.sql` in a text editor
2. Copy all SQL commands
3. Paste into MySQL command line
4. Press Enter

### Step 4: Verify Database Creation

```sql
SHOW DATABASES;
USE wifi_attendance;
SHOW TABLES;
```

You should see:
- `users`
- `sessions`
- `attendance`

---

## Backend Setup

### Step 1: Navigate to Server Directory

```bash
cd server
```

### Step 2: Install Dependencies

```bash
npm install
```

This will install:
- express
- mysql2
- bcryptjs
- jsonwebtoken
- cors
- dotenv
- express-rate-limit

### Step 3: Configure Environment Variables

**Windows Command Prompt:**
```bash
copy .env.example .env
```

**Windows PowerShell:**
```powershell
Copy-Item .env.example .env
```

**Mac/Linux:**
```bash
cp .env.example .env
```

### Step 4: Edit .env File

Open `.env` in a text editor and update:

```env
# Database Configuration
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_mysql_password_here
DB_NAME=wifi_attendance

# JWT Secret (generate a random string)
JWT_SECRET=your_super_secret_jwt_key_change_this_in_production

# Server Configuration
PORT=5000
FRONTEND_URL=http://localhost:3000
```

**Important:** 
- Replace `your_mysql_password_here` with your actual MySQL password
- Generate a strong JWT_SECRET (you can use: https://randomkeygen.com/)

### Step 5: Create Admin User

Run the setup script:

```bash
npm run setup
```

You should see:
```
✅ Connected to database
✅ Admin user created successfully
📧 Email: admin@system.com
🔑 Password: admin123
```

### Step 6: Start Backend Server

```bash
npm start
```

Or for development with auto-reload:
```bash
npm run dev
```

You should see:
```
✅ MySQL Database connected successfully
🚀 Server running on port 5000
📡 API available at http://localhost:5000/api
```

**Test Backend:** Open browser and visit:
- http://localhost:5000/api/health

You should see:
```json
{
  "status": "OK",
  "message": "Wi-Fi Attendance System API is running"
}
```

---

## Frontend Setup

### Step 1: Open New Terminal

Keep the backend terminal running and open a new terminal/command prompt.

### Step 2: Navigate to Client Directory

```bash
cd client
```

### Step 3: Install Dependencies

```bash
npm install
```

This will install:
- react
- react-dom
- react-router-dom
- axios
- react-scripts

### Step 4: Configure Environment Variables

**Windows Command Prompt:**
```bash
copy .env.example .env
```

**Windows PowerShell:**
```powershell
Copy-Item .env.example .env
```

**Mac/Linux:**
```bash
cp .env.example .env
```

### Step 5: Edit .env File

Open `.env` in a text editor:

```env
REACT_APP_API_URL=http://localhost:5000/api
```

### Step 6: Start React Application

```bash
npm start
```

The browser should automatically open at http://localhost:3000

If not, manually open: http://localhost:3000

---

## Testing the Application

### 1. Login as Admin

- Email: `admin@system.com`
- Password: `admin123`

### 2. Create Users

**Create a Teacher:**
1. Click "Add New User"
2. Enter:
   - Name: `John Teacher`
   - Email: `teacher@test.com`
   - Password: `teacher123`
   - Role: `Teacher`
3. Click "Add User"

**Create Students:**
Repeat for 2-3 students:
- Name: `Student One`, Email: `student1@test.com`, Password: `student123`, Role: `Student`
- Name: `Student Two`, Email: `student2@test.com`, Password: `student123`, Role: `Student`

### 3. Test Teacher Workflow

1. Logout from admin
2. Login as teacher (`teacher@test.com` / `teacher123`)
3. Click "Start Session"
4. Enter subject: `Mathematics 101`
5. Note the IP Subnet displayed (e.g., `192.168.1.x`)

### 4. Test Student Workflow

1. **Open incognito/private window** or different browser
2. Login as student (`student1@test.com` / `student123`)
3. You should see the active session
4. Click "Mark My Attendance"

**Expected Results:**
- ✅ If on same Wi-Fi: "Attendance marked successfully"
- ❌ If on different Wi-Fi: "You are not connected to the correct Wi-Fi network"

### 5. Verify Attendance

1. Switch back to teacher dashboard
2. View attendance in "Recent Sessions"
3. Click "View" to see marked students
4. Try "Manual Override" to mark students present/absent

### 6. Test Admin Reports

1. Logout and login as admin
2. View statistics dashboard
3. Check all users and sessions

---

## Troubleshooting

### Database Connection Error

**Problem:** `❌ Database connection failed`

**Solutions:**
1. Check if MySQL is running
2. Verify `.env` credentials are correct
3. Test MySQL connection:
   ```bash
   mysql -u root -p
   ```
4. Make sure database `wifi_attendance` exists

### Port Already in Use

**Problem:** `Error: listen EADDRINUSE: address already in use :::5000`

**Solutions:**

**Windows:**
```bash
netstat -ano | findstr :5000
taskkill /PID <PID_NUMBER> /F
```

**Mac/Linux:**
```bash
lsof -ti:5000 | xargs kill -9
```

Or change PORT in `.env`:
```env
PORT=5001
```

### React App Won't Start

**Problem:** Dependencies or build errors

**Solutions:**
1. Delete `node_modules` and reinstall:
   ```bash
   rm -rf node_modules
   npm install
   ```

2. Clear npm cache:
   ```bash
   npm cache clean --force
   npm install
   ```

### IP Matching Not Working Locally

**Problem:** Students on same computer show different IPs

**Explanation:** When testing locally (localhost), both teacher and student will have IP `::1` or `127.0.0.1`, which won't match subnet logic.

**Solutions:**
1. Test on actual Wi-Fi network with multiple devices
2. Use different devices on same Wi-Fi
3. For local testing, you can temporarily modify the subnet extraction logic to always match in development

### CORS Errors

**Problem:** `Access to XMLHttpRequest blocked by CORS policy`

**Solution:** Make sure backend `.env` has correct FRONTEND_URL:
```env
FRONTEND_URL=http://localhost:3000
```

### JWT Token Expired

**Problem:** Token expired errors after some time

**Solution:** 
- Logout and login again
- Tokens expire after 24 hours by default
- To change: Edit `server/routes/auth.js` line 31

---

## Production Deployment Notes

### Environment Variables for Production

**Backend (.env):**
```env
DB_HOST=your-production-mysql-host
DB_USER=your-production-mysql-user
DB_PASSWORD=your-strong-production-password
DB_NAME=wifi_attendance
JWT_SECRET=very-strong-random-secret-at-least-32-chars
PORT=5000
FRONTEND_URL=https://your-frontend-domain.com
```

**Frontend (.env):**
```env
REACT_APP_API_URL=https://your-backend-domain.com/api
```

### Security Checklist
- [ ] Change all default passwords
- [ ] Use strong JWT_SECRET
- [ ] Enable HTTPS
- [ ] Set up proper CORS
- [ ] Use environment variables
- [ ] Regular database backups
- [ ] Update dependencies regularly

---

## Need Help?

If you encounter issues not covered here:

1. Check the console/terminal for error messages
2. Verify all prerequisites are installed correctly
3. Ensure you followed each step in order
4. Check that both backend and frontend are running simultaneously
5. Review the error logs for specific error messages

---

## Next Steps

Once everything is working:

1. ✅ Create teacher and student accounts
2. ✅ Test on actual Wi-Fi network
3. ✅ Try manual attendance override
4. ✅ Download CSV reports
5. ✅ Customize as needed for your use case

**Happy Attendance Tracking! 🎓**
