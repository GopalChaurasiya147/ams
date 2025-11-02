import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

const StudentDashboard = () => {
    const { user, logout } = useAuth();
    const [activeSession, setActiveSession] = useState(null);
    const [attendance, setAttendance] = useState([]);
    const [stats, setStats] = useState(null);
    const [message, setMessage] = useState({ text: '', type: '' });
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        fetchActiveSession();
        fetchAttendance();
        fetchStats();
    }, []);

    const fetchActiveSession = async () => {
        try {
            const response = await api.get('/student/session/active');
            setActiveSession(response.data.activeSession);
        } catch (error) {
            console.error('Fetch active session error:', error);
        }
    };

    const fetchAttendance = async () => {
        try {
            const response = await api.get('/student/attendance/history');
            setAttendance(response.data.attendance);
        } catch (error) {
            console.error('Fetch attendance error:', error);
        }
    };

    const fetchStats = async () => {
        try {
            const response = await api.get('/student/attendance/stats');
            setStats(response.data.stats);
        } catch (error) {
            console.error('Fetch stats error:', error);
        }
    };

    const handleMarkAttendance = async () => {
        setLoading(true);
        setMessage({ text: '', type: '' });

        try {
            const response = await api.post('/student/attendance/mark');
            setMessage({ 
                text: `Attendance marked successfully for ${response.data.subject}!`, 
                type: 'success' 
            });
            fetchActiveSession();
            fetchAttendance();
            fetchStats();
        } catch (error) {
            const errorMsg = error.response?.data?.error || 'Failed to mark attendance';
            setMessage({ text: errorMsg, type: 'error' });
        }

        setLoading(false);
    };

    return (
        <div className="container">
            <div className="navbar">
                <h1>Student Dashboard</h1>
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
                        <h3>{stats.total_classes || 0}</h3>
                        <p>Total Classes</p>
                    </div>
                    <div className="stat-card">
                        <h3>{stats.total_present || 0}</h3>
                        <p>Present</p>
                    </div>
                    <div className="stat-card">
                        <h3>{stats.total_absent || 0}</h3>
                        <p>Absent</p>
                    </div>
                    <div className="stat-card">
                        <h3>{stats.attendance_percentage || 0}%</h3>
                        <p>Attendance %</p>
                    </div>
                </div>
            )}

            <div className="card">
                <h2>Mark Attendance</h2>
                
                {activeSession ? (
                    activeSession.alreadyMarked ? (
                        <div className="alert alert-info">
                            <p>✅ You have already marked attendance for today's session.</p>
                            <p><strong>Subject:</strong> {activeSession.subject}</p>
                            <p><strong>Status:</strong> {activeSession.markedStatus}</p>
                        </div>
                    ) : (
                        <div>
                            <div className="alert alert-success">
                                <p>🟢 Active Session Available!</p>
                                <p><strong>Subject:</strong> {activeSession.subject}</p>
                                <p><strong>Teacher:</strong> {activeSession.teacher_name}</p>
                                <p style={{ marginTop: '10px', fontSize: '14px' }}>
                                    Make sure you're connected to the same Wi-Fi network as your teacher.
                                </p>
                            </div>
                            <button 
                                onClick={handleMarkAttendance} 
                                className="btn-success" 
                                disabled={loading}
                                style={{ marginTop: '15px' }}
                            >
                                {loading ? 'Marking...' : 'Mark My Attendance'}
                            </button>
                        </div>
                    )
                ) : (
                    <div className="empty-state">
                        <h3>No Active Session</h3>
                        <p>There is no active class session at the moment. Please check back later.</p>
                    </div>
                )}
            </div>

            <div className="card">
                <h2>Attendance History</h2>
                {attendance.length === 0 ? (
                    <div className="empty-state">
                        <h3>No Attendance Records</h3>
                        <p>You haven't attended any classes yet.</p>
                    </div>
                ) : (
                    <div className="table-container">
                        <table>
                            <thead>
                                <tr>
                                    <th>Subject</th>
                                    <th>Date</th>
                                    <th>Time</th>
                                    <th>Teacher</th>
                                    <th>Status</th>
                                    <th>Method</th>
                                </tr>
                            </thead>
                            <tbody>
                                {attendance.map((record) => (
                                    <tr key={record.attendance_id}>
                                        <td>{record.subject}</td>
                                        <td>{new Date(record.date).toLocaleDateString()}</td>
                                        <td>{new Date(record.start_time).toLocaleTimeString()}</td>
                                        <td>{record.teacher_name}</td>
                                        <td>
                                            <span className={`badge badge-${record.status === 'present' ? 'success' : 'danger'}`}>
                                                {record.status}
                                            </span>
                                        </td>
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
                )}
            </div>
        </div>
    );
};

export default StudentDashboard;
