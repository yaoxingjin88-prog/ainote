/**
 * 邮件 HTML 模板
 * 生成带项目品牌的验证码邮件正文
 */

function buildVerifyCodeEmail(code, expireMinutes = 5) {
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="margin:0;padding:0;background-color:#f4f6f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI','PingFang SC','Microsoft YaHei',sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f6f9;padding:30px 0;">
    <tr>
      <td align="center">
        <table width="540" cellpadding="0" cellspacing="0" style="background-color:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,0.06);">
          <!-- 头部 -->
          <tr>
            <td style="background:linear-gradient(135deg,#3b82f6,#8b5cf6);padding:36px 40px 28px;text-align:center;">
              <div style="font-size:28px;font-weight:700;color:#ffffff;letter-spacing:2px;">✦ 智能笔记</div>
              <div style="font-size:14px;color:rgba(255,255,255,0.75);margin-top:6px;">Smart Notes · 记录你的每一个灵感</div>
            </td>
          </tr>
          <!-- 正文 -->
          <tr>
            <td style="padding:36px 40px 24px;">
              <div style="font-size:16px;color:#1e293b;font-weight:600;margin-bottom:16px;">邮箱验证</div>
              <div style="font-size:14px;color:#475569;line-height:1.7;margin-bottom:24px;">
                您好，感谢使用智能笔记。请使用以下验证码完成操作：
              </div>
              <!-- 验证码 -->
              <div style="text-align:center;margin-bottom:28px;">
                <div style="display:inline-block;background:#f0f5ff;border:1px dashed #3b82f6;border-radius:10px;padding:16px 40px;letter-spacing:10px;font-size:32px;font-weight:700;color:#1e40af;">
                  ${code}
                </div>
              </div>
              <div style="font-size:13px;color:#64748b;line-height:1.6;">
                验证码有效期为 <strong style="color:#ef4444;">${expireMinutes} 分钟</strong>，请勿泄露给他人。<br>
                如非本人操作，请忽略此邮件。
              </div>
            </td>
          </tr>
          <!-- 分割线 -->
          <tr>
            <td style="padding:0 40px;">
              <hr style="border:none;border-top:1px solid #e2e8f0;margin:0;">
            </td>
          </tr>
          <!-- 底部 -->
          <tr>
            <td style="padding:20px 40px 32px;text-align:center;">
              <div style="font-size:12px;color:#94a3b8;line-height:1.6;">
                智能笔记 · 你的 AI 笔记助手<br>
                本邮件由系统自动发送，请勿回复
              </div>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`
}

module.exports = { buildVerifyCodeEmail }
