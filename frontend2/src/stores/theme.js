import { ref, watch } from 'vue'

const THEME_KEY = 'app-theme'
const ANIM_KEY = 'app-animations'
const AUTO_SAVE_KEY = 'app-auto-save'
const LINE_NUMBERS_KEY = 'app-line-numbers'
const WORD_WRAP_KEY = 'app-word-wrap'

const theme = ref(localStorage.getItem(THEME_KEY) || 'light')
const animations = ref(localStorage.getItem(ANIM_KEY) !== 'false')
const autoSave = ref(localStorage.getItem(AUTO_SAVE_KEY) !== 'false')
const lineNumbers = ref(localStorage.getItem(LINE_NUMBERS_KEY) === 'true')
const wordWrap = ref(localStorage.getItem(WORD_WRAP_KEY) !== 'false')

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

function setAutoSave(value) {
  autoSave.value = value
  localStorage.setItem(AUTO_SAVE_KEY, String(value))
}

function toggleAutoSave() {
  setAutoSave(!autoSave.value)
}

function setLineNumbers(value) {
  lineNumbers.value = value
  localStorage.setItem(LINE_NUMBERS_KEY, String(value))
}

function toggleLineNumbers() {
  setLineNumbers(!lineNumbers.value)
}

function setWordWrap(value) {
  wordWrap.value = value
  localStorage.setItem(WORD_WRAP_KEY, String(value))
}

function toggleWordWrap() {
  setWordWrap(!wordWrap.value)
}

export function useTheme() {
  return {
    theme,
    animations,
    autoSave,
    lineNumbers,
    wordWrap,
    setTheme,
    toggleTheme,
    initTheme,
    setAnimations,
    toggleAnimations,
    setAutoSave,
    toggleAutoSave,
    setLineNumbers,
    toggleLineNumbers,
    setWordWrap,
    toggleWordWrap
  }
}
