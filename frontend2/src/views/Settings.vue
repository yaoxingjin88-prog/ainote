<script setup>
import { reactive, watch } from 'vue'
import { useTheme } from '../stores/theme'
import {
  Brush, Monitor, Collection, Bell,
  Sunny, Moon, Platform,
  Notebook, Postcard
} from '@element-plus/icons-vue'

const { theme: currentTheme, animations, setAnimations, setTheme: applyTheme } = useTheme()

const appInfo = {
  version: '1.0.0',
  buildTime: '2026-05-13',
  techStack: 'Vue 3 + Element Plus + Express'
}

const settings = reactive({
  theme: currentTheme.value,
  appearance: {
    animations: animations.value,
    glassEffect: true,
    compactMode: false
  },
  editor: {
    defaultMode: 'wysiwyg',
    autoSave: true,
    lineNumbers: false,
    wordWrap: true
  },
  notifications: {
    email: true,
    browser: false,
    marketing: false
  }
})

// 同步主题状态
watch(currentTheme, (newTheme) => {
  settings.theme = newTheme
})

// 同步动画开关状态
watch(() => settings.appearance.animations, (val) => {
  setAnimations(val)
})

// 从 store 同步到本地
watch(animations, (val) => {
  settings.appearance.animations = val
})

const setTheme = (theme) => {
  settings.theme = theme
  applyTheme(theme)
}

</script>

<template>
  <div class="page-container">
    <div class="content-grid">
      <!-- 左侧列 -->
      <div class="column">
        <!-- 主题外观 -->
        <el-card class="setting-card" shadow="never">
          <template #header>
            <div class="card-header">
              <el-icon :size="18" color="#f59e0b"><Brush /></el-icon>
              <span>主题外观</span>
            </div>
          </template>

          <div class="theme-grid">
            <div
              @click="setTheme('light')"
              class="theme-option"
              :class="{ active: settings.theme === 'light' }"
            >
              <div class="theme-icon light">
                <el-icon :size="24"><Sunny /></el-icon>
              </div>
              <span>浅色模式</span>
            </div>
            <div
              @click="setTheme('dark')"
              class="theme-option"
              :class="{ active: settings.theme === 'dark' }"
            >
              <div class="theme-icon dark">
                <el-icon :size="24"><Moon /></el-icon>
              </div>
              <span>深色模式</span>
            </div>
            <div
              @click="setTheme('system')"
              class="theme-option"
              :class="{ active: settings.theme === 'system' }"
            >
              <div class="theme-icon system">
                <el-icon :size="24"><Platform /></el-icon>
              </div>
              <span>跟随系统</span>
            </div>
          </div>
        </el-card>

        <!-- 界面与交互 -->
        <el-card class="setting-card" shadow="never">
          <template #header>
            <div class="card-header">
              <el-icon :size="18" color="#3b82f6"><Monitor /></el-icon>
              <span>界面与交互</span>
            </div>
          </template>

          <div class="setting-list">
            <div class="setting-item">
              <div class="setting-info">
                <h3>界面动画效果</h3>
                <p>页面切换与交互的平滑过渡动画</p>
              </div>
              <el-switch v-model="settings.appearance.animations" />
            </div>

            <div class="setting-item">
              <div class="setting-info">
                <h3>毛玻璃视觉效果</h3>
                <p>关闭后可提升低配置设备性能</p>
              </div>
              <el-switch v-model="settings.appearance.glassEffect" />
            </div>

            <div class="setting-item">
              <div class="setting-info">
                <h3>紧凑模式布局</h3>
                <p>减小元素间距，显示更多内容</p>
              </div>
              <el-switch v-model="settings.appearance.compactMode" />
            </div>

          </div>
        </el-card>
      </div>

      <!-- 右侧列 -->
      <div class="column">
        <!-- 编辑器设置 -->
        <el-card class="setting-card" shadow="never">
          <template #header>
            <div class="card-header">
              <el-icon :size="18" color="#a78bfa"><Collection /></el-icon>
              <span>编辑器设置</span>
            </div>
          </template>

          <div class="setting-list">
            <div class="setting-item select-item">
              <div class="setting-info">
                <h3>默认文档模式</h3>
                <p>新建文档时默认采用的视图</p>
              </div>
              <el-select v-model="settings.editor.defaultMode" size="small">
                <el-option label="所见即所得" value="wysiwyg" />
                <el-option label="Markdown 纯文本" value="markdown" />
                <el-option label="分屏双排模式" value="split" />
              </el-select>
            </div>

            <div class="setting-item">
              <div class="setting-info">
                <h3>自动保存</h3>
                <p>停止输入 3 秒后自动同步</p>
              </div>
              <el-switch v-model="settings.editor.autoSave" />
            </div>

            <div class="setting-item">
              <div class="setting-info">
                <h3>显示行号</h3>
                <p>代码块及纯文本模式显示行号</p>
              </div>
              <el-switch v-model="settings.editor.lineNumbers" />
            </div>

            <div class="setting-item">
              <div class="setting-info">
                <h3>自动换行</h3>
                <p>内容超出宽度时自动换行</p>
              </div>
              <el-switch v-model="settings.editor.wordWrap" />
            </div>
          </div>
        </el-card>

        <!-- 消息通知 -->
        <el-card class="setting-card" shadow="never">
          <template #header>
            <div class="card-header">
              <el-icon :size="18" color="#22c55e"><Bell /></el-icon>
              <span>消息通知</span>
            </div>
          </template>

          <div class="setting-list">
            <div class="setting-item">
              <div class="setting-info">
                <h3>邮件通知</h3>
                <p>重要更新和系统公告</p>
              </div>
              <el-switch v-model="settings.notifications.email" />
            </div>

            <div class="setting-item">
              <div class="setting-info">
                <h3>浏览器通知</h3>
                <p>实时消息推送</p>
              </div>
              <el-switch v-model="settings.notifications.browser" />
            </div>

            <div class="setting-item">
              <div class="setting-info">
                <h3>营销邮件</h3>
                <p>产品更新和优惠活动</p>
              </div>
              <el-switch v-model="settings.notifications.marketing" />
            </div>
          </div>
        </el-card>

        <!-- 关于 -->
        <el-card class="setting-card" shadow="never">
          <template #header>
            <div class="card-header">
              <el-icon :size="18" color="#64748b"><Postcard /></el-icon>
              <span>关于</span>
            </div>
          </template>

          <div class="about-info">
            <div class="app-logo">
              <div class="logo-icon">
                <el-icon :size="24" color="white"><Notebook /></el-icon>
              </div>
              <h3>星记</h3>
            </div>

            <div class="info-list">
              <div class="info-row">
                <span class="info-label">版本号</span>
                <span class="info-value">v{{ appInfo.version }}</span>
              </div>
              <div class="info-row">
                <span class="info-label">构建时间</span>
                <span class="info-value">{{ appInfo.buildTime }}</span>
              </div>
              <div class="info-row">
                <span class="info-label">技术栈</span>
                <span class="info-value">{{ appInfo.techStack }}</span>
              </div>
            </div>

            <p class="copyright">Copyright © 2026 星记团队</p>
          </div>
        </el-card>
      </div>
    </div>
  </div>
