import express from 'express';
import db from '../config/db.js';
import { verifyToken, verifyRole } from '../middleware/auth.js';
import { getClientIP, extractSubnet } from '../utils/ipHelper.js';

const router = express.Router();

// All routes require teacher authentication
router.use(verifyToken, verifyRole('teacher'));

// Create new session
router.post('/session/create', async (req, res) => {
    try {
        const { subject } = req.body;
        const teacherId = req.user.userId;

        if (!subject) {
            return res.status(400).json({ error: 'Subject is required' });
        }

        // Get teacher's IP and extract subnet
        const teacherIP = getClientIP(req);
        const teacherSubnet = extractSubnet(teacherIP);

        const today = new Date().toISOString().split('T')[0];

        // Check if there's already an active session for this teacher today
        const [existingSessions] = await db.query(
            'SELECT * FROM sessions WHERE teacher_id = ? AND date = ? AND status = "active"',
            [teacherId, today]
        );

        if (existingSessions.length > 0) {
            return res.status(400).json({ 
                error: 'You already have an active session today. Please complete it first.' 
            });
        }

        const [result] = await db.query(
            'INSERT INTO sessions (teacher_id, subject, teacher_ip, teacher_subnet, date) VALUES (?, ?, ?, ?, ?)',
            [teacherId, subject, teacherIP, teacherSubnet, today]
        );

        res.status(201).json({
            message: 'Session created successfully',
            sessionId: result.insertId,
            teacherIP,
            teacherSubnet
        });
    } catch (error) {
        console.error('Create session error:', error);
        res.status(500).json({ error: 'Failed to create session' });
    }
});

// Get all sessions for current teacher
router.get('/sessions', async (req, res) => {
    try {
        const teacherId = req.user.userId;

        const [sessions] = await db.query(
            `SELECT s.*, 
             COUNT(DISTINCT a.student_id) as total_marked,
             SUM(CASE WHEN a.status = 'present' THEN 1 ELSE 0 END) as present_count
             FROM sessions s
             LEFT JOIN attendance a ON s.session_id = a.session_id
             WHERE s.teacher_id = ?
             GROUP BY s.session_id
             ORDER BY s.date DESC, s.start_time DESC`,
            [teacherId]
        );

        res.json({ sessions });
    } catch (error) {
        console.error('Get sessions error:', error);
        res.status(500).json({ error: 'Failed to fetch sessions' });
    }
});

// Get active session
router.get('/session/active', async (req, res) => {
    try {
        const teacherId = req.user.userId;

        const [sessions] = await db.query(
            'SELECT * FROM sessions WHERE teacher_id = ? AND status = "active" ORDER BY start_time DESC LIMIT 1',
            [teacherId]
        );

        if (sessions.length === 0) {
            return res.json({ activeSession: null });
        }

        res.json({ activeSession: sessions[0] });
    } catch (error) {
        console.error('Get active session error:', error);
        res.status(500).json({ error: 'Failed to fetch active session' });
    }
});

// Complete session
router.put('/session/:sessionId/complete', async (req, res) => {
    try {
        const { sessionId } = req.params;
        const teacherId = req.user.userId;

        const [result] = await db.query(
            'UPDATE sessions SET status = "completed", end_time = NOW() WHERE session_id = ? AND teacher_id = ?',
            [sessionId, teacherId]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ error: 'Session not found or unauthorized' });
        }

        res.json({ message: 'Session completed successfully' });
    } catch (error) {
        console.error('Complete session error:', error);
        res.status(500).json({ error: 'Failed to complete session' });
    }
});

// Get attendance for a session
router.get('/session/:sessionId/attendance', async (req, res) => {
    try {
        const { sessionId } = req.params;
        const teacherId = req.user.userId;

        // Verify session belongs to teacher
        const [sessions] = await db.query(
            'SELECT * FROM sessions WHERE session_id = ? AND teacher_id = ?',
            [sessionId, teacherId]
        );

        if (sessions.length === 0) {
            return res.status(404).json({ error: 'Session not found or unauthorized' });
        }

        const [attendance] = await db.query(
            `SELECT a.*, u.name, u.email 
             FROM attendance a
             JOIN users u ON a.student_id = u.user_id
             WHERE a.session_id = ?
             ORDER BY a.marked_at DESC`,
            [sessionId]
        );

        res.json({ attendance });
    } catch (error) {
        console.error('Get attendance error:', error);
        res.status(500).json({ error: 'Failed to fetch attendance' });
    }
});

