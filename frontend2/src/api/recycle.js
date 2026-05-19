import request from './request'

export function getRecycleList(userId) {
  return request({
    url: '/recybin/recycle/list',
    method: 'get',
    params: { userId }
  })
}

export function restoreItem(id, userId, type) {
  return request({
    url: `/recybin/recycle/restore/${id}`,
    method: 'put',
    params: { userId, type }
  })
}

export function deleteItemPermanently(id, userId, type) {
  return request({
    url: `/recybin/recycle/permanent/${id}`,
    method: 'delete',
    params: { userId, type }
  })
}
