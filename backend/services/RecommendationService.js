const Song = require('../models/Song');
const Rating = require('../models/Rating');
const User = require('../models/User');
const ListeningHistory = require('../models/ListeningHistory');

class RecommendationService {
  // ========== UTILITY METHODS ==========

  // Calculate similarity between two songs based on features
  calculateSongSimilarity(song1, song2) {
    const features = [
      'danceability', 'energy', 'acousticness',
      'instrumentalness', 'liveness', 'valence',
    ];

    let totalDiff = 0;
    let count = 0;

    for (let feature of features) {
      const val1 = song1.features?.[feature] || 0;
      const val2 = song2.features?.[feature] || 0;
      totalDiff += Math.abs(val1 - val2);
      count++;
    }

    const avgDiff = totalDiff / count;
    const similarity = Math.max(0, 1 - avgDiff);

    // Genre similarity boost
    const commonGenres = song1.genre?.filter((g) =>
      song2.genre?.includes(g)
    ).length || 0;
    const maxGenres = Math.max(song1.genre?.length || 0, song2.genre?.length || 0);
    const genreBoost = maxGenres > 0 ? commonGenres / maxGenres : 0;

    // Mood similarity boost
    const commonMoods = song1.mood?.filter((m) =>
      song2.mood?.includes(m)
    ).length || 0;
    const maxMoods = Math.max(song1.mood?.length || 0, song2.mood?.length || 0);
    const moodBoost = maxMoods > 0 ? commonMoods / maxMoods : 0;

    return similarity * 0.5 + genreBoost * 0.3 + moodBoost * 0.2;
  }

  // Check if user has filled their profile
  hasProfileData(user) {
    const p = user.profile;
    return !!(p && (p.age || p.gender || p.country || p.occupation));
  }

  // Check if user has behavior data
  async hasBehaviorData(userId) {
    const historyCount = await ListeningHistory.countDocuments({ userId });
    const ratingCount = await Rating.countDocuments({ userId });
    return (historyCount + ratingCount) > 0;
  }

  // ========== HƯỚNG 1: PROFILE-BASED (DEMOGRAPHIC) ==========

