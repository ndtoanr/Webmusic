import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { adminService } from '../../services/api';
import './Admin.css';

const API_BASE = process.env.REACT_APP_API_URL?.replace('/api', '') || 'http://localhost:5000';

const SongManagement = () => {
    const [songs, setSongs] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [showForm, setShowForm] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [audioFile, setAudioFile] = useState(null);
    const [coverFile, setCoverFile] = useState(null);
    const [coverPreview, setCoverPreview] = useState('');
    const [availableGenres, setAvailableGenres] = useState([]);
    const [selectedGenres, setSelectedGenres] = useState([]);
    const [formData, setFormData] = useState({
        title: '', artist: '', album: '', duration: '',
        mood: '', popularity: '50',
    });

    useEffect(() => { loadSongs(); loadGenres(); }, []);

    const loadGenres = async () => {
        try {
            const response = await adminService.getGenres();
            setAvailableGenres(response.data || []);
        } catch (error) {
            console.error('Error loading genres:', error);
        }
    };

    const toggleGenre = (genreName) => {
        setSelectedGenres(prev =>
            prev.includes(genreName)
                ? prev.filter(g => g !== genreName)
                : [...prev, genreName]
        );
    };

    const loadSongs = async (searchTerm = '') => {
        try {
            const response = await adminService.getSongs({ search: searchTerm, limit: 50 });
            setSongs(response.data.songs);
        } catch (error) {
            console.error('Error loading songs:', error);
        } finally {
            setLoading(false);
        }
    };

    const resetForm = () => {
        setFormData({ title: '', artist: '', album: '', duration: '', mood: '', popularity: '50' });
        setSelectedGenres([]);
        setAudioFile(null);
        setCoverFile(null);
        setCoverPreview('');
        setEditingId(null);
        setShowForm(false);
    };

    const handleCoverChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            setCoverFile(file);
            const reader = new FileReader();
            reader.onloadend = () => setCoverPreview(reader.result);
            reader.readAsDataURL(file);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            const data = new FormData();
            data.append('title', formData.title);
            data.append('artist', formData.artist);
            data.append('album', formData.album);
            if (formData.duration) data.append('duration', formData.duration);
            if (selectedGenres.length > 0) data.append('genre', JSON.stringify(selectedGenres));
            if (formData.mood) data.append('mood', JSON.stringify(formData.mood.split(',').map(m => m.trim())));
            data.append('popularity', formData.popularity);
            if (audioFile) data.append('audio', audioFile);
            if (coverFile) data.append('cover', coverFile);

            if (editingId) {
                await adminService.updateSong(editingId, data);
            } else {
                await adminService.createSong(data);
            }
            loadSongs();
            resetForm();
        } catch (error) {
            alert(error.response?.data?.message || 'Lỗi xử lý');
        }
    };

    const handleEdit = (song) => {
        setFormData({
            title: song.title, artist: song.artist, album: song.album || '',
            duration: song.duration || '',
            mood: (song.mood || []).join(', '), popularity: song.popularity || '50',
        });
        setSelectedGenres(song.genre || []);
        setCoverPreview(song.coverImage ? `${API_BASE}${song.coverImage}` : '');
        setCoverFile(null);
        setEditingId(song._id);
        setShowForm(true);
        setTimeout(() => window.scrollTo({ top: 200, behavior: 'smooth' }), 100);
    };

    const handleDelete = async (id) => {
        if (!window.confirm('Xóa bài hát này? Dữ liệu đánh giá và lịch sử nghe cũng sẽ bị xóa.')) return;
        try {
            await adminService.deleteSong(id);
            loadSongs();
        } catch (error) {
            alert('Lỗi khi xóa');
        }
    };

    const handleSearch = (e) => {
        e.preventDefault();
        loadSongs(search);
    };

    return (
        <div className="admin-page">
            <h1>🎶 Quản Lý Bài Hát</h1>

            <div className="admin-nav">
                <Link to="/admin">📊 Tổng quan</Link>
                <Link to="/admin/genres">🎵 Thể loại</Link>
                <Link to="/admin/songs" className="active">🎶 Bài hát</Link>
                <Link to="/admin/users">👥 Người dùng</Link>
                <Link to="/admin/features">🧠 Features AI</Link>
            </div>

            <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem' }}>
                <button className="btn-admin primary" onClick={() => setShowForm(!showForm)}>
                    {showForm ? '✕ Đóng' : '+ Thêm bài hát'}
                </button>
            </div>

            {showForm && (
                <form className="admin-form" onSubmit={handleSubmit}>
                    <div className="form-row">
                        <div className="form-group">
                            <label>Tên bài hát *</label>
                            <input value={formData.title} onChange={(e) => setFormData({ ...formData, title: e.target.value })} required />
                        </div>
                        <div className="form-group">
                            <label>Nghệ sĩ *</label>
                            <input value={formData.artist} onChange={(e) => setFormData({ ...formData, artist: e.target.value })} required />
                        </div>
                        <div className="form-group">
                            <label>Album</label>
                            <input value={formData.album} onChange={(e) => setFormData({ ...formData, album: e.target.value })} />
                        </div>
                    </div>
                    <div className="form-row">
                        <div className="form-group">
                            <label>Thời lượng (giây)</label>
                            <input type="number" value={formData.duration} onChange={(e) => setFormData({ ...formData, duration: e.target.value })} />
                        </div>
                        <div className="form-group">
                            <label>Thể loại (chọn nhiều)</label>
                            <div className="genre-select-grid">
                                {availableGenres.length > 0 ? availableGenres.map(g => (
                                    <label key={g._id || g.name} className={`genre-chip ${selectedGenres.includes(g.name) ? 'selected' : ''}`}>
                                        <input
                                            type="checkbox"
                                            checked={selectedGenres.includes(g.name)}
                                            onChange={() => toggleGenre(g.name)}
                                            style={{ display: 'none' }}
                                        />
                                        {g.icon} {g.displayName}
                                    </label>
                                )) : <span style={{ color: '#999', fontSize: '0.85rem' }}>Chưa có thể loại. Tạo trong mục Quản lý Thể loại.</span>}
                            </div>
                        </div>
                        <div className="form-group">
                            <label>Tâm trạng (phân cách bằng dấu phẩy)</label>
                            <input value={formData.mood} onChange={(e) => setFormData({ ...formData, mood: e.target.value })} placeholder="happy, energetic" />
                        </div>
                    </div>
                    <div className="form-row">
                        <div className="form-group">
                            <label>Độ phổ biến (0-100)</label>
                            <input type="number" min="0" max="100" value={formData.popularity} onChange={(e) => setFormData({ ...formData, popularity: e.target.value })} />
                        </div>
                        <div className="form-group">
                            <label>File nhạc (mp3, wav, m4a, flac, aac, webm)</label>
                            <input type="file" accept="audio/*" onChange={(e) => setAudioFile(e.target.files[0])} />
                        </div>
                        <div className="form-group">
                            <label>🖼 Ảnh bìa (jpg, png, webp)</label>
                            <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handleCoverChange} />
                            {coverPreview && (
                                <div className="cover-preview" style={{ marginTop: '0.5rem' }}>
                                    <img src={coverPreview} alt="Cover preview" style={{ width: '80px', height: '80px', objectFit: 'cover', borderRadius: '8px', border: '2px solid #555' }} />
                                </div>
                            )}
                        </div>
                    </div>
                    <div className="form-actions">
                        <button type="submit" className="btn-admin primary">{editingId ? 'Cập nhật' : 'Thêm mới'}</button>
                        <button type="button" className="btn-admin" onClick={resetForm}>Hủy</button>
                    </div>
                </form>
            )}

            <form className="admin-search" onSubmit={handleSearch}>
                <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Tìm theo tên bài hát hoặc nghệ sĩ..." />
                <button type="submit" className="btn-admin primary">Tìm</button>
            </form>

            {loading ? <p>Đang tải...</p> : (
                <table className="admin-table">
                    <thead>
                        <tr>
                            <th>Ảnh</th>
                            <th>Tên bài hát</th>
                            <th>Nghệ sĩ</th>
                            <th>Thể loại</th>
                            <th>Thời lượng</th>
                            <th>Phổ biến</th>
                            <th>Audio</th>
                            <th>Hành động</th>
                        </tr>
                    </thead>
                    <tbody>
                        {songs.map((song) => (
                            <tr key={song._id}>
                                <td>
                                    {song.coverImage ? (
                                        <img src={`${API_BASE}${song.coverImage}`} alt={song.title} style={{ width: '40px', height: '40px', objectFit: 'cover', borderRadius: '6px' }} />
                                    ) : (
                                        <span style={{ fontSize: '1.5rem' }}>♪</span>
                                    )}
                                </td>
                                <td><strong>{song.title}</strong></td>
                                <td>{song.artist}</td>
                                <td>{(song.genre || []).map(g => <span key={g} className="tag">{g}</span>)}</td>
                                <td>{song.duration ? `${Math.floor(song.duration / 60)}:${String(song.duration % 60).padStart(2, '0')}` : '—'}</td>
                                <td>{song.popularity || 0}%</td>
                                <td>{song.audioUrl ? '✅' : '❌'}</td>
                                <td className="actions-cell">
                                    <button className="btn-admin primary" onClick={(e) => { e.stopPropagation(); handleEdit(song); }}>✏ Sửa</button>
                                    <button className="btn-admin danger" onClick={(e) => { e.stopPropagation(); handleDelete(song._id); }}>🗑 Xóa</button>
                                </td>
                            </tr>
                        ))}
                        {songs.length === 0 && (
                            <tr><td colSpan={8} style={{ textAlign: 'center', color: '#999' }}>Không có bài hát nào</td></tr>
                        )}
                    </tbody>
                </table>
            )}
        </div>
    );
};

export default SongManagement;