// Get all students
router.get('/students', async (req, res) => {
    try {
        const [students] = await db.query(
            'SELECT user_id, name, email, created_at FROM users WHERE role = "student" ORDER BY name'
        );

        res.json({ students });
    } catch (error) {
        console.error('Get students error:', error);
        res.status(500).json({ error: 'Failed to fetch students' });
    }
});

// Manual attendance override
router.post('/attendance/manual', async (req, res) => {
    try {
        const { sessionId, studentId, status } = req.body;
        const teacherId = req.user.userId;

        if (!sessionId || !studentId || !status) {
            return res.status(400).json({ error: 'Session ID, student ID, and status are required' });
        }

        if (!['present', 'absent'].includes(status)) {
            return res.status(400).json({ error: 'Invalid status' });
        }

        // Verify session belongs to teacher
        const [sessions] = await db.query(
            'SELECT * FROM sessions WHERE session_id = ? AND teacher_id = ?',
            [sessionId, teacherId]
        );

        if (sessions.length === 0) {
            return res.status(404).json({ error: 'Session not found or unauthorized' });
        }

        // Insert or update attendance
        await db.query(
            `INSERT INTO attendance (session_id, student_id, status, marked_by)
             VALUES (?, ?, ?, 'manual')
             ON DUPLICATE KEY UPDATE status = ?, marked_by = 'manual', marked_at = NOW()`,
            [sessionId, studentId, status, status]
        );

        res.json({ message: 'Attendance marked successfully' });
    } catch (error) {
        console.error('Manual attendance error:', error);
        res.status(500).json({ error: 'Failed to mark attendance' });
    }
});

// Get attendance report for CSV download
router.get('/report/:sessionId', async (req, res) => {
    try {
        const { sessionId } = req.params;
        const teacherId = req.user.userId;

        // Verify session belongs to teacher
        const [sessions] = await db.query(
            'SELECT * FROM sessions WHERE session_id = ? AND teacher_id = ?',
            [sessionId, teacherId]
        );

        if (sessions.length === 0) {
            return res.status(404).json({ error: 'Session not found or unauthorized' });
        }

        const [attendance] = await db.query(
            `SELECT 
                u.name AS student_name,
                u.email AS student_email,
                a.status,
                a.marked_at,
                a.marked_by,
                s.subject,
                s.date
             FROM attendance a
             JOIN users u ON a.student_id = u.user_id
             JOIN sessions s ON a.session_id = s.session_id
             WHERE a.session_id = ?
             ORDER BY u.name`,
            [sessionId]
        );

        res.json({ report: attendance });
    } catch (error) {
        console.error('Get report error:', error);
        res.status(500).json({ error: 'Failed to fetch report' });
    }
});

// Get teacher dashboard stats
router.get('/stats', async (req, res) => {
    try {
        const teacherId = req.user.userId;

        const [stats] = await db.query(
            `SELECT 
                COUNT(DISTINCT s.session_id) as total_sessions,
                COUNT(DISTINCT CASE WHEN s.status = 'active' THEN s.session_id END) as active_sessions,
                COUNT(DISTINCT a.attendance_id) as total_attendance_marked,
                COUNT(DISTINCT CASE WHEN a.status = 'present' THEN a.attendance_id END) as total_present
             FROM sessions s
             LEFT JOIN attendance a ON s.session_id = a.session_id
             WHERE s.teacher_id = ?`,
            [teacherId]
        );

        res.json({ stats: stats[0] });
    } catch (error) {
        console.error('Get stats error:', error);
        res.status(500).json({ error: 'Failed to fetch stats' });
    }
});

export default router;
