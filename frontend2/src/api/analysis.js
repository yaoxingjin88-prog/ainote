import request from './request'

export function getPieAnalysis(userId) {
  return request({
    url: '/analysis/pie',
    method: 'get',
    params: { userId }
  })
}

export function getLineAnalysis(userId) {
  return request({
    url: '/analysis/line',
    method: 'get',
    params: { userId }
  })
}

export function getBarAnalysis(userId) {
  return request({
    url: '/analysis/bar',
    method: 'get',
    params: { userId }
  })
}

export function getStatsAnalysis(userId) {
  return request({
    url: '/analysis/stats',
    method: 'get',
    params: { userId }
  })
}
