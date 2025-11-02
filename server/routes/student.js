import express from 'express';
import db from '../config/db.js';
import { verifyToken, verifyRole } from '../middleware/auth.js';
import { getClientIP, extractSubnet, matchSubnet } from '../utils/ipHelper.js';

const router = express.Router();

// All routes require student authentication
router.use(verifyToken, verifyRole('student'));

// Mark attendance for active session
router.post('/attendance/mark', async (req, res) => {
    try {
        const studentId = req.user.userId;
        const studentIP = getClientIP(req);

        // Get active session (most recent active session across all teachers)
        const [sessions] = await db.query(
            'SELECT * FROM sessions WHERE status = "active" AND date = CURDATE() ORDER BY start_time DESC LIMIT 1'
        );

        if (sessions.length === 0) {
            return res.status(404).json({ error: 'No active session found for today' });
        }

        const session = sessions[0];

        // Check if already marked
        const [existing] = await db.query(
            'SELECT * FROM attendance WHERE session_id = ? AND student_id = ?',
            [session.session_id, studentId]
        );

        if (existing.length > 0) {
            return res.status(400).json({ 
                error: 'Attendance already marked for this session',
                status: existing[0].status
            });
        }

        // Check subnet match
        const isSubnetMatch = matchSubnet(session.teacher_subnet, studentIP);

        if (!isSubnetMatch) {
            return res.status(403).json({ 
                error: 'You are not connected to the correct Wi-Fi network',
                teacherSubnet: session.teacher_subnet,
                yourSubnet: extractSubnet(studentIP)
            });
        }

        // Mark present
        await db.query(
            'INSERT INTO attendance (session_id, student_id, status, student_ip, marked_by) VALUES (?, ?, "present", ?, "auto")',
            [session.session_id, studentId, studentIP]
        );

        res.json({ 
            message: 'Attendance marked successfully',
            status: 'present',
            sessionId: session.session_id,
            subject: session.subject
        });
    } catch (error) {
        console.error('Mark attendance error:', error);
        res.status(500).json({ error: 'Failed to mark attendance' });
    }
});

// Get attendance history
router.get('/attendance/history', async (req, res) => {
    try {
        const studentId = req.user.userId;

        const [attendance] = await db.query(
            `SELECT 
                a.*,
                s.subject,
                s.date,
                s.start_time,
                u.name as teacher_name
             FROM attendance a
             JOIN sessions s ON a.session_id = s.session_id
             JOIN users u ON s.teacher_id = u.user_id
             WHERE a.student_id = ?
             ORDER BY s.date DESC, s.start_time DESC`,
            [studentId]
        );

        res.json({ attendance });
    } catch (error) {
        console.error('Get attendance history error:', error);
        res.status(500).json({ error: 'Failed to fetch attendance history' });
    }
});

// Get attendance stats
router.get('/attendance/stats', async (req, res) => {
    try {
        const studentId = req.user.userId;

        const [stats] = await db.query(
            `SELECT 
                COUNT(*) as total_classes,
                SUM(CASE WHEN status = 'present' THEN 1 ELSE 0 END) as total_present,
                SUM(CASE WHEN status = 'absent' THEN 1 ELSE 0 END) as total_absent,
                ROUND((SUM(CASE WHEN status = 'present' THEN 1 ELSE 0 END) / COUNT(*)) * 100, 2) as attendance_percentage
             FROM attendance
             WHERE student_id = ?`,
            [studentId]
        );

        res.json({ stats: stats[0] });
    } catch (error) {
        console.error('Get attendance stats error:', error);
        res.status(500).json({ error: 'Failed to fetch attendance stats' });
    }
});

// Get current active session info (to check if session is available)
router.get('/session/active', async (req, res) => {
    try {
        const [sessions] = await db.query(
            `SELECT s.*, u.name as teacher_name
             FROM sessions s
             JOIN users u ON s.teacher_id = u.user_id
             WHERE s.status = "active" AND s.date = CURDATE()
             ORDER BY s.start_time DESC
             LIMIT 1`
        );

        if (sessions.length === 0) {
            return res.json({ activeSession: null });
        }

        const session = sessions[0];
        const studentId = req.user.userId;

        // Check if student already marked attendance
        const [attendance] = await db.query(
            'SELECT * FROM attendance WHERE session_id = ? AND student_id = ?',
            [session.session_id, studentId]
        );

        res.json({ 
            activeSession: {
                ...session,
                alreadyMarked: attendance.length > 0,
                markedStatus: attendance.length > 0 ? attendance[0].status : null
            }
        });
    } catch (error) {
        console.error('Get active session error:', error);
        res.status(500).json({ error: 'Failed to fetch active session' });
    }
});

export default router;
