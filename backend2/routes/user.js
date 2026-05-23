const express = require('express');
const router = express.Router();
const pool = require('../db/index');
const { authenticateToken } = require('../middleware/auth');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// 确保上传目录存在
const uploadDir = path.join(__dirname, '../uploads/avatars');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// 配置 multer 存储
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const ext = path.extname(file.originalname);
    cb(null, 'avatar-' + uniqueSuffix + ext);
  }
});

// 文件过滤
const fileFilter = (req, file, cb) => {
  const allowedTypes = ['image/jpeg', 'image/png', 'image/jpg'];
  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('仅支持 JPG、PNG 格式图片'), false);
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 2 * 1024 * 1024 } // 2MB
});

/**
 * 获取当前用户信息
 * GET /api/user/profile
 */
router.get('/profile', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;

    const [rows] = await pool.query(
      'SELECT id, email, nickname, avatar, created_at as registerDate FROM users WHERE id = ?',
      [userId]
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: '用户不存在' });
    }

    const user = rows[0];

    // 生成用户ID显示格式
    const userIdStr = 'UID_' + String(user.id).padStart(6, '0').toUpperCase();

    res.json({
      id: user.id,
      uid: userIdStr,
      email: user.email,
      nickname: user.nickname || '未设置昵称',
      avatar: user.avatar || '',
      registerDate: user.registerDate ? new Date(user.registerDate).toISOString().split('T')[0] : ''
    });
  } catch (error) {
    console.error('获取用户信息失败:', error);
    res.status(500).json({ message: '服务器错误' });
  }
});

/**
 * 更新用户信息
 * PUT /api/user/profile
 */
router.put('/profile', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;
    const { nickname } = req.body;

    // 验证昵称
    if (!nickname || nickname.trim().length === 0) {
      return res.status(400).json({ message: '昵称不能为空' });
    }

    if (nickname.length > 20) {
      return res.status(400).json({ message: '昵称最长20个字符' });
    }

    const nicknameRegex = /^[\u4e00-\u9fa5_a-zA-Z0-9]+$/;
    if (!nicknameRegex.test(nickname)) {
      return res.status(400).json({ message: '仅支持中英文、数字和下划线' });
    }

    // 更新数据库
    await pool.query(
      'UPDATE users SET nickname = ? WHERE id = ?',
      [nickname.trim(), userId]
    );

    res.json({ message: '更新成功', nickname: nickname.trim() });
  } catch (error) {
    console.error('更新用户信息失败:', error);
    res.status(500).json({ message: '服务器错误' });
  }
});

/**
 * 上传头像
 * POST /api/user/avatar
 */
router.post('/avatar', authenticateToken, upload.single('avatar'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: '请选择要上传的图片' });
    }

    const userId = req.user.id;

    // 构建图片URL
    const avatarUrl = `/uploads/avatars/${req.file.filename}`;

    // 更新数据库
    await pool.query(
      'UPDATE users SET avatar = ? WHERE id = ?',
      [avatarUrl, userId]
    );

    res.json({
      message: '上传成功',
      avatar: avatarUrl
    });
  } catch (error) {
    console.error('上传头像失败:', error);
    res.status(500).json({ message: '服务器错误' });
  }
});

/**
 * 修改密码
 * PUT /api/user/password
 */
router.put('/password', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;
    const { oldPassword, newPassword } = req.body;

    // 验证参数
    if (!oldPassword || !newPassword) {
      return res.status(400).json({ message: '请填写完整信息' });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({ message: '新密码长度不能少于6位' });
    }

    // 获取用户当前密码
    const [rows] = await pool.query(
      'SELECT password FROM users WHERE id = ?',
      [userId]
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: '用户不存在' });
    }

    const bcrypt = require('bcryptjs');

    // 验证旧密码
    const isValid = await bcrypt.compare(oldPassword, rows[0].password);
    if (!isValid) {
      return res.status(400).json({ message: '当前密码错误' });
    }

    // 加密新密码
    const hashedPassword = await bcrypt.hash(newPassword, 10);

    // 更新密码
    await pool.query(
      'UPDATE users SET password = ? WHERE id = ?',
      [hashedPassword, userId]
    );

    res.json({ message: '密码修改成功' });
  } catch (error) {
    console.error('修改密码失败:', error);
    res.status(500).json({ message: '服务器错误' });
  }
});

/**
 * 注销账号
 * POST /api/user/delete
 * Body: { password }
 */
router.post('/delete', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;
    const { password } = req.body;

    if (!password) {
      return res.status(400).json({ message: '请输入密码' });
    }

    // 获取用户密码
    const [rows] = await pool.query(
      'SELECT password FROM users WHERE id = ?',
      [userId]
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: '用户不存在' });
    }

    const bcrypt = require('bcryptjs');

    const isValid = await bcrypt.compare(password, rows[0].password);
    if (!isValid) {
      return res.status(400).json({ message: '密码错误' });
    }

    // 删除用户
    await pool.query('DELETE FROM users WHERE id = ?', [userId]);

    res.json({ message: '账号已注销' });
  } catch (error) {
    console.error('注销账号失败:', error);
    res.status(500).json({ message: '服务器错误' });
  }
});

/**
 * 获取用户存储空间信息
 * GET /api/user/storage
 */
router.get('/storage', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;
    
    // 查询用户存储信息
    const [rows] = await pool.query(
      'SELECT total_storage, used_storage FROM users WHERE id = ?',
      [userId]
    );
    
    if (rows.length === 0) {
      return res.status(404).json({ message: '用户不存在' });
    }
    
    const total_storage = rows[0].total_storage || 10737418240;
    const used_storage = rows[0].used_storage || 0;
    const remaining = total_storage - used_storage;

    // 转换为GB并计算百分比
    const totalGB = (total_storage / (1024 * 1024 * 1024)).toFixed(2);
    const usedGB = (used_storage / (1024 * 1024 * 1024)).toFixed(2);
    const remainingGB = (remaining / (1024 * 1024 * 1024)).toFixed(2);
    const percentage = total_storage > 0 ? Math.round((used_storage / total_storage) * 100) : 0;
    
    res.json({
      code: 200,
      data: {
        total: parseFloat(totalGB),
        used: parseFloat(usedGB),
        remaining: parseFloat(remainingGB),
        percentage
      }
    });
  } catch (error) {
    console.error('获取存储信息失败:', error);
    res.status(500).json({ message: '服务器错误' });
  }
});

module.exports = router;
