const express = require('express')
const svgCaptcha = require('svg-captcha')
const crypto = require('crypto')

const router = express.Router()

const captchaStore = new Map()

const CAPTCHA_EXPIRY = 5 * 60 * 1000

setInterval(() => {
  const now = Date.now()
  for (const [uuid, entry] of captchaStore) {
    if (now - entry.timestamp > CAPTCHA_EXPIRY) {
      captchaStore.delete(uuid)
    }
  }
}, 60 * 1000)

router.get('/captcha', (req, res) => {
  const captcha = svgCaptcha.createMathExpr({
    mathMin: 1,
    mathMax: 20,
    mathOperator: '+',
    background: '#e8f0fe',
    color: '#1e293b',
    fontSize: 56,
    width: 150,
    height: 56
  })

  const uuid = crypto.randomUUID()
  captchaStore.set(uuid, {
    text: captcha.text,
    timestamp: Date.now()
  })

  res.json({
    code: 200,
    data: {
      img: 'data:image/svg+xml;base64,' + Buffer.from(captcha.data).toString('base64'),
      uuid
    }
  })
})

function verifyCaptcha(uuid, code) {
  if (!uuid || !code) return false
  const entry = captchaStore.get(uuid)
  if (!entry) return false
  if (Date.now() - entry.timestamp > CAPTCHA_EXPIRY) {
    captchaStore.delete(uuid)
    return false
  }
  captchaStore.delete(uuid)
  return String(entry.text) === String(code).trim()
}

module.exports = { router, verifyCaptcha }
