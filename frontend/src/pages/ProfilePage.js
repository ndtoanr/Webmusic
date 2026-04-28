import React, { useState, useEffect } from 'react';
import { userService, songService, listeningService } from '../services/api';
import { useAuth } from '../context/AuthContext';
import './ProfilePage.css';

const ProfilePage = () => {
  const { user, refreshUser } = useAuth();
  const [profile, setProfile] = useState(null);
  const [editing, setEditing] = useState(false);
  const [editingPersonal, setEditingPersonal] = useState(false);
  const [genres, setGenres] = useState([]);
  const [history, setHistory] = useState([]);
  const [formData, setFormData] = useState({
    fullName: '',
    favoriteGenres: [],
    favoriteArtists: '',
  });
  const [personalData, setPersonalData] = useState({
    age: '', gender: '', occupation: '', country: '',
  });

  useEffect(() => {
    loadProfile();
    loadGenres();
    loadHistory();
  }, []);

  const loadProfile = async () => {
    try {
      const response = await userService.getProfile();
      setProfile(response.data);
      setFormData({
        fullName: response.data.fullName || '',
        favoriteGenres: response.data.preferences?.favoriteGenres || [],
        favoriteArtists: (response.data.preferences?.favoriteArtists || []).join(', '),
      });
      setPersonalData({
        age: response.data.profile?.age || '',
        gender: response.data.profile?.gender || '',
        occupation: response.data.profile?.occupation || '',
        country: response.data.profile?.country || '',
      });
    } catch (error) {
      console.error('Error loading profile:', error);
    }
  };

  const loadGenres = async () => {
    try {
      const response = await songService.getGenres();
      setGenres(response.data.genres);
    } catch (error) {
      console.error('Error loading genres:', error);
    }
  };

  const loadHistory = async () => {
    try {
      const response = await listeningService.getHistory({ limit: 10 });
      setHistory(response.data.history || []);
    } catch (error) {
      console.error('Error loading history:', error);
    }
  };

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    try {
      await userService.updateProfile({ fullName: formData.fullName });

      if (formData.favoriteGenres.length > 0) {
        await userService.updateGenrePreferences(formData.favoriteGenres);
      }

      const artists = formData.favoriteArtists
        .split(',')
        .map(a => a.trim())
        .filter(a => a);
      if (artists.length > 0) {
        await userService.updateArtistPreferences(artists);
      }

      loadProfile();
      refreshUser();
      setEditing(false);
    } catch (error) {
      console.error('Error updating profile:', error);
    }
  };

  const handleUpdatePersonal = async (e) => {
    e.preventDefault();
    try {
      await userService.updatePersonalProfile({
        age: personalData.age ? Number(personalData.age) : null,
        gender: personalData.gender || null,
        occupation: personalData.occupation || null,
        country: personalData.country || null,
      });
      loadProfile();
      refreshUser();
      setEditingPersonal(false);
    } catch (error) {
      console.error('Error updating personal info:', error);
    }
  };

  const toggleGenre = (genre) => {
    setFormData((prev) => {
      const g = prev.favoriteGenres.includes(genre)
        ? prev.favoriteGenres.filter((x) => x !== genre)
        : [...prev.favoriteGenres, genre];
      return { ...prev, favoriteGenres: g };
    });
  };

  if (!profile) {
    return <div className="loading">Đang tải...</div>;
  }

  return (
    <div className="profile-page">
      <div className="profile-header">
        <h1>Hồ sơ của tôi</h1>
      </div>

      <div className="profile-container">
        {/* Personal Info - NEW */}
        <div className="profile-section">
          <h2>📋 Thông tin cá nhân</h2>
          <p className="section-note">Cung cấp thông tin để nhận gợi ý nhạc phù hợp hơn</p>
          {!editingPersonal ? (
            <div className="profile-info">
              <div className="info-grid">
                <div className="info-field">
                  <label>Tên đăng nhập</label>
                  <p>{profile.username}</p>
                </div>
                <div className="info-field">
                  <label>Email</label>
                  <p>{profile.email}</p>
                </div>
                <div className="info-field">
                  <label>Họ và tên</label>
                  <p>{profile.fullName || 'Chưa cập nhật'}</p>
                </div>
                <div className="info-field">
                  <label>Tuổi</label>
                  <p>{profile.profile?.age || 'Chưa cập nhật'}</p>
                </div>
                <div className="info-field">
                  <label>Giới tính</label>
                  <p>{profile.profile?.gender === 'male' ? 'Nam' : profile.profile?.gender === 'female' ? 'Nữ' : profile.profile?.gender === 'other' ? 'Khác' : 'Chưa cập nhật'}</p>
                </div>
                <div className="info-field">
                  <label>Nghề nghiệp</label>
                  <p>{profile.profile?.occupation || 'Chưa cập nhật'}</p>
                </div>
                <div className="info-field">
                  <label>Quốc gia</label>
                  <p>{profile.profile?.country || 'Chưa cập nhật'}</p>
                </div>
              </div>
              <button onClick={() => setEditingPersonal(true)} className="btn-edit">
                Chỉnh sửa thông tin cá nhân
              </button>
            </div>
          ) : (
            <form onSubmit={handleUpdatePersonal} className="edit-form">
              <div className="form-row">
                <div className="form-group">
                  <label>Tuổi</label>
                  <input type="number" min="1" max="120" value={personalData.age}
                    onChange={(e) => setPersonalData({ ...personalData, age: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>Giới tính</label>
                  <select value={personalData.gender}
                    onChange={(e) => setPersonalData({ ...personalData, gender: e.target.value })}>
                    <option value="">-- Chọn --</option>
                    <option value="male">Nam</option>
                    <option value="female">Nữ</option>
                    <option value="other">Khác</option>
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Nghề nghiệp</label>
                  <input value={personalData.occupation}
                    onChange={(e) => setPersonalData({ ...personalData, occupation: e.target.value })} placeholder="Sinh viên, Kỹ sư..." />
                </div>
                <div className="form-group">
                  <label>Quốc gia</label>
                  <input value={personalData.country}
                    onChange={(e) => setPersonalData({ ...personalData, country: e.target.value })} placeholder="Việt Nam" />
                </div>
              </div>
              <div className="form-actions">
                <button type="submit" className="btn-save">Lưu</button>
                <button type="button" onClick={() => setEditingPersonal(false)} className="btn-cancel">Hủy</button>
              </div>
            </form>
          )}
        </div>

        {/* Music Preferences */}
        <div className="profile-section">
          <h2>🎵 Sở thích âm nhạc</h2>
          {!editing ? (
            <div className="profile-info">
              <div className="preferences-box">
                <div>
                  <h3>Thể loại yêu thích</h3>
                  <div className="genre-tags">
                    {(profile.preferences?.favoriteGenres || []).length > 0
                      ? profile.preferences.favoriteGenres.map((g) => <span key={g} className="tag">{g}</span>)
                      : <p className="empty-text">Chưa có. Hãy chỉnh sửa để hệ thống gợi ý tốt hơn!</p>}
                  </div>
                </div>
                <div style={{ marginTop: '1rem' }}>
                  <h3>Ca sĩ yêu thích</h3>
                  <div className="genre-tags">
                    {(profile.preferences?.favoriteArtists || []).length > 0
                      ? profile.preferences.favoriteArtists.map((a) => <span key={a} className="tag">{a}</span>)
                      : <p className="empty-text">Chưa có</p>}
                  </div>
                </div>
              </div>
              <button onClick={() => setEditing(true)} className="btn-edit">
                Chỉnh sửa sở thích
              </button>
            </div>
          ) : (
            <form onSubmit={handleUpdateProfile} className="edit-form">
              <div className="form-group">
                <label>Họ và tên</label>
                <input type="text" value={formData.fullName}
                  onChange={(e) => setFormData({ ...formData, fullName: e.target.value })} />
              </div>
              <div className="form-group">
                <label>
                  Ca sĩ yêu thích
                  <small style={{ fontWeight: 'normal', color: '#999' }}> (phân cách bằng dấu phẩy)</small>
                </label>
                <input type="text" value={formData.favoriteArtists}
                  onChange={(e) => setFormData({ ...formData, favoriteArtists: e.target.value })}
                  placeholder="Ed Sheeran, Sơn Tùng MTP, Taylor Swift..." />
              </div>
              <div className="form-group">
                <label>Thể loại nhạc yêu thích</label>
                <div className="genre-list">
                  {genres.map((genre) => (
                    <label key={genre} className="genre-checkbox">
                      <input type="checkbox" checked={formData.favoriteGenres.includes(genre)}
                        onChange={() => toggleGenre(genre)} />
                      <span>{genre}</span>
                    </label>
                  ))}
                </div>
              </div>
              <div className="form-actions">
                <button type="submit" className="btn-save">Lưu</button>
                <button type="button" onClick={() => setEditing(false)} className="btn-cancel">Hủy</button>
              </div>
            </form>
          )}
        </div>

        {/* Statistics */}
        <div className="profile-section">
          <h2>📊 Thống kê</h2>
          <div className="stats-grid">
            <div className="stat-card">
              <span className="stat-value">{(profile.preferences?.favoriteSongs || []).length}</span>
              <span className="stat-label">Bài hát yêu thích</span>
            </div>
            <div className="stat-card">
              <span className="stat-value">{(profile.preferences?.favoriteGenres || []).length}</span>
              <span className="stat-label">Thể loại yêu thích</span>
            </div>
            <div className="stat-card">
              <span className="stat-value">{(profile.preferences?.favoriteArtists || []).length}</span>
              <span className="stat-label">Ca sĩ yêu thích</span>
            </div>
          </div>
        </div>

        {/* Listening History */}
        <div className="profile-section">
          <h2>🎧 Lịch sử nghe gần đây</h2>
          {history.length > 0 ? (
            <div className="history-list">
              {history.map((item, idx) => (
                <div key={idx} className="history-item">
                  <div>
                    <strong>{item.songId?.title || 'N/A'}</strong>
                    <span className="history-artist"> — {item.songId?.artist || 'N/A'}</span>
                  </div>
                  <small className="history-time">
                    {new Date(item.listenedAt).toLocaleString('vi-VN')}
                  </small>
                </div>
              ))}
            </div>
          ) : (
            <p className="empty-text">Chưa có lịch sử nghe. Hãy phát nhạc để hệ thống ghi nhận!</p>
          )}
        </div>
      </div>
    </div>
  );
};

export default ProfilePage;
