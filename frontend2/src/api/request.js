import axios from 'axios'
import { ElMessage } from 'element-plus'

const request = axios.create({
  baseURL: 'http://localhost:3000/api',
  timeout: 10000
})

// 请求拦截器
request.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => {
    return Promise.reject(error)
  }
)

// 响应拦截器
request.interceptors.response.use(
  (response) => {
    const res = response.data
    if (res.code !== undefined) {
      if (res.code !== 200) {
        return Promise.reject(new Error(res.message || '请求失败'))
      }
      return res.data
    }
    if (res.status !== undefined) {
      if (res.status !== 0) {
        return Promise.reject(new Error(res.message || '请求失败'))
      }
      return res.data
    }
    return res
  },
  (error) => {
    if (error.response) {
        const errMsg = error.response.data?.message || '请求失败'
        if (error.response.status === 401) {
          localStorage.removeItem('token')
          localStorage.removeItem('user')
          if (window.location.pathname !== '/login') {
            if (errMsg && errMsg.includes('强制下线')) {
              ElMessage.warning('该设备已被强制下线，请重新登录')
            }
            window.location.href = '/login'
          }
        }
        return Promise.reject(new Error(errMsg))
    }
    ElMessage.error('网络错误')
    return Promise.reject(error)
  }
)

export default request
