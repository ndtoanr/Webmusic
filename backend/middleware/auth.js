const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Verify JWT token
const verifyToken = (req, res, next) => {
    const token = req.headers.authorization?.split(' ')[1];

    if (!token) {
        return res.status(401).json({ message: 'Vui lòng đăng nhập' });
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        req.userId = decoded.id;
        next();
    } catch (error) {
        res.status(401).json({ message: 'Token không hợp lệ' });
    }
};

// Optional token verification (doesn't fail if no token)
const optionalToken = (req, res, next) => {
    const token = req.headers.authorization?.split(' ')[1];

    if (token) {
        try {
            const decoded = jwt.verify(token, process.env.JWT_SECRET);
            req.userId = decoded.id;
        } catch (error) {
            // Token invalid, continue without user
        }
    }

    next();
};

// Require admin role
const requireAdmin = async (req, res, next) => {
    try {
        const user = await User.findById(req.userId).select('role');
        if (!user || user.role !== 'admin') {
            return res.status(403).json({ message: 'Bạn không có quyền truy cập. Cần quyền admin.' });
        }
        next();
    } catch (error) {
        res.status(500).json({ message: 'Lỗi xác thực quyền', error: error.message });
    }
};

module.exports = { verifyToken, optionalToken, requireAdmin };
