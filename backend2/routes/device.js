/**
 * 登录设备管理路由
 * - GET    /api/device/list        获取当前用户所有登录设备
 * - POST   /api/device/kick        强制下线指定设备
 * - POST   /api/device/mark-current 标记本机设备
 */

const express = require('express');
const pool = require('../db/index');
const { authenticateToken, kickDevice } = require('../middleware/auth');

const router = express.Router();

/**
 * GET /api/device/list
 * 获取当前用户所有登录设备
 */
router.get('/list', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;

    const [rows] = await pool.query(
      `SELECT id, device_id, browser, os, ip, login_time, last_active, is_current, is_online
       FROM device_sessions
       WHERE user_id = ?
       ORDER BY is_current DESC, login_time DESC`,
      [userId]
    );

    const list = rows.map(row => {
      const time = row.login_time ? new Date(row.login_time) : null
      const loginTime = time ? time.toLocaleString('zh-CN', { hour12: false }) : ''
      const ip = row.ip === '::1' || row.ip === '::ffff:127.0.0.1' ? '127.0.0.1' : row.ip
      return {
        id: row.id,
        deviceId: row.device_id,
        browser: row.browser,
        os: row.os,
        ip,
        loginTime,
        lastActive: row.last_active,
        isCurrent: !!row.is_current,
        isOnline: !!row.is_online
      }
    });

    res.json({ code: 200, data: list });
  } catch (error) {
    console.error('获取设备列表失败:', error);
    res.status(500).json({ message: '服务器错误' });
  }
});

/**
 * POST /api/device/kick
 * Body: { deviceId }
 * 强制下线指定设备，标记离线并将设备加入踢下线集合
 */
router.post('/kick', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;
    const { deviceId } = req.body;

    if (!deviceId) {
      return res.status(400).json({ message: '设备ID不能为空' });
    }

    if (deviceId === req.user.deviceId) {
      return res.status(400).json({ message: '不能下线本机设备' });
    }

    // 标记离线
    await pool.query(
      'UPDATE device_sessions SET is_online = 0 WHERE user_id = ? AND device_id = ?',
      [userId, deviceId]
    );

    kickDevice(deviceId);

    res.json({ code: 200, message: '设备已下线' });
  } catch (error) {
    console.error('下线设备失败:', error);
    res.status(500).json({ message: '服务器错误' });
  }
});

/**
 * POST /api/device/mark-current
 * Body: { deviceId }
 * 将指定设备标记为本机
 */
router.post('/mark-current', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;
    const { deviceId } = req.body;

    if (!deviceId) {
      return res.status(400).json({ message: '设备ID不能为空' });
    }

    await pool.query(
      'UPDATE device_sessions SET is_current = 0 WHERE user_id = ?',
      [userId]
    );

    await pool.query(
      'UPDATE device_sessions SET is_current = 1, is_online = 1 WHERE user_id = ? AND device_id = ?',
      [userId, deviceId]
    );

    res.json({ code: 200, message: '已标记为本机' });
  } catch (error) {
    console.error('标记本机失败:', error);
    res.status(500).json({ message: '服务器错误' });
  }
});

module.exports = router;
