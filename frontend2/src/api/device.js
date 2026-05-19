import request from './request'

export function getDeviceList() {
  return request({
    url: '/device/list',
    method: 'get'
  })
}

export function kickDevice(deviceId) {
  return request({
    url: '/device/kick',
    method: 'post',
    data: { deviceId }
  })
}

export function markCurrentDevice(deviceId) {
  return request({
    url: '/device/mark-current',
    method: 'post',
    data: { deviceId }
  })
}
