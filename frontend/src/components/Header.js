import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import './Header.css';

const Header = () => {
  const { user, logout, isAuthenticated, isAdmin } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <header className="header">
      <div className="header-container">
        <Link to="/" className="logo">
          <span className="logo-icon">♪</span>
          <span className="logo-text">MusicHub</span>
        </Link>

        <nav className="nav-links">
          <Link to="/" className="nav-link">
            Trang chủ
          </Link>
          <Link to="/search" className="nav-link">
            Tìm kiếm
          </Link>
          <Link to="/browse" className="nav-link">
            Thể loại
          </Link>
          {isAuthenticated && (
            <>
              <Link to="/recommendations" className="nav-link">
                Gợi ý
              </Link>
              <Link to="/profile" className="nav-link">
                Hồ sơ
              </Link>
            </>
          )}
          {isAdmin && (
            <Link to="/admin" className="nav-link nav-link-admin">
              ⚙ Quản trị
            </Link>
          )}
        </nav>

        <div className="header-actions">
          {isAuthenticated ? (
            <div className="user-menu">
              <span className="user-name">
                {isAdmin && <span className="admin-badge">Admin</span>}
                {user?.fullName || user?.username}
              </span>
              <button onClick={handleLogout} className="btn-logout">
                Đăng xuất
              </button>
            </div>
          ) : (
            <div className="auth-buttons">
              <Link to="/login" className="btn-login">
                Đăng nhập
              </Link>
              <Link to="/register" className="btn-register">
                Đăng ký
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default Header;
