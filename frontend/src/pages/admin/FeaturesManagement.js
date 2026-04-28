import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { adminService } from '../../services/api';
import './Admin.css';

const FEATURE_LABELS = {
    danceability: { label: 'Dễ nhảy', icon: '💃', color: '#ff6b6b' },
    energy: { label: 'Năng lượng', icon: '⚡', color: '#ffa502' },
    acousticness: { label: 'Acoustic', icon: '🎸', color: '#2ed573' },
    instrumentalness: { label: 'Nhạc không lời', icon: '🎼', color: '#1e90ff' },
    liveness: { label: 'Thu live', icon: '🎤', color: '#a55eea' },
    valence: { label: 'Cảm xúc +', icon: '😊', color: '#ff7eb3' },
};

const FeatureBar = ({ name, value, meta }) => {
    const percent = Math.round((value || 0) * 100);
    return (
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.3rem' }}>
            <span style={{ width: '2rem', textAlign: 'center' }}>{meta.icon}</span>
            <span style={{ width: '7rem', fontSize: '0.8rem', color: '#555' }}>{meta.label}</span>
            <div style={{ flex: 1, background: '#eee', borderRadius: '8px', height: '14px', overflow: 'hidden' }}>
                <div style={{
                    width: `${percent}%`, height: '100%',
                    background: `linear-gradient(90deg, ${meta.color}88, ${meta.color})`,
                    borderRadius: '8px', transition: 'width 0.5s ease',
                }} />
            </div>
            <span style={{ width: '3rem', fontSize: '0.8rem', fontWeight: 700, color: meta.color, textAlign: 'right' }}>
                {percent}%
            </span>
        </div>
    );
};

