<script setup>
import { useUserProfile } from '../composables/useUserProfile'
import { usePasswordForm } from '../composables/usePasswordForm'
import { useAvatarUpload } from '../composables/useAvatarUpload'
import { useRouter } from 'vue-router'
import { ElMessageBox, ElMessage } from 'element-plus'
import { deleteAccount } from '../api/user'
import { getDeviceList, kickDevice, markCurrentDevice } from '../api/device'
import { getStorageInfo } from '../api/storage'
import { ref, onMounted, computed } from 'vue'
import {
  User, Message, Lock, CircleCheck,
  Camera, Warning,
  Check, Monitor, Iphone,
  WarningFilled, MostlyCloudy, Star, Setting,
  Download, QuestionFilled, Monitor as MonitorIcon
} from '@element-plus/icons-vue'

const router = useRouter()
const { user, editForm, nicknameError, isSaving, isLoading, validateNickname, saveProfile } = useUserProfile()
const { form: pwdForm, strength, mismatch, isValid, isSubmitting, checkStrength, submit: submitPassword } = usePasswordForm()
const { preview: avatarPreview, fileInput, trigger: triggerAvatarUpload, handleChange: handleAvatarChange } = useAvatarUpload()

// 设备管理
const devices = ref([])
const loadingDevices = ref(false)

// 头像缓存版本号，上传后更新以刷新缓存
const avatarVersion = ref(Date.now())

// 存储空间管理
const storage = ref({
  total: 10,
  used: 0,
  remaining: 10,
  percentage: 0
})
const loadingStorage = ref(false)

// 计算环形进度条的 stroke-dashoffset
const circleCircumference = 2 * Math.PI * 54 // r=54
const strokeDashoffset = computed(() => {
  return circleCircumference - (circleCircumference * storage.value.percentage / 100)
})

// 加载存储空间信息
const loadStorage = async () => {
  loadingStorage.value = true
  try {
    const res = await getStorageInfo()
    if (res && res.total !== undefined) {
      storage.value = res
    }
  } catch (error) {
    console.error('获取存储信息失败:', error)
  } finally {
    loadingStorage.value = false
  }
}

const loadDevices = async () => {
  loadingDevices.value = true
  try {
    devices.value = await getDeviceList()
  } catch (error) {
    console.error('获取设备列表失败:', error)
  } finally {
    loadingDevices.value = false
  }
}

const handleKickDevice = async (device) => {
  try {
    await ElMessageBox.confirm(
      `确定要将设备「${device.os} · ${device.browser}」强制下线吗？`,
      '下线确认',
      { confirmButtonText: '确定', cancelButtonText: '取消', type: 'warning' }
    )
    await kickDevice(device.deviceId)
    ElMessage.success('设备已下线')
    loadDevices()
  } catch (error) {
    if (error !== 'cancel') {
      ElMessage.error(error.message || '操作失败')
    }
  }
}

onMounted(() => {
  loadDevices()
  loadStorage()
})

const handleSaveProfile = async () => {
  const success = await saveProfile(avatarPreview.value)
  if (success) {
    // 保存成功后清空预览，更新版本号刷新头像缓存
    avatarPreview.value = ''
    avatarVersion.value = Date.now()
  }
}

// 头像加载错误处理
const handleAvatarError = () => {
  // 头像加载失败时使用占位图
  console.error('头像加载失败:', getAvatarUrl())
}

// 头像URL处理
const getAvatarUrl = () => {
  if (avatarPreview.value) return avatarPreview.value
  if (user.avatar) {
    // 如果是相对路径，拼接完整URL
    const base = user.avatar.startsWith('http') ? user.avatar : `http://localhost:3000${user.avatar}`
    return `${base}?t=${avatarVersion.value}`
  }
  return `https://placehold.co/150x150/1e293b/ffffff?text=${user.nickname?.charAt(0) || '?'}`
}

const handleDeleteAccount = () => {
  ElMessageBox.confirm(
    '确定要注销账号吗？此操作不可恢复，所有数据将被永久删除。',
    '注销账号',
    {
      confirmButtonText: '下一步',
      cancelButtonText: '取消',
      type: 'warning',
      lockScroll: false
    }
  ).then(() => {
    ElMessageBox.prompt(
      '请输入账号密码以确认注销',
      '身份验证',
      {
        confirmButtonText: '确认注销',
        cancelButtonText: '取消',
        inputType: 'password',
        inputPlaceholder: '请输入密码',
        inputPattern: /.+/,
        inputErrorMessage: '密码不能为空',
        lockScroll: false
      }
    ).then(async ({ value }) => {
      try {
        await deleteAccount({ password: value })
        ElMessage.success('账号已注销')
        localStorage.removeItem('token')
        localStorage.removeItem('user')
        router.push('/login')
      } catch (error) {
        ElMessage.error(error.message || '注销失败')
      }
    }).catch(() => {})
  }).catch(() => {})
}
</script>

