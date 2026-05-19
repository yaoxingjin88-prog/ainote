const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const axios = require('axios');
const { HttpsProxyAgent } = require('https-proxy-agent');
const pool = require('../db/index');
const { verifyCaptcha } = require('./captcha');
const { verifyEmailCode } = require('./emailCode');
const { parseBrowser, parseOS, getClientIP } = require('../utils/device');

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';

// 注册接口
router.post('/register', async (req, res) => {
  try {
    const { email, password, nickname, code } = req.body;

    // 参数校验
    if (!email || !password) {
      return res.status(400).json({ code: 400, message: '邮箱和密码不能为空' });
    }

    // 邮箱格式校验
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ code: 400, message: '邮箱格式不正确' });
    }

    // 密码长度校验
    if (password.length < 6) {
      return res.status(400).json({ code: 400, message: '密码长度至少6位' });
    }

    // 邮箱验证码校验
    const verifyResult = verifyEmailCode(email, code)
    if (!verifyResult.success) {
      return res.status(400).json({ code: 400, message: verifyResult.message })
    }

    // 检查邮箱是否已存在
    const [existingUsers] = await pool.query('SELECT id FROM users WHERE email = ?', [email]);
    if (existingUsers.length > 0) {
      return res.status(409).json({ code: 409, message: '该邮箱已被注册' });
    }

    // 加密密码
    const hashedPassword = await bcrypt.hash(password, 10);

    // 插入用户
    const [result] = await pool.query(
      'INSERT INTO users (email, password, nickname) VALUES (?, ?, ?)',
      [email, hashedPassword, nickname || email.split('@')[0]]
    );

    res.status(201).json({
      code: 200,
      message: '注册成功'
    });
  } catch (err) {
    console.error('注册错误:', err);
    res.status(500).json({ code: 500, message: '服务器错误', error: err.message });
  }
});

// 登录接口
router.post('/login', async (req, res) => {
  try {
    const { email, password, code, uuid, deviceId } = req.body;

    // 参数校验
    if (!email || !password) {
      return res.status(400).json({ code: 400, message: '邮箱和密码不能为空' });
    }

    // 验证码校验
    if (!verifyCaptcha(uuid, code)) {
      return res.status(400).json({ code: 400, message: '验证码错误或已过期' });
    }

    // 查询用户
    const [users] = await pool.query(
      'SELECT id, email, password, nickname, avatar, created_at FROM users WHERE email = ?',
      [email]
    );

    if (users.length === 0) {
      return res.status(401).json({ code: 401, message: '邮箱或密码错误' });
    }

    const user = users[0];

    // 验证密码
    const isValidPassword = await bcrypt.compare(password, user.password);
    if (!isValidPassword) {
      return res.status(401).json({ code: 401, message: '邮箱或密码错误' });
    }

    const ua = req.headers['user-agent'] || ''
    const browser = parseBrowser(ua)
    const os = parseOS(ua)
    const ip = getClientIP(req)
    const currentDeviceId = deviceId || crypto.randomUUID()

    // 记录或更新设备信息
    await pool.query(
      `INSERT INTO device_sessions (user_id, device_id, browser, os, ip, is_current, is_online)
       VALUES (?, ?, ?, ?, ?, 1, 1)
       ON DUPLICATE KEY UPDATE browser = VALUES(browser), os = VALUES(os),
         ip = VALUES(ip), login_time = NOW(), last_active = NOW(), is_online = 1, is_current = 1`,
      [user.id, currentDeviceId, browser, os, ip]
    );

    // 将其他设备标记为非本机
    await pool.query(
      'UPDATE device_sessions SET is_current = 0 WHERE user_id = ? AND device_id != ?',
      [user.id, currentDeviceId]
    );

    // 生成 JWT，携带 deviceId
    const token = jwt.sign(
      { userId: user.id, email: user.email, deviceId: currentDeviceId },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.json({
      code: 200,
      message: '登录成功',
      data: {
        token,
        deviceId: currentDeviceId,
        user: {
          id: user.id,
          email: user.email,
          nickname: user.nickname,
          avatar: user.avatar,
          registerDate: user.created_at
        }
      }
    });
  } catch (err) {
    console.error('登录错误:', err);
    res.status(500).json({ code: 500, message: '服务器错误', error: err.message });
  }
});

// 获取当前用户信息（需要认证）
router.get('/me', async (req, res) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ code: 401, message: '未提供认证令牌' });
    }

    const token = authHeader.substring(7);
    const decoded = jwt.verify(token, JWT_SECRET);

    const [users] = await pool.query(
      'SELECT id, email, nickname, avatar, created_at, password FROM users WHERE id = ?',
      [decoded.userId]
    );

    if (users.length === 0) {
      return res.status(404).json({ code: 404, message: '用户不存在' });
    }

    const user = users[0];
    const isDefaultPassword = await bcrypt.compare('123456aa', user.password);

    res.json({
      code: 200,
      data: {
        id: user.id,
        email: user.email,
        nickname: user.nickname,
        avatar: user.avatar,
        registerDate: user.created_at,
        passwordSet: !isDefaultPassword
      }
    });
  } catch (err) {
    if (err.name === 'JsonWebTokenError') {
      return res.status(401).json({ code: 401, message: '无效的认证令牌' });
    }
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ code: 401, message: '认证令牌已过期' });
    }
    console.error('获取用户信息错误:', err);
    res.status(500).json({ code: 500, message: '服务器错误', error: err.message });
  }
});

