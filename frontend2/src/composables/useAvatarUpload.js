import { ref } from 'vue'
import { ElMessage } from 'element-plus'

const MAX_FILE_SIZE = 2 * 1024 * 1024 // 2MB
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/jpg']

export function useAvatarUpload() {
  const preview = ref('')
  const fileInput = ref(null)

  const trigger = () => {
    fileInput.value?.click()
  }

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
    }
    reader.readAsDataURL(file)
  }

  return {
    preview,
    fileInput,
    trigger,
    handleChange
  }
}
