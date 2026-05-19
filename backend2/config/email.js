/**
 * 邮箱 SMTP 配置
 * 支持 QQ邮箱 / 163邮箱，通过修改下面的 provider 值一键切换
 *
 * 使用前必读：
 *   1. QQ邮箱 → 开启 SMTP 服务 → 生成授权码（设置 → 账户 → POP3/SMTP服务）
 *   2. 163邮箱 → 开启 SMTP 服务 → 设置授权码（设置 → POP3/SMTP/IMAP → 开启）
 */

const nodemailer = require('nodemailer')

const provider = 'qq'

const configs = {
  qq: {
    host: 'smtp.qq.com',
    port: 587,
    secure: false,
    auth: {
      user: '3262851386@qq.com',
      pass: 'iaoopqcnxzcdciad'
    }
  },
  '163': {
    host: 'smtp.163.com',
    port: 465,
    secure: true,
    auth: {
      user: '18669659663@163.com',
      pass: 'AFXQf3C2pndPkdww'
    }
  }
}

function getTransporter() {
  const cfg = configs[provider]
  if (!cfg) {
    throw new Error(`未知的邮箱提供商: ${provider}，可选值: qq, 163`)
  }
  return nodemailer.createTransport(cfg)
}

module.exports = {
  getTransporter,
  provider,
  configs
}
