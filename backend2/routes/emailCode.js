/**
 * 邮箱验证码路由
 * - 发送验证码  POST /api/auth/email-code/send
 * - 校验验证码  POST /api/auth/email-code/verify
 *
 * 特性：
 * - 6位纯数字验证码
 * - 5分钟过期
 * - 60秒内同一邮箱不可重复发送
 * - 内存存储（适合个人项目）
 */

const express = require('express')
const { getTransporter, configs, provider } = require('../config/email')
const { buildVerifyCodeEmail } = require('../utils/emailTemplate')

const router = express.Router()

// ========== 内存存储 ==========

/** 验证码缓存 { [email]: { code, timestamp } } */
const codeStore = new Map()
/** 发送冷却缓存 { [email]: timestamp } */
const cooldownStore = new Map()

const CODE_EXPIRY = 5 * 60 * 1000      // 5分钟
const COOLDOWN_TIME = 60 * 1000         // 60秒
const CLEANUP_INTERVAL = 60 * 1000      // 清理间隔

// 定期清理过期记录
setInterval(() => {
  const now = Date.now()
  for (const [email, entry] of codeStore) {
    if (now - entry.timestamp > CODE_EXPIRY) codeStore.delete(email)
  }
  for (const [email, ts] of cooldownStore) {
    if (now - ts > COOLDOWN_TIME) cooldownStore.delete(email)
  }
}, CLEANUP_INTERVAL)

/**
 * 生成6位随机数字验证码
 */
function generateCode() {
  return String(Math.floor(100000 + Math.random() * 900000))
}

// ========== 接口 ==========

/**
 * POST /api/auth/email-code/send
 * Body: { email }
 * 发送验证码到指定邮箱
 */
router.post('/email-code/send', async (req, res) => {
  try {
    const { email } = req.body

    if (!email) {
      return res.status(400).json({ code: 400, message: '邮箱地址不能为空' })
    }

    // 邮箱格式校验
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(email)) {
      return res.status(400).json({ code: 400, message: '邮箱格式不正确' })
    }

    // 检查60秒冷却
    const lastSent = cooldownStore.get(email)
    if (lastSent && Date.now() - lastSent < COOLDOWN_TIME) {
      const remaining = Math.ceil((COOLDOWN_TIME - (Date.now() - lastSent)) / 1000)
      return res.status(429).json({ code: 429, message: `操作太频繁，请 ${remaining} 秒后再试` })
    }

    // 生成验证码
    const code = generateCode()

    // 发送邮件
    const transporter = getTransporter()
    const senderEmail = configs[provider].auth.user
    await transporter.sendMail({
      from: `"智能笔记" <${senderEmail}>`,
      to: email,
      subject: '【智能笔记】邮箱验证码',
      html: buildVerifyCodeEmail(code, 5)
    })

    // 存储验证码
    codeStore.set(email, { code, timestamp: Date.now() })
    cooldownStore.set(email, Date.now())

    res.json({ code: 200, message: '验证码已发送，请查收邮件', data: null })

  } catch (error) {
    console.error('EMAIL_ERROR_START')
    console.error('发送验证码失败:', error.message, error.code)
    if (error.response) console.error('SMTP响应:', error.response)
    console.error('错误类型:', error.constructor.name)
    console.error('错误keys:', Object.keys(error).join(','))
    console.error('EMAIL_ERROR_END')
    if (error.code === 'EAUTH') {
      res.status(500).json({ code: 500, message: `邮件服务配置错误: ${error.message}` })
    } else {
      res.status(500).json({ code: 500, message: `验证码发送失败: ${error.message}` })
    }
  }
})

/**
 * 校验邮箱验证码
 * 返回 { success: boolean, message: string }
 */
function verifyEmailCode(email, code) {
  if (!email || !code) {
    return { success: false, message: '邮箱和验证码不能为空' }
  }

  const entry = codeStore.get(email)

  if (!entry) {
    return { success: false, message: '验证码不存在或已过期，请重新获取' }
  }

  if (Date.now() - entry.timestamp > CODE_EXPIRY) {
    codeStore.delete(email)
    return { success: false, message: '验证码已过期，请重新获取' }
  }

  if (entry.code !== code) {
    return { success: false, message: '验证码错误' }
  }

  codeStore.delete(email)
  return { success: true, message: '验证成功' }
}

/**
 * POST /api/auth/email-code/verify
 * Body: { email, code }
 * 校验邮箱验证码
 */
router.post('/email-code/verify', (req, res) => {
  const { email, code } = req.body
  const result = verifyEmailCode(email, code)
  if (result.success) {
    res.json({ code: 200, message: result.message })
  } else {
    res.status(400).json({ code: 400, message: result.message })
  }
})

module.exports = { router, verifyEmailCode }
