import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { recommendationService } from '../services/api';
import { useAuth } from '../context/AuthContext';
import SongGrid from '../components/SongGrid';
import './HomePage.css';

const HomePage = () => {
  const { isAuthenticated } = useAuth();
  const [trendingSongs, setTrendingSongs] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadTrendingSongs();
  }, []);

  const loadTrendingSongs = async () => {
    setLoading(true);
    try {
      const response = await recommendationService.getTrendingRecommendations(20);
      setTrendingSongs(response.data);
    } catch (error) {
      console.error('Error loading trending songs:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="home-page">
      <div className="hero-section">
        <div className="hero-content">
          <h1>🎵 MusicHub</h1>
          <p>Khám phá âm nhạc mới dựa trên sở thích cá nhân của bạn</p>
          <div className="hero-buttons">
            <Link to="/search" className="btn-primary">
              Bắt đầu tìm kiếm
            </Link>
            {isAuthenticated ? (
              <Link to="/recommendations" className="btn-secondary">
                🎯 Gợi ý cho tôi
              </Link>
            ) : (
              <Link to="/register" className="btn-secondary">
                Đăng ký ngay
              </Link>
            )}
          </div>
        </div>
      </div>

      <div className="features-section">
        <h2>✨ Tính năng chính</h2>
        <div className="features-grid">
          <Link to="/recommendations" className="feature-card feature-card-link">
            <span className="feature-icon">🎯</span>
            <h3>Gợi ý cá nhân</h3>
            <p>Nhận gợi ý bài hát dựa trên sở thích và lịch sử nghe nhạc của bạn</p>
          </Link>
          <Link to="/search" className="feature-card feature-card-link">
            <span className="feature-icon">🔍</span>
            <h3>Tìm kiếm nâng cao</h3>
            <p>Tìm kiếm bài hát theo tên, nghệ sĩ và thể loại nhạc</p>
          </Link>
          <Link to="/browse" className="feature-card feature-card-link">
            <span className="feature-icon">🎵</span>
            <h3>Thể loại nhạc</h3>
            <p>Duyệt và nghe nhạc theo từng thể loại yêu thích</p>
          </Link>
          <Link to="/profile" className="feature-card feature-card-link">
            <span className="feature-icon">👤</span>
            <h3>Hồ sơ của tôi</h3>
            <p>Cập nhật sở thích, xem lịch sử nghe và nhận gợi ý chính xác hơn</p>
          </Link>
        </div>
      </div>

      <div className="trending-section">
        <h2>🔥 Bài hát nổi bật</h2>
        <SongGrid songs={trendingSongs} isLoading={loading} />
      </div>
    </div>
  );
};

export default HomePage;
