# 🎵 MusicHub - Hệ thống gợi ý nhạc cá nhân

Một ứng dụng web hiện đại để khám phá nhạc dựa trên sở thích cá nhân, tương tự như Spotify.

## 📋 Tính năng

### Gợi ý thông minh
- **Hybrid Recommendation**: Kết hợp content-based và collaborative filtering
- **Content-Based**: Tìm bài hát tương tự dựa trên đặc điểm âm nhạc
- **Collaborative Filtering**: Tìm gợi ý từ người dùng có sở thích tương tự
- **Genre-Based**: Gợi ý dựa trên thể loại nhạc yêu thích
- **Trending**: Bài hát nổi bật hiện tại

### Chức năng người dùng
- ✅ Đăng ký/Đăng nhập với JWT
- ✅ Quản lý hồ sơ cá nhân
- ✅ Lưu bài hát yêu thích
- ✅ Đánh giá và bình luận
- ✅ Quản lý sở thích thể loại
- ✅ Xem lịch sử nghe nhạc

### Tìm kiếm và khám phá
- 🔍 Tìm kiếm theo tên bài hát/nghệ sĩ
- 🏷️ Lọc theo thể loại
- 📊 Xem chi tiết bài hát (đặc điểm âm nhạc)

## 🏗️ Kiến trúc

```
MusicHub/
├── backend/                    # Node.js + Express
│   ├── models/
│   │   ├── User.js            # Schema người dùng
│   │   ├── Song.js            # Schema bài hát
│   │   └── Rating.js          # Schema đánh giá
│   ├── routes/
│   │   ├── authRoutes.js      # Xác thực
│   │   ├── userRoutes.js      # Quản lý người dùng
│   │   ├── songRoutes.js      # Quản lý bài hát
│   │   ├── recommendationRoutes.js  # Gợi ý
│   │   └── ratingRoutes.js    # Đánh giá
│   ├── services/
│   │   └── RecommendationService.js  # Logic gợi ý
│   ├── server.js              # Entry point
│   └── package.json
│
└── frontend/                   # React
    ├── src/
    │   ├── components/
    │   │   ├── Header.js       # Header
    │   │   ├── SongCard.js     # Thẻ bài hát
    │   │   └── SongGrid.js     # Lưới bài hát
    │   ├── pages/
    │   │   ├── HomePage.js     # Trang chủ
    │   │   ├── SearchPage.js   # Tìm kiếm
    │   │   ├── RecommendationsPage.js  # Gợi ý
    │   │   ├── LoginPage.js    # Đăng nhập
    │   │   ├── RegisterPage.js # Đăng ký
    │   │   └── ProfilePage.js  # Hồ sơ
    │   ├── services/
    │   │   └── api.js          # API client
    │   ├── context/
    │   │   └── AuthContext.js  # Xác thực context
    │   ├── App.js
    │   └── index.js
    └── package.json
```

## 💾 MongoDB Collections

### Users
```javascript
{
  username: String,
  email: String,
  password: String (bcrypt),
  fullName: String,
  preferences: {
    favoriteGenres: [String],
    favoriteArtists: [String],
    favoriteSongs: [ObjectId]
  },
  listeningHistory: [{
    songId: ObjectId,
    listenedAt: Date,
    duration: Number
  }]
}
```

### Songs
```javascript
{
  title: String,
  artist: String,
  album: String,
  genre: [String],
  mood: [String],
  popularity: Number,
  features: {
    danceability: Number,
    energy: Number,
    acousticness: Number,
    instrumentalness: Number,
    liveness: Number,
    valence: Number,
    tempo: Number
  }
}
```

### Ratings
```javascript
{
  userId: ObjectId,
  songId: ObjectId,
  rating: Number (1-5),
  review: String,
  liked: Boolean
}
```

## 🚀 Cài đặt

### Backend

```bash
cd backend
npm install

# Tạo file .env
MONGODB_URI=mongodb://localhost:27017/music-recommendation
JWT_SECRET=your_secret_key_here
PORT=5000
NODE_ENV=development

# Chạy server
npm run dev
```

### Frontend