  async getDemographicRecommendations(userId, limit = 10) {
    try {
      limit = parseInt(limit) || 10;
      const user = await User.findById(userId);
      if (!user) return [];

      const results = new Map();
      const excludeIds = user.preferences.favoriteSongs || [];

      // 1. Gợi ý dựa trên ca sĩ yêu thích (flexible matching)
      if (user.preferences.favoriteArtists?.length > 0) {
        const artistRegexes = user.preferences.favoriteArtists.map(a => {
          // Escape regex special chars, then replace spaces/hyphens with flexible pattern
          const escaped = a.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
          // "Sơn Tùng MTP" → matches "Sơn Tùng M-TP", "Sơn Tùng M TP" etc.
          const flexible = escaped.replace(/[\s-]+/g, '[\\s\\-]*');
          return new RegExp(flexible, 'i');
        });

        console.log('Demographic: searching artists:', user.preferences.favoriteArtists, '→ regexes:', artistRegexes.map(r => r.toString()));

        try {
          const artistSongs = await Song.find({
            artist: { $in: artistRegexes },
            _id: { $nin: excludeIds },
          }).limit(limit);

          console.log('Demographic: found', artistSongs.length, 'artist songs');

          artistSongs.forEach(song => {
            results.set(song._id.toString(), { song, score: 0.9 });
          });
        } catch (e) {
          console.error('Demographic artist search error:', e.message);
        }
      }

      // 2. Gợi ý dựa trên thể loại yêu thích (case-insensitive)
      if (user.preferences.favoriteGenres?.length > 0) {
        const genreRegexes = user.preferences.favoriteGenres.map(g => new RegExp(`^${g}$`, 'i'));
        try {
          const genreSongs = await Song.find({
            genre: { $in: genreRegexes },
            _id: { $nin: excludeIds },
          }).sort({ popularity: -1 }).limit(limit);

          genreSongs.forEach(song => {
            const key = song._id.toString();
            if (!results.has(key)) {
              results.set(key, { song, score: 0.7 });
            }
          });
        } catch (e) {
          console.error('Demographic genre search error:', e.message);
        }
      }

      // 3. Tìm user có demographic tương tự → gợi ý bài phổ biến trong nhóm
      if (this.hasProfileData(user) && results.size < limit) {
        try {
          const demographicFilter = { _id: { $ne: userId } };

          if (user.profile.gender) {
            demographicFilter['profile.gender'] = user.profile.gender;
          }
          if (user.profile.age) {
            demographicFilter['profile.age'] = {
              $gte: user.profile.age - 5,
              $lte: user.profile.age + 5,
            };
          }
          if (user.profile.country) {
            demographicFilter['profile.country'] = user.profile.country;
          }

          const similarUsers = await User.find(demographicFilter).select('_id').limit(50);
          const similarUserIds = similarUsers.map(u => u._id);

          if (similarUserIds.length > 0) {
            const topRatings = await Rating.aggregate([
              { $match: { userId: { $in: similarUserIds }, rating: { $gte: 4 } } },
              { $group: { _id: '$songId', avgRating: { $avg: '$rating' }, count: { $sum: 1 } } },
              { $sort: { count: -1, avgRating: -1 } },
              { $limit: limit },
            ]);

            const songIds = topRatings.map(r => r._id);
            const songs = await Song.find({ _id: { $in: songIds } });

            songs.forEach(song => {
              const key = song._id.toString();
              if (!results.has(key)) {
                const rating = topRatings.find(r => r._id.toString() === key);
                results.set(key, {
                  song,
                  score: 0.6 * (rating?.avgRating || 3) / 5,
                });
              }
            });
          }
        } catch (e) {
          console.error('Demographic similar users error:', e.message);
        }
      }

      // 4. Fallback: nếu vẫn rỗng, trả bài phổ biến nhất
      if (results.size === 0) {
        const popular = await Song.find().sort({ popularity: -1 }).limit(limit);
        popular.forEach(song => {
          results.set(song._id.toString(), { song, score: 0.5 });
        });
      }

      return Array.from(results.values())
        .sort((a, b) => b.score - a.score)
        .slice(0, limit)
        .map(item => item.song);
    } catch (error) {
      console.error('Demographic recommendation error:', error);
      // Fallback cuối cùng: trả bài phổ biến
      try {
        return await Song.find().sort({ popularity: -1 }).limit(limit);
      } catch (e) {
        return [];
      }
    }
  }


  // ========== HƯỚNG 2: BEHAVIOR-BASED ==========

  async getBehaviorBasedRecommendations(userId, limit = 10) {
    try {
      limit = parseInt(limit) || 10;
      // 1. Analyze listening history
      const history = await ListeningHistory.find({ userId })
        .sort({ listenedAt: -1 })
        .limit(100)
        .populate('songId');

      const likedSongs = await Rating.find({ userId, rating: { $gte: 4 } })
        .populate('songId');

      if (history.length === 0 && likedSongs.length === 0) {
        return [];
      }

      // 2. Build user taste profile from behavior
      const genreCounts = {};
      const moodCounts = {};
      const featureAvg = {
        danceability: 0, energy: 0, acousticness: 0,
        instrumentalness: 0, liveness: 0, valence: 0,
      };
      let featureCount = 0;

      const allBehaviorSongs = [
        ...history.map(h => h.songId).filter(Boolean),
        ...likedSongs.map(r => r.songId).filter(Boolean),
      ];

      allBehaviorSongs.forEach(song => {
        // Count genres
        song.genre?.forEach(g => {
          genreCounts[g] = (genreCounts[g] || 0) + 1;
        });
        // Count moods
        song.mood?.forEach(m => {
          moodCounts[m] = (moodCounts[m] || 0) + 1;
        });
        // Sum features
        if (song.features) {
          Object.keys(featureAvg).forEach(key => {
            if (song.features[key] !== undefined) {
              featureAvg[key] += song.features[key];
            }
          });
          featureCount++;
        }
      });

      // Average features
      if (featureCount > 0) {
        Object.keys(featureAvg).forEach(key => {
          featureAvg[key] /= featureCount;
        });
      }

      // 3. Top genres and moods
      const topGenres = Object.entries(genreCounts)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
        .map(([genre]) => genre);

      const topMoods = Object.entries(moodCounts)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
        .map(([mood]) => mood);

      // 4. Analyze listening time patterns
      let peakTime = null;
      try {
        const mongoose = require('mongoose');
        const objId = new mongoose.Types.ObjectId(userId);
        const timePatterns = await ListeningHistory.aggregate([
          { $match: { userId: objId } },
          { $group: { _id: '$timeOfDay', count: { $sum: 1 } } },
          { $sort: { count: -1 } },
        ]);
        peakTime = timePatterns[0]?._id || null;
      } catch (e) {
        // Ignore time pattern errors
      }

      // 5. Find similar songs
      const listenedSongIds = allBehaviorSongs.map(s => s._id);

      const candidateSongs = await Song.find({
        _id: { $nin: listenedSongIds },
        $or: [
          { genre: { $in: topGenres } },
          { mood: { $in: topMoods } },
        ],
      }).limit(100);

      // Score each candidate
      const scoredSongs = candidateSongs.map(song => {
        let score = 0;

        // Genre match score
        const genreMatch = song.genre?.filter(g => topGenres.includes(g)).length || 0;
        score += genreMatch * 0.3;

        // Mood match score
        const moodMatch = song.mood?.filter(m => topMoods.includes(m)).length || 0;
        score += moodMatch * 0.2;

        // Feature similarity score
        if (song.features && featureCount > 0) {
          let featureDiff = 0;
          let fCount = 0;
          Object.keys(featureAvg).forEach(key => {
            if (song.features[key] !== undefined) {
              featureDiff += Math.abs(featureAvg[key] - song.features[key]);
              fCount++;
            }
          });
          if (fCount > 0) {
            score += (1 - featureDiff / fCount) * 0.3;
          }
        }

        // Popularity boost
        score += (song.popularity || 0) / 100 * 0.2;

        return { song, score };
      });

      return scoredSongs
        .sort((a, b) => b.score - a.score)
        .slice(0, limit)
        .map(item => item.song);
    } catch (error) {
      console.error('Behavior-based recommendation error:', error);
      return [];
    }
  }

