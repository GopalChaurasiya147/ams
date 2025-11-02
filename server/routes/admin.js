import express from 'express';
import bcrypt from 'bcryptjs';
import db from '../config/db.js';
import { verifyToken, verifyRole } from '../middleware/auth.js';

const router = express.Router();

// All routes require admin authentication
router.use(verifyToken, verifyRole('admin'));

// Get all users
router.get('/users', async (req, res) => {
    try {
        const { role } = req.query;

        let query = 'SELECT user_id, name, email, role, created_at FROM users';
        const params = [];

        if (role && ['admin', 'teacher', 'student'].includes(role)) {
            query += ' WHERE role = ?';
            params.push(role);
        }

        query += ' ORDER BY created_at DESC';

        const [users] = await db.query(query, params);

        res.json({ users });
    } catch (error) {
        console.error('Get users error:', error);
        res.status(500).json({ error: 'Failed to fetch users' });
    }
});

// Add new user
router.post('/users', async (req, res) => {
    try {
        const { name, email, password, role } = req.body;

        if (!name || !email || !password || !role) {
            return res.status(400).json({ error: 'All fields are required' });
        }

        if (!['admin', 'teacher', 'student'].includes(role)) {
            return res.status(400).json({ error: 'Invalid role' });
        }

        // Check if email already exists
        const [existing] = await db.query('SELECT * FROM users WHERE email = ?', [email]);

        if (existing.length > 0) {
            return res.status(409).json({ error: 'User with this email already exists' });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const [result] = await db.query(
            'INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)',
            [name, email, hashedPassword, role]
        );

        res.status(201).json({
            message: 'User created successfully',
            userId: result.insertId
        });
    } catch (error) {
        console.error('Add user error:', error);
        res.status(500).json({ error: 'Failed to add user' });
    }
});

// Update user
router.put('/users/:userId', async (req, res) => {
    try {
        const { userId } = req.params;
        const { name, email, role } = req.body;

        if (!name || !email || !role) {
            return res.status(400).json({ error: 'Name, email, and role are required' });
        }

        if (!['admin', 'teacher', 'student'].includes(role)) {
            return res.status(400).json({ error: 'Invalid role' });
        }

        // Check if email is taken by another user
        const [existing] = await db.query(
            'SELECT * FROM users WHERE email = ? AND user_id != ?',
            [email, userId]
        );

        if (existing.length > 0) {
            return res.status(409).json({ error: 'Email already in use by another user' });
        }

        const [result] = await db.query(
            'UPDATE users SET name = ?, email = ?, role = ? WHERE user_id = ?',
            [name, email, role, userId]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ error: 'User not found' });
        }

        res.json({ message: 'User updated successfully' });
    } catch (error) {
        console.error('Update user error:', error);
        res.status(500).json({ error: 'Failed to update user' });
    }
});

// Delete user
router.delete('/users/:userId', async (req, res) => {
    try {
        const { userId } = req.params;

        // Don't allow deleting yourself
        if (parseInt(userId) === req.user.userId) {
            return res.status(400).json({ error: 'Cannot delete your own account' });
        }

        const [result] = await db.query('DELETE FROM users WHERE user_id = ?', [userId]);

        if (result.affectedRows === 0) {
            return res.status(404).json({ error: 'User not found' });
        }

        res.json({ message: 'User deleted successfully' });
    } catch (error) {
        console.error('Delete user error:', error);
        res.status(500).json({ error: 'Failed to delete user' });
    }
});

// Get all sessions
router.get('/sessions', async (req, res) => {
    try {
        const [sessions] = await db.query(
            `SELECT 
                s.*,
                u.name as teacher_name,
                COUNT(DISTINCT a.student_id) as total_marked,
                SUM(CASE WHEN a.status = 'present' THEN 1 ELSE 0 END) as present_count
             FROM sessions s
             JOIN users u ON s.teacher_id = u.user_id
             LEFT JOIN attendance a ON s.session_id = a.session_id
             GROUP BY s.session_id
             ORDER BY s.date DESC, s.start_time DESC`
        );

        res.json({ sessions });
    } catch (error) {
        console.error('Get sessions error:', error);
        res.status(500).json({ error: 'Failed to fetch sessions' });
    }
});

// Get attendance report for a specific session
router.get('/sessions/:sessionId/attendance', async (req, res) => {
    try {
        const { sessionId } = req.params;

        const [attendance] = await db.query(
            `SELECT 
                a.*,
                u.name as student_name,
                u.email as student_email,
                s.subject,
                s.date,
                t.name as teacher_name
             FROM attendance a
             JOIN users u ON a.student_id = u.user_id
             JOIN sessions s ON a.session_id = s.session_id
             JOIN users t ON s.teacher_id = t.user_id
             WHERE a.session_id = ?
             ORDER BY u.name`,
            [sessionId]
        );

        res.json({ attendance });
    } catch (error) {
        console.error('Get attendance error:', error);
        res.status(500).json({ error: 'Failed to fetch attendance' });
    }
});

// Get overall statistics
router.get('/stats', async (req, res) => {
    try {
        const [stats] = await db.query(`
            SELECT 
                (SELECT COUNT(*) FROM users WHERE role = 'teacher') as total_teachers,
                (SELECT COUNT(*) FROM users WHERE role = 'student') as total_students,
                (SELECT COUNT(*) FROM sessions) as total_sessions,
                (SELECT COUNT(*) FROM sessions WHERE status = 'active') as active_sessions,
                (SELECT COUNT(*) FROM attendance) as total_attendance_records,
                (SELECT COUNT(*) FROM attendance WHERE status = 'present') as total_present
        `);

        res.json({ stats: stats[0] });
    } catch (error) {
        console.error('Get stats error:', error);
        res.status(500).json({ error: 'Failed to fetch statistics' });
    }
});

// Get student-wise attendance report
router.get('/reports/students', async (req, res) => {
    try {
        const [report] = await db.query(`
            SELECT 
                u.user_id,
                u.name,
                u.email,
                COUNT(a.attendance_id) as total_classes,
                SUM(CASE WHEN a.status = 'present' THEN 1 ELSE 0 END) as present_count,
                SUM(CASE WHEN a.status = 'absent' THEN 1 ELSE 0 END) as absent_count,
                ROUND((SUM(CASE WHEN a.status = 'present' THEN 1 ELSE 0 END) / COUNT(a.attendance_id)) * 100, 2) as attendance_percentage
            FROM users u
            LEFT JOIN attendance a ON u.user_id = a.student_id
            WHERE u.role = 'student'
            GROUP BY u.user_id
            ORDER BY u.name
        `);

        res.json({ report });
    } catch (error) {
        console.error('Get student report error:', error);
        res.status(500).json({ error: 'Failed to fetch student report' });
    }
});

export default router;
