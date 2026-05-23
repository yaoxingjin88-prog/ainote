<script setup>
import { useRoute, useRouter } from 'vue-router'
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { ElMessageBox } from 'element-plus'
import { useTheme } from '../stores/theme'
import { getUserProfile } from '../api/user'
import { getDueReminders, updateTodoStatus } from '../api/todo'
import {
  User, Setting,
  Bell, Moon, Sunny, SwitchButton,
  FullScreen, Aim,
  FolderOpened, TrendCharts, Timer, Delete, List, Document, Calendar
} from '@element-plus/icons-vue'

const route = useRoute()
const router = useRouter()
const { theme, animations, toggleTheme, initTheme } = useTheme()

const user = ref({
  nickname: '',
  email: '',
  avatar: ''
})

const isFullscreen = ref(false)
const notifications = ref([])
const showNotifications = ref(false)
const menuSearch = ref('')
let pollTimer = null

const currentDate = ref('')
const weekDays = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六']

const updateDate = () => {
  const now = new Date()
  const year = now.getFullYear()
  const month = now.getMonth() + 1
  const date = now.getDate()
  const day = weekDays[now.getDay()]
  currentDate.value = `${year}年${month}月${date}日 ${day}`
}

const menuItems = [
  { path: '/data-analysis', name: '数据分析', icon: TrendCharts },
  { path: '/notes', name: '智能笔记', icon: Document },
  { path: '/category-manage', name: '分类管理', icon: FolderOpened },
  { path: '/todo-list', name: '待办事项', icon: List },
  { path: '/reminder', name: '提醒', icon: Bell },
  { path: '/pomodoro', name: '番茄钟', icon: Timer },
  { path: '/profile', name: '个人中心', icon: User },
  { path: '/recycle-bin', name: '回收站', icon: Delete },
  { path: '/settings', name: '系统偏好', icon: Setting },
]

const filteredMenuItems = computed(() => {
  const keyword = menuSearch.value.trim().toLowerCase()
  if (!keyword) return menuItems
  return menuItems.filter(item =>
    item.name.toLowerCase().includes(keyword) ||
    item.path.toLowerCase().includes(keyword)
  )
})

const formatTime = (dateStr) => {
  if (!dateStr) return ''
  const d = new Date(dateStr)
  const pad = (n) => String(n).padStart(2, '0')
  return `${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

const fetchNotifications = async () => {
  if (!user.value.id) return
  try {
    const data = await getDueReminders(user.value.id)
    notifications.value = data || []
  } catch (error) {
    console.error('获取通知失败:', error)
  }
}

const goToReminder = async (item) => {
  if (item && item.id) {
    try {
      await updateTodoStatus(item.id, 1)
      notifications.value = notifications.value.filter(n => n.id !== item.id)
    } catch (error) {
      console.error('标记已读失败:', error)
    }
  }
  showNotifications.value = false
  router.push('/reminder')
}

// 全屏切换
const toggleFullscreen = () => {
  if (!document.fullscreenElement) {
    document.documentElement.requestFullscreen()
  } else {
    document.exitFullscreen()
  }
}

// 监听全屏状态变化
const handleFullscreenChange = () => {
  isFullscreen.value = !!document.fullscreenElement
}

const handleLogout = () => {
  ElMessageBox.confirm(
    '确定要退出登录吗？',
    '退出确认',
    {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning',
    }
  ).then(() => {
    localStorage.removeItem('token')
    router.push('/login')
  }).catch(() => {
    // 用户取消，不做任何操作
  })
}

const fetchUserInfo = async () => {
  try {
    const data = await getUserProfile()
    user.value = data
    const cachedUser = JSON.parse(localStorage.getItem('user') || '{}')
    localStorage.setItem('user', JSON.stringify({ ...cachedUser, ...data }))
  } catch (error) {
    console.error('获取用户信息失败:', error)
  }
}

const getAvatarUrl = () => {
  if (user.value.avatar) {
    const base = user.value.avatar.startsWith('http') ? user.value.avatar : `http://localhost:3000${user.value.avatar}`
    return `${base}?t=${encodeURIComponent(user.value.avatar)}`
  }
  return `https://placehold.co/100x100/1e293b/ffffff?text=${user.value.nickname?.charAt(0) || '?'}`
}

