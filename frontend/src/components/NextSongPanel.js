import React, { useState, useEffect } from 'react';
import { recommendationService } from '../services/api';
import './NextSongPanel.css';

const API_BASE = process.env.REACT_APP_API_URL?.replace('/api', '') || 'http://localhost:5000';

const NextSongPanel = ({ currentSong, onPlaySong, onClose }) => {
    const [suggestions, setSuggestions] = useState({ similar: [], demographic: [], behavior: [], habits: [] });
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState('similar');
    const [availability, setAvailability] = useState(null);

    useEffect(() => {
        if (currentSong?._id) {
            loadSuggestions(currentSong._id);
        }
    }, [currentSong?._id]);

    const loadSuggestions = async (songId) => {
        setLoading(true);
        try {
            const res = await recommendationService.getNextSuggestions(songId, 5);
            setSuggestions(res.data);
            if (res.data._availability) {
                setAvailability(res.data._availability);
            }
            setActiveTab('similar');
        } catch (err) {
            console.error('Error loading suggestions:', err);
        } finally {
            setLoading(false);
        }
    };

    const getFullUrl = (url) => {
        if (!url) return '';
        if (url.startsWith('http')) return url;
        return `${API_BASE}${url}`;
    };

    const currentList = suggestions[activeTab] || [];
    const hasDemographic = suggestions.demographic?.length > 0;
    const hasBehavior = suggestions.behavior?.length > 0;
    const hasHabits = suggestions.habits?.length > 0;

    // Tabs chỉ hiện khi có data (backend đã check minimum threshold)
    const tabs = [
        { key: 'similar', label: '🎵 Tương tự', desc: 'Cùng thể loại bài đang nghe', show: true },
        { key: 'behavior', label: '🔁 Lịch Sử', desc: 'Bài nghe gần nhất của bạn', show: hasBehavior },
        { key: 'demographic', label: '👤 Theo hồ sơ', desc: 'Theo thể loại và ca sĩ yêu thích', show: hasDemographic },
        { key: 'habits', label: '🧠 Thói quen', desc: 'Neural Network Embedding Vector', show: hasHabits },
    ];

    if (!currentSong) return null;

    return (
        <div className="next-panel">
            <div className="next-panel-header">
                <div className="now-playing">
                    <span className="now-playing-icon">🎧</span>
                    <div className="now-playing-info">
                        <strong>{currentSong.title}</strong>
                        <span>{currentSong.artist}</span>
                    </div>
                </div>
                <button className="next-panel-close" onClick={onClose}>✕</button>
            </div>

            <h3 className="next-panel-title">Bài tiếp theo gợi ý cho bạn</h3>

            <div className="next-tabs">
                {tabs.filter(t => t.show).map(tab => (
                    <button
                        key={tab.key}
                        className={`next-tab ${activeTab === tab.key ? 'active' : ''}`}
                        onClick={() => setActiveTab(tab.key)}
                        title={tab.desc}
                    >
                        {tab.label}
                    </button>
                ))}
            </div>

            {/* Tab description */}
            <div className="next-tab-desc">
                {tabs.find(t => t.key === activeTab)?.desc}
                {activeTab === 'habits' && (
                    <span className="ai-badge">AI Powered</span>
                )}
            </div>

            {loading ? (
                <div className="next-loading">Đang tìm bài hát phù hợp...</div>
            ) : currentList.length > 0 ? (
                <div className="next-song-list">
                    {currentList.map((song, idx) => (
                        <div key={song._id || idx} className="next-song-item">
                            <div className="next-song-num">{idx + 1}</div>
                            <div className="next-song-cover">
                                {song.coverImage ? (
                                    <img src={getFullUrl(song.coverImage)} alt={song.title} />
                                ) : (
                                    <div className="next-cover-placeholder">♪</div>
                                )}
                            </div>
                            <div className="next-song-info">
                                <div className="next-song-title">{song.title}</div>
                                <div className="next-song-artist">{song.artist}</div>
                                {song._matchReason && (
                                    <div className="next-song-reason">{song._matchReason}</div>
                                )}
                            </div>
                            <div className="next-song-meta">
                                {song.genre?.length > 0 && (
                                    <span className="next-song-genre">{song.genre[0]}</span>
                                )}
                                {song._similarityScore !== undefined && (
                                    <span className="next-song-score">
                                        {(song._similarityScore * 100).toFixed(0)}%
                                    </span>
                                )}
                            </div>
                            <button
                                className="next-play-btn"
                                onClick={() => onPlaySong?.(song)}
                                title="Phát bài này"
                            >
                                ▶
                            </button>
                        </div>
                    ))}
                </div>
            ) : (
                <div className="next-empty">Không tìm thấy gợi ý phù hợp.</div>
            )}

            {/* Tips mở khóa - dựa trên availability từ backend */}
            {!loading && availability && (
                <div className="next-tip">
                    {!availability.behaviorAvailable && !availability.demographicAvailable && (
                        <p>💡 Nghe thêm nhạc và <a href="/profile">cập nhật hồ sơ</a> để mở khóa gợi ý theo lịch sử và sở thích!</p>
                    )}
                    {!availability.behaviorAvailable && availability.demographicAvailable && (
                        <p>💡 Nghe thêm nhạc để mở khóa gợi ý <strong>theo lịch sử</strong>!</p>
                    )}
                    {availability.behaviorAvailable && !availability.demographicAvailable && (
                        <p>💡 <a href="/profile">Cập nhật hồ sơ</a> để mở khóa gợi ý <strong>theo sở thích</strong>!</p>
                    )}
                    {!availability.habitsAvailable && availability.behaviorAvailable && (
                        <p>🧠 Nghe thêm {availability.habitsMinSongs - availability.historyCount} bài nữa để mở khóa gợi ý <strong>AI Thói quen</strong>!</p>
                    )}
                </div>
            )}
        </div>
    );
};

export default NextSongPanel;
