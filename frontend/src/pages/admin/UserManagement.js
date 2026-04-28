import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { adminService } from '../../services/api';
import './Admin.css';

const UserManagement = () => {
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [selectedUser, setSelectedUser] = useState(null);
    const [history, setHistory] = useState([]);
    const [historyStats, setHistoryStats] = useState(null);

    useEffect(() => { loadUsers(); }, []);

    const loadUsers = async (searchTerm = '') => {
        try {
            const response = await adminService.getUsers({ search: searchTerm, limit: 50 });
            setUsers(response.data.users);
        } catch (error) {
            console.error('Error loading users:', error);
        } finally {
            setLoading(false);
        }
    };

    const loadHistory = async (userId) => {
        try {
            const response = await adminService.getUserHistory(userId, { limit: 30 });
            setHistory(response.data.history || []);
            setHistoryStats(response.data.stats);
        } catch (error) {
            console.error('Error loading history:', error);
        }
    };

    const handleViewHistory = (user) => {
        setSelectedUser(user);
        loadHistory(user._id);
    };

    const handleSearch = (e) => {
        e.preventDefault();
        loadUsers(search);
    };

    const formatDuration = (seconds) => {
        if (!seconds) return '0s';
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return mins > 0 ? `${mins}m ${secs}s` : `${secs}s`;
    };

    return (
        <div className="admin-page">
            <h1>👥 Quản Lý Người Dùng</h1>

            <div className="admin-nav">
                <Link to="/admin">📊 Tổng quan</Link>
                <Link to="/admin/genres">🎵 Thể loại</Link>
                <Link to="/admin/songs">🎶 Bài hát</Link>
                <Link to="/admin/users" className="active">👥 Người dùng</Link>
            </div>

            <form className="admin-search" onSubmit={handleSearch}>
                <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Tìm theo tên, email..." />
                <button type="submit" className="btn-admin primary">Tìm</button>
            </form>

            {loading ? <p>Đang tải...</p> : (
                <table className="admin-table">
                    <thead>
                        <tr>
                            <th>Tên đăng nhập</th>
                            <th>Họ tên</th>
                            <th>Email</th>
                            <th>Vai trò</th>
                            <th>Tuổi</th>
                            <th>Giới tính</th>
                            <th>Quốc gia</th>
                            <th>Thể loại yêu thích</th>
                            <th>Hành động</th>
                        </tr>
                    </thead>
                    <tbody>
                        {users.map((user) => (
                            <tr key={user._id}>
                                <td><strong>{user.username}</strong></td>
                                <td>{user.fullName || '—'}</td>
                                <td>{user.email}</td>
                                <td><span className="tag">{user.role || 'user'}</span></td>
                                <td>{user.profile?.age || '—'}</td>
                                <td>{user.profile?.gender === 'male' ? 'Nam' : user.profile?.gender === 'female' ? 'Nữ' : user.profile?.gender === 'other' ? 'Khác' : '—'}</td>
                                <td>{user.profile?.country || '—'}</td>
                                <td>{(user.preferences?.favoriteGenres || []).map(g => <span key={g} className="tag">{g}</span>)}</td>
                                <td>
                                    <button className="btn-admin primary" onClick={() => handleViewHistory(user)}>📜 Lịch sử</button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            )}

            {/* History Modal */}
            {selectedUser && (
                <div className="modal-overlay" onClick={() => setSelectedUser(null)}>
                    <div className="modal-content" onClick={(e) => e.stopPropagation()}>
                        <h2>📜 Lịch sử nghe - {selectedUser.fullName || selectedUser.username}</h2>

                        {historyStats && (
                            <div style={{ display: 'flex', gap: '1rem', marginBottom: '1rem', flexWrap: 'wrap' }}>
                                <div className="tag" style={{ padding: '0.5rem 1rem', fontSize: '0.9rem' }}>
                                    🎧 {historyStats.totalListens || 0} lượt nghe
                                </div>
                                <div className="tag" style={{ padding: '0.5rem 1rem', fontSize: '0.9rem' }}>
                                    ⏱ Tổng {formatDuration(Math.round(historyStats.totalDuration || 0))}
                                </div>
                                <div className="tag" style={{ padding: '0.5rem 1rem', fontSize: '0.9rem' }}>
                                    📊 TB {formatDuration(Math.round(historyStats.avgDuration || 0))}/lần
                                </div>
                            </div>
                        )}

                        {history.length > 0 ? (
                            <table className="admin-table">
                                <thead>
                                    <tr>
                                        <th>Bài hát</th>
                                        <th>Nghệ sĩ</th>
                                        <th>Thời gian nghe</th>
                                        <th>Nghe hết</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {history.map((item, idx) => (
                                        <tr key={idx}>
                                            <td>{item.songId?.title || 'N/A'}</td>
                                            <td>{item.songId?.artist || 'N/A'}</td>
                                            <td>{new Date(item.listenedAt).toLocaleString('vi-VN')}</td>
                                            <td>{item.completed ? '✅' : '❌'}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        ) : (
                            <p style={{ color: '#999' }}>Chưa có lịch sử nghe</p>
                        )}

                        <div className="form-actions" style={{ marginTop: '1rem' }}>
                            <button className="btn-admin" onClick={() => setSelectedUser(null)}>Đóng</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default UserManagement;