```bash
cd frontend
npm install

# Tạo file .env (nếu cần)
REACT_APP_API_URL=http://localhost:5000/api

# Chạy ứng dụng
npm start
```

## 🔧 Thuật toán gợi ý

### 1. Content-Based Filtering
- Tính toán độ tương đồng giữa bài hát dựa trên các đặc điểm âm nhạc
- So sánh thể loại nhạc
- Trọng số: 60% đặc điểm âm nhạc + 40% thể loại

```javascript
similarity = (0.6 * featureSimilarity) + (0.4 * genreSimilarity)
```

### 2. Collaborative Filtering
- Tìm những người dùng có sở thích tương tự
- Dùng cosine similarity để so sánh rating patterns
- Gợi ý bài hát từ người dùng tương tự

```javascript
similarity = dotProduct / (magnitude1 * magnitude2)
```

### 3. Hybrid Approach
- Kết hợp cả hai phương pháp
- Content-based: 60% trọng số
- Collaborative: 40% trọng số
- Loại bỏ bài hát đã yêu thích

## 📊 Các đặc điểm âm nhạc

| Đặc điểm | Mô tả | Range |
|---------|------|-------|
| Danceability | Mức độ phù hợp để nhảy | 0-1 |
| Energy | Cường độ và hoạt động | 0-1 |
| Acousticness | Mức độ âm học | 0-1 |
| Instrumentalness | Không có giọng hát | 0-1 |
| Liveness | Cảm giác live | 0-1 |
| Valence | Tích cực/vui vẻ | 0-1 |
| Tempo | Tốc độ (BPM) | 0-300+ |

## 🔐 Bảo mật

- ✅ Mã hóa mật khẩu với bcryptjs
- ✅ JWT tokens cho xác thực
- ✅ Token expiration (7 ngày)
- ✅ CORS được cấu hình
- ✅ Validation input

## 📱 Responsive Design

- ✅ Desktop (1200px+)
- ✅ Tablet (768px - 1199px)
- ✅ Mobile (< 768px)

## 🎨 Giao diện

- Gradient theme: Purple (#667eea) - Violet (#764ba2)
- Modern cards design
- Smooth animations
- Accessible UI

## 🚀 API Endpoints

### Auth
- `POST /api/auth/register` - Đăng ký
- `POST /api/auth/login` - Đăng nhập
- `POST /api/auth/verify` - Xác thực token

### Users
- `GET /api/users/profile` - Lấy hồ sơ
- `PUT /api/users/profile` - Cập nhật hồ sơ
- `POST /api/users/favorite-song/:id` - Thêm yêu thích
- `DELETE /api/users/favorite-song/:id` - Xóa yêu thích
- `PUT /api/users/preferences/genres` - Cập nhật thể loại

### Songs
- `GET /api/songs` - Danh sách bài hát
- `GET /api/songs/:id` - Chi tiết bài hát
- `GET /api/songs/data/genres` - Danh sách thể loại
- `GET /api/songs/data/artists` - Danh sách nghệ sĩ

### Recommendations
- `GET /api/recommendations/hybrid` - Gợi ý hybrid
- `GET /api/recommendations/content-based` - Content-based
- `GET /api/recommendations/collaborative` - Collaborative
- `GET /api/recommendations/genres` - Theo thể loại
- `GET /api/recommendations/trending` - Nổi bật

### Ratings
- `POST /api/ratings` - Tạo đánh giá
- `GET /api/ratings/user/:userId` - Đánh giá của người dùng
- `GET /api/ratings/song/:songId` - Đánh giá bài hát
- `DELETE /api/ratings/:id` - Xóa đánh giá

## 🔮 Nâng cấp trong tương lai

- [ ] Streaming âm thanh
- [ ] Playlist tạo sẵn
- [ ] Share recommendations
- [ ] Social features (follow, message)
- [ ] Music player UI
- [ ] Detailed analytics
- [ ] Export playlists
- [ ] Integration với Spotify API
- [ ] Push notifications
- [ ] Advanced search filters

## 📝 License

MIT License

## 👨‍💻 Author

Xây dựng bởi: Your Name

---

**Thích ứng dụng này? Hãy ⭐ Star nó!**