onMounted(() => {
  initTheme()
  fetchUserInfo().then(() => {
    fetchNotifications()
    pollTimer = setInterval(fetchNotifications, 30000)
  })
  document.addEventListener('fullscreenchange', handleFullscreenChange)
  updateDate()
})

onUnmounted(() => {
  document.removeEventListener('fullscreenchange', handleFullscreenChange)
  if (pollTimer) clearInterval(pollTimer)
})
</script>

<template>
  <div class="layout" :class="theme">
    <!-- 侧边栏 -->
    <aside class="sidebar">
      <div class="sidebar-header">
        <div class="logo-icon">
          <el-icon :size="20" color="white"><Collection /></el-icon>
        </div>
        <span class="logo-text">星记</span>
      </div>

      <nav class="sidebar-nav">
        <div class="menu-search">
          <el-input
            v-model="menuSearch"
            size="small"
            placeholder="搜索菜单"
            clearable
          />
        </div>
        <router-link
          v-for="item in filteredMenuItems"
          :key="item.path"
          :to="item.path"
          :class="['nav-item', { active: route.path === item.path }]"
        >
          <el-icon :size="18"><component :is="item.icon" /></el-icon>
          <span>{{ item.name }}</span>
        </router-link>
        <div v-if="filteredMenuItems.length === 0" class="menu-empty">
          未找到菜单
        </div>
      </nav>

      <div class="sidebar-footer">
        <div class="user-info">
          <img
            class="user-avatar-img"
            :src="getAvatarUrl()"
          />
          <div class="user-meta">
            <p class="user-name">{{ user.nickname }}</p>
            <p class="user-email">{{ user.email }}</p>
          </div>
          <el-button
            type="danger"
            link
            :icon="SwitchButton"
            class="logout-btn"
            @click="handleLogout"
            title="退出登录"
          />
        </div>
      </div>
    </aside>

    <!-- 主内容区 -->
    <main class="main-content">
      <!-- 顶部栏 -->
      <header class="top-header">
        <h1>{{ route.meta?.title || '数据分析' }}</h1>
        <div class="header-actions">
          <div class="header-date">
            <el-icon :size="16"><Calendar /></el-icon>
            <span>{{ currentDate }}</span>
          </div>
          <el-popover
            placement="bottom-end"
            :width="280"
            trigger="click"
            v-model:visible="showNotifications"
          >
            <template #reference>
              <el-badge :value="notifications.length" :hidden="!notifications.length" :max="99">
                <el-button circle :icon="Bell" class="icon-btn" />
              </el-badge>
            </template>
            <div class="notification-panel">
              <div class="notification-header">
                <span>通知</span>
                <el-badge :value="notifications.length" :hidden="!notifications.length" />
              </div>
              <div v-if="notifications.length" class="notification-list">
                <div
                  v-for="item in notifications"
                  :key="item.id"
                  class="notification-item"
                  @click="goToReminder(item)"
                >
                  <div class="notification-content">
                    <p class="notification-title">{{ item.title }}</p>
                    <p class="notification-time">{{ formatTime(item.remind_at) }}</p>
                  </div>
                </div>
              </div>
              <div v-else class="notification-empty">
                暂无通知
              </div>
            </div>
          </el-popover>
          <el-button
            circle
            :icon="theme === 'dark' ? Sunny : Moon"
            class="icon-btn"
            @click="toggleTheme"
            title="切换主题"
          />
          <el-button
            circle
            :icon="isFullscreen ? Aim : FullScreen"
            class="icon-btn"
            @click="toggleFullscreen"
            :title="isFullscreen ? '退出全屏' : '全屏'"
          />
        </div>
      </header>

      <!-- 内容区 -->
      <div class="content-area" :class="{ 'no-animation': !animations }">
        <Transition name="page-fade" mode="out-in">
          <router-view />
        </Transition>
      </div>
    </main>
  </div>
