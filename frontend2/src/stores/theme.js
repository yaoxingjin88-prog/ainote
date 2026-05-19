import { ref, watch } from 'vue'

const THEME_KEY = 'app-theme'
const ANIM_KEY = 'app-animations'

const theme = ref(localStorage.getItem(THEME_KEY) || 'dark')
const animations = ref(localStorage.getItem(ANIM_KEY) !== 'false')

function applyTheme(newTheme) {
  theme.value = newTheme
  localStorage.setItem(THEME_KEY, newTheme)

  const html = document.documentElement
  if (newTheme === 'dark') {
    html.classList.add('dark')
    html.classList.remove('light')
  } else {
    html.classList.add('light')
    html.classList.remove('dark')
  }
}

function initTheme() {
  applyTheme(theme.value)
}

function setTheme(newTheme) {
  applyTheme(newTheme)
}

function toggleTheme() {
  const newTheme = theme.value === 'dark' ? 'light' : 'dark'
  setTheme(newTheme)
}

function setAnimations(value) {
  animations.value = value
  localStorage.setItem(ANIM_KEY, String(value))
}

function toggleAnimations() {
  setAnimations(!animations.value)
}

export function useTheme() {
  return {
    theme,
    animations,
    setTheme,
    toggleTheme,
    initTheme,
    setAnimations,
    toggleAnimations
  }
}