// 修改密码
router.post('/change-password', async (req, res) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ code: 401, message: '未提供认证令牌' });
    }

    const token = authHeader.substring(7);
    const decoded = jwt.verify(token, JWT_SECRET);

    const { oldPassword, newPassword } = req.body;
    if (!oldPassword || !newPassword) {
      return res.status(400).json({ code: 400, message: '请填写原密码和新密码' });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({ code: 400, message: '新密码长度至少6位' });
    }

    const [users] = await pool.query(
      'SELECT id, password FROM users WHERE id = ?',
      [decoded.userId]
    );

    if (users.length === 0) {
      return res.status(404).json({ code: 404, message: '用户不存在' });
    }

    const isValidPassword = await bcrypt.compare(oldPassword, users[0].password);
    if (!isValidPassword) {
      return res.status(401).json({ code: 401, message: '原密码错误' });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    await pool.query(
      'UPDATE users SET password = ? WHERE id = ?',
      [hashedPassword, decoded.userId]
    );

    res.json({ code: 200, message: '密码修改成功' });
  } catch (err) {
    if (err.name === 'JsonWebTokenError') {
      return res.status(401).json({ code: 401, message: '无效的认证令牌' });
    }
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ code: 401, message: '认证令牌已过期' });
    }
    console.error('修改密码错误:', err);
    res.status(500).json({ code: 500, message: '服务器错误', error: err.message });
  }
});

