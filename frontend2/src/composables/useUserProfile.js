import { ref, reactive, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { getUserProfile, updateUserProfile, uploadAvatar } from '../api/user'

const NICKNAME_REGEX = /^[\u4e00-\u9fa5_a-zA-Z0-9]+$/
const MAX_NICKNAME_LENGTH = 20

export function useUserProfile() {
  const user = reactive({
    id: '',
    uid: '',
    nickname: '',
    email: '',
    avatar: '',
    registerDate: ''
  })

  const editForm = reactive({
    nickname: ''
  })
  const nicknameError = ref('')
  const isSaving = ref(false)
  const isLoading = ref(false)

  // 获取用户信息
  const fetchUserProfile = async () => {
    isLoading.value = true
    try {
      const data = await getUserProfile()
      Object.assign(user, data)
      editForm.nickname = data.nickname || ''
      if (data.uid) {
        user.uid = data.uid
      }
      if (typeof data.id === 'number') {
        user.id = data.id
      }
      if (typeof data.id === 'string' && data.id.startsWith('UID_')) {
        user.uid = data.id
      }
    } catch (error) {
      console.error('获取用户信息失败:', error)
      ElMessage.error('获取用户信息失败')
    } finally {
      isLoading.value = false
    }
  }

  const validateNickname = () => {
    const val = editForm.nickname

    if (val.length === 0) {
      nicknameError.value = '昵称不能为空'
    } else if (val.length > MAX_NICKNAME_LENGTH) {
      nicknameError.value = `昵称最长${MAX_NICKNAME_LENGTH}个字符`
      editForm.nickname = val.substring(0, MAX_NICKNAME_LENGTH)
    } else if (!NICKNAME_REGEX.test(val)) {
      nicknameError.value = '仅支持中英文、数字和下划线'
    } else {
      nicknameError.value = ''
    }
  }

  const saveProfile = async (avatarPreview) => {
    validateNickname()
    if (nicknameError.value) return false

    isSaving.value = true
    try {
      // 如果有新头像，先上传头像
      if (avatarPreview && avatarPreview.startsWith('data:')) {
        const formData = new FormData()
        const blob = await fetch(avatarPreview).then(r => r.blob())
        formData.append('avatar', blob, 'avatar.png')
        const avatarRes = await uploadAvatar(formData)
        user.avatar = avatarRes.avatar
      }

      // 更新昵称
      if (editForm.nickname !== user.nickname) {
        await updateUserProfile({ nickname: editForm.nickname })
        user.nickname = editForm.nickname
      }

      const latestProfile = await getUserProfile()
      Object.assign(user, latestProfile)
      editForm.nickname = latestProfile.nickname || ''
      const cachedUser = JSON.parse(localStorage.getItem('user') || '{}')
      localStorage.setItem('user', JSON.stringify({ ...cachedUser, ...latestProfile }))

      ElMessage.success('个人信息更新成功')
      return true
    } catch (error) {
      console.error('保存失败:', error)
      ElMessage.error('保存失败: ' + (error.message || '未知错误'))
      return false
    } finally {
      isSaving.value = false
    }
  }

  onMounted(() => {
    fetchUserProfile()
  })

  return {
    user,
    editForm,
    nicknameError,
    isSaving,
    isLoading,
    validateNickname,
    saveProfile,
    fetchUserProfile
  }
}
