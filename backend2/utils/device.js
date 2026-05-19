/**
 * User-Agent 解析工具
 * 从请求头中提取浏览器和操作系统信息，不依赖第三方库
 */

function parseBrowser(ua) {
  if (!ua) return '未知'
  if (ua.includes('Edg/') || ua.includes('Edge/')) return 'Edge'
  if (ua.includes('Chrome/')) return 'Chrome'
  if (ua.includes('Firefox/')) return 'Firefox'
  if (ua.includes('Safari/')) return 'Safari'
  if (ua.includes('Opera/') || ua.includes('OPR/')) return 'Opera'
  return '其他'
}

function parseOS(ua) {
  if (!ua) return '未知'
  if (ua.includes('Windows NT 10')) return 'Windows 10'
  if (ua.includes('Windows NT 11')) return 'Windows 11'
  if (ua.includes('Windows NT 6.3')) return 'Windows 8.1'
  if (ua.includes('Windows NT 6.1')) return 'Windows 7'
  if (ua.includes('Mac OS X')) return 'macOS'
  if (ua.includes('iPhone')) return 'iOS'
  if (ua.includes('Android')) return 'Android'
  if (ua.includes('Linux')) return 'Linux'
  return '其他'
}

function getClientIP(req) {
  const forwarded = req.headers['x-forwarded-for']
  if (forwarded) {
    return forwarded.split(',')[0].trim()
  }
  return req.ip || req.socket.remoteAddress || '未知'
}

module.exports = { parseBrowser, parseOS, getClientIP }