  // ========== SMART HYBRID ==========

  async getSmartRecommendations(userId, limit = 20) {
    try {
      limit = parseInt(limit) || 20;
      const user = await User.findById(userId);
      if (!user) return this.getTrendingRecommendations(limit);

      const hasProfile = this.hasProfileData(user);
      const hasBehavior = await this.hasBehaviorData(userId);
      const hasPreferences = (user.preferences.favoriteGenres?.length > 0) ||
        (user.preferences.favoriteArtists?.length > 0);

      let recommendations = [];

      // Thử lấy gợi ý theo profile/preferences
      if (hasProfile || hasPreferences) {
        try {
          const demographic = await this.getDemographicRecommendations(userId, limit);
          recommendations = [...demographic];
        } catch (e) {
          console.error('Smart: demographic failed:', e.message);
        }
      }

      // Thử lấy gợi ý theo behavior và merge
      if (hasBehavior) {
        try {
          const behavioral = await this.getBehaviorBasedRecommendations(userId, limit);
          if (recommendations.length > 0 && behavioral.length > 0) {
            // Merge: demographic + behavior
            const merged = new Map();
            recommendations.forEach((song, idx) => {
              merged.set(song._id.toString(), {
                song,
                score: (1 - idx / Math.max(recommendations.length, 1)) * 0.4,
              });
            });
            behavioral.forEach((song, idx) => {
              const key = song._id.toString();
              const behaviorScore = (1 - idx / Math.max(behavioral.length, 1)) * 0.6;
              if (merged.has(key)) {
                merged.get(key).score += behaviorScore;
              } else {
                merged.set(key, { song, score: behaviorScore });
              }
            });
            recommendations = Array.from(merged.values())
              .sort((a, b) => b.score - a.score)
              .map(item => item.song);
          } else if (behavioral.length > 0) {
            recommendations = behavioral;
          }
        } catch (e) {
          console.error('Smart: behavioral failed:', e.message);
        }
      }

      // LUÔN fallback: nếu chưa đủ → thêm trending
      if (recommendations.length < limit) {
        try {
          const existingIds = new Set(recommendations.map(s => s._id.toString()));
          const trending = await this.getTrendingRecommendations(limit);
          const filtered = trending.filter(s => !existingIds.has(s._id.toString()));
          recommendations = [...recommendations, ...filtered].slice(0, limit);
        } catch (e) {
          console.error('Smart: trending fallback failed:', e.message);
        }
      }

      return recommendations.slice(0, limit);
    } catch (error) {
      console.error('Smart recommendation error:', error);
      try {
        return await this.getTrendingRecommendations(limit);
      } catch (e) {
        return [];
      }
    }
  }

