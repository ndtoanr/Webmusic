import React, { useState, useEffect } from 'react';
import { songService, ratingService, userService } from '../services/api';
import SongCard from './SongCard';
import NextSongPanel from './NextSongPanel';
import './SongGrid.css';

const SongGrid = ({ songs = [], onPlaySong = null, isLoading = false, error = null }) => {
  const [favoriteIds, setFavoriteIds] = useState(new Set());
  const [ratingModal, setRatingModal] = useState(null);
  const [currentPlayingSongId, setCurrentPlayingSongId] = useState(null);
  const [nextPanelSong, setNextPanelSong] = useState(null);

  useEffect(() => {
    loadFavorites();
  }, []);

  const loadFavorites = async () => {
    try {
      const response = await userService.getProfile();
      const favoriteSet = new Set(
        response.data.preferences.favoriteSongs.map((id) => id.toString())
      );
      setFavoriteIds(favoriteSet);
    } catch (error) {
      console.error('Error loading favorites:', error);
    }
  };

  const handleAddFavorite = async (songId) => {
    try {
      const newFavorites = new Set(favoriteIds);
      if (newFavorites.has(songId)) {
        await userService.removeFavoriteSong(songId);
        newFavorites.delete(songId);
      } else {
        await userService.addFavoriteSong(songId);
        newFavorites.add(songId);
      }
      setFavoriteIds(newFavorites);
    } catch (error) {
      console.error('Error updating favorite:', error);
    }
  };

  const handleRate = (song) => {
    setRatingModal({ song, rating: 0, review: '' });
  };

  const submitRating = async () => {
    if (!ratingModal || ratingModal.rating === 0) return;

    try {
      await ratingService.createRating({
        songId: ratingModal.song._id,
        rating: ratingModal.rating,
        review: ratingModal.review,
        liked: ratingModal.rating >= 4,
      });

      setRatingModal(null);
    } catch (error) {
      console.error('Error submitting rating:', error);
    }
  };

  // Global play management - only 1 song plays at a time
  const handleTogglePlay = (song, ended = false) => {
    if (ended) {
      // Song ended naturally
      setCurrentPlayingSongId(null);
      // Keep the panel open for suggestions
      return;
    }

    if (currentPlayingSongId === song._id) {
      // Same song clicked again → pause
      setCurrentPlayingSongId(null);
    } else {
      // Different song or first play → set as current
      setCurrentPlayingSongId(song._id);
      setNextPanelSong(song);
      onPlaySong?.(song);
    }
  };

  const handlePlayFromPanel = (nextSong) => {
    // Play a song from the suggestion panel
    setCurrentPlayingSongId(nextSong._id);
    setNextPanelSong(nextSong);
    onPlaySong?.(nextSong);
  };

  if (isLoading) {
    return <div className="loading">Đang tải...</div>;
  }

  if (error) {
    return <div className="error">{error}</div>;
  }

  if (!songs || songs.length === 0) {
    return <div className="empty-message">Không tìm thấy bài hát nào</div>;
  }

  return (
    <>
      <div className="song-grid">
        {songs.map((song) => (
          <SongCard
            key={song._id}
            song={song}
            onPlay={onPlaySong}
            onAddFavorite={handleAddFavorite}
            onRate={handleRate}
            isFavorite={favoriteIds.has(song._id)}
            isCurrentlyPlaying={currentPlayingSongId === song._id}
            onTogglePlay={handleTogglePlay}
          />
        ))}
      </div>

      {/* Single global NextSongPanel - only 1 instance ever */}
      {nextPanelSong && (
        <NextSongPanel
          currentSong={nextPanelSong}
          onPlaySong={handlePlayFromPanel}
          onClose={() => {
            setNextPanelSong(null);
            setCurrentPlayingSongId(null);
          }}
        />
      )}

      {ratingModal && (
        <div className="modal-overlay" onClick={() => setRatingModal(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h3>Đánh giá: {ratingModal.song.title}</h3>
            <div className="rating-stars">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  className={`star ${ratingModal.rating >= star ? 'active' : ''}`}
                  onClick={() => setRatingModal({ ...ratingModal, rating: star })}
                >
                  ⭐
                </button>
              ))}
            </div>
            <textarea
              placeholder="Viết bình luận (không bắt buộc)"
              value={ratingModal.review}
              onChange={(e) =>
                setRatingModal({ ...ratingModal, review: e.target.value })
              }
              className="review-textarea"
            />
            <div className="modal-buttons">
              <button onClick={() => setRatingModal(null)} className="btn-cancel">
                Hủy
              </button>
              <button onClick={submitRating} className="btn-submit">
                Gửi đánh giá
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default SongGrid;
