const jwt = require('jsonwebtoken');
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';

const kickedDevices = new Set();

function authenticateToken(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ message: '未提供认证令牌' });
  }

  const token = authHeader.substring(7);

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    if (decoded.deviceId && kickedDevices.has(decoded.deviceId)) {
      return res.status(401).json({ message: '该设备已被强制下线' });
    }
    req.user = { id: decoded.userId, email: decoded.email, deviceId: decoded.deviceId };
    next();
  } catch (err) {
    if (err.name === 'JsonWebTokenError') {
      return res.status(401).json({ message: '无效的认证令牌' });
    }
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ message: '认证令牌已过期' });
    }
    return res.status(500).json({ message: '服务器错误' });
  }
}

function kickDevice(deviceId) {
  if (deviceId) {
    kickedDevices.add(deviceId);
  }
}

module.exports = { authenticateToken, kickDevice, kickedDevices };