  // ========== EXISTING METHODS (kept for backward compatibility) ==========

  // Content-based filtering
  async getContentBasedRecommendations(userId, limit = 10) {
    try {
      limit = parseInt(limit) || 10;
      const user = await User.findById(userId);
      if (!user || !user.preferences?.favoriteSongs?.length) {
        return [];
      }

      const favoriteSongs = await Song.find({
        _id: { $in: user.preferences.favoriteSongs },
      });

      const allSongs = await Song.find({
        _id: { $nin: user.preferences.favoriteSongs },
      });

      const recommendedSongs = new Map();

      for (let favSong of favoriteSongs) {
        for (let song of allSongs) {
          const similarity = this.calculateSongSimilarity(favSong, song);
          if (similarity > 0.4) {
            const key = song._id.toString();
            if (!recommendedSongs.has(key)) {
              recommendedSongs.set(key, { song, score: similarity });
            } else {
              const current = recommendedSongs.get(key);
              current.score = Math.max(current.score, similarity);
            }
          }
        }
      }

      return Array.from(recommendedSongs.values())
        .sort((a, b) => b.score - a.score)
        .slice(0, limit)
        .map((item) => item.song);
    } catch (error) {
      console.error('Content-based recommendation error:', error);
      return [];
    }
  }

  // Collaborative filtering
  async getCollaborativeRecommendations(userId, limit = 10) {
    try {
      limit = parseInt(limit) || 10;
      const userRatings = await Rating.find({ userId }).select('songId rating');

      if (!userRatings || !userRatings.length) {
        return [];
      }

      const otherUsers = await User.find({ _id: { $ne: userId } }).select('_id');
      const userSimilarities = [];

      for (let otherUser of otherUsers) {
        const otherRatings = await Rating.find({
          userId: otherUser._id,
        }).select('songId rating');

        const commonSongs = userRatings.filter((ur) =>
          otherRatings.some((or) => or.songId.equals(ur.songId))
        );

        if (commonSongs.length > 0) {
          let dotProduct = 0;
          for (let commonSong of commonSongs) {
            const userRating = userRatings.find((ur) => ur.songId.equals(commonSong.songId))?.rating || 0;
            const otherRating = otherRatings.find((or) => or.songId.equals(commonSong.songId))?.rating || 0;
            dotProduct += userRating * otherRating;
          }

          const magnitude1 = Math.sqrt(userRatings.reduce((sum, r) => sum + r.rating ** 2, 0));
          const magnitude2 = Math.sqrt(otherRatings.reduce((sum, r) => sum + r.rating ** 2, 0));
          const similarity = magnitude1 && magnitude2 ? dotProduct / (magnitude1 * magnitude2) : 0;

          if (similarity > 0) {
            userSimilarities.push({ userId: otherUser._id, similarity, ratings: otherRatings });
          }
        }
      }

      const recommendedSongs = new Map();
      userSimilarities
        .sort((a, b) => b.similarity - a.similarity)
        .slice(0, 5)
        .forEach((similar) => {
          similar.ratings.forEach((rating) => {
            const isFavorite = userRatings.some((ur) => ur.songId.equals(rating.songId));
            if (!isFavorite && rating.rating >= 4) {
              const key = rating.songId.toString();
              if (!recommendedSongs.has(key)) {
                recommendedSongs.set(key, { songId: rating.songId, score: rating.rating * similar.similarity });
              } else {
                recommendedSongs.get(key).score += rating.rating * similar.similarity;
              }
            }
          });
        });

      const songIds = Array.from(recommendedSongs.values())
        .sort((a, b) => b.score - a.score)
        .slice(0, limit)
        .map((item) => item.songId);

      return await Song.find({ _id: { $in: songIds } });
    } catch (error) {
      console.error('Collaborative recommendation error:', error);
      return [];
    }
  }

  // Hybrid combining content + collaborative
  async getHybridRecommendations(userId, limit = 20) {
    // Now delegates to smart recommendations
    return this.getSmartRecommendations(userId, limit);
  }

  // Trending
  async getTrendingRecommendations(limit = 10) {
    try {
      limit = parseInt(limit) || 10;
      return await Song.find().sort({ popularity: -1 }).limit(limit);
    } catch (error) {
      console.error('Trending recommendation error:', error);
      return [];
    }
  }

