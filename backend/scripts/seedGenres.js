/**
 * Seed script: Tạo sẵn 4 thể loại nhạc vào database
 * Chạy: node scripts/seedGenres.js
 */
const mongoose = require('mongoose');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.join(__dirname, '..', '.env') });

const Genre = require('../models/Genre');

const defaultGenres = [
    { name: 'pop', displayName: 'Pop', description: 'Nhạc đại chúng, giai điệu bắt tai', icon: '🎤' },
    { name: 'rock', displayName: 'Rock', description: 'Nhạc rock mạnh mẽ, guitar điện', icon: '🎸' },
    { name: 'jazz', displayName: 'Jazz', description: 'Nhạc jazz, blues, soul', icon: '🎷' },
    { name: 'electronic', displayName: 'Electronic', description: 'Nhạc điện tử, EDM, house', icon: '🎧' },
    { name: 'hip-hop', displayName: 'Hip Hop', description: 'Nhạc rap, hip hop, R&B', icon: '🎤' },
    { name: 'classical', displayName: 'Classical', description: 'Nhạc cổ điển, giao hưởng', icon: '🎻' },
    { name: 'country', displayName: 'Country', description: 'Nhạc đồng quê Mỹ', icon: '🤠' },
    { name: 'r&b', displayName: 'R&B', description: 'Rhythm and Blues', icon: '🎵' },
    { name: 'latin', displayName: 'Latin', description: 'Nhạc Latin, reggaeton, salsa', icon: '💃' },
    { name: 'indie', displayName: 'Indie', description: 'Nhạc indie, alternative', icon: '🌟' },
    { name: 'v-pop', displayName: 'V-Pop', description: 'Nhạc pop Việt Nam', icon: '🇻🇳' },
    { name: 'k-pop', displayName: 'K-Pop', description: 'Nhạc pop Hàn Quốc', icon: '🇰🇷' },
];

async function seedGenres() {
    try {
        await mongoose.connect(process.env.MONGODB_URI);
        console.log('✅ Kết nối MongoDB thành công');

        let created = 0;
        let skipped = 0;

        for (const genre of defaultGenres) {
            const existing = await Genre.findOne({ name: genre.name });
            if (!existing) {
                await Genre.create(genre);
                console.log(`  ✅ Tạo: ${genre.displayName} (${genre.icon})`);
                created++;
            } else {
                console.log(`  ⏭ Đã có: ${genre.displayName}`);
                skipped++;
            }
        }

        console.log(`\n🎉 Hoàn tất! Tạo mới: ${created}, Đã có sẵn: ${skipped}`);
        process.exit(0);
    } catch (error) {
        console.error('❌ Lỗi:', error.message);
        process.exit(1);
    }
}

seedGenres();
