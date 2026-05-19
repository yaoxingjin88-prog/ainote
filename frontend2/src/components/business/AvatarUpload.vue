<script setup>
import { ref } from 'vue'
import { ElMessage } from 'element-plus'
import { Camera } from '@element-plus/icons-vue'

const props = defineProps({
  src: String,
  nickname: String,
  size: { type: Number, default: 100 }
})

const emit = defineEmits(['change'])

const fileInput = ref(null)
const preview = ref('')

const MAX_FILE_SIZE = 2 * 1024 * 1024
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/jpg']

const trigger = () => fileInput.value?.click()

const handleChange = (event) => {
  const file = event.target.files[0]
  if (!file) return

  if (!ALLOWED_TYPES.includes(file.type)) {
    ElMessage.error('仅支持 JPG、PNG 格式图片')
    return
  }

  if (file.size > MAX_FILE_SIZE) {
    ElMessage.error('图片大小不能超过 2MB')
    return
  }

  const reader = new FileReader()
  reader.onload = (e) => {
    preview.value = e.target.result
    emit('change', preview.value)
  }
  reader.readAsDataURL(file)
}

const getAvatarSrc = () => {
  return preview.value || props.src || `https://placehold.co/150x150/1e293b/ffffff?text=${props.nickname?.charAt(0) || '?'}`
}
</script>

<template>
  <div class="avatar-upload" @click="trigger">
    <el-avatar :size="size" :src="getAvatarSrc()" class="user-avatar" />
    <div class="avatar-overlay">
      <el-icon :size="24" color="white"><Camera /></el-icon>
    </div>
    <input ref="fileInput" type="file" class="hidden" accept="image/*" @change="handleChange" />
  </div>
</template>

<style scoped>
.avatar-upload {
  position: relative;
  cursor: pointer;
}

.user-avatar {
  border: 3px solid var(--bg-page);
  box-shadow: var(--shadow-avatar);
}

.avatar-overlay {
  position: absolute;
  inset: 3px;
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
</style>
