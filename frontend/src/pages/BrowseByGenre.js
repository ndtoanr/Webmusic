import React, { useState, useEffect } from 'react';
import { songService } from '../services/api';
import SongGrid from '../components/SongGrid';
import './BrowseByGenre.css';

const BrowseByGenre = () => {
    const [genres, setGenres] = useState([]);
    const [selectedGenre, setSelectedGenre] = useState(null);
    const [songs, setSongs] = useState([]);
    const [loading, setLoading] = useState(false);
    const [loadingGenres, setLoadingGenres] = useState(true);

    useEffect(() => {
        loadGenres();
    }, []);

    const loadGenres = async () => {
        try {
            const response = await songService.getGenreList();
            const data = response.data.genres;
            if (data && data.length > 0) {
                if (typeof data[0] === 'object') {
                    setGenres(data.map(g => ({
                        name: g.name,
                        displayName: g.displayName || g.name,
                        icon: g.icon || '🎵',
                        description: g.description || '',
                    })));
                } else {
                    setGenres(data.map(g => ({
                        name: g,
                        displayName: g.charAt(0).toUpperCase() + g.slice(1),
                        icon: '🎵',
                        description: '',
                    })));
                }
            }
        } catch (error) {
            console.error('Error loading genres:', error);
        } finally {
            setLoadingGenres(false);
        }
    };

    const loadSongsByGenre = async (genreName) => {
        setSelectedGenre(genreName);
        setLoading(true);
        try {
            const response = await songService.getAllSongs({ genre: genreName, limit: 50 });
            setSongs(response.data.songs || []);
        } catch (error) {
            console.error('Error loading songs:', error);
            setSongs([]);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="browse-page">
            <div className="browse-header">
                <h1>🎵 Duyệt nhạc theo thể loại</h1>
                <p>Chọn thể loại bạn muốn nghe</p>
            </div>

            <div className="genre-grid">
                {loadingGenres ? (
                    <p className="loading-text">Đang tải thể loại...</p>
                ) : genres.length > 0 ? (
                    genres.map(genre => (
                        <button
                            key={genre.name}
                            className={`genre-card ${selectedGenre === genre.name ? 'active' : ''}`}
                            onClick={() => loadSongsByGenre(genre.name)}
                        >
                            <span className="genre-icon">{genre.icon}</span>
                            <span className="genre-name">{genre.displayName}</span>
                            {genre.description && (
                                <span className="genre-desc">{genre.description}</span>
                            )}
                        </button>
                    ))
                ) : (
                    <p className="loading-text">Chưa có thể loại nào. Admin hãy chạy: node scripts/seedGenres.js</p>
                )}
            </div>

            {selectedGenre && (
                <div className="genre-songs">
                    <h2>
                        Bài hát thể loại: {genres.find(g => g.name === selectedGenre)?.displayName || selectedGenre}
                    </h2>

                    {!loading && songs.length === 0 && (
                        <p className="no-songs">Chưa có bài hát nào thuộc thể loại này.</p>
                    )}

                    <SongGrid songs={songs} isLoading={loading} />
                </div>
            )}
        </div>
    );
};

export default BrowseByGenre;