</template>

<style scoped>
.theme-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 12px;
}

.theme-option {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 20px 12px;
  border-radius: 12px;
  border: 2px solid var(--border-color);
  cursor: pointer;
  transition: all 0.3s;
  gap: 10px;
}

.theme-option:hover {
  border-color: rgba(59, 130, 246, 0.4);
  background: var(--bg-item-hover);
}

.theme-option.active {
  border-color: #3b82f6;
  background: rgba(59, 130, 246, 0.08);
}

.theme-icon {
  width: 44px;
  height: 44px;
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.theme-icon.light {
  background: rgba(245, 158, 11, 0.15);
  color: #f59e0b;
}

.theme-icon.dark {
  background: rgba(129, 140, 248, 0.15);
  color: #818cf8;
}

.theme-icon.system {
  background: rgba(100, 116, 139, 0.15);
  color: #64748b;
}

.theme-option span {
  font-size: 13px;
  font-weight: 500;
  color: var(--text-primary);
}

.setting-list {
  display: flex;
  flex-direction: column;
}

.setting-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 0;
  border-bottom: 1px solid var(--border-color);
  gap: 16px;
}

.setting-item:last-child {
  border-bottom: none;
  padding-bottom: 0;
}

.setting-item:first-child {
  padding-top: 0;
}

.setting-item.select-item {
  gap: 12px;
}

.setting-info h3 {
  font-size: 14px;
  font-weight: 500;
  color: var(--text-primary);
  margin: 0 0 4px 0;
}

.setting-info p {
  font-size: 12px;
  color: var(--text-muted);
  margin: 0;
}

:deep(.el-switch.is-checked .el-switch__core) {
  border-color: #3b82f6 !important;
  background-color: #3b82f6 !important;
}

:deep(.el-select) {
  width: 140px;
}

:deep(.el-select .el-input__wrapper) {
  background: var(--input-bg) !important;
  border: 1px solid var(--border-color) !important;
  border-radius: 8px !important;
  box-shadow: none !important;
}

:deep(.el-select .el-input__inner) {
  color: var(--text-primary) !important;
  font-size: 13px;
}

.about-info {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
  text-align: center;
}

.app-logo {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
}

.app-logo .logo-icon {
  width: 48px;
  height: 48px;
  border-radius: 12px;
  background: linear-gradient(135deg, var(--accent-blue), var(--accent-purple));
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 0 15px rgba(59, 130, 246, 0.3);
}

.app-logo h3 {
  font-size: 18px;
  font-weight: 600;
  color: var(--text-primary);
  margin: 0;
}

.info-list {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.info-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0 8px;
}

.info-label {
  font-size: 13px;
  color: var(--text-muted);
}

.info-value {
  font-size: 13px;
  color: var(--text-primary);
  font-weight: 500;
}

.copyright {
  font-size: 12px;
  color: var(--text-muted);
  margin: 8px 0 0 0;
  padding-top: 12px;
  border-top: 1px solid var(--border-color);
  width: 100%;
}

@media (max-width: 640px) {
  .theme-grid {
    grid-template-columns: 1fr;
  }

  .setting-item {
    flex-wrap: wrap;
  }

  .setting-item.select-item {
    flex-direction: column;
    align-items: flex-start;
  }

  :deep(.el-select) {
    width: 100%;
  }
}
</style>