  // Genre-based (case-insensitive)
  async getGenreBasedRecommendations(userId, limit = 10) {
    try {
      limit = parseInt(limit) || 10;
      const user = await User.findById(userId);
      if (!user || !user.preferences?.favoriteGenres?.length) {
        return [];
      }

      const genreRegexes = user.preferences.favoriteGenres.map(g => new RegExp(`^${g}$`, 'i'));
      return await Song.find({
        genre: { $in: genreRegexes },
        _id: { $nin: user.preferences.favoriteSongs || [] },
      }).sort({ popularity: -1 }).limit(limit);
    } catch (error) {
      console.error('Genre-based recommendation error:', error);
      return [];
    }
  }
  // ========== GỢI Ý BÀI TIẾP THEO KHI ĐANG NGHE ==========

  // Cosine similarity between two vectors
  cosineSimilarity(vecA, vecB) {
    let dotProduct = 0;
    let normA = 0;
    let normB = 0;
    for (let i = 0; i < vecA.length; i++) {
      dotProduct += vecA[i] * vecB[i];
      normA += vecA[i] * vecA[i];
      normB += vecB[i] * vecB[i];
    }
    normA = Math.sqrt(normA);
    normB = Math.sqrt(normB);
    if (normA === 0 || normB === 0) return 0;
    return dotProduct / (normA * normB);
  }

  // Build user embedding vector from listening history + ratings
  async buildUserEmbedding(userId) {
    const featureKeys = ['danceability', 'energy', 'acousticness', 'instrumentalness', 'liveness', 'valence'];

    // Get history songs
    const history = await ListeningHistory.find({ userId })
      .sort({ listenedAt: -1 })
      .limit(50)
      .populate('songId');

    // Get rated songs
    const ratings = await Rating.find({ userId, rating: { $gte: 3 } })
      .populate('songId');

    // Weighted average: more recent = higher weight, higher rating = higher weight
    const embedding = new Array(featureKeys.length).fill(0);
    let totalWeight = 0;

    history.forEach((h, idx) => {
      const song = h.songId;
      if (!song?.features) return;
      const recencyWeight = 1 - (idx / Math.max(history.length, 1)) * 0.5; // 1.0 → 0.5
      const durationWeight = h.completed ? 1.2 : 0.8;
      const weight = recencyWeight * durationWeight;

      featureKeys.forEach((key, i) => {
        if (song.features[key] !== undefined) {
          embedding[i] += song.features[key] * weight;
        }
      });
      totalWeight += weight;
    });

    ratings.forEach((r) => {
      const song = r.songId;
      if (!song?.features) return;
      const ratingWeight = r.rating / 5; // 0.6 → 1.0
      featureKeys.forEach((key, i) => {
        if (song.features[key] !== undefined) {
          embedding[i] += song.features[key] * ratingWeight;
        }
      });
      totalWeight += ratingWeight;
    });

    if (totalWeight > 0) {
      for (let i = 0; i < embedding.length; i++) {
        embedding[i] /= totalWeight;
      }
    }

    return embedding;
  }

  // Convert song features to vector
  songToVector(song) {
    const featureKeys = ['danceability', 'energy', 'acousticness', 'instrumentalness', 'liveness', 'valence'];
    return featureKeys.map(key => song.features?.[key] || 0);
  }

