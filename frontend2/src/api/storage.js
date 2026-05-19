import request from './request'

/**
 * 获取用户存储空间信息
 * @returns {Promise<Object>} 存储空间信息
 */
export function getStorageInfo() {
  return request({
    url: '/user/storage',
    method: 'get'
  })
}
