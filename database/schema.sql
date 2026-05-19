-- ============================================
-- 星记数据库初始化脚本
-- Database: biji (或 vue3_1pro)
-- ============================================

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

-- ----------------------------
-- 用户表
-- ----------------------------
CREATE TABLE IF NOT EXISTS `users` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `email` VARCHAR(255) NOT NULL COMMENT '邮箱',
  `password` VARCHAR(255) NOT NULL COMMENT '加密密码',
  `nickname` VARCHAR(50) DEFAULT NULL COMMENT '昵称',
  `avatar` VARCHAR(500) DEFAULT NULL COMMENT '头像URL',
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `email` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='用户表';

-- ----------------------------
-- 分类表
-- ----------------------------
CREATE TABLE IF NOT EXISTS `categories` (
  `id` INT NOT NULL AUTO_INCREMENT COMMENT '分类ID，主键，自增',
  `name` VARCHAR(50) NOT NULL COMMENT '分类名称',
  `parent_id` INT DEFAULT 0 COMMENT '父级ID，0代表顶级分类',
  `user_id` INT NOT NULL COMMENT '用户ID',
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='分类表';

-- ----------------------------
-- 笔记表
-- ----------------------------
CREATE TABLE IF NOT EXISTS `notes` (
  `id` INT NOT NULL AUTO_INCREMENT COMMENT '笔记ID，主键，自增',
  `user_id` INT NOT NULL COMMENT '用户ID',
  `title` VARCHAR(255) NOT NULL COMMENT '笔记标题',
  `content` TEXT COMMENT '笔记内容',
  `category_id` INT DEFAULT 0 COMMENT '所属分类ID',
  `is_deleted` TINYINT(1) DEFAULT 0 COMMENT '回收站标记：0=正常，1=已删除',
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  `deleted_at` DATETIME DEFAULT NULL COMMENT '回收时间',
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='笔记表';

-- ----------------------------
-- 待办事项表
-- ----------------------------
CREATE TABLE IF NOT EXISTS `todo` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `user_id` INT NOT NULL COMMENT '关联用户ID',
  `title` VARCHAR(255) NOT NULL COMMENT '任务标题',
  `status` TINYINT(1) DEFAULT 0 COMMENT '状态：0未完成，1已完成',
  `priority` TINYINT(1) DEFAULT 0 COMMENT '优先级：0普通，1重要，2紧急',
  `remind_at` DATETIME DEFAULT NULL COMMENT '提醒时间',
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `is_deleted` TINYINT(1) DEFAULT 0 COMMENT '回收站标记：0=正常，1=已删除',
  `deleted_at` DATETIME DEFAULT NULL COMMENT '回收时间',
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='待办事项表';

-- ----------------------------
-- 番茄钟记录表
-- ----------------------------
CREATE TABLE IF NOT EXISTS `pomodoro_record` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `user_id` INT NOT NULL COMMENT '关联用户ID',
  `duration` INT NOT NULL COMMENT '专注时长（分钟）',
  `date` DATE NOT NULL COMMENT '专注日期',
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='番茄钟记录表';

-- ----------------------------
-- 用户登录设备表
-- ----------------------------
CREATE TABLE IF NOT EXISTS `device_sessions` (
  `id` INT NOT NULL AUTO_INCREMENT COMMENT '自增主键',
  `user_id` INT NOT NULL COMMENT '用户ID',
  `device_id` VARCHAR(64) NOT NULL COMMENT '设备唯一标识',
  `browser` VARCHAR(100) DEFAULT '' COMMENT '浏览器',
  `os` VARCHAR(100) DEFAULT '' COMMENT '操作系统',
  `ip` VARCHAR(45) DEFAULT '' COMMENT '登录IP',
  `login_time` DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '登录时间',
  `last_active` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '最后活跃',
  `is_current` TINYINT(1) DEFAULT 0 COMMENT '是否本机设备',
  `is_online` TINYINT(1) DEFAULT 1 COMMENT '是否在线',
  INDEX `idx_user_id` (`user_id`),
  INDEX `idx_device_id` (`device_id`),
  UNIQUE KEY `uk_user_device` (`user_id`, `device_id`),
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='用户登录设备表';

SET FOREIGN_KEY_CHECKS = 1;