</template>

<style scoped>
.layout {
  display: flex;
  width: 100%;
  height: 100vh;
  overflow: hidden;
  background-color: var(--bg-page);
  background-image:
    radial-gradient(circle at 15% 50%, rgba(59, 130, 246, 0.15) 0%, transparent 50%),
    radial-gradient(circle at 85% 30%, rgba(167, 139, 250, 0.15) 0%, transparent 50%);
  background-attachment: fixed;
  color: var(--text-primary);
}

.layout.light {
  background-image:
    radial-gradient(circle at 15% 50%, rgba(59, 130, 246, 0.08) 0%, transparent 50%),
    radial-gradient(circle at 85% 30%, rgba(167, 139, 250, 0.08) 0%, transparent 50%);
}

.sidebar {
  width: 200px;
  display: flex;
  flex-direction: column;
  background: var(--card-bg);
  backdrop-filter: blur(12px);
  border-right: 1px solid var(--border-color);
  z-index: 10;
}

.sidebar-header {
  height: 64px;
  display: flex;
  align-items: center;
  padding: 0 20px;
  border-bottom: 1px solid var(--border-color);
}

.logo-icon {
  width: 32px;
  height: 32px;
  border-radius: 8px;
  background: linear-gradient(135deg, var(--accent-blue), var(--accent-purple));
  display: flex;
  align-items: center;
  justify-content: center;
  margin-right: 12px;
  box-shadow: 0 0 15px rgba(59, 130, 246, 0.5);
}

