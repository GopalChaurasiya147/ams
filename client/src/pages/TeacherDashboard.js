import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

const TeacherDashboard = () => {
    const { user, logout } = useAuth();
    const [activeSession, setActiveSession] = useState(null);
    const [sessions, setSessions] = useState([]);
    const [students, setStudents] = useState([]);
    const [attendance, setAttendance] = useState([]);
    const [stats, setStats] = useState(null);
    const [subject, setSubject] = useState('');
    const [message, setMessage] = useState({ text: '', type: '' });
    const [loading, setLoading] = useState(false);
    const [selectedSession, setSelectedSession] = useState(null);

    useEffect(() => {
        fetchActiveSession();
        fetchSessions();
        fetchStudents();
        fetchStats();
    }, []);

    const fetchActiveSession = async () => {
        try {
            const response = await api.get('/teacher/session/active');
            setActiveSession(response.data.activeSession);
        } catch (error) {
            console.error('Fetch active session error:', error);
        }
    };

    const fetchSessions = async () => {
        try {
            const response = await api.get('/teacher/sessions');
            setSessions(response.data.sessions);
        } catch (error) {
            console.error('Fetch sessions error:', error);
        }
    };

    const fetchStudents = async () => {
        try {
            const response = await api.get('/teacher/students');
            setStudents(response.data.students);
        } catch (error) {
            console.error('Fetch students error:', error);
        }
    };

    const fetchStats = async () => {
        try {
            const response = await api.get('/teacher/stats');
            setStats(response.data.stats);
        } catch (error) {
            console.error('Fetch stats error:', error);
        }
    };

    const fetchAttendance = async (sessionId) => {
        try {
            const response = await api.get(`/teacher/session/${sessionId}/attendance`);
            setAttendance(response.data.attendance);
        } catch (error) {
            console.error('Fetch attendance error:', error);
        }
    };

    const handleCreateSession = async (e) => {
        e.preventDefault();
        setLoading(true);
        setMessage({ text: '', type: '' });

        try {
            const response = await api.post('/teacher/session/create', { subject });
            setMessage({ text: 'Session created successfully!', type: 'success' });
            setSubject('');
            fetchActiveSession();
            fetchSessions();
            fetchStats();
        } catch (error) {
            setMessage({ 
                text: error.response?.data?.error || 'Failed to create session', 
                type: 'error' 
            });
        }

        setLoading(false);
    };

    const handleCompleteSession = async () => {
        if (!activeSession) return;

        try {
            await api.put(`/teacher/session/${activeSession.session_id}/complete`);
            setMessage({ text: 'Session completed successfully!', type: 'success' });
            fetchActiveSession();
            fetchSessions();
        } catch (error) {
            setMessage({ 
                text: error.response?.data?.error || 'Failed to complete session', 
                type: 'error' 
            });
        }
    };

    const handleManualAttendance = async (studentId, status) => {
        if (!selectedSession) return;

        try {
            await api.post('/teacher/attendance/manual', {
                sessionId: selectedSession,
                studentId,
                status
            });
            setMessage({ text: `Marked ${status} successfully!`, type: 'success' });
            fetchAttendance(selectedSession);
        } catch (error) {
            setMessage({ 
                text: error.response?.data?.error || 'Failed to mark attendance', 
                type: 'error' 
            });
        }
    };

    const handleViewAttendance = (sessionId) => {
        setSelectedSession(sessionId);
        fetchAttendance(sessionId);
    };

    const downloadCSV = async (sessionId) => {
        try {
            const response = await api.get(`/teacher/report/${sessionId}`);
            const data = response.data.report;

            if (data.length === 0) {
                setMessage({ text: 'No attendance data to download', type: 'error' });
                return;
            }

            const csv = [
                ['Student Name', 'Email', 'Status', 'Marked At', 'Marked By', 'Subject', 'Date'],
                ...data.map(row => [
                    row.student_name,
                    row.student_email,
                    row.status,
                    new Date(row.marked_at).toLocaleString(),
                    row.marked_by,
                    row.subject,
                    row.date
                ])
            ].map(row => row.join(',')).join('\n');

            const blob = new Blob([csv], { type: 'text/csv' });
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `attendance_${sessionId}.csv`;
            a.click();
        } catch (error) {
            setMessage({ text: 'Failed to download report', type: 'error' });
        }
    };

    return (
        <div className="container">
            <div className="navbar">
                <h1>Teacher Dashboard</h1>
                <div className="navbar-right">
                    <div className="user-info">
                        <span className="name">{user?.name}</span>
                        <span className="role">{user?.role}</span>
                    </div>
                    <button onClick={logout} className="btn-danger">Logout</button>
                </div>
            </div>

            {message.text && (
                <div className={`alert alert-${message.type}`}>
                    {message.text}
                </div>
            )}

            {stats && (
                <div className="stats-grid">
                    <div className="stat-card">
                        <h3>{stats.total_sessions || 0}</h3>
                        <p>Total Sessions</p>
                    </div>
                    <div className="stat-card">
                        <h3>{stats.active_sessions || 0}</h3>
                        <p>Active Sessions</p>
                    </div>
                    <div className="stat-card">
                        <h3>{stats.total_attendance_marked || 0}</h3>
                        <p>Total Attendance</p>
                    </div>
                    <div className="stat-card">
                        <h3>{stats.total_present || 0}</h3>
                        <p>Total Present</p>
                    </div>
                </div>
            )}

            <div className="card">
                <h2>{activeSession ? '🟢 Active Session' : 'Create New Session'}</h2>
                
                {activeSession ? (
                    <div>
                        <p><strong>Subject:</strong> {activeSession.subject}</p>
                        <p><strong>Started:</strong> {new Date(activeSession.start_time).toLocaleString()}</p>
                        <p><strong>Teacher IP Subnet:</strong> {activeSession.teacher_subnet}.x</p>
                        <p className="alert alert-info" style={{ marginTop: '10px' }}>
                            Students on the same Wi-Fi network can now mark their attendance!
                        </p>
                        <button onClick={handleCompleteSession} className="btn-danger" style={{ marginTop: '15px' }}>
                            Complete Session
                        </button>
                    </div>
                ) : (
                    <form onSubmit={handleCreateSession}>
                        <div className="form-group">
                            <label>Subject/Class Name</label>
                            <input
                                type="text"
                                value={subject}
                                onChange={(e) => setSubject(e.target.value)}
                                required
                                placeholder="e.g., AI-101, Mathematics"
                            />
                        </div>
                        <button type="submit" className="btn-success" disabled={loading}>
                            {loading ? 'Creating...' : 'Start Session'}
                        </button>
                    </form>
                )}
            </div>

            <div className="card">
                <h2>Recent Sessions</h2>
                <div className="table-container">
                    <table>
                        <thead>
                            <tr>
                                <th>Subject</th>
                                <th>Date</th>
                                <th>Status</th>
                                <th>Marked</th>
                                <th>Present</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {sessions.length === 0 ? (
                                <tr>
                                    <td colSpan="6" style={{ textAlign: 'center' }}>No sessions yet</td>
                                </tr>
                            ) : (
                                sessions.map((session) => (
                                    <tr key={session.session_id}>
                                        <td>{session.subject}</td>
                                        <td>{new Date(session.date).toLocaleDateString()}</td>
                                        <td>
                                            <span className={`badge badge-${session.status === 'active' ? 'success' : 'info'}`}>
                                                {session.status}
                                            </span>
                                        </td>
                                        <td>{session.total_marked || 0}</td>
                                        <td>{session.present_count || 0}</td>
                                        <td className="actions">
                                            <button 
                                                onClick={() => handleViewAttendance(session.session_id)}
                                                className="btn-primary btn-small"
                                            >
                                                View
                                            </button>
                                            <button 
                                                onClick={() => downloadCSV(session.session_id)}
                                                className="btn-secondary btn-small"
                                            >
                                                CSV
                                            </button>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {selectedSession && attendance.length > 0 && (
                <div className="card">
                    <h2>Attendance Details</h2>
                    <div className="table-container">
                        <table>
                            <thead>
                                <tr>
                                    <th>Student Name</th>
                                    <th>Email</th>
                                    <th>Status</th>
                                    <th>Marked At</th>
                                    <th>Method</th>
                                </tr>
                            </thead>
                            <tbody>
                                {attendance.map((record) => (
                                    <tr key={record.attendance_id}>
                                        <td>{record.name}</td>
                                        <td>{record.email}</td>
                                        <td>
                                            <span className={`badge badge-${record.status === 'present' ? 'success' : 'danger'}`}>
                                                {record.status}
                                            </span>
                                        </td>
                                        <td>{new Date(record.marked_at).toLocaleString()}</td>
                                        <td>
                                            <span className={`badge badge-${record.marked_by === 'auto' ? 'info' : 'warning'}`}>
                                                {record.marked_by}
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {selectedSession && (
                <div className="card">
                    <h2>Manual Attendance Override</h2>
                    <div className="table-container">
                        <table>
                            <thead>
                                <tr>
                                    <th>Student Name</th>
                                    <th>Email</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {students.map((student) => (
                                    <tr key={student.user_id}>
                                        <td>{student.name}</td>
                                        <td>{student.email}</td>
                                        <td className="actions">
                                            <button
                                                onClick={() => handleManualAttendance(student.user_id, 'present')}
                                                className="btn-success btn-small"
                                            >
                                                Mark Present
                                            </button>
                                            <button
                                                onClick={() => handleManualAttendance(student.user_id, 'absent')}
                                                className="btn-danger btn-small"
                                            >
                                                Mark Absent
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
        </div>
    );
};

export default TeacherDashboard;
