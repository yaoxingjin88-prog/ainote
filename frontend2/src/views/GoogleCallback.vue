<template>
  <div class="callback-page">
    <div class="callback-card">
      <el-icon class="loading-icon" :size="48" color="#3b82f6"><Loading /></el-icon>
      <p class="callback-text">{{ statusText }}</p>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { Loading } from '@element-plus/icons-vue'
import { authApi } from '../api/auth'

const route = useRoute()
const router = useRouter()
const statusText = ref('正在完成 Google 登录...')

onMounted(async () => {
  const code = route.query.code
  if (!code) {
    ElMessage.error('Google 登录失败：未收到授权码')
    router.push('/login')
    return
  }

  try {
    const data = await authApi.googleCallback(code)
    localStorage.setItem('token', data.token)
    localStorage.setItem('user', JSON.stringify(data.user))
    ElMessage.success('Google 登录成功')
    router.push('/')
  } catch (error) {
    ElMessage.error(error.message || 'Google 登录失败，请重试')
    router.push('/login')
  }
})
</script>

<style scoped>
.callback-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #0B0F19;
}

.callback-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 24px;
  padding: 48px;
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 16px;
}

.loading-icon {
  animation: spin 1s linear infinite;
}

@keyframes spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

.callback-text {
  color: #94a3b8;
  font-size: 16px;
}
</style>