.logo-text {
  font-size: 18px;
  font-weight: 700;
  letter-spacing: 0.05em;
  background: linear-gradient(135deg, var(--accent-blue), var(--accent-purple));
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.sidebar-nav {
  flex: 1;
  padding: 16px 12px;
  overflow-y: auto;
}

.menu-search {
  margin-bottom: 12px;
}

.menu-search :deep(.el-input__wrapper) {
  background: var(--input-bg);
  border-radius: 10px;
  box-shadow: 0 0 0 1px var(--border-color) inset;
}

.menu-search :deep(.el-input__inner) {
  color: var(--text-primary);
  font-size: 13px;
}

.menu-empty {
  padding: 12px 8px;
  color: var(--text-muted);
  font-size: 13px;
  text-align: center;
}

.nav-item {
  display: flex;
  align-items: center;
  padding: 10px 14px;
  margin-bottom: 4px;
  border-radius: 10px;
  border: 1px solid transparent;
  color: var(--text-secondary);
  font-size: 14px;
  font-weight: 500;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  text-decoration: none;
}

.nav-item:hover {
  color: var(--text-primary);
  background: rgba(128, 128, 128, 0.08);
}

.nav-item.active {
  color: var(--accent-blue);
  background: rgba(59, 130, 246, 0.1);
  border-color: rgba(59, 130, 246, 0.2);
  box-shadow: 0 0 12px rgba(59, 130, 246, 0.08);
}

.nav-item .el-icon {
  margin-right: 10px;
}

.sidebar-footer {
  padding: 12px;
  border-top: 1px solid var(--border-color);
}

.user-info {
  display: flex;
  align-items: center;
  padding: 8px;
  border-radius: 8px;
  cursor: pointer;
  transition: background 0.3s;
  position: relative;
}

.user-info:hover {
  background: rgba(128, 128, 128, 0.05);
}

.user-avatar-img {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  object-fit: cover;
  background-color: #1e293b;
  background-image: linear-gradient(135deg, #1e293b 0%, #334155 100%);
}

.user-meta {
  margin-left: 10px;
  flex: 1;
  min-width: 0;
}

.user-name {
  font-size: 13px;
  font-weight: 500;
  color: var(--text-primary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.user-email {
  font-size: 11px;
  color: var(--text-muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.logout-btn {
  color: var(--text-muted) !important;
  padding: 4px !important;
  font-size: 14px !important;
}

.logout-btn:hover {
  color: #ef4444 !important;
}

.main-content {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.top-header {
  height: 64px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 24px;
  background: var(--card-bg);
  backdrop-filter: blur(12px);
  border-bottom: 1px solid var(--border-color);
  position: sticky;
  top: 0;
  z-index: 10;
}

.top-header h1 {
  font-size: 16px;
  font-weight: 600;
  color: var(--text-primary);
}

.header-actions {
  display: flex;
  gap: 12px;
  align-items: center;
}

.header-date {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 14px;
  color: var(--text-secondary);
  margin-right: 8px;
}

.icon-btn {
  background: transparent !important;
  border: none !important;
  color: var(--text-secondary) !important;
}

.icon-btn:hover {
  color: var(--text-primary) !important;
  background: rgba(128, 128, 128, 0.08) !important;
}

.content-area {
  flex: 1;
  padding: 16px 24px;
  overflow-y: auto;
}

/* 页面切换动画 */
.content-area.no-animation :deep(.page-fade-enter-active),
.content-area.no-animation :deep(.page-fade-leave-active) {
  transition: none !important;
}

.content-area :deep(.page-fade-enter-active) {
  transition: opacity 0.25s ease, transform 0.25s ease;
}

.content-area :deep(.page-fade-leave-active) {
  transition: opacity 0.15s ease, transform 0.15s ease;
}

.content-area :deep(.page-fade-enter-from) {
  opacity: 0;
  transform: translateY(8px);
}

.content-area :deep(.page-fade-leave-to) {
  opacity: 0;
  transform: translateY(-4px);
}

/* 通知面板 */
.notification-panel {
  padding: 0;
}

.notification-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 16px;
  font-size: 14px;
  font-weight: 600;
  color: var(--text-primary);
  border-bottom: 1px solid var(--border-color);
}

.notification-list {
  max-height: 300px;
  overflow-y: auto;
}

.notification-item {
  padding: 12px 16px;
  cursor: pointer;
  transition: background 0.2s;
  border-bottom: 1px solid var(--border-color);
}

.notification-item:last-child {
  border-bottom: none;
}

.notification-item:hover {
  background: var(--bg-item-hover);
}

.notification-title {
  font-size: 13px;
  font-weight: 500;
  color: var(--text-primary);
  margin: 0 0 4px 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.notification-time {
  font-size: 12px;
  color: var(--text-tertiary);
  margin: 0;
}

.notification-empty {
  padding: 24px 16px;
  text-align: center;
  color: var(--text-tertiary);
  font-size: 13px;
}

@media (max-width: 768px) {
  .layout {
    flex-direction: column;
  }

  .sidebar {
    width: 100%;
    height: 64px;
    order: 2;
    flex-direction: row;
    border-right: none;
    border-top: 1px solid var(--border-color);
    overflow-x: auto;
    overflow-y: hidden;
  }

  .sidebar-header {
    width: 56px;
    height: 64px;
    flex-shrink: 0;
    padding: 0 12px;
    justify-content: center;
    border-bottom: none;
    border-right: 1px solid var(--border-color);
  }

  .logo-text,
  .menu-search,
  .sidebar-footer {
    display: none;
  }

  .sidebar-nav {
    flex: 1;
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 8px;
    overflow-x: auto;
    overflow-y: hidden;
  }

  .nav-item {
    min-width: 52px;
    height: 48px;
    flex-direction: column;
    justify-content: center;
    padding: 6px;
    margin-bottom: 0;
    font-size: 10px;
    gap: 3px;
    white-space: nowrap;
  }

  .nav-item span {
    display: block;
    max-width: 48px;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .nav-item .el-icon {
    margin-right: 0;
  }

  .main-content {
    order: 1;
    height: calc(100vh - 64px);
    min-height: 0;
  }

  .top-header {
    height: auto;
    min-height: 56px;
    padding: 10px 12px;
    gap: 10px;
  }

  .top-header h1 {
    font-size: 15px;
  }

  .header-actions {
    gap: 6px;
  }

  .header-date {
    display: none;
  }

  .content-area {
    padding: 12px;
    overflow-y: auto;
  }
}
</style>