const FeaturesManagement = () => {
    const [overview, setOverview] = useState(null);
    const [generating, setGenerating] = useState(false);
    const [result, setResult] = useState(null);
    const [loading, setLoading] = useState(true);
    const [expandedSong, setExpandedSong] = useState(null);
    const [userHabits, setUserHabits] = useState(null);
    const [habitsLoading, setHabitsLoading] = useState(false);
    const [expandedUser, setExpandedUser] = useState(null);

    useEffect(() => { loadOverview(); loadUserHabits(); }, []);

    const loadOverview = async () => {
        setLoading(true);
        try {
            const res = await adminService.getFeaturesOverview();
            setOverview(res.data);
        } catch (err) {
            console.error('Error loading features overview:', err);
        } finally {
            setLoading(false);
        }
    };

    const loadUserHabits = async () => {
        setHabitsLoading(true);
        try {
            const res = await adminService.getUserHabits();
            setUserHabits(res.data);
        } catch (err) {
            console.error('Error loading user habits:', err);
        } finally {
            setHabitsLoading(false);
        }
    };

    const handleGenerate = async (overwrite = false) => {
        setGenerating(true);
        setResult(null);
        try {
            const res = await adminService.generateFeatures(overwrite);
            setResult(res.data);
            loadOverview();
        } catch (err) {
            alert('Lỗi khi generate features: ' + (err.response?.data?.message || err.message));
        } finally {
            setGenerating(false);
        }
    };

    return (
        <div className="admin-page">
            <h1>🧠 Quản Lý Features AI</h1>

            <div className="admin-nav">
                <Link to="/admin">📊 Tổng quan</Link>
                <Link to="/admin/genres">🎵 Thể loại</Link>
                <Link to="/admin/songs">🎶 Bài hát</Link>
                <Link to="/admin/users">👥 Người dùng</Link>
                <Link to="/admin/features" className="active">🧠 Features AI</Link>
            </div>

            {/* Giải thích cho giám khảo */}
            <div style={{
                background: 'linear-gradient(135deg, #667eea15, #764ba215)',
                border: '1px solid #667eea30',
                borderRadius: '12px', padding: '1.2rem', marginBottom: '1.5rem',
            }}>
                <h3 style={{ margin: '0 0 0.5rem', color: '#333' }}>📖 Mô hình Embedding Vector là gì?</h3>
                <p style={{ margin: '0 0 0.5rem', color: '#555', fontSize: '0.9rem', lineHeight: 1.6 }}>
                    Mỗi bài hát được biểu diễn bằng một <strong>vector 6 chiều</strong> gồm các đặc trưng âm thanh
                    (danceability, energy, acousticness, instrumentalness, liveness, valence).
                    Khi người dùng nghe nhạc, hệ thống xây dựng <strong>User Embedding Vector</strong> — trung bình có trọng số
                    của features các bài đã nghe/đánh giá (bài gần nhất có trọng số cao hơn).
                </p>
                <p style={{ margin: 0, color: '#555', fontSize: '0.9rem', lineHeight: 1.6 }}>
                    Sau đó, hệ thống dùng <strong>Cosine Similarity</strong> để so sánh User Vector với Song Vector,
                    tìm ra những bài hát phù hợp nhất với thói quen nghe nhạc của người dùng.
                    Đây là mô hình <strong>dự đoán hành vi</strong> không cần huấn luyện ML phức tạp.
                </p>
            </div>

            {/* Statistics */}
            {loading ? <p>Đang tải...</p> : overview && (
                <>
                    <div style={{ display: 'flex', gap: '1rem', marginBottom: '1.5rem', flexWrap: 'wrap' }}>
                        <div className="stat-card" style={{ flex: 1, minWidth: '150px', padding: '1rem', background: '#f8f9ff', borderRadius: '10px', textAlign: 'center' }}>
                            <div style={{ fontSize: '2rem', fontWeight: 700, color: '#667eea' }}>{overview.total}</div>
                            <div style={{ fontSize: '0.85rem', color: '#999' }}>Tổng bài hát</div>
                        </div>
                        <div className="stat-card" style={{ flex: 1, minWidth: '150px', padding: '1rem', background: '#e8f5e9', borderRadius: '10px', textAlign: 'center' }}>
                            <div style={{ fontSize: '2rem', fontWeight: 700, color: '#4caf50' }}>{overview.withFeatures}</div>
                            <div style={{ fontSize: '0.85rem', color: '#999' }}>Đã có Features</div>
                        </div>
                        <div className="stat-card" style={{ flex: 1, minWidth: '150px', padding: '1rem', background: '#fff3e0', borderRadius: '10px', textAlign: 'center' }}>
                            <div style={{ fontSize: '2rem', fontWeight: 700, color: '#ff9800' }}>{overview.withoutFeatures}</div>
                            <div style={{ fontSize: '0.85rem', color: '#999' }}>Chưa có Features</div>
                        </div>
                    </div>

                    {/* Average Features Chart */}
                    {overview.withFeatures > 0 && (
                        <div style={{ background: 'white', borderRadius: '12px', padding: '1.2rem', marginBottom: '1.5rem', boxShadow: '0 2px 8px rgba(0,0,0,0.08)' }}>
                            <h3 style={{ margin: '0 0 1rem', color: '#333' }}>📊 Trung bình Features toàn bộ bài hát</h3>
                            {Object.entries(overview.averageFeatures).map(([key, val]) => (
                                FEATURE_LABELS[key] && <FeatureBar key={key} name={key} value={val} meta={FEATURE_LABELS[key]} />
                            ))}
                        </div>
                    )}
                </>
            )}

            {/* Generate buttons */}
            <div style={{ display: 'flex', gap: '0.8rem', marginBottom: '1.5rem', flexWrap: 'wrap' }}>
                <button className="btn-admin primary" onClick={() => handleGenerate(false)} disabled={generating} style={{ padding: '0.7rem 1.5rem' }}>
                    {generating ? '⏳ Đang xử lý...' : '🤖 Tự Sinh Features (bài chưa có)'}
                </button>
                <button className="btn-admin" onClick={() => { if (window.confirm('Ghi đè sẽ tạo lại features cho TẤT CẢ bài hát. Tiếp tục?')) handleGenerate(true); }} disabled={generating} style={{ padding: '0.7rem 1.5rem' }}>
                    🔄 Ghi Đè Tất Cả
                </button>
            </div>

            {/* Generation result */}
            {result && (
                <div style={{ background: '#e8f5e9', borderRadius: '12px', padding: '1.2rem', marginBottom: '1.5rem', border: '1px solid #4caf5040' }}>
                    <h3 style={{ margin: '0 0 0.5rem', color: '#2e7d32' }}>✅ {result.message}</h3>
                    <p style={{ margin: '0 0 0.5rem', fontSize: '0.85rem', color: '#555' }}>
                        Thể loại hỗ trợ: {result.genreProfiles.join(', ')}
                    </p>
                </div>
            )}

            {/* ========== USER HABITS SECTION ========== */}
            <div style={{
                background: 'linear-gradient(135deg, #e3f2fd, #f3e5f5)',
                borderRadius: '12px', padding: '1.5rem', marginBottom: '1.5rem',
                border: '1px solid #7c4dff30',
            }}>
                <h2 style={{ margin: '0 0 0.3rem', color: '#333', fontSize: '1.3rem' }}>
                    👥 Thói Quen AI Theo Từng Tài Khoản
                </h2>
                <p style={{ margin: '0 0 1rem', color: '#666', fontSize: '0.85rem' }}>
                    Phân tích gu nhạc AI — dựa trên lịch sử nghe, KHÔNG phải sở thích thủ công trong hồ sơ.
                    Cần nghe tối thiểu {userHabits?.habitsMinSongs || 10} bài để kích hoạt phân tích.
                </p>

                {habitsLoading ? (
                    <p style={{ color: '#999' }}>⏳ Đang phân tích dữ liệu users...</p>
                ) : userHabits && (
                    <>
                        {/* Stats */}
                        <div style={{ display: 'flex', gap: '0.8rem', marginBottom: '1rem', flexWrap: 'wrap' }}>
                            <span style={{ padding: '0.4rem 0.8rem', borderRadius: '20px', background: '#fff', fontSize: '0.85rem', fontWeight: 600 }}>
                                👥 Tổng: {userHabits.total} tài khoản
                            </span>
                            <span style={{ padding: '0.4rem 0.8rem', borderRadius: '20px', background: '#e8f5e9', color: '#2e7d32', fontSize: '0.85rem', fontWeight: 600 }}>
                                🧠 Có thói quen AI: {userHabits.usersWithHabits}
                            </span>
                            <span style={{ padding: '0.4rem 0.8rem', borderRadius: '20px', background: '#fff3e0', color: '#ef6c00', fontSize: '0.85rem', fontWeight: 600 }}>
                                ⏳ Chưa đủ data: {userHabits.total - userHabits.usersWithHabits}
                            </span>
                        </div>

                        {/* Users table */}
                        <div style={{ overflowX: 'auto' }}>
                            <table className="admin-table" style={{ fontSize: '0.85rem', background: 'white' }}>
                                <thead>
                                    <tr>
                                        <th>Tài khoản</th>
                                        <th>Lịch sử</th>
                                        <th>⭐ Đánh giá</th>
                                        <th>🎵 Genre AI phát hiện</th>
                                        <th>📋 Genre hồ sơ (thủ công)</th>
                                        <th>🔝 Top Features</th>
                                        <th>Trạng thái</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {userHabits.users.map(user => (
                                        <React.Fragment key={user._id}>
                                            <tr
                                                style={{ cursor: user.hasEnoughForHabits ? 'pointer' : 'default', background: user.hasEnoughForHabits ? undefined : '#fafafa' }}
                                                onClick={() => user.hasEnoughForHabits && setExpandedUser(expandedUser === user._id ? null : user._id)}
                                            >
                                                <td>
                                                    <strong>{user.username}</strong>
                                                    {user.role === 'admin' && <span style={{ marginLeft: '0.3rem', padding: '0.1rem 0.4rem', borderRadius: '4px', background: '#ff5722', color: 'white', fontSize: '0.7rem' }}>ADMIN</span>}
                                                    <br /><small style={{ color: '#999' }}>{user.email}</small>
                                                </td>
                                                <td style={{ textAlign: 'center', fontWeight: 600, color: user.historyCount >= (userHabits.habitsMinSongs || 10) ? '#2e7d32' : '#999' }}>
                                                    {user.historyCount} bài
                                                </td>
                                                <td style={{ textAlign: 'center' }}>{user.ratingCount}</td>
                                                <td>
                                                    {user.aiDetectedGenres ? (
                                                        <div style={{ display: 'flex', gap: '0.3rem', flexWrap: 'wrap' }}>
                                                            {user.aiDetectedGenres.slice(0, 3).map((g, i) => (
                                                                <span key={g.genre} style={{
                                                                    padding: '0.15rem 0.5rem', borderRadius: '12px', fontSize: '0.75rem', fontWeight: 600,
                                                                    background: i === 0 ? '#667eea' : i === 1 ? '#667eea55' : '#667eea25',
                                                                    color: i === 0 ? 'white' : '#333',
                                                                }}>
                                                                    {g.genre} ({(g.similarity * 100).toFixed(0)}%)
                                                                </span>
                                                            ))}
                                                        </div>
                                                    ) : (
                                                        <span style={{ color: '#ccc', fontSize: '0.8rem' }}>— chưa đủ data —</span>
                                                    )}
                                                </td>
                                                <td>
                                                    {user.profileGenres.length > 0 ? (
                                                        <div style={{ display: 'flex', gap: '0.2rem', flexWrap: 'wrap' }}>
                                                            {user.profileGenres.map(g => (
                                                                <span key={g} style={{ padding: '0.1rem 0.4rem', borderRadius: '10px', background: '#f0f0f0', fontSize: '0.75rem', color: '#555' }}>
                                                                    {g}
                                                                </span>
                                                            ))}
                                                        </div>
                                                    ) : <span style={{ color: '#ccc', fontSize: '0.8rem' }}>Chưa chọn</span>}
                                                </td>
                                                <td>
                                                    {user.topFeatures ? (
                                                        <div style={{ fontSize: '0.75rem', color: '#555' }}>
                                                            {user.topFeatures.map((f, i) => <div key={i}>{f}</div>)}
                                                        </div>
                                                    ) : <span style={{ color: '#ccc' }}>—</span>}
                                                </td>
                                                <td style={{ textAlign: 'center' }}>
                                                    {user.hasEnoughForHabits ? (
                                                        <span style={{ padding: '0.2rem 0.5rem', borderRadius: '10px', background: '#e8f5e9', color: '#2e7d32', fontSize: '0.75rem', fontWeight: 600 }}>
                                                            ✅ AI Active
                                                        </span>
                                                    ) : (
                                                        <span style={{ padding: '0.2rem 0.5rem', borderRadius: '10px', background: '#fff3e0', color: '#ef6c00', fontSize: '0.75rem', fontWeight: 600 }}>
                                                            ⏳ {user.historyCount}/{userHabits.habitsMinSongs}
                                                        </span>
                                                    )}
                                                </td>
                                            </tr>
                                            {/* Expanded: embedding chart */}
                                            {expandedUser === user._id && user.embedding && (
                                                <tr>
                                                    <td colSpan={7} style={{ padding: '1rem 1.5rem', background: '#fafafe' }}>
                                                        <div style={{ display: 'flex', gap: '2rem', flexWrap: 'wrap' }}>
                                                            <div style={{ flex: 1, minWidth: '280px' }}>
                                                                <strong style={{ fontSize: '0.9rem' }}>🧬 User Embedding Vector</strong>
                                                                <p style={{ fontSize: '0.8rem', color: '#777', margin: '0.3rem 0 0.6rem' }}>
                                                                    Tính từ {user.historyCount} bài đã nghe + {user.ratingCount} đánh giá
                                                                </p>
                                                                {Object.entries(user.embedding).map(([key, data]) => (
                                                                    FEATURE_LABELS[key] && <FeatureBar key={key} name={key} value={data.value} meta={FEATURE_LABELS[key]} />
                                                                ))}
                                                            </div>
                                                            <div style={{ flex: 1, minWidth: '280px' }}>
                                                                <strong style={{ fontSize: '0.9rem' }}>🎯 Top 5 Genre AI phát hiện</strong>
                                                                <p style={{ fontSize: '0.8rem', color: '#777', margin: '0.3rem 0 0.6rem' }}>
                                                                    Cosine Similarity giữa User Vector và Genre Profiles
                                                                </p>
                                                                {user.aiDetectedGenres?.map((g, i) => (
                                                                    <div key={g.genre} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.4rem' }}>
                                                                        <span style={{ width: '1.5rem', textAlign: 'center', fontWeight: 700, color: '#667eea' }}>#{i + 1}</span>
                                                                        <span style={{ width: '5rem', fontWeight: 600, textTransform: 'capitalize' }}>{g.genre}</span>
                                                                        <div style={{ flex: 1, background: '#eee', borderRadius: '8px', height: '16px', overflow: 'hidden' }}>
                                                                            <div style={{
                                                                                width: `${g.similarity * 100}%`, height: '100%',
                                                                                background: 'linear-gradient(90deg, #667eea88, #667eea)',
                                                                                borderRadius: '8px',
                                                                            }} />
                                                                        </div>
                                                                        <span style={{ width: '3rem', fontWeight: 700, color: '#667eea', textAlign: 'right' }}>
                                                                            {(g.similarity * 100).toFixed(0)}%
                                                                        </span>
                                                                    </div>
                                                                ))}
                                                                {/* So sánh với hồ sơ */}
                                                                {user.profileGenres.length > 0 && (
                                                                    <div style={{ marginTop: '0.8rem', padding: '0.5rem', borderRadius: '8px', background: '#fff8e1', fontSize: '0.8rem' }}>
                                                                        <strong>📋 So sánh:</strong> Hồ sơ thủ công: <strong>{user.profileGenres.join(', ')}</strong>
                                                                        <br />AI phát hiện: <strong>{user.aiDetectedGenres?.slice(0, 3).map(g => g.genre).join(', ')}</strong>
                                                                    </div>
                                                                )}
                                                            </div>
                                                        </div>
                                                    </td>
                                                </tr>
                                            )}
                                        </React.Fragment>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </>
                )}
            </div>

            {/* Features table for all songs */}
            {overview && overview.songs?.length > 0 && (
                <div style={{ background: 'white', borderRadius: '12px', padding: '1.2rem', boxShadow: '0 2px 8px rgba(0,0,0,0.08)' }}>
                    <h3 style={{ margin: '0 0 1rem', color: '#333' }}>🎵 Features từng bài hát ({overview.songs.length} bài)</h3>
                    <div style={{ overflowX: 'auto' }}>
                        <table className="admin-table" style={{ fontSize: '0.85rem' }}>
                            <thead>
                                <tr>
                                    <th>Bài hát</th><th>Thể loại</th>
                                    <th>💃 Dễ nhảy</th><th>⚡ Năng lượng</th><th>🎸 Acoustic</th>
                                    <th>🎼 K. lời</th><th>🎤 Live</th><th>😊 Tích cực</th><th>🥁 BPM</th>
                                </tr>
                            </thead>
                            <tbody>
                                {overview.songs.map(s => (
                                    <React.Fragment key={s._id}>
                                        <tr style={{ cursor: 'pointer' }} onClick={() => setExpandedSong(expandedSong === s._id ? null : s._id)}>
                                            <td><strong>{s.title}</strong><br /><small style={{ color: '#999' }}>{s.artist}</small></td>
                                            <td>{(s.genre || []).map(g => <span key={g} className="tag">{g}</span>)}</td>
                                            <td style={{ fontWeight: 600, color: FEATURE_LABELS.danceability.color }}>{s.features?.danceability || '—'}</td>
                                            <td style={{ fontWeight: 600, color: FEATURE_LABELS.energy.color }}>{s.features?.energy || '—'}</td>
                                            <td style={{ fontWeight: 600, color: FEATURE_LABELS.acousticness.color }}>{s.features?.acousticness || '—'}</td>
                                            <td style={{ fontWeight: 600, color: FEATURE_LABELS.instrumentalness.color }}>{s.features?.instrumentalness || '—'}</td>
                                            <td style={{ fontWeight: 600, color: FEATURE_LABELS.liveness.color }}>{s.features?.liveness || '—'}</td>
                                            <td style={{ fontWeight: 600, color: FEATURE_LABELS.valence.color }}>{s.features?.valence || '—'}</td>
                                            <td style={{ fontWeight: 600 }}>{s.features?.tempo || '—'}</td>
                                        </tr>
                                        {expandedSong === s._id && (
                                            <tr><td colSpan={9} style={{ padding: '0.8rem 1.2rem', background: '#fafafe' }}>
                                                <strong style={{ fontSize: '0.85rem', color: '#333' }}>📊 Biểu đồ: {s.title}</strong>
                                                <div style={{ marginTop: '0.5rem' }}>
                                                    {Object.entries(FEATURE_LABELS).map(([key, meta]) => (
                                                        <FeatureBar key={key} name={key} value={s.features?.[key]} meta={meta} />
                                                    ))}
                                                </div>
                                            </td></tr>
                                        )}
                                    </React.Fragment>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {/* Genre Profiles Reference */}
            {overview?.genreProfiles && (
                <div style={{ background: 'white', borderRadius: '12px', padding: '1.2rem', marginTop: '1.5rem', boxShadow: '0 2px 8px rgba(0,0,0,0.08)' }}>
                    <h3 style={{ margin: '0 0 1rem', color: '#333' }}>📋 Bảng Genre → Feature Profiles (tham khảo)</h3>
                    <p style={{ color: '#777', fontSize: '0.85rem', marginBottom: '0.8rem' }}>
                        Mỗi thể loại có bộ features cơ sở. Khi gán tự động, hệ thống thêm variation ngẫu nhiên ±10% để mỗi bài khác nhau.
                    </p>
                    <div style={{ overflowX: 'auto' }}>
                        <table className="admin-table" style={{ fontSize: '0.8rem' }}>
                            <thead>
                                <tr>
                                    <th>Thể loại</th>
                                    <th>💃 Dance</th><th>⚡ Energy</th><th>🎸 Acoustic</th>
                                    <th>🎼 Instru</th><th>🎤 Live</th><th>😊 Valence</th><th>🥁 Tempo</th>
                                </tr>
                            </thead>
                            <tbody>
                                {Object.entries(overview.genreProfiles)
                                    .filter(([k]) => k !== 'default')
                                    .map(([genre, profile]) => (
                                        <tr key={genre}>
                                            <td><strong style={{ textTransform: 'capitalize' }}>{genre}</strong></td>
                                            <td>{profile.danceability}</td><td>{profile.energy}</td>
                                            <td>{profile.acousticness}</td><td>{profile.instrumentalness}</td>
                                            <td>{profile.liveness}</td><td>{profile.valence}</td><td>{profile.tempo}</td>
                                        </tr>
                                    ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
        </div>
    );
};

export default FeaturesManagement;
