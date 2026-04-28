import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { adminService } from '../../services/api';
import './Admin.css';

const GenreManagement = () => {
    const [genres, setGenres] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [formData, setFormData] = useState({
        name: '', displayName: '', description: '', icon: '🎵',
    });

    useEffect(() => {
        loadGenres();
    }, []);

    const loadGenres = async () => {
        try {
            const response = await adminService.getGenres();
            setGenres(response.data);
        } catch (error) {
            console.error('Error loading genres:', error);
        } finally {
            setLoading(false);
        }
    };

    const resetForm = () => {
        setFormData({ name: '', displayName: '', description: '', icon: '🎵' });
        setEditingId(null);
        setShowForm(false);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            if (editingId) {
                await adminService.updateGenre(editingId, formData);
            } else {
                await adminService.createGenre(formData);
            }
            loadGenres();
            resetForm();
        } catch (error) {
            alert(error.response?.data?.message || 'Lỗi xử lý');
        }
    };

    const handleEdit = (genre) => {
        setFormData({
            name: genre.name,
            displayName: genre.displayName,
            description: genre.description || '',
            icon: genre.icon || '🎵',
        });
        setEditingId(genre._id);
        setShowForm(true);
    };

    const handleDelete = async (id) => {
        if (!window.confirm('Bạn có chắc muốn xóa thể loại này?')) return;
        try {
            await adminService.deleteGenre(id);
            loadGenres();
        } catch (error) {
            alert('Lỗi khi xóa');
        }
    };

    return (
        <div className="admin-page">
            <h1>🎵 Quản Lý Thể Loại Nhạc</h1>

            <div className="admin-nav">
                <Link to="/admin">📊 Tổng quan</Link>
                <Link to="/admin/genres" className="active">🎵 Thể loại</Link>
                <Link to="/admin/songs">🎶 Bài hát</Link>
                <Link to="/admin/users">👥 Người dùng</Link>
                <Link to="/admin/features">🧠 Features AI</Link>
            </div>

            <button className="btn-admin primary" onClick={() => setShowForm(!showForm)} style={{ marginBottom: '1rem' }}>
                {showForm ? '✕ Đóng' : '+ Thêm thể loại'}
            </button>

            {showForm && (
                <form className="admin-form" onSubmit={handleSubmit}>
                    <div className="form-row">
                        <div className="form-group">
                            <label>Tên (ID)</label>
                            <input
                                value={formData.name}
                                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                placeholder="pop, rock, jazz..."
                                required
                                disabled={!!editingId}
                            />
                        </div>
                        <div className="form-group">
                            <label>Tên hiển thị</label>
                            <input
                                value={formData.displayName}
                                onChange={(e) => setFormData({ ...formData, displayName: e.target.value })}
                                placeholder="Pop, Rock, Jazz..."
                                required
                            />
                        </div>
                        <div className="form-group">
                            <label>Icon</label>
                            <input
                                value={formData.icon}
                                onChange={(e) => setFormData({ ...formData, icon: e.target.value })}
                                placeholder="🎵"
                            />
                        </div>
                    </div>
                    <div className="form-group">
                        <label>Mô tả</label>
                        <textarea
                            value={formData.description}
                            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                            placeholder="Mô tả thể loại..."
                            rows={2}
                        />
                    </div>
                    <div className="form-actions">
                        <button type="submit" className="btn-admin primary">
                            {editingId ? 'Cập nhật' : 'Thêm mới'}
                        </button>
                        <button type="button" className="btn-admin" onClick={resetForm}>Hủy</button>
                    </div>
                </form>
            )}

            {loading ? (
                <p>Đang tải...</p>
            ) : (
                <table className="admin-table">
                    <thead>
                        <tr>
                            <th>Icon</th>
                            <th>Tên</th>
                            <th>Tên hiển thị</th>
                            <th>Mô tả</th>
                            <th>Trạng thái</th>
                            <th>Hành động</th>
                        </tr>
                    </thead>
                    <tbody>
                        {genres.map((genre) => (
                            <tr key={genre._id}>
                                <td>{genre.icon}</td>
                                <td><span className="tag">{genre.name}</span></td>
                                <td>{genre.displayName}</td>
                                <td>{genre.description || '—'}</td>
                                <td>{genre.isActive ? '✅ Hoạt động' : '❌ Ẩn'}</td>
                                <td className="actions-cell">
                                    <button className="btn-admin primary" onClick={() => handleEdit(genre)}>Sửa</button>
                                    <button className="btn-admin danger" onClick={() => handleDelete(genre._id)}>Xóa</button>
                                </td>
                            </tr>
                        ))}
                        {genres.length === 0 && (
                            <tr><td colSpan={6} style={{ textAlign: 'center', color: '#999' }}>Chưa có thể loại nào</td></tr>
                        )}
                    </tbody>
                </table>
            )}
        </div>
    );
};

export default GenreManagement;
