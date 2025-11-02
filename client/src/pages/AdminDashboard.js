import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

const AdminDashboard = () => {
    const { user, logout } = useAuth();
    const [users, setUsers] = useState([]);
    const [stats, setStats] = useState(null);
    const [message, setMessage] = useState({ text: '', type: '' });
    const [showAddForm, setShowAddForm] = useState(false);
    const [newUser, setNewUser] = useState({ name: '', email: '', password: '', role: 'student' });

    useEffect(() => {
        fetchUsers();
        fetchStats();
    }, []);

    const fetchUsers = async () => {
        try {
            const response = await api.get('/admin/users');
            setUsers(response.data.users);
        } catch (error) {
            console.error('Fetch users error:', error);
        }
    };

    const fetchStats = async () => {
        try {
            const response = await api.get('/admin/stats');
            setStats(response.data.stats);
        } catch (error) {
            console.error('Fetch stats error:', error);
        }
    };

    const handleAddUser = async (e) => {
        e.preventDefault();
        setMessage({ text: '', type: '' });

        try {
            await api.post('/admin/users', newUser);
            setMessage({ text: 'User added successfully!', type: 'success' });
            setNewUser({ name: '', email: '', password: '', role: 'student' });
            setShowAddForm(false);
            fetchUsers();
            fetchStats();
        } catch (error) {
            setMessage({ 
                text: error.response?.data?.error || 'Failed to add user', 
                type: 'error' 
            });
        }
    };

    const handleDeleteUser = async (userId, userName) => {
        if (!window.confirm(`Are you sure you want to delete ${userName}?`)) return;

        try {
            await api.delete(`/admin/users/${userId}`);
            setMessage({ text: 'User deleted successfully!', type: 'success' });
            fetchUsers();
            fetchStats();
        } catch (error) {
            setMessage({ 
                text: error.response?.data?.error || 'Failed to delete user', 
                type: 'error' 
            });
        }
    };

    return (
        <div className="container">
            <div className="navbar">
                <h1>Admin Dashboard</h1>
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
                        <h3>{stats.total_teachers || 0}</h3>
                        <p>Total Teachers</p>
                    </div>
                    <div className="stat-card">
                        <h3>{stats.total_students || 0}</h3>
                        <p>Total Students</p>
                    </div>
                    <div className="stat-card">
                        <h3>{stats.total_sessions || 0}</h3>
                        <p>Total Sessions</p>
                    </div>
                    <div className="stat-card">
                        <h3>{stats.total_present || 0}</h3>
                        <p>Total Present</p>
                    </div>
                </div>
            )}

            <div className="card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                    <h2>User Management</h2>
                    <button 
                        onClick={() => setShowAddForm(!showAddForm)} 
                        className="btn-success"
                    >
                        {showAddForm ? 'Cancel' : 'Add New User'}
                    </button>
                </div>

                {showAddForm && (
                    <form onSubmit={handleAddUser} style={{ marginBottom: '30px', padding: '20px', background: '#f7fafc', borderRadius: '8px' }}>
                        <div className="form-group">
                            <label>Name</label>
                            <input
                                type="text"
                                value={newUser.name}
                                onChange={(e) => setNewUser({ ...newUser, name: e.target.value })}
                                required
                            />
                        </div>
                        <div className="form-group">
                            <label>Email</label>
                            <input
                                type="email"
                                value={newUser.email}
                                onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
                                required
                            />
                        </div>
                        <div className="form-group">
                            <label>Password</label>
                            <input
                                type="password"
                                value={newUser.password}
                                onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
                                required
                            />
                        </div>
                        <div className="form-group">
                            <label>Role</label>
                            <select
                                value={newUser.role}
                                onChange={(e) => setNewUser({ ...newUser, role: e.target.value })}
                                required
                            >
                                <option value="student">Student</option>
                                <option value="teacher">Teacher</option>
                                <option value="admin">Admin</option>
                            </select>
                        </div>
                        <button type="submit" className="btn-primary">Add User</button>
                    </form>
                )}

                <div className="table-container">
                    <table>
                        <thead>
                            <tr>
                                <th>Name</th>
                                <th>Email</th>
                                <th>Role</th>
                                <th>Created At</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {users.length === 0 ? (
                                <tr>
                                    <td colSpan="5" style={{ textAlign: 'center' }}>No users found</td>
                                </tr>
                            ) : (
                                users.map((u) => (
                                    <tr key={u.user_id}>
                                        <td>{u.name}</td>
                                        <td>{u.email}</td>
                                        <td>
                                            <span className={`badge badge-${
                                                u.role === 'admin' ? 'danger' : 
                                                u.role === 'teacher' ? 'info' : 'success'
                                            }`}>
                                                {u.role}
                                            </span>
                                        </td>
                                        <td>{new Date(u.created_at).toLocaleDateString()}</td>
                                        <td>
                                            <button
                                                onClick={() => handleDeleteUser(u.user_id, u.name)}
                                                className="btn-danger btn-small"
                                                disabled={u.user_id === user?.userId}
                                            >
                                                Delete
                                            </button>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

export default AdminDashboard;
