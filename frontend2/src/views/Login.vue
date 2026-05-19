<script setup>
import { ref, reactive, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { User, Lock, Message, Loading, Key } from '@element-plus/icons-vue'
import { authApi } from '../api/auth'
import { getCaptcha } from '../api/captcha'

const router = useRouter()
const isLogin = ref(true)
const loading = ref(false)
const captchaImg = ref('')
const captchaUuid = ref('')

const sendingCode = ref(false)
const countdown = ref(0)
let countdownTimer = null

const loginForm = reactive({
  email: '',
  password: '',
  code: '',
  rememberMe: false
})

const registerForm = reactive({
  email: '',
  password: '',
  confirmPassword: '',
  nickname: '',
  emailCode: ''
})

// 忘记密码相关状态
const showResetDialog = ref(false)
const resetStep = ref(1)
const resetLoading = ref(false)
const resetSendingCode = ref(false)
const resetCountdown = ref(0)
let resetCountdownTimer = null
const resetForm = reactive({
  email: '',
  code: '',
  newPassword: '',
  confirmPassword: ''
})

const loadCaptcha = async () => {
  try {
    const data = await getCaptcha()
    captchaImg.value = data.img
    captchaUuid.value = data.uuid
  } catch (error) {
    console.error('获取验证码失败', error)
  }
}

onMounted(() => {
  loadCaptcha()
  const savedEmail = localStorage.getItem('remembered_email')
  if (savedEmail) {
    loginForm.email = savedEmail
    loginForm.rememberMe = true
  }
})

onUnmounted(() => {
  if (countdownTimer) clearInterval(countdownTimer)
  if (resetCountdownTimer) clearInterval(resetCountdownTimer)
})

const sendEmailCode = async () => {
  if (!registerForm.email) {
    ElMessage.warning('请先输入邮箱')
    return
  }
  if (sendingCode.value || countdown.value > 0) return

  sendingCode.value = true
  try {
    await authApi.sendEmailCode(registerForm.email)
    ElMessage.success('验证码已发送，请查收邮件')
    countdown.value = 60
    countdownTimer = setInterval(() => {
      countdown.value--
      if (countdown.value <= 0) {
        clearInterval(countdownTimer)
        countdownTimer = null
      }
    }, 1000)
  } catch (error) {
    ElMessage.error(error.message || '发送失败，请稍后重试')
  } finally {
    sendingCode.value = false
  }
}

const loginRules = {
  email: [
    { required: true, message: '请输入邮箱', trigger: 'blur' },
    { type: 'email', message: '邮箱格式不正确', trigger: 'blur' }
  ],
  password: [
    { required: true, message: '请输入密码', trigger: 'blur' },
    { min: 6, message: '密码长度至少6位', trigger: 'blur' }
  ],
  code: [
    { required: true, message: '请输入验证码', trigger: 'blur' }
  ]
}

const registerRules = {
  email: [
    { required: true, message: '请输入邮箱', trigger: 'blur' },
    { type: 'email', message: '邮箱格式不正确', trigger: 'blur' }
  ],
  password: [
    { required: true, message: '请输入密码', trigger: 'blur' },
    { min: 6, message: '密码长度至少6位', trigger: 'blur' },
    {
      validator: (rule, value, callback) => {
        if (!/[A-Za-z]/.test(value) || !/[0-9]/.test(value)) {
          callback(new Error('密码需包含字母和数字'))
        } else {
          callback()
        }
      },
      trigger: 'blur'
    }
  ],
  confirmPassword: [
    { required: true, message: '请确认密码', trigger: 'blur' },
    {
      validator: (rule, value, callback) => {
        if (value !== registerForm.password) {
          callback(new Error('两次输入的密码不一致'))
        } else {
          callback()
        }
      },
      trigger: 'blur'
    }
  ],
  emailCode: [
    { required: true, message: '请输入验证码', trigger: 'blur' }
  ]
}

const loginFormRef = ref()
const registerFormRef = ref()

const handleLogin = async () => {
  if (!loginFormRef.value) return

  await loginFormRef.value.validate(async (valid) => {
    if (!valid) return

    loading.value = true
    try {
      let deviceId = localStorage.getItem('deviceId')
      if (!deviceId) {
        deviceId = crypto.randomUUID()
        localStorage.setItem('deviceId', deviceId)
      }

      const data = await authApi.login({
        email: loginForm.email,
        password: loginForm.password,
        code: loginForm.code,
        uuid: captchaUuid.value,
        deviceId
      })

      localStorage.setItem('token', data.token)
      localStorage.setItem('user', JSON.stringify(data.user))
      if (loginForm.rememberMe) {
        localStorage.setItem('remembered_email', loginForm.email)
      } else {
        localStorage.removeItem('remembered_email')
      }
      ElMessage.success('登录成功')
      router.push('/')
    } catch (error) {
      ElMessage.error(error.message || '登录失败，请重试')
      loadCaptcha()
      loginForm.code = ''
    } finally {
      loading.value = false
    }
  })
}

const handleRegister = async () => {
  if (!registerFormRef.value) return

  await registerFormRef.value.validate(async (valid) => {
    if (!valid) return

    loading.value = true
    try {
      await authApi.register({
        email: registerForm.email,
        password: registerForm.password,
        nickname: registerForm.nickname,
        code: registerForm.emailCode
      })

      ElMessage.success('注册成功，请登录')
      registerForm.emailCode = ''
      isLogin.value = true
    } catch (error) {
      ElMessage.error(error.message || '注册失败，请重试')
    } finally {
      loading.value = false
    }
  })
}

const toggleMode = () => {
  isLogin.value = !isLogin.value
  if (countdownTimer) {
    clearInterval(countdownTimer)
    countdownTimer = null
  }
  countdown.value = 0
}

const handleForgotPassword = () => {
  resetStep.value = 1
  resetForm.email = ''
  resetForm.code = ''
  resetForm.newPassword = ''
  resetForm.confirmPassword = ''
  showResetDialog.value = true
}

const resetSendCode = async () => {
  if (!resetForm.email) {
    ElMessage.warning('请输入邮箱')
    return
  }
  if (resetSendingCode.value || resetCountdown.value > 0) return

  resetSendingCode.value = true
  try {
    await authApi.checkEmail(resetForm.email)
    await authApi.sendEmailCode(resetForm.email)
    ElMessage.success('验证码已发送，请查收邮件')
    resetCountdown.value = 60
    resetCountdownTimer = setInterval(() => {
      resetCountdown.value--
      if (resetCountdown.value <= 0) {
        clearInterval(resetCountdownTimer)
        resetCountdownTimer = null
      }
    }, 1000)
  } catch (error) {
    ElMessage.error(error.message || '发送失败，请稍后重试')
  } finally {
    resetSendingCode.value = false
  }
}

const resetNextStep = () => {
  if (resetStep.value === 1) {
    if (!resetForm.email) {
      ElMessage.warning('请输入邮箱')
      return
    }
    resetStep.value = 2
  } else if (resetStep.value === 2) {
    if (!resetForm.code) {
      ElMessage.warning('请输入验证码')
      return
    }
    resetStep.value = 3
  }
}

const resetPrevStep = () => {
  if (resetStep.value > 1) resetStep.value--
}

const handleResetPassword = async () => {
  if (!resetForm.newPassword || !resetForm.confirmPassword) {
    ElMessage.warning('请填写新密码')
    return
  }
  if (resetForm.newPassword.length < 6) {
    ElMessage.warning('密码长度至少6位')
    return
  }
  if (resetForm.newPassword !== resetForm.confirmPassword) {
    ElMessage.warning('两次输入的密码不一致')
    return
  }

  resetLoading.value = true
  try {
    await authApi.resetPassword({
      email: resetForm.email,
      code: resetForm.code,
      newPassword: resetForm.newPassword
    })
    ElMessage.success('密码重置成功，请使用新密码登录')
    showResetDialog.value = false
    loginForm.email = resetForm.email
    loginForm.password = ''
  } catch (error) {
    ElMessage.error(error.message || '重置失败，请重试')
  } finally {
    resetLoading.value = false
  }
}

const handleSocial = (provider) => {
  if (provider === 'Google') {
    const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID
    const redirectUri = 'http://localhost:5173/login/google/callback'
    const scope = 'openid email profile'
    const url = `https://accounts.google.com/o/oauth2/v2/auth?client_id=${clientId}&redirect_uri=${encodeURIComponent(redirectUri)}&response_type=code&scope=${encodeURIComponent(scope)}&access_type=online`
    window.location.href = url
  } else if (provider === 'Gitee') {
    const clientId = import.meta.env.VITE_GITEE_CLIENT_ID
    const redirectUri = 'http://localhost:5173/login/gitee/callback'
    const url = `https://gitee.com/oauth/authorize?client_id=${clientId}&redirect_uri=${encodeURIComponent(redirectUri)}&response_type=code`
    window.location.href = url
  } else {
    ElMessage.info(`${provider} 登录暂未开放`)
  }
}
</script>

<template>
  <div class="login-page">
    <div class="login-container">
      <!-- 左侧品牌区 -->
      <div class="brand-section">
        <div class="brand-header">
          <div class="logo-container">
            <div class="logo-icon">
              <el-icon :size="24" color="white"><Collection /></el-icon>
            </div>
            <span class="logo-text">星记</span>
          </div>

          <h1 class="slogan">
            记录灵感，<br>
            <span>驱动未来</span>
          </h1>

          <p class="description">
            构建您的下一代 AI 智能工作流。将碎片灵感转化为可执行的结构化任务，让知识管理变得前所未有的智能。
          </p>
        </div>

        <!-- 浮动卡片 -->
        <div class="visual-container">
          <div class="energy-ring"></div>
          <div class="energy-ring ring-2"></div>

          <div class="floating-card card-1">
            <div class="card-header">
              <svg class="card-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5a3 3 0 1 0-5.997.125 4 4 0 0 0-2.526 5.77 4 4 0 0 0 .556 6.588A4 4 0 1 0 12 18Z"/><path d="M12 5a3 3 0 1 1 5.997.125 4 4 0 0 1 2.526 5.77 4 4 0 0 1-.556 6.588A4 4 0 1 1 12 18Z"/><path d="M15 13a4.5 4.5 0 0 1-3-4 4.5 4.5 0 0 1-3 4"/><path d="M17.599 6.5a3 3 0 0 0 .399-1.375"/><path d="M6.003 5.125A3 3 0 0 0 6.401 6.5"/><path d="M3.477 10.896a4 4 0 0 1 .585-.396"/><path d="M19.938 10.5a4 4 0 0 1 .585.396"/><path d="M6 18a4 4 0 0 1-1.967-.516"/><path d="M19.967 17.484A4 4 0 0 1 18 18"/></svg>
              <span>AI 总结提炼</span>
            </div>
            <div class="card-line w-full"></div>
            <div class="card-line w-3-4"></div>
            <div class="card-line w-1-2"></div>
          </div>

          <div class="floating-card card-2">
            <div class="card-header">
              <svg class="card-icon" style="color: #10b981;" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><path d="m9 11 3 3L22 4"/></svg>
              <span>智能任务拆解</span>
            </div>
            <div class="card-line w-full"></div>
            <div class="card-line w-1-2"></div>
          </div>

          <div class="floating-card card-3">
            <div class="card-header">
              <svg class="card-icon" style="color: #8b5cf6;" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="2" width="6" height="6" rx="1"/><rect x="16" y="16" width="6" height="6" rx="1"/><rect x="2" y="16" width="6" height="6" rx="1"/><path d="M5 16v-3a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v3"/><path d="M12 12V9"/></svg>
              <span>知识图谱映射</span>
            </div>
            <div class="card-dots">
              <div class="dot"></div>
              <div class="dot"></div>
              <div class="dot"></div>
            </div>
          </div>
        </div>
      </div>

      <!-- 右侧表单区 -->
      <div class="form-section">
        <div class="form-container">
          <!-- 登录表单 -->
          <div v-if="isLogin" class="form-wrapper">
            <h2>欢迎回来</h2>
            <p class="subtitle">登录以继续您的创作之旅</p>

            <el-form
              ref="loginFormRef"
              :model="loginForm"
              :rules="loginRules"
              class="login-form"
              @submit.prevent="handleLogin"
            >
              <el-form-item prop="email">
                <el-input
                  v-model="loginForm.email"
                  placeholder="请输入邮箱"
                  :prefix-icon="Message"
                  size="large"
                />
              </el-form-item>

              <el-form-item prop="password">
                <el-input
                  v-model="loginForm.password"
                  type="password"
                  placeholder="请输入密码"
                  :prefix-icon="Lock"
                  size="large"
                  show-password
                  @keyup.enter="handleLogin"
                />
              </el-form-item>

              <el-form-item prop="code">
                <div class="captcha-row">
                  <el-input
                    v-model="loginForm.code"
                    placeholder="请输入验证码"
                    :prefix-icon="Key"
                    size="large"
                    maxlength="6"
                    @keyup.enter="handleLogin"
                  />
                  <img
                    v-if="captchaImg"
                    :src="captchaImg"
                    class="captcha-img"
                    @click="loadCaptcha"
                    title="点击刷新"
                  />
                  <el-icon v-else class="captcha-loading"><Loading /></el-icon>
                </div>
              </el-form-item>

              <div class="form-options">
                <el-checkbox v-model="loginForm.rememberMe">记住我</el-checkbox>
                <a class="forgot-link" @click="handleForgotPassword">忘记密码?</a>
              </div>

              <el-button
                type="primary"
                size="large"
                class="submit-btn"
                native-type="button"
                :loading="loading"
                @click="handleLogin"
              >
                登录
              </el-button>
            </el-form>

            <div class="divider">
              <span>或使用以下方式</span>
            </div>

            <div class="social-login">
              <button type="button" class="social-btn" @click="handleSocial('GitHub')">
                <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z"/></svg>
                GitHub
              </button>
              <button type="button" class="social-btn" @click="handleSocial('Google')">
                <svg viewBox="0 0 24 24" width="18" height="18" xmlns="http://www.w3.org/2000/svg"><path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/><path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/><path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/><path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/></svg>
                Google
              </button>
              <button type="button" class="social-btn gitee-btn" @click="handleSocial('Gitee')">
                <svg viewBox="0 0 24 24" width="18" height="18" xmlns="http://www.w3.org/2000/svg"><path d="M11.984 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.016 0zm6.09 5.333c.328 0 .593.266.593.593v1.534a.594.594 0 0 1-.593.593H9.794c-1.864 0-3.376 1.512-3.376 3.376v5.245c0 .328.266.593.593.593h1.534a.594.594 0 0 0 .593-.593v-5.245a.594.594 0 0 1 .593-.593h6.852a.594.594 0 0 1 .593.593v5.245c0 .328.266.593.593.593h1.534a.594.594 0 0 0 .593-.593v-5.245c0-1.864-1.512-3.376-3.376-3.376h-.459a.594.594 0 0 1-.593-.593V6.52c0-.327-.266-.593-.593-.593h-1.534z" fill="#C71D23"/></svg>
                Gitee
              </button>
            </div>

            <div class="switch-mode">
              还没有账号? <a @click="toggleMode">立即注册</a>
            </div>
          </div>

          <!-- 注册表单 -->
          <div v-else class="form-wrapper">
            <h2>创建账号</h2>
            <p class="subtitle">开始您的星记之旅</p>

            <el-form
              ref="registerFormRef"
              :model="registerForm"
              :rules="registerRules"
              class="login-form"
              @submit.prevent="handleRegister"
            >
              <el-form-item prop="email">
                <el-input
                  v-model="registerForm.email"
                  placeholder="请输入邮箱"
                  :prefix-icon="Message"
                  size="large"
                />
              </el-form-item>

              <el-form-item prop="nickname">
                <el-input
                  v-model="registerForm.nickname"
                  placeholder="请输入昵称（可选）"
                  :prefix-icon="User"
                  size="large"
                />
              </el-form-item>

              <el-form-item prop="password">
                <el-input
                  v-model="registerForm.password"
                  type="password"
                  placeholder="请输入密码"
                  :prefix-icon="Lock"
                  size="large"
                  show-password
                />
              </el-form-item>

              <el-form-item prop="confirmPassword">
                <el-input
                  v-model="registerForm.confirmPassword"
                  type="password"
                  placeholder="请确认密码"
                  :prefix-icon="Lock"
                  size="large"
                  show-password
                  @keyup.enter="handleRegister"
                />
              </el-form-item>

              <el-form-item prop="emailCode">
                <div class="email-code-row">
                  <el-input
                    v-model="registerForm.emailCode"
                    placeholder="请输入邮箱验证码"
                    :prefix-icon="Key"
                    size="large"
                    maxlength="6"
                    @keyup.enter="handleRegister"
                  />
                  <el-button
                    class="code-btn"
                    size="large"
                    :disabled="countdown > 0"
                    :loading="sendingCode"
                    @click="sendEmailCode"
                  >
                    {{ countdown > 0 ? `${countdown}s` : '获取验证码' }}
                  </el-button>
                </div>
              </el-form-item>

              <el-button
                type="primary"
                size="large"
                class="submit-btn"
                native-type="button"
                :loading="loading"
                @click="handleRegister"
              >
                注册
              </el-button>
            </el-form>

            <div class="divider">
              <span>或使用以下方式</span>
            </div>

            <div class="social-login">
              <button type="button" class="social-btn" @click="handleSocial('GitHub')">
                <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z"/></svg>
                GitHub
              </button>
              <button type="button" class="social-btn" @click="handleSocial('Google')">
                <svg viewBox="0 0 24 24" width="18" height="18" xmlns="http://www.w3.org/2000/svg"><path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/><path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/><path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/><path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/></svg>
                Google
              </button>
              <button type="button" class="social-btn gitee-btn" @click="handleSocial('Gitee')">
                <svg viewBox="0 0 24 24" width="18" height="18" xmlns="http://www.w3.org/2000/svg"><path d="M11.984 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.016 0zm6.09 5.333c.328 0 .593.266.593.593v1.534a.594.594 0 0 1-.593.593H9.794c-1.864 0-3.376 1.512-3.376 3.376v5.245c0 .328.266.593.593.593h1.534a.594.594 0 0 0 .593-.593v-5.245a.594.594 0 0 1 .593-.593h6.852a.594.594 0 0 1 .593.593v5.245c0 .328.266.593.593.593h1.534a.594.594 0 0 0 .593-.593v-5.245c0-1.864-1.512-3.376-3.376-3.376h-.459a.594.594 0 0 1-.593-.593V6.52c0-.327-.266-.593-.593-.593h-1.534z" fill="#C71D23"/></svg>
                Gitee
              </button>
            </div>

            <div class="switch-mode">
              已有账号? <a @click="toggleMode">立即登录</a>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 忘记密码弹窗 -->
    <el-dialog v-model="showResetDialog" title="重置密码" width="420px" :close-on-click-modal="false">
      <!-- 步骤条 -->
      <el-steps :active="resetStep" finish-status="success" align-center style="margin-bottom: 24px">
        <el-step title="验证邮箱" />
        <el-step title="输入验证码" />
        <el-step title="设置新密码" />
      </el-steps>

      <!-- 步骤1：输入邮箱 -->
      <div v-if="resetStep === 1">
        <el-input
          v-model="resetForm.email"
          placeholder="请输入注册邮箱"
          :prefix-icon="Message"
          size="large"
        />
      </div>

      <!-- 步骤2：输入验证码 -->
      <div v-if="resetStep === 2">
        <p style="color: var(--text-secondary); font-size: 13px; margin: 0 0 12px 0">
          验证码已发送至 {{ resetForm.email }}
        </p>
        <div class="email-code-row">
          <el-input
            v-model="resetForm.code"
            placeholder="请输入6位验证码"
            :prefix-icon="Key"
            size="large"
            maxlength="6"
          />
          <el-button
            class="code-btn"
            size="large"
            :disabled="resetCountdown > 0"
            :loading="resetSendingCode"
            @click="resetSendCode"
          >
            {{ resetCountdown > 0 ? `${resetCountdown}s` : '获取验证码' }}
          </el-button>
        </div>
      </div>

      <!-- 步骤3：设置新密码 -->
      <div v-if="resetStep === 3" style="display: flex; flex-direction: column; gap: 16px">
        <el-input
          v-model="resetForm.newPassword"
          type="password"
          placeholder="请输入新密码（至少6位）"
          :prefix-icon="Lock"
          size="large"
          show-password
        />
        <el-input
          v-model="resetForm.confirmPassword"
          type="password"
          placeholder="请确认新密码"
          :prefix-icon="Lock"
          size="large"
          show-password
        />
      </div>

      <template #footer>
        <el-button v-if="resetStep > 1" @click="resetPrevStep">上一步</el-button>
        <el-button v-if="resetStep < 3" type="primary" @click="resetNextStep">下一步</el-button>
        <el-button v-if="resetStep === 3" type="primary" :loading="resetLoading" @click="handleResetPassword">
          确认重置
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<style scoped>
.login-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #0B0F19 url('/Gemini_Generated_Image_i6cxbti6cxbti6cx.png') center / cover no-repeat fixed;
  padding: 20px;
}

