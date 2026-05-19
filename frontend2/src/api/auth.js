import request from './request'

export const authApi = {
  register(data) {
    return request.post('/auth/register', data)
  },

  login(data) {
    return request.post('/auth/login', data)
  },

  getMe() {
    return request.get('/auth/me')
  },

  sendEmailCode(email) {
    return request.post('/auth/email-code/send', { email })
  },

  googleCallback(code) {
    return request.post('/auth/google/callback', { code })
  },

  giteeCallback(code) {
    return request.post('/auth/gitee/callback', { code })
  },

  resetPassword(data) {
    return request.post('/auth/reset-password', data)
  },

  checkEmail(email) {
    return request.post('/auth/check-email', { email })
  }
}