// Google OAuth 回调
router.post('/google/callback', async (req, res) => {
  try {
    const { code } = req.body;
    if (!code) {
      return res.status(400).json({ code: 400, message: '缺少授权码' });
    }

    const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID;
    const GOOGLE_CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET;
    const GOOGLE_REDIRECT_URI = process.env.GOOGLE_REDIRECT_URI || 'http://localhost:5173/login/google/callback';

    // 配置代理
    const proxyUrl = process.env.HTTPS_PROXY || process.env.HTTP_PROXY;
    const axiosConfig = {};
    if (proxyUrl) {
      axiosConfig.httpsAgent = new HttpsProxyAgent(proxyUrl);
    }

    // 用 code 换取 access_token
    const tokenRes = await axios.post('https://oauth2.googleapis.com/token', new URLSearchParams({
      code,
      client_id: GOOGLE_CLIENT_ID,
      client_secret: GOOGLE_CLIENT_SECRET,
      redirect_uri: GOOGLE_REDIRECT_URI,
      grant_type: 'authorization_code'
    }), {
      ...axiosConfig,
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
    });

    const tokenData = tokenRes.data;
    if (!tokenData.access_token) {
      return res.status(401).json({ code: 401, message: 'Google 授权失败' });
    }

    // 获取 Google 用户信息
    const userRes = await axios.get('https://www.googleapis.com/oauth2/v2/userinfo', {
      ...axiosConfig,
      headers: { Authorization: `Bearer ${tokenData.access_token}` }
    });

    const googleUser = userRes.data;
    if (!googleUser.email) {
      return res.status(401).json({ code: 401, message: '无法获取 Google 用户信息' });
    }

    // 查找或创建用户
    const [existingUsers] = await pool.query(
      'SELECT id, email, nickname, avatar, created_at FROM users WHERE email = ?',
      [googleUser.email]
    );

    let user;
    if (existingUsers.length > 0) {
      user = existingUsers[0];
    } else {
      const nickname = googleUser.name || googleUser.email.split('@')[0];
      const avatar = googleUser.picture || null;
      const hashedPassword = await bcrypt.hash('123456aa', 10);

      const [result] = await pool.query(
        'INSERT INTO users (email, password, nickname, avatar) VALUES (?, ?, ?, ?)',
        [googleUser.email, hashedPassword, nickname, avatar]
      );

      user = { id: result.insertId, email: googleUser.email, nickname, avatar, created_at: new Date() };
    }

    // 记录设备信息
    const ua = req.headers['user-agent'] || '';
    const browser = parseBrowser(ua);
    const os = parseOS(ua);
    const ip = getClientIP(req);
    const deviceId = crypto.randomUUID();

    await pool.query(
      `INSERT INTO device_sessions (user_id, device_id, browser, os, ip, is_current, is_online)
       VALUES (?, ?, ?, ?, ?, 1, 1)
       ON DUPLICATE KEY UPDATE browser = VALUES(browser), os = VALUES(os),
         ip = VALUES(ip), login_time = NOW(), last_active = NOW(), is_online = 1, is_current = 1`,
      [user.id, deviceId, browser, os, ip]
    );

    await pool.query(
      'UPDATE device_sessions SET is_current = 0 WHERE user_id = ? AND device_id != ?',
      [user.id, deviceId]
    );

    // 生成 JWT
    const token = jwt.sign(
      { userId: user.id, email: user.email, deviceId },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.json({
      code: 200,
      message: 'Google 登录成功',
      data: {
        token,
        deviceId,
        user: {
          id: user.id,
          email: user.email,
          nickname: user.nickname,
          avatar: user.avatar,
          registerDate: user.created_at
        }
      }
    });
  } catch (err) {
    console.error('Google 登录错误:', err.message);
    if (err.response) {
      console.error('Google API 错误详情:', err.response.data);
    }
    res.status(500).json({ code: 500, message: '服务器错误', error: err.message });
  }
});

// Gitee OAuth 回调
router.post('/gitee/callback', async (req, res) => {
  try {
    const { code } = req.body;
    console.log('收到 Gitee 回调请求, code:', code);

    if (!code) {
      return res.status(400).json({ code: 400, message: '缺少授权码' });
    }

    const GITEE_CLIENT_ID = process.env.GITEE_CLIENT_ID;
    const GITEE_CLIENT_SECRET = process.env.GITEE_CLIENT_SECRET;
    const GITEE_REDIRECT_URI = process.env.GITEE_REDIRECT_URI || 'http://localhost:5173/login/gitee/callback';

    console.log('Gitee OAuth 请求参数:');
    console.log('  code:', code);
    console.log('  client_id:', GITEE_CLIENT_ID);
    console.log('  redirect_uri:', GITEE_REDIRECT_URI);
    console.log('正在请求 Gitee token 接口...');

    // 用 code 换取 access_token
    const tokenRes = await axios.post('https://gitee.com/oauth/token', new URLSearchParams({
      code,
      client_id: GITEE_CLIENT_ID,
      client_secret: GITEE_CLIENT_SECRET,
      redirect_uri: GITEE_REDIRECT_URI,
      grant_type: 'authorization_code'
    }), {
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      timeout: 10000
    });

    console.log('Gitee token 响应:', JSON.stringify(tokenRes.data, null, 2));
    const tokenData = tokenRes.data;
    if (!tokenData.access_token) {
      return res.status(401).json({ code: 401, message: 'Gitee 授权失败' });
    }

    console.log('正在获取 Gitee 用户信息...');
    // 获取 Gitee 用户信息
    const userRes = await axios.get('https://gitee.com/api/v5/user', {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
      timeout: 10000
    });

    console.log('Gitee 用户信息:', JSON.stringify(userRes.data, null, 2));
    const giteeUser = userRes.data;

    // 检查邮箱是否公开
    if (!giteeUser.email) {
      return res.status(400).json({
        code: 400,
        message: '您的 Gitee 账号未公开邮箱，请先到 Gitee 个人设置中公开邮箱后再试'
      });
    }

    const email = giteeUser.email;
    const nickname = giteeUser.name || giteeUser.login;
    const avatar = giteeUser.avatar_url || null;

    console.log('处理后的用户信息:');
    console.log('  email:', email);
    console.log('  nickname:', nickname);

    // 用邮箱查找用户
    const [existingUsers] = await pool.query(
      'SELECT id, email, nickname, avatar, created_at FROM users WHERE email = ?',
      [email]
    );

    let user;
    if (existingUsers.length > 0) {
      // 找到已有用户，直接登录
      user = existingUsers[0];
      console.log('通过邮箱找到已有用户:', user.id);
    } else {
      // 没找到，创建新用户
      const hashedPassword = await bcrypt.hash('123456aa', 10);

      const [result] = await pool.query(
        'INSERT INTO users (email, password, nickname, avatar) VALUES (?, ?, ?, ?)',
        [email, hashedPassword, nickname, avatar]
      );

      user = { id: result.insertId, email, nickname, avatar, created_at: new Date() };
      console.log('创建新用户:', user.id);
    }

    // 记录设备信息
    const ua = req.headers['user-agent'] || '';
    const browser = parseBrowser(ua);
    const os = parseOS(ua);
    const ip = getClientIP(req);
    const deviceId = crypto.randomUUID();

    await pool.query(
      `INSERT INTO device_sessions (user_id, device_id, browser, os, ip, is_current, is_online)
       VALUES (?, ?, ?, ?, ?, 1, 1)
       ON DUPLICATE KEY UPDATE browser = VALUES(browser), os = VALUES(os),
         ip = VALUES(ip), login_time = NOW(), last_active = NOW(), is_online = 1, is_current = 1`,
      [user.id, deviceId, browser, os, ip]
    );

    await pool.query(
      'UPDATE device_sessions SET is_current = 0 WHERE user_id = ? AND device_id != ?',
      [user.id, deviceId]
    );

    // 生成 JWT
    const token = jwt.sign(
      { userId: user.id, email: user.email, deviceId },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.json({
      code: 200,
      message: 'Gitee 登录成功',
      data: {
        token,
        deviceId,
        user: {
          id: user.id,
          email: user.email,
          nickname: user.nickname,
          avatar: user.avatar,
          registerDate: user.created_at
        }
      }
    });
  } catch (err) {
    console.error('===== Gitee 登录错误 =====');
    console.error('错误信息:', err.message);
    if (err.response) {
      console.error('HTTP 状态码:', err.response.status);
      console.error('响应数据:', JSON.stringify(err.response.data, null, 2));
    }
    console.error('========================');
    res.status(500).json({ code: 500, message: '服务器错误', error: err.message });
  }
});

// 检查邮箱是否已注册
router.post('/check-email', async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ code: 400, message: '邮箱不能为空' });
    }
    const [users] = await pool.query('SELECT id FROM users WHERE email = ?', [email]);
    if (users.length === 0) {
      return res.status(404).json({ code: 404, message: '该邮箱未注册' });
    }
    res.json({ code: 200, message: '邮箱已注册' });
  } catch (err) {
    console.error('检查邮箱错误:', err);
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
});

// 重置密码接口
router.post('/reset-password', async (req, res) => {
  try {
    const { email, code, newPassword } = req.body;

    if (!email || !code || !newPassword) {
      return res.status(400).json({ code: 400, message: '邮箱、验证码和新密码不能为空' });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({ code: 400, message: '密码长度至少6位' });
    }

    // 邮箱验证码校验
    const verifyResult = verifyEmailCode(email, code);
    if (!verifyResult.success) {
      return res.status(400).json({ code: 400, message: verifyResult.message });
    }

    // 检查邮箱是否存在
    const [users] = await pool.query('SELECT id FROM users WHERE email = ?', [email]);
    if (users.length === 0) {
      return res.status(404).json({ code: 404, message: '该邮箱未注册' });
    }

    // 加密新密码并更新
    const hashedPassword = await bcrypt.hash(newPassword, 10);
    await pool.query('UPDATE users SET password = ? WHERE email = ?', [hashedPassword, email]);

    res.json({ code: 200, message: '密码重置成功，请使用新密码登录' });
  } catch (err) {
    console.error('重置密码错误:', err);
    res.status(500).json({ code: 500, message: '服务器错误', error: err.message });
  }
});

module.exports = router;
