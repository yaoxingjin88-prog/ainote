-- 用户登录设备表
CREATE TABLE IF NOT EXISTS device_sessions (
  id INT AUTO_INCREMENT PRIMARY KEY COMMENT '自增主键',
  user_id INT NOT NULL COMMENT '用户ID',
  device_id VARCHAR(64) NOT NULL COMMENT '设备唯一标识',
  browser VARCHAR(100) DEFAULT '' COMMENT '浏览器',
  os VARCHAR(100) DEFAULT '' COMMENT '操作系统',
  ip VARCHAR(45) DEFAULT '' COMMENT '登录IP',
  login_time DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '登录时间',
  last_active DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '最后活跃',
  is_current TINYINT(1) DEFAULT 0 COMMENT '是否本机设备',
  is_online TINYINT(1) DEFAULT 1 COMMENT '是否在线',
  INDEX idx_user_id (user_id),
  INDEX idx_device_id (device_id),
  UNIQUE KEY uk_user_device (user_id, device_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='用户登录设备表';
