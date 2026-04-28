import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { adminService } from '../../services/api';
import './Admin.css';

const AdminDashboard = () => {
    const [stats, setStats] = useState(null);
    const [recentListens, setRecentListens] = useState([]);
    const [topSongs, setTopSongs] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadStats();
    }, []);

    const loadStats = async () => {
        try {
            const response = await adminService.getStats();
            setStats(response.data.stats);
            setRecentListens(response.data.recentListens || []);
            setTopSongs(response.data.topSongs || []);
        } catch (error) {
            console.error('Error loading stats:', error);
        } finally {
            setLoading(false);
        }
    };

    if (loading) return <div className="admin-page"><p>Đang tải...</p></div>;

    return (
        <div className="admin-page">
            <h1>⚙ Bảng Điều Khiển Quản Trị</h1>

            <div className="admin-nav">
                <Link to="/admin" className="active">📊 Tổng quan</Link>
                <Link to="/admin/genres">🎵 Thể loại</Link>
                <Link to="/admin/songs">🎶 Bài hát</Link>
                <Link to="/admin/users">👥 Người dùng</Link>
            </div>

            {stats && (
                <div className="admin-stats">
                    <div className="stat-card">
                        <span className="stat-value">{stats.totalUsers}</span>
                        <span className="stat-label">Người dùng</span>
                    </div>
                    <div className="stat-card">
                        <span className="stat-value">{stats.totalSongs}</span>
                        <span className="stat-label">Bài hát</span>
                    </div>
                    <div className="stat-card">
                        <span className="stat-value">{stats.totalGenres}</span>
                        <span className="stat-label">Thể loại</span>
                    </div>
                    <div className="stat-card">
                        <span className="stat-value">{stats.totalListens}</span>
                        <span className="stat-label">Lượt nghe</span>
                    </div>
                    <div className="stat-card">
                        <span className="stat-value">{stats.totalRatings}</span>
                        <span className="stat-label">Đánh giá</span>
                    </div>
                </div>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem' }}>
                <div>
                    <h2>🔥 Bài hát được nghe nhiều nhất</h2>
                    <div className="admin-form">
                        {topSongs.length > 0 ? (
                            <ul className="activity-list">
                                {topSongs.map((item, idx) => (
                                    <li key={idx}>
                                        <span>
                                            <strong>{item.song?.title || 'N/A'}</strong>
                                            <br />
                                            <small style={{ color: '#999' }}>{item.song?.artist}</small>
                                        </span>
                                        <span className="tag">{item.listenCount} lượt</span>
                                    </li>
                                ))}
                            </ul>
                        ) : (
                            <p style={{ color: '#999' }}>Chưa có dữ liệu</p>
                        )}
                    </div>
                </div>

                <div>
                    <h2>🕐 Hoạt động gần đây</h2>
                    <div className="admin-form">
                        {recentListens.length > 0 ? (
                            <ul className="activity-list">
                                {recentListens.slice(0, 8).map((item, idx) => (
                                    <li key={idx}>
                                        <span>
                                            <strong>{item.userId?.username || 'N/A'}</strong> nghe{' '}
                                            <em>{item.songId?.title || 'N/A'}</em>
                                        </span>
                                        <small style={{ color: '#999' }}>
                                            {new Date(item.listenedAt).toLocaleString('vi-VN')}
                                        </small>
                                    </li>
                                ))}
                            </ul>
                        ) : (
                            <p style={{ color: '#999' }}>Chưa có dữ liệu</p>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default AdminDashboard;
