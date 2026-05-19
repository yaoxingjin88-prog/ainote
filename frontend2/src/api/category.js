import request from './request'

/**
 * 获取分类列表
 */
export function getCategories(userId) {
  return request({
    url: '/catemanage/list',
    method: 'get',
    params: { userId }
  })
}

/**
 * 新增分类
 * @param {Object} data - { userId, name, parent_id }
 */
export function createCategory(data) {
  return request({
    url: '/catemanage/add',
    method: 'post',
    params: data
  })
}

/**
 * 更新分类
 * @param {number} id - 分类ID
 * @param {Object} data - { userId, name, parent_id }
 */
export function updateCategory(id, data) {
  return request({
    url: `/catemanage/update/${id}`,
    method: 'put',
    params: data
  })
}

/**
 * 删除分类
 * @param {number} id - 分类ID
 */
export function deleteCategory(id) {
  return request({
    url: `/catemanage/delete/${id}`,
    method: 'delete'
  })
}

/**
 * 获取分类统计
 */
export function getCategoryStats(userId) {
  return request({
    url: '/catemanage/stats',
    method: 'get',
    params: { userId }
  })
}

/**
 * 获取分类下的笔记
 * @param {number} categoryId - 分类ID
 * @param {number} userId - 用户ID
 */
export function getNotesByCategory(categoryId, userId) {
  return request({
    url: '/catemanage/notes',
    method: 'get',
    params: { category_id: categoryId, userId }
  })
}