<template>
  <div class="page-container">
    <div class="content-grid content-grid--wide">
      <!-- 左侧列 -->
      <div class="column">
        <!-- 基本信息 -->
        <el-card shadow="never" v-loading="isLoading">
          <template #header>
            <div class="card-header">
              <el-icon :size="18" color="var(--color-primary-400)"><User /></el-icon>
              <span>基本信息</span>
            </div>
          </template>

          <div class="profile-form">
            <div class="avatar-section">
              <div class="avatar-upload" @click="triggerAvatarUpload">
                <div class="avatar-wrapper">
                  <img
                    :src="getAvatarUrl()"
                    class="avatar-img"
                    @error="handleAvatarError"
                    referrerpolicy="no-referrer"
                  />
                  <div class="avatar-overlay">
                    <el-icon :size="24" color="white"><Camera /></el-icon>
                  </div>
                </div>
                <input ref="fileInput" type="file" class="hidden" accept="image/*" @change="handleAvatarChange" />
              </div>
              <p class="hint-text">JPG, PNG · 最大 2MB</p>
            </div>

            <div class="form-section">
              <el-form label-position="top">
                <el-form-item label="昵称">
                  <el-input v-model="editForm.nickname" @input="validateNickname" placeholder="请输入您的昵称" maxlength="20" show-word-limit :prefix-icon="User" />
                  <p v-if="nicknameError" class="error-text">
                    <el-icon><Warning /></el-icon> {{ nicknameError }}
                  </p>
                </el-form-item>

                <el-form-item label="绑定邮箱">
                  <div class="email-row">
                    <el-input :model-value="user.email" disabled :prefix-icon="Message" class="email-input" />
                    <el-tag type="success" effect="dark">已验证</el-tag>
                  </div>
                  <p class="hint-text">邮箱作为登录凭证，暂不支持修改</p>
                </el-form-item>

                <el-form-item>
                  <el-button type="primary" :loading="isSaving" :disabled="!!nicknameError" @click="handleSaveProfile">
                    <el-icon v-if="!isSaving"><Check /></el-icon>
                    保存更改
                  </el-button>
                </el-form-item>
              </el-form>
            </div>
          </div>
        </el-card>

        <!-- 账号信息 -->
        <el-card shadow="never">
          <div class="account-info">
            <div class="info-items">
              <div class="info-item">
                <span class="info-label">用户 ID</span>
                <span class="info-value" style="font-family:monospace">{{ user.uid || user.id || '-' }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">注册时间</span>
                <span class="info-value">{{ user.registerDate || '-' }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">账号状态</span>
                <span class="info-value status">
                  <span class="status-dot"></span>
                  正常
                </span>
              </div>
            </div>
            <el-button link type="danger" size="small" @click="handleDeleteAccount">
              <el-icon><WarningFilled /></el-icon>
              注销账号
            </el-button>
          </div>
        </el-card>

        <!-- 存储空间 -->
        <el-card shadow="never" v-loading="loadingStorage">
          <template #header>
            <div class="card-header">
              <el-icon :size="18" color="var(--color-primary-500)"><MostlyCloudy /></el-icon>
              <span>存储空间</span>
            </div>
          </template>
          <div class="storage-content">
            <div class="storage-chart">
              <!-- 环形进度条 SVG -->
              <svg width="120" height="120" viewBox="0 0 120 120" class="storage-svg">
                <!-- 底色圆环 -->
                <circle
                  cx="60"
                  cy="60"
                  r="54"
                  fill="none"
                  stroke="#e2e8f0"
                  stroke-width="12"
                />
                <!-- 进度圆环 -->
                <circle
                  cx="60"
                  cy="60"
                  r="54"
                  fill="none"
                  stroke="#3b82f6"
                  stroke-width="12"
                  :stroke-dasharray="circleCircumference"
                  :stroke-dashoffset="strokeDashoffset"
                  stroke-linecap="round"
                  transform="rotate(-90 60 60)"
                  class="progress-ring"
                />
                <!-- 百分比文字 -->
                <text
                  x="60"
                  y="65"
                  text-anchor="middle"
                  font-size="18"
                  font-weight="bold"
                  fill="var(--text-primary, #f8fafc)"
                >{{ storage.percentage }}%</text>
              </svg>
            </div>
            <div class="storage-stats">
              <div class="storage-row">
                <span class="dot dot--used"></span>
                <span class="label">已使用</span>
                <span class="value">{{ storage.used }} GB</span>
              </div>
              <div class="storage-row">
                <span class="dot dot--free"></span>
                <span class="label">剩余空间</span>
                <span class="value">{{ storage.remaining }} GB</span>
              </div>
              <div class="storage-row total-row">
                <span class="label">总空间</span>
                <span class="value">{{ storage.total }} GB</span>
              </div>
            </div>
          </div>
          <el-progress :percentage="storage.percentage" :show-text="false" :stroke-width="6" style="margin-top:12px" />
        </el-card>

        <!-- 快捷操作 -->
        <el-card shadow="never">
          <template #header>
            <div class="card-header">
              <el-icon :size="18" color="var(--color-warning-500)"><Star /></el-icon>
              <span>快捷操作</span>
            </div>
          </template>
          <div class="quick-actions">
            <div class="action-item" @click="$router.push('/settings')">
              <div class="action-icon"><el-icon :size="18"><Setting /></el-icon></div>
              <span>系统偏好</span>
            </div>
            <div class="action-item">
              <div class="action-icon"><el-icon :size="18"><Download /></el-icon></div>
              <span>导出数据</span>
            </div>
            <div class="action-item">
              <div class="action-icon"><el-icon :size="18"><QuestionFilled /></el-icon></div>
              <span>帮助中心</span>
            </div>
          </div>
        </el-card>
      </div>

      <!-- 右侧列 -->
      <div class="column">
        <!-- 修改密码 -->
        <el-card shadow="never">
          <template #header>
            <div class="card-header">
              <el-icon :size="18" color="var(--color-purple-400)"><Lock /></el-icon>
              <span>修改密码</span>
            </div>
          </template>

          <el-form label-position="top">
            <el-form-item label="当前密码">
              <el-input v-model="pwdForm.oldPassword" type="password" placeholder="请输入当前密码" show-password />
            </el-form-item>

            <el-form-item label="新密码">
              <div class="password-field">
                <el-input v-model="pwdForm.newPassword" type="password" placeholder="请输入新密码" show-password @input="checkStrength" />
                <div class="strength-bar">
                  <div class="strength-segment" :class="{ active: strength >= 1, weak: strength >= 1 }"></div>
                  <div class="strength-segment" :class="{ active: strength >= 2, medium: strength >= 2 }"></div>
                  <div class="strength-segment" :class="{ active: strength >= 3, strong: strength >= 3 }"></div>
                </div>
                <div class="password-meta">
                  <span class="strength-text" :class="{ weak: strength === 1, medium: strength === 2, strong: strength === 3 }">
                    {{ strength === 0 ? '请输入密码' : strength === 1 ? '弱' : strength === 2 ? '中' : '强' }}
                  </span>
                  <span class="hint-text">需包含字母、数字，长度不少于6位</span>
                </div>
              </div>
            </el-form-item>

            <el-form-item label="确认新密码">
              <el-input v-model="pwdForm.confirmPassword" type="password" placeholder="请再次输入新密码" :class="{ 'is-error': mismatch }" />
              <p v-if="mismatch" class="error-text">两次输入的密码不一致</p>
            </el-form-item>

            <el-form-item>
              <el-button type="primary" :disabled="!isValid" :loading="isSubmitting" @click="submitPassword" style="width:100%">
                <el-icon v-if="!isSubmitting"><Lock /></el-icon>
                更新密码
              </el-button>
            </el-form-item>
          </el-form>
        </el-card>

        <!-- 登录设备 -->
        <el-card shadow="never">
          <template #header>
            <div class="card-header">
              <el-icon :size="18" color="var(--color-success-500)"><MonitorIcon /></el-icon>
              <span>登录设备</span>
            </div>
          </template>

          <div class="device-list" v-loading="loadingDevices">
            <div
              v-for="item in devices"
              :key="item.id"
              class="device-item"
              :class="{ 'device-item--current': item.isCurrent }"
            >
              <div class="device-info">
                <el-icon :size="20" :color="item.isCurrent ? 'var(--color-primary-400)' : 'var(--text-tertiary)'">
                  <MonitorIcon v-if="item.isCurrent" />
                  <Monitor v-else />
                </el-icon>
                <div>
                  <p class="device-name">{{ item.os }} · {{ item.browser }}</p>
                  <p class="device-time">{{ item.loginTime }} · {{ item.ip }}</p>
                </div>
              </div>
              <el-tag v-if="item.isCurrent" type="primary" effect="dark" size="small">本机</el-tag>
              <el-button v-else link type="danger" size="small" @click="handleKickDevice(item)">下线</el-button>
            </div>
            <el-empty v-if="!loadingDevices && devices.length === 0" description="暂无设备记录" />
          </div>
        </el-card>
      </div>
    </div>
  </div>
</template>

<style scoped>
.profile-form {
  display: flex;
  gap: var(--space-5);
}

.avatar-section {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-3);
  min-width: 120px;
}

.avatar-upload {
  position: relative;
  cursor: pointer;
}

.avatar-wrapper {
  width: 100px;
  height: 100px;
  border-radius: var(--radius-full);
  overflow: hidden;
  border: 3px solid var(--bg-page);
  box-shadow: var(--shadow-avatar);
  position: relative;
  background-color: #1e293b;
  background-image: linear-gradient(135deg, #1e293b 0%, #334155 100%);
}

.avatar-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.avatar-overlay {
  position: absolute;
  inset: 0;
  border-radius: var(--radius-full);
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  opacity: 0;
  transition: var(--transition-opacity);
}

.avatar-upload:hover .avatar-overlay {
  opacity: 1;
}

.hidden {
  display: none;
}

.form-section {
  flex: 1;
}

.email-row {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  margin-bottom: 4px;
}

.email-input {
  flex: 1;
}

.account-info {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--space-3);
}

.info-items {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-4);
}

