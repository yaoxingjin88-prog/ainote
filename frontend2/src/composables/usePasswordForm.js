import { ref, reactive, computed } from 'vue'
import { ElMessage } from 'element-plus'
import { updatePassword } from '../api/user'

const MIN_PASSWORD_LENGTH = 6

export function usePasswordForm() {
  const form = reactive({
    oldPassword: '',
    newPassword: '',
    confirmPassword: ''
  })

  const showOldPwd = ref(false)
  const showNewPwd = ref(false)
  const strength = ref(0)
  const isSubmitting = ref(false)

  const mismatch = computed(() => {
    if (!form.confirmPassword) return false
    return form.newPassword !== form.confirmPassword
  })

  const isValid = computed(() => {
    return form.oldPassword.length > 0 &&
      form.newPassword.length >= MIN_PASSWORD_LENGTH &&
      strength.value >= 2 &&
      form.newPassword === form.confirmPassword
  })

  const checkStrength = () => {
    const pwd = form.newPassword
    let s = 0
    if (pwd.length >= MIN_PASSWORD_LENGTH) s += 1
    if (/[A-Za-z]/.test(pwd) && /[0-9]/.test(pwd)) s += 1
    if (/[\W_]/.test(pwd)) s += 1
    strength.value = s
  }

  const reset = () => {
    form.oldPassword = ''
    form.newPassword = ''
    form.confirmPassword = ''
    strength.value = 0
  }

  const submit = async () => {
    if (!isValid.value) return false

    isSubmitting.value = true
    try {
      await updatePassword({
        oldPassword: form.oldPassword,
        newPassword: form.newPassword
      })
      ElMessage.success('密码修改成功')
      reset()
      return true
    } catch (error) {
      console.error('修改密码失败:', error)
      const msg = error.response?.data?.message || error.message || '修改失败，请重试'
      ElMessage.error(msg)
      return false
    } finally {
      isSubmitting.value = false
    }
  }

  return {
    form,
    showOldPwd,
    showNewPwd,
    strength,
    isSubmitting,
    mismatch,
    isValid,
    checkStrength,
    reset,
    submit
  }
}
