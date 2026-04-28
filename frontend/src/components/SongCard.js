import React, { useRef, useState, useEffect, useCallback } from 'react';
import { uploadService, listeningService } from '../services/api';
import './SongCard.css';

const API_BASE = process.env.REACT_APP_API_URL?.replace('/api', '') || 'http://localhost:5000';

const formatTime = (seconds) => {
  if (!seconds || isNaN(seconds)) return '0:00';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${String(secs).padStart(2, '0')}`;
};

const SongCard = ({ song, onPlay, onAddFavorite, onRate, isFavorite = false, isCurrentlyPlaying = false, onTogglePlay }) => {
  const audioRef = useRef(null);
  const fileInputRef = useRef(null);
  const listenIdRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [currentAudioUrl, setCurrentAudioUrl] = useState(song.audioUrl || '');

  // Audio progress state
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const hasAudio = !!currentAudioUrl;

  const getFullUrl = (url) => {
    if (!url) return '';
    if (url.startsWith('http')) return url;
    return `${API_BASE}${url}`;
  };

  const trackListenStart = async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) return;
      const res = await listeningService.trackPlay(song._id);
      listenIdRef.current = res.data._id;
    } catch (err) { }
  };

  const trackListenEnd = async (completed = false) => {
    try {
      if (!listenIdRef.current) return;
      const audio = audioRef.current;
      const dur = audio ? Math.round(audio.currentTime) : 0;
      await listeningService.updatePlay(listenIdRef.current, { duration: dur, completed });
      listenIdRef.current = null;
    } catch (err) { }
  };

  // When isCurrentlyPlaying changes externally (another card starts playing), pause this one
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    if (isCurrentlyPlaying) {
      trackListenStart();
      audio.play().catch((err) => {
        console.error('Audio play error:', err);
      });
    } else {
      if (!audio.paused) {
        audio.pause();
        trackListenEnd(false);
      }
    }
  }, [isCurrentlyPlaying]);

  // Audio event handlers
  const handleTimeUpdate = useCallback(() => {
    if (!isDragging && audioRef.current) {
      setCurrentTime(audioRef.current.currentTime);
    }
  }, [isDragging]);

  const handleLoadedMetadata = () => {
    if (audioRef.current) {
      setDuration(audioRef.current.duration);
    }
  };

  const handleSeek = (e) => {
    const audio = audioRef.current;
    if (!audio || !duration) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const percent = Math.max(0, Math.min(1, x / rect.width));
    const newTime = percent * duration;
    audio.currentTime = newTime;
    setCurrentTime(newTime);
  };

  const togglePlay = () => {
    if (!hasAudio) {
      alert('🎵 Bài hát này chưa có file nhạc. Hãy bấm nút 📁 Upload để tải nhạc lên!');
      return;
    }

    // Delegate play/pause to parent (SongGrid) for global management
    onTogglePlay?.(song);
  };

  const handleAudioEnded = () => {
    trackListenEnd(true);
    setCurrentTime(0);
    // Notify parent that this song ended
    onTogglePlay?.(song, true); // true = ended
  };

  const handleUploadClick = () => {
    const token = localStorage.getItem('token');
    if (!token) {
      alert('⚠️ Bạn cần đăng nhập để upload nhạc!');
      return;
    }
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const allowedTypes = [
      'audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/mp4',
      'audio/m4a', 'audio/x-m4a', 'audio/ogg',
      'audio/flac', 'audio/x-flac', 'audio/aac', 'audio/webm',
    ];
    if (!allowedTypes.includes(file.type)) {
      alert('❌ Chỉ chấp nhận file nhạc (mp3, wav, m4a, ogg, flac, aac, webm)');
      return;
    }

    if (file.size > 20 * 1024 * 1024) {
      alert('❌ File quá lớn! Tối đa 20MB.');
      return;
    }

    setUploading(true);
    try {
      const response = await uploadService.uploadAudio(song._id, file);
      setCurrentAudioUrl(response.data.audioUrl);
      alert('✅ Upload thành công! Bấm ▶ Phát để nghe.');
    } catch (error) {
      const msg = error.response?.data?.message || 'Lỗi upload. Vui lòng thử lại.';
      alert(`❌ ${msg}`);
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const progress = duration > 0 ? (currentTime / duration) * 100 : 0;

  return (
    <div className={`song-card ${isCurrentlyPlaying ? 'playing' : ''}`}>
      <div className="song-cover">
        {song.coverImage ? (
          <img src={getFullUrl(song.coverImage)} alt={song.title} />
        ) : (
          <div className="cover-placeholder">♪</div>
        )}
        <div className="song-overlay">
          <button
            className={`btn-play ${!hasAudio ? 'no-audio' : ''}`}
            onClick={togglePlay}
            title={hasAudio ? (isCurrentlyPlaying ? 'Dừng phát' : 'Phát nhạc') : 'Chưa có file nhạc'}
          >
            {isCurrentlyPlaying ? '⏸ Dừng' : '▶ Phát'}
          </button>
        </div>
        {/* Playing indicator */}
        {isCurrentlyPlaying && (
          <div className="playing-indicator">
            <span></span><span></span><span></span>
          </div>
        )}
      </div>

      <div className="song-info">
        <h3 className="song-title">{song.title}</h3>
        <p className="song-artist">{song.artist}</p>
        {song.album && <p className="song-album">{song.album}</p>}

        {/* Genre tags */}
        {song.genre && song.genre.length > 0 && (
          <div className="song-genre-tags">
            {song.genre.map((g, i) => (
              <span key={i} className="genre-tag">{g}</span>
            ))}
          </div>
        )}

        {/* Audio Player Progress Bar */}
        {isCurrentlyPlaying && hasAudio && (
          <div className="audio-player">
            <div className="audio-time">{formatTime(currentTime)}</div>
            <div
              className="audio-progress-bar"
              onClick={handleSeek}
              onMouseDown={() => setIsDragging(true)}
              onMouseUp={() => setIsDragging(false)}
            >
              <div className="audio-progress-bg">
                <div
                  className="audio-progress-fill"
                  style={{ width: `${progress}%` }}
                />
                <div
                  className="audio-progress-thumb"
                  style={{ left: `${progress}%` }}
                />
              </div>
            </div>
            <div className="audio-time">{formatTime(duration)}</div>
          </div>
        )}

        <div className="song-metadata">
          {song.duration && !isCurrentlyPlaying && (
            <span className="duration">
              {Math.floor(song.duration / 60)}:{String(song.duration % 60).padStart(2, '0')}
            </span>
          )}
          {song.popularity && (
            <span className="popularity">
              ⭐ {song.popularity}%
            </span>
          )}
        </div>

        <div className="song-actions">
          <button
            className={`btn-favorite ${isFavorite ? 'active' : ''}`}
            onClick={() => onAddFavorite?.(song._id)}
            title={isFavorite ? 'Xóa khỏi yêu thích' : 'Thêm vào yêu thích'}
          >
            ♥
          </button>
          <button
            className="btn-rate"
            onClick={() => onRate?.(song)}
            title="Đánh giá"
          >
            ⭐
          </button>
          <button
            className={`btn-upload ${uploading ? 'uploading' : ''} ${hasAudio ? 'has-audio' : ''}`}
            onClick={handleUploadClick}
            disabled={uploading}
            title={hasAudio ? 'Thay đổi file nhạc' : 'Upload file nhạc'}
          >
            {uploading ? '⏳' : '📁'}
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="audio/*"
            style={{ display: 'none' }}
            onChange={handleFileChange}
          />
        </div>

        {hasAudio && (
          <audio
            ref={audioRef}
            src={getFullUrl(currentAudioUrl)}
            preload="none"
            onTimeUpdate={handleTimeUpdate}
            onLoadedMetadata={handleLoadedMetadata}
            onEnded={handleAudioEnded}
          />
        )}
      </div>
    </div>
  );
};

export default SongCard;
