import React, { useState } from 'react';
import { songService } from '../services/api';
import SongGrid from '../components/SongGrid';
import './SearchPage.css';

const SearchPage = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedGenre, setSelectedGenre] = useState('');
  const [songs, setSongs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [genres, setGenres] = useState([]);
  const [searched, setSearched] = useState(false);

  React.useEffect(() => {
    loadGenres();
  }, []);

  const loadGenres = async () => {
    try {
      const response = await songService.getGenres();
      setGenres(response.data.genres);
    } catch (error) {
      console.error('Error loading genres:', error);
    }
  };

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!searchTerm.trim() && !selectedGenre) return;

    setLoading(true);
    setSearched(true);

    try {
      const response = await songService.getAllSongs({
        search: searchTerm,
        genre: selectedGenre,
        limit: 50,
      });

      setSongs(response.data.songs);
    } catch (error) {
      console.error('Error searching songs:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="search-page">
      <div className="search-header">
        <h1>🔍 Tìm kiếm bài hát</h1>

        <form onSubmit={handleSearch} className="search-form">
          <div className="search-inputs">
            <input
              type="text"
              placeholder="Nhập tên bài hát, nghệ sĩ..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="search-input"
            />

            <select
              value={selectedGenre}
              onChange={(e) => setSelectedGenre(e.target.value)}
              className="genre-select"
            >
              <option value="">Tất cả thể loại</option>
              {genres.map((genre) => (
                <option key={genre} value={genre}>
                  {genre}
                </option>
              ))}
            </select>

            <button type="submit" className="btn-search">
              Tìm kiếm
            </button>
          </div>
        </form>
      </div>

      {searched && (
        <div className="search-results">
          <p className="results-info">
            Tìm thấy {songs.length} kết quả
          </p>
          <SongGrid songs={songs} isLoading={loading} />
        </div>
      )}

      {!searched && (
        <div className="search-empty">
          <p>Hãy tìm kiếm bài hát yêu thích của bạn</p>
        </div>
      )}
    </div>
  );
};

export default SearchPage;