.login-container {
  display: flex;
  width: 100%;
  max-width: 1160px;
  min-height: 680px;
  background: rgba(30, 41, 59, 0.6);
  backdrop-filter: blur(12px);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 24px;
  overflow: hidden;
}

.brand-section {
  flex: 1.2;
  position: relative;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding: 3rem;
  background: linear-gradient(135deg, rgba(15, 23, 42, 0.6) 0%, rgba(30, 41, 59, 0.2) 100%);
  border-right: 1px solid rgba(255, 255, 255, 0.08);
  overflow: hidden;
}

.brand-header {
  position: relative;
  z-index: 2;
}

.logo-container {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 2rem;
}

.logo-icon {
  width: 40px;
  height: 40px;
  background: linear-gradient(135deg, #3b82f6, #8b5cf6);
  border-radius: 12px;
  display: flex;
  justify-content: center;
  align-items: center;
  box-shadow: 0 0 20px rgba(59, 130, 246, 0.4);
}

.logo-text {
  font-size: 28px;
  font-weight: 700;
  letter-spacing: -0.5px;
  background: linear-gradient(to right, #fff, #94a3b8);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
}

.slogan {
  font-size: 2.5rem;
  font-weight: 700;
  line-height: 1.1;
  margin-bottom: 1rem;
  letter-spacing: -1px;
  color: #f8fafc;
}

.slogan span {
  background: linear-gradient(135deg, #06b6d4, #8b5cf6);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
}

.description {
  color: #94a3b8;
  font-size: 1rem;
  line-height: 1.6;
  max-width: 80%;
}

/* 浮动卡片 */
.visual-container {
  position: relative;
  height: 260px;
  margin-top: 1.5rem;
}

.floating-card {
  position: absolute;
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 16px;
  padding: 1.2rem;
  backdrop-filter: blur(10px);
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.2);
  transition: transform 0.5s cubic-bezier(0.175, 0.885, 0.32, 1.275);
}

.floating-card:hover {
  transform: translateY(-5px) scale(1.02);
  border-color: rgba(255, 255, 255, 0.15);
  box-shadow: 0 15px 40px rgba(0, 0, 0, 0.3), 0 0 20px rgba(59, 130, 246, 0.2);
}

.card-1 {
  top: 10px;
  left: 10px;
  width: 220px;
  animation: float 6s ease-in-out infinite;
}

.card-2 {
  top: 90px;
  right: 10px;
  width: 190px;
  animation: float 8s ease-in-out infinite reverse;
}

.card-3 {
  bottom: 10px;
  left: 50px;
  width: 200px;
  animation: float 7s ease-in-out infinite 1s;
}

@keyframes float {
  0% { transform: translateY(0px); }
  50% { transform: translateY(-12px); }
  100% { transform: translateY(0px); }
}

.card-header {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 12px;
  font-size: 0.85rem;
  color: #f8fafc;
}

.card-icon {
  color: #3b82f6;
}

.card-line {
  height: 6px;
  background: rgba(255, 255, 255, 0.1);
  border-radius: 3px;
  margin-bottom: 8px;
}

.card-line.w-full { width: 100%; }
.card-line.w-3-4 { width: 75%; }
.card-line.w-1-2 { width: 50%; }

.card-dots {
  display: flex;
  gap: 8px;
  margin-top: 10px;
}

.dot {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.1);
}

.energy-ring {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: 260px;
  height: 260px;
  border-radius: 50%;
  border: 1px solid rgba(59, 130, 246, 0.1);
  animation: pulseRing 4s cubic-bezier(0.215, 0.61, 0.355, 1) infinite;
  pointer-events: none;
}

.ring-2 {
  animation-delay: -2s;
  width: 350px;
  height: 350px;
}

@keyframes pulseRing {
  0% { transform: translate(-50%, -50%) scale(0.8); opacity: 0.5; }
  70% { transform: translate(-50%, -50%) scale(1.2); opacity: 0; }
  100% { transform: translate(-50%, -50%) scale(1.2); opacity: 0; }
}

.form-section {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 60px 48px;
}

.form-container {
  width: 100%;
  max-width: 400px;
}

.form-wrapper h2 {
  font-size: 28px;
  font-weight: 600;
  color: #f8fafc;
  margin: 0 0 8px 0;
}

.subtitle {
  font-size: 14px;
  color: #64748b;
  margin: 0 0 32px 0;
}

.login-form :deep(.el-input__wrapper) {
  background: rgba(15, 23, 42, 0.6) !important;
  border: 1px solid rgba(255, 255, 255, 0.08) !important;
  border-radius: 12px !important;
  box-shadow: none !important;
}

.login-form :deep(.el-input__wrapper:hover) {
  border-color: rgba(255, 255, 255, 0.2) !important;
}

.login-form :deep(.el-input__wrapper.is-focus) {
  border-color: #3b82f6 !important;
  box-shadow: 0 0 0 2px rgba(59, 130, 246, 0.2) !important;
}

.login-form :deep(.el-input__inner) {
  color: #f8fafc !important;
  background: transparent !important;
}

.login-form :deep(.el-input__inner::placeholder) {
  color: #64748b !important;
}

.login-form :deep(.el-input__prefix) {
  color: #64748b !important;
}

.form-options {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24px;
}

.form-options :deep(.el-checkbox__label) {
  color: #94a3b8;
}

.form-options :deep(.el-checkbox__input.is-checked + .el-checkbox__label) {
  color: #3b82f6;
}

.form-options :deep(.el-checkbox__input.is-checked .el-checkbox__inner) {
  background-color: #3b82f6;
  border-color: #3b82f6;
}

.forgot-link {
  color: #3b82f6;
  font-size: 14px;
  text-decoration: none;
}

.forgot-link:hover {
  text-decoration: underline;
}

.submit-btn {
  width: 100%;
  background: linear-gradient(135deg, #3b82f6, #2563eb) !important;
  border: none !important;
  border-radius: 12px !important;
  font-weight: 500;
  box-shadow: 0 0 15px rgba(37, 99, 235, 0.3);
}

.submit-btn:hover {
  transform: translateY(-1px);
  box-shadow: 0 0 20px rgba(37, 99, 235, 0.5);
}

.divider {
  display: flex;
  align-items: center;
  margin: 24px 0;
  color: #64748b;
  font-size: 13px;
}

.divider::before,
.divider::after {
  content: '';
  flex: 1;
  height: 1px;
  background: rgba(255, 255, 255, 0.1);
}

.divider span {
  padding: 0 16px;
}

.social-login {
  display: flex;
  gap: 12px;
}

.social-btn {
  flex: 1;
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 8px;
  padding: 12px;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.1);
  color: #e2e8f0;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.3s;
}

.social-btn:hover {
  background: rgba(255, 255, 255, 0.1);
  border-color: rgba(255, 255, 255, 0.2);
  transform: translateY(-2px);
}

.gitee-btn:hover {
  border-color: rgba(199, 29, 35, 0.5);
  box-shadow: 0 4px 12px rgba(199, 29, 35, 0.2);
}

.switch-mode {
  text-align: center;
  margin-top: 24px;
  font-size: 14px;
  color: #64748b;
}

.switch-mode a {
  color: #3b82f6;
  cursor: pointer;
  font-weight: 500;
}

.switch-mode a:hover {
  text-decoration: underline;
}

@media (max-width: 768px) {
  .login-container {
    flex-direction: column;
  }

  .brand-section {
    padding: 2rem;
    border-right: none;
    border-bottom: 1px solid rgba(255, 255, 255, 0.08);
  }

  .slogan {
    font-size: 1.8rem;
  }

  .visual-container {
    display: none;
  }

  .form-section {
    padding: 40px 20px;
  }
}

.captcha-row {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
}

.captcha-row .el-input {
  flex: 1;
}

.email-code-row {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
}

.email-code-row .el-input {
  flex: 1;
}

.code-btn {
  flex-shrink: 0;
  min-width: 120px;
  height: 44px;
  border-radius: 12px;
  background: linear-gradient(135deg, #3b82f6, #2563eb) !important;
  border: none !important;
  color: white !important;
  font-size: 14px;
  font-weight: 500;
}

.code-btn:hover {
  background: linear-gradient(135deg, #2563eb, #1d4ed8) !important;
}

.code-btn:disabled {
  background: rgba(59, 130, 246, 0.3) !important;
  cursor: not-allowed;
}

.captcha-img {
  height: 56px;
  border-radius: 8px;
  cursor: pointer;
  border: 1px solid rgba(255, 255, 255, 0.15);
  transition: opacity 0.2s;
  flex-shrink: 0;
}

.captcha-img:hover {
  opacity: 0.8;
}

.captcha-loading {
  font-size: 20px;
  color: #64748b;
  animation: rotate 1s linear infinite;
}

@keyframes rotate {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}
</style>
