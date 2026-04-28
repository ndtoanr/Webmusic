import React, { useState, useEffect } from 'react';
import { recommendationService } from '../services/api';
import { useAuth } from '../context/AuthContext';
import SongGrid from '../components/SongGrid';
import './RecommendationsPage.css';

const RecommendationsPage = () => {
  const { isAuthenticated } = useAuth();
  const [recommendations, setRecommendations] = useState([]);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('smart');
  const [error, setError] = useState('');
  const [userStatus, setUserStatus] = useState(null);

  useEffect(() => {
    if (isAuthenticated) {
      loadUserStatus();
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (isAuthenticated && userStatus) {
      loadRecommendations(activeTab);
    }
  }, [activeTab, isAuthenticated, userStatus]);

  const loadUserStatus = async () => {
    try {
      const res = await recommendationService.getUserStatus();
      setUserStatus(res.data);
    } catch (err) {
      console.error('Error loading user status:', err);
      // Fallback: cho phép tất cả tabs
      setUserStatus({
        hasProfile: true, hasPreferences: true, hasGenres: true,
        hasArtists: true, hasHistory: true, hasRatings: true,
        hasEnoughForHabits: true, historyCount: 0, habitsMinSongs: 5,
      });
    }
  };

  const loadRecommendations = async (type) => {
    setLoading(true);
    setError('');
    try {
      let response;
      switch (type) {
        case 'demographic':
          response = await recommendationService.getDemographicRecommendations(20);
          break;
        case 'behavior':
          response = await recommendationService.getBehaviorRecommendations(20);
          break;
        case 'collaborative':
          response = await recommendationService.getCollaborativeRecommendations(20);
          break;
        case 'genres':
          response = await recommendationService.getGenreBasedRecommendations(20);
          break;
        case 'trending':
          response = await recommendationService.getTrendingRecommendations(20);
          break;
        default:
          response = await recommendationService.getSmartRecommendations(20);
      }
      const data = response.data || [];
      setRecommendations(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Error loading recommendations:', err);
      setError('Không thể tải gợi ý. Vui lòng thử lại.');
      setRecommendations([]);
    } finally {
      setLoading(false);
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="page-container">
        <h2>Vui lòng đăng nhập để xem gợi ý cá nhân</h2>
      </div>
    );
  }

  // Định nghĩa tabs với điều kiện hiển thị
  const allTabs = [
    {
      key: 'smart', label: '🧠 Thông minh',
      desc: 'Tự chọn phương pháp phù hợp nhất (kết hợp tất cả)',
      available: true, // Luôn hiện
    },
    {
      key: 'demographic', label: '👤 Theo hồ sơ',
      desc: 'Dựa trên thể loại và ca sĩ yêu thích trong hồ sơ',
      available: userStatus?.hasPreferences,
      requireMsg: 'Cần cập nhật thể loại/ca sĩ yêu thích trong Hồ sơ',
    },
    {
      key: 'behavior', label: '📊 Lịch Sử',
      desc: `Dựa trên lịch sử nghe nhạc (đã nghe ${userStatus?.historyCount || 0} bài)`,
      available: userStatus?.hasHistory,
      requireMsg: 'Cần nghe ít nhất 1 bài nhạc trên hệ thống',
    },
    {
      key: 'trending', label: '🔥 Xu hướng',
      desc: 'Bài hát phổ biến nhất hiện tại',
      available: true, // Luôn hiện
    },
    {
      key: 'genres', label: '🎵 Thể loại',
      desc: 'Theo thể loại yêu thích của bạn',
      available: userStatus?.hasGenres,
      requireMsg: 'Cần chọn thể loại yêu thích trong Hồ sơ',
    },
    {
      key: 'collaborative', label: '👥 Tương tự',
      desc: 'Từ người dùng có gu âm nhạc giống bạn',
      available: userStatus?.hasRatings,
      requireMsg: 'Cần đánh giá ⭐ ít nhất 1 bài hát',
    },
  ];

  const availableTabs = allTabs.filter(t => t.available);
  const lockedTabs = allTabs.filter(t => !t.available);
  const currentTab = allTabs.find(t => t.key === activeTab);

  return (
    <div className="recommendations-page">
      <div className="page-header">
        <h1>🎵 Gợi ý dành riêng cho bạn</h1>
        <p>Khám phá các bài hát mới dựa trên sở thích của bạn</p>
      </div>

      {/* Available tabs */}
      <div className="recommendation-tabs">
        {availableTabs.map(tab => (
          <button
            key={tab.key}
            className={`tab ${activeTab === tab.key ? 'active' : ''}`}
            onClick={() => setActiveTab(tab.key)}
            title={tab.desc}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Locked tabs info */}
      {lockedTabs.length > 0 && (
        <div style={{
          display: 'flex', flexWrap: 'wrap', gap: '0.5rem',
          justifyContent: 'center', marginTop: '0.3rem',
        }}>
          {lockedTabs.map(tab => (
            <span
              key={tab.key}
              title={tab.requireMsg}
              style={{
                padding: '0.3rem 0.8rem', borderRadius: '20px',
                background: '#f0f0f0', color: '#aaa', fontSize: '0.8rem',
                cursor: 'not-allowed', border: '1px dashed #ccc',
              }}
            >
              🔒 {tab.label}
            </span>
          ))}
        </div>
      )}

      <div className="tab-description">
        <p>{currentTab?.desc}</p>
      </div>

      {/* User status info */}
      {userStatus && (
        <div style={{
          display: 'flex', gap: '0.6rem', justifyContent: 'center',
          marginBottom: '0.5rem', flexWrap: 'wrap',
        }}>
          <span style={{
            fontSize: '0.75rem', padding: '0.2rem 0.6rem',
            borderRadius: '12px', background: userStatus.hasPreferences ? '#e8f5e9' : '#fff3e0',
            color: userStatus.hasPreferences ? '#2e7d32' : '#ef6c00',
          }}>
            {userStatus.hasPreferences ? '✅' : '⚠️'} Sở thích
          </span>
          <span style={{
            fontSize: '0.75rem', padding: '0.2rem 0.6rem',
            borderRadius: '12px', background: userStatus.hasHistory ? '#e8f5e9' : '#fff3e0',
            color: userStatus.hasHistory ? '#2e7d32' : '#ef6c00',
          }}>
            {userStatus.hasHistory ? '✅' : '⚠️'} Lịch sử ({userStatus.historyCount} bài)
          </span>
          <span style={{
            fontSize: '0.75rem', padding: '0.2rem 0.6rem',
            borderRadius: '12px', background: userStatus.hasEnoughForHabits ? '#e8f5e9' : '#fff3e0',
            color: userStatus.hasEnoughForHabits ? '#2e7d32' : '#ef6c00',
          }}>
            {userStatus.hasEnoughForHabits ? '✅' : '⚠️'} AI Thói quen (cần {userStatus.habitsMinSongs}+ bài)
          </span>
        </div>
      )}

      {error && (
        <div className="rec-message">
          <p>⚠️ {error}</p>
        </div>
      )}

      {!loading && recommendations.length === 0 && !error && (
        <div className="rec-message">
          <p>📭 Chưa có gợi ý nào cho tab này.</p>
          <p style={{ marginTop: '0.5rem' }}>
            <a href="/profile" style={{ color: '#667eea', fontWeight: 600 }}>👉 Cập nhật hồ sơ</a>
            {' | '}
            <a href="/browse" style={{ color: '#667eea', fontWeight: 600 }}>🎵 Duyệt & nghe nhạc</a>
          </p>
        </div>
      )}

      <SongGrid songs={recommendations} isLoading={loading} />
    </div>
  );
};

export default RecommendationsPage;