  async getNextSongSuggestions(songId, userId, limit = 5) {
    try {
      const currentSong = await Song.findById(songId);
      if (!currentSong) return { similar: [], demographic: [], behavior: [], habits: [] };

      const user = userId ? await User.findById(userId) : null;
      const excludeIds = [songId];

      // 1. Content-based: tương tự bài đang nghe (luôn có)
      const allSongs = await Song.find({ _id: { $nin: excludeIds } }).limit(200);
      const similar = allSongs
        .map(song => ({
          song,
          score: this.calculateSongSimilarity(currentSong, song),
        }))
        .sort((a, b) => b.score - a.score)
        .slice(0, limit)
        .map(item => ({
          ...item.song.toObject(),
          _matchReason: 'Tương tự bài đang nghe',
        }));

      // 2. Hướng 1 - Theo hồ sơ: danh sách cố định theo thể loại → ca sĩ yêu thích
      let demographic = [];
      if (user) {
        const userGenres = user.preferences?.favoriteGenres || [];
        const userArtists = user.preferences?.favoriteArtists || [];

        // Ưu tiên 1: Bài hát theo thể loại yêu thích
        if (userGenres.length > 0) {
          const genreSongs = await Song.find({
            _id: { $nin: excludeIds },
            genre: { $in: userGenres },
          }).sort({ popularity: -1 }).limit(limit);

          demographic.push(...genreSongs.map(s => ({
            ...s.toObject(),
            _matchReason: `Thể loại yêu thích: ${userGenres.join(', ')}`,
          })));
        }

        // Ưu tiên 2: Bài hát theo ca sĩ yêu thích (nếu chưa đủ)
        if (demographic.length < limit && userArtists.length > 0) {
          const existingIds = demographic.map(s => s._id.toString());
          const artistSongs = await Song.find({
            _id: { $nin: [...excludeIds, ...existingIds] },
            artist: { $in: userArtists.map(a => new RegExp(a, 'i')) },
          }).sort({ popularity: -1 }).limit(limit - demographic.length);

          demographic.push(...artistSongs.map(s => ({
            ...s.toObject(),
            _matchReason: `Ca sĩ yêu thích`,
          })));
        }

        demographic = demographic.slice(0, limit);
      }

      // 3. Lịch sử nghe - bài nghe gần nhất lên đầu
      let behavior = [];
      let historyCount = 0;
      if (user) {
        historyCount = await ListeningHistory.countDocuments({ userId: user._id });
        if (historyCount > 0) {
          const history = await ListeningHistory.find({ userId: user._id })
            .sort({ listenedAt: -1 })
            .limit(limit * 2)
            .populate('songId');

          const seen = new Set(excludeIds.map(String));
          for (const h of history) {
            if (!h.songId || seen.has(h.songId._id.toString())) continue;
            seen.add(h.songId._id.toString());
            behavior.push({
              ...h.songId.toObject(),
              _matchReason: `Nghe gần đây`,
            });
            if (behavior.length >= limit) break;
          }
        }
      }

      // 4. Thói quen (AI) - Embedding Vector + Cosine Similarity
      //    CHỈ kích hoạt khi user đã nghe >= 5 bài (đủ data cho embedding)
      const HABITS_MIN = 10;
      let habits = [];
      const habitsAvailable = user && historyCount >= HABITS_MIN;

      if (habitsAvailable) {
        try {
          const userEmbedding = await this.buildUserEmbedding(user._id);
          const hasEmbedding = userEmbedding.some(v => v !== 0);

          if (hasEmbedding) {
            const allExcludeIds = [
              ...excludeIds,
              ...behavior.map(s => s._id.toString()),
              ...demographic.map(s => s._id.toString()),
            ];

            const candidates = await Song.find({
              _id: { $nin: allExcludeIds },
            }).limit(200);

            const scored = candidates
              .filter(song => song.features)
              .map(song => {
                const songVec = this.songToVector(song);
                const similarity = this.cosineSimilarity(userEmbedding, songVec);

                const popularityBoost = (song.popularity || 0) / 100 * 0.1;
                const score = similarity * 0.8 + popularityBoost + 0.1;

                return { song, score, similarity };
              })
              .sort((a, b) => b.score - a.score)
              .slice(0, limit);

            habits = scored.map(item => ({
              ...item.song.toObject(),
              _matchReason: `AI: Cosine Similarity ${(item.similarity * 100).toFixed(0)}%`,
              _similarityScore: item.similarity,
            }));
          }
        } catch (err) {
          console.error('Habits recommendation error:', err);
        }
      }

      // Trả về kết quả + flags cho frontend biết tab nào khả dụng
      return {
        similar,
        demographic,
        behavior,
        habits,
        _availability: {
          demographicAvailable: demographic.length > 0 || (user?.preferences?.favoriteGenres?.length > 0) || (user?.preferences?.favoriteArtists?.length > 0),
          behaviorAvailable: historyCount > 0,
          habitsAvailable,
          historyCount,
          habitsMinSongs: HABITS_MIN,
        },
      };
    } catch (error) {
      console.error('Next song suggestion error:', error);
      return { similar: [], demographic: [], behavior: [], habits: [] };
    }
  }
}

module.exports = new RecommendationService();
