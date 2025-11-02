-- Smart Wi-Fi Based Attendance System Database Schema

CREATE DATABASE IF NOT EXISTS wifi_attendance;
USE wifi_attendance;

-- Users Table (Admin, Teacher, Student)
CREATE TABLE IF NOT EXISTS users (
    user_id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    role ENUM('admin', 'teacher', 'student') NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_email (email),
    INDEX idx_role (role)
);

-- Sessions Table (Teacher creates class sessions)
CREATE TABLE IF NOT EXISTS sessions (
    session_id INT AUTO_INCREMENT PRIMARY KEY,
    teacher_id INT NOT NULL,
    subject VARCHAR(100) NOT NULL,
    teacher_ip VARCHAR(45) NOT NULL,
    teacher_subnet VARCHAR(45) NOT NULL,
    date DATE NOT NULL,
    start_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    end_time TIMESTAMP NULL,
    status ENUM('active', 'completed') DEFAULT 'active',
    FOREIGN KEY (teacher_id) REFERENCES users(user_id) ON DELETE CASCADE,
    INDEX idx_teacher (teacher_id),
    INDEX idx_status (status),
    INDEX idx_date (date)
);

-- Attendance Table (Student attendance records)
CREATE TABLE IF NOT EXISTS attendance (
    attendance_id INT AUTO_INCREMENT PRIMARY KEY,
    session_id INT NOT NULL,
    student_id INT NOT NULL,
    status ENUM('present', 'absent') NOT NULL,
    student_ip VARCHAR(45),
    marked_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    marked_by ENUM('auto', 'manual') DEFAULT 'auto',
    FOREIGN KEY (session_id) REFERENCES sessions(session_id) ON DELETE CASCADE,
    FOREIGN KEY (student_id) REFERENCES users(user_id) ON DELETE CASCADE,
    UNIQUE KEY unique_attendance (session_id, student_id),
    INDEX idx_session (session_id),
    INDEX idx_student (student_id),
    INDEX idx_status (status)
);

-- Insert default admin user (password: admin123)
INSERT INTO users (name, email, password, role) VALUES 
('Admin User', 'admin@system.com', '$2a$10$8Z8xQZ9X5Z5Z5Z5Z5Z5Z5OqKqH8wqF0rH0rH0rH0rH0rH0rH0rH0q', 'admin')
ON DUPLICATE KEY UPDATE email=email;

-- Note: The password hash above is placeholder. It will be generated properly by the backend.
-- Default password: admin123
