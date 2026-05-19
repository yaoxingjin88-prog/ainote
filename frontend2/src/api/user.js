import request from './request'

/**
 * 获取用户信息
 */
export function getUserProfile() {
  return request({
    url: '/user/profile',
    method: 'get'
  })
}

/**
 * 更新用户信息
 * @param {Object} data - { nickname }
 */
export function updateUserProfile(data) {
  return request({
    url: '/user/profile',
    method: 'put',
    data
  })
}

/**
 * 上传头像
 * @param {FormData} formData - 包含头像文件的 FormData
 */
export function uploadAvatar(formData) {
  return request({
    url: '/user/avatar',
    method: 'post',
    data: formData
    // 注意：不要手动设置 Content-Type，让 axios 自动设置并包含 boundary
  })
}

/**
 * 修改密码
 * @param {Object} data - { oldPassword, newPassword }
 */
export function updatePassword(data) {
  return request({
    url: '/user/password',
    method: 'put',
    data
  })
}

/**
 * 注销账号
 * @param {Object} data - { password }
 */
export function deleteAccount(data) {
  return request({
    url: '/user/delete',
    method: 'post',
    data
  })
}