.info-item {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.info-label {
  font-size: var(--text-xs);
  color: var(--text-tertiary);
}

.info-value {
  font-size: var(--text-base);
  color: var(--text-primary);
  font-weight: var(--font-medium);
}

.info-value.status {
  display: flex;
  align-items: center;
  gap: var(--space-1);
  color: var(--color-success-400);
}

.status-dot {
  width: 6px;
  height: 6px;
  border-radius: var(--radius-full);
  background: var(--color-success-400);
  box-shadow: var(--shadow-glow-green);
}

.password-field {
  width: 100%;
}

.strength-bar {
  display: flex;
  gap: var(--space-1);
  margin-top: var(--space-2);
}

.strength-segment {
  flex: 1;
  height: 4px;
  border-radius: var(--radius-sm);
  background: var(--border-color);
  transition: var(--transition-colors);
}

.strength-segment.active.weak { background: var(--color-danger-500); }
.strength-segment.active.medium { background: var(--color-warning-500); }
.strength-segment.active.strong { background: var(--color-success-500); }

.password-meta {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: var(--space-1);
}

.password-meta .hint-text {
  margin: 0;
}

.strength-text {
  font-size: var(--text-xs);
  color: var(--text-tertiary);
}

.strength-text.weak { color: var(--color-danger-500); }
.strength-text.medium { color: var(--color-warning-500); }
.strength-text.strong { color: var(--color-success-500); }

.storage-content {
  display: flex;
  align-items: center;
  gap: var(--space-3);
}

.storage-chart {
  flex-shrink: 0;
}

.storage-svg .progress-ring {
  transition: stroke-dashoffset 0.5s ease;
}

.storage-stats {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.storage-row {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  font-size: var(--text-sm);
}

.storage-row.total-row {
  margin-top: 2px;
  padding-top: var(--space-1);
  border-top: 1px solid var(--border-color);
}

.dot {
  width: 8px;
  height: 8px;
  border-radius: var(--radius-full);
}

.dot--used { background: #3b82f6; }
.dot--free { background: #94a3b8; }

.storage-row .label {
  color: var(--text-tertiary);
  flex: 1;
}

.storage-row .value {
  color: var(--text-primary);
  font-weight: var(--font-medium);
}

.quick-actions {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 6px;
}

.action-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: var(--space-3) var(--space-2);
  border-radius: var(--radius-lg);
  background: var(--bg-item);
  border: 1px solid var(--border-color);
  cursor: pointer;
  transition: var(--transition-all);
  gap: var(--space-1);
}

.action-item:hover {
  background: var(--bg-item-hover);
  border-color: var(--border-color-hover);
  transform: translateY(-2px);
}

.action-icon {
  width: 36px;
  height: 36px;
  border-radius: var(--radius-md);
  background: rgba(59, 130, 246, 0.1);
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--color-primary-500);
}

.action-item span {
  font-size: var(--text-sm);
  color: var(--text-primary);
}

.device-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.device-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 6px 8px;
  border-radius: var(--radius-lg);
  background: var(--bg-item);
  border: 1px solid var(--border-color);
  transition: var(--transition-colors);
}

.device-item:hover {
  background: var(--bg-item-hover);
}

.device-item--current {
  background: var(--bg-item-active);
  border-color: rgba(59, 130, 246, 0.1);
}

.device-info {
  display: flex;
  align-items: center;
  gap: var(--space-2);
}

.device-name {
  font-size: var(--text-base);
  color: var(--text-primary);
}

.device-time {
  font-size: var(--text-xs);
  color: var(--text-tertiary);
}

@media (max-width: 640px) {
  .profile-form {
    flex-direction: column;
    align-items: center;
  }

  .account-info {
    flex-direction: column;
    align-items: flex-start;
  }

  .info-items {
    gap: var(--space-4);
  }

  .quick-actions {
    grid-template-columns: repeat(2, 1fr);
  }
}
</style>
