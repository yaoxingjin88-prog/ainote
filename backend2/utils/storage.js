/**
 * 存储空间管理工具函数
 * 用于管理用户存储空间的上传/删除操作
 */

const pool = require('../db/index');

/**
 * 增加已用存储空间
 * @param {number} userId - 用户ID
 * @param {number} size - 增加的大小（字节）
 * @returns {Promise<Object>} - 返回更新后的存储信息
 */
async function addUsedStorage(userId, size) {
  try {
    // 获取当前存储信息
    const [rows] = await pool.query(
      'SELECT total_storage, used_storage FROM users WHERE id = ?',
      [userId]
    );

    if (rows.length === 0) {
      throw new Error('用户不存在');
    }

    const total_storage = rows[0].total_storage || 10737418240;
    const used_storage = rows[0].used_storage || 0;

    // 检查是否超出总空间
    if (used_storage + size > total_storage) {
      throw new Error('存储空间不足');
    }

    // 更新已用空间
    await pool.query(
      'UPDATE users SET used_storage = used_storage + ? WHERE id = ?',
      [size, userId]
    );

    // 返回更新后的信息
    const newUsed = used_storage + size;
    return {
      total: total_storage,
      used: newUsed,
      remaining: total_storage - newUsed,
      percentage: Math.round((newUsed / total_storage) * 100)
    };
  } catch (error) {
    console.error('增加存储空间失败:', error);
    throw error;
  }
}

/**
 * 减少已用存储空间
 * @param {number} userId - 用户ID
 * @param {number} size - 减少的大小（字节）
 * @returns {Promise<Object>} - 返回更新后的存储信息
 */
async function reduceUsedStorage(userId, size) {
  try {
    // 获取当前存储信息
    const [rows] = await pool.query(
      'SELECT total_storage, used_storage FROM users WHERE id = ?',
      [userId]
    );

    if (rows.length === 0) {
      throw new Error('用户不存在');
    }

    const total_storage = rows[0].total_storage || 10737418240;
    const used_storage = rows[0].used_storage || 0;

    // 确保不会减到负数
    const newUsed = Math.max(0, used_storage - size);

    // 更新已用空间
    await pool.query(
      'UPDATE users SET used_storage = ? WHERE id = ?',
      [newUsed, userId]
    );

    // 返回更新后的信息
    return {
      total: total_storage,
      used: newUsed,
      remaining: total_storage - newUsed,
      percentage: Math.round((newUsed / total_storage) * 100)
    };
  } catch (error) {
    console.error('减少存储空间失败:', error);
    throw error;
  }
}

/**
 * 检查用户是否有足够的存储空间
 * @param {number} userId - 用户ID
 * @param {number} requiredSize - 需要的空间大小（字节）
 * @returns {Promise<boolean>} - 是否有足够空间
 */
async function hasEnoughStorage(userId, requiredSize) {
  try {
    const [rows] = await pool.query(
      'SELECT total_storage, used_storage FROM users WHERE id = ?',
      [userId]
    );

    if (rows.length === 0) {
      return false;
    }

    const total_storage = rows[0].total_storage || 10737418240;
    const used_storage = rows[0].used_storage || 0;
    return (total_storage - used_storage) >= requiredSize;
  } catch (error) {
    console.error('检查存储空间失败:', error);
    return false;
  }
}

/**
 * 获取用户存储空间信息
 * @param {number} userId - 用户ID
 * @returns {Promise<Object>} - 存储空间信息
 */
async function getStorageInfo(userId) {
  try {
    const [rows] = await pool.query(
      'SELECT total_storage, used_storage FROM users WHERE id = ?',
      [userId]
    );

    if (rows.length === 0) {
      throw new Error('用户不存在');
    }

    const total_storage = rows[0].total_storage || 10737418240;
    const used_storage = rows[0].used_storage || 0;
    const remaining = total_storage - used_storage;

    return {
      total: total_storage,
      used: used_storage,
      remaining: remaining,
      percentage: total_storage > 0 ? Math.round((used_storage / total_storage) * 100) : 0
    };
  } catch (error) {
    console.error('获取存储信息失败:', error);
    throw error;
  }
}

/**
 * 格式化存储大小为可读格式
 * @param {number} bytes - 字节数
 * @returns {string} - 格式化后的字符串
 */
function formatStorageSize(bytes) {
  if (bytes === 0) return '0 B';

  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const k = 1024;
  const i = Math.floor(Math.log(bytes) / Math.log(k));

  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + units[i];
}

module.exports = {
  addUsedStorage,
  reduceUsedStorage,
  hasEnoughStorage,
  getStorageInfo,
  formatStorageSize
};
