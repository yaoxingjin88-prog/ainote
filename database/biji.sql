-- ============================================
-- 星记数据库初始化脚本
-- 数据库: biji
-- ============================================

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

-- ----------------------------
-- 用户表
-- ----------------------------
CREATE TABLE IF NOT EXISTS `users` (
  `id` int NOT NULL AUTO_INCREMENT,
  `email` varchar(255) NOT NULL COMMENT '邮箱',
  `password` varchar(255) NOT NULL COMMENT '加密密码',
  `nickname` varchar(50) DEFAULT NULL COMMENT '昵称',
  `avatar` varchar(500) DEFAULT NULL COMMENT '头像URL',
  `total_storage` bigint DEFAULT 10737418240 COMMENT '总存储空间（字节），默认10GB',
  `used_storage` bigint DEFAULT 0 COMMENT '已用存储空间（字节）',
  `created_at` timestamp DEFAULT CURRENT_TIMESTAMP COMMENT '注册时间',
  `updated_at` timestamp DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `email` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='用户表';

-- ----------------------------
-- 分类表
-- ----------------------------
CREATE TABLE IF NOT EXISTS `categories` (
  `id` int NOT NULL AUTO_INCREMENT COMMENT '分类ID，主键，自增',
  `name` varchar(50) NOT NULL COMMENT '分类名称，比如：工作、生活',
  `parent_id` int DEFAULT 0 COMMENT '父级ID，0代表顶级分类，其他数字代表子分类',
  `user_id` int NOT NULL COMMENT '用户ID',
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='分类表';

-- ----------------------------
-- 笔记表
-- ----------------------------
CREATE TABLE IF NOT EXISTS `notes` (
  `id` int NOT NULL AUTO_INCREMENT COMMENT '笔记ID，主键，自增',
  `user_id` int NOT NULL COMMENT '用户ID',
  `title` varchar(255) NOT NULL COMMENT '笔记标题',
  `content` text COMMENT '笔记内容',
  `content_type` enum('markdown','rich_text') DEFAULT 'markdown' COMMENT '内容类型',
  `category_id` int DEFAULT 0 COMMENT '所属分类ID，对应categories表的id',
  `is_favorite` tinyint(1) DEFAULT 0 COMMENT '收藏标记：0=未收藏，1=已收藏',
  `is_pinned` tinyint(1) DEFAULT 0 COMMENT '置顶标记：0=未置顶，1=已置顶',
  `status` enum('draft','published') DEFAULT 'draft' COMMENT '状态：草稿/已发布',
  `is_deleted` tinyint(1) DEFAULT 0 COMMENT '回收站标记：0=正常，1=已删除(在回收站)',
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `updated_at` datetime DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  `deleted_at` datetime DEFAULT NULL COMMENT '回收时间',
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='笔记表';

-- ----------------------------
-- 标签表
-- ----------------------------
CREATE TABLE IF NOT EXISTS `tags` (
  `id` int NOT NULL AUTO_INCREMENT COMMENT '标签ID，主键，自增',
  `user_id` int NOT NULL COMMENT '用户ID',
  `name` varchar(50) NOT NULL COMMENT '标签名称',
  `color` varchar(20) DEFAULT '#3b82f6' COMMENT '标签颜色',
  `created_at` timestamp DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_user_tag` (`user_id`,`name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='标签表';

-- ----------------------------
-- 笔记-标签关联表
-- ----------------------------
CREATE TABLE IF NOT EXISTS `note_tags` (
  `id` int NOT NULL AUTO_INCREMENT COMMENT '主键，自增',
  `note_id` int NOT NULL COMMENT '笔记ID',
  `tag_id` int NOT NULL COMMENT '标签ID',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_note_tag` (`note_id`,`tag_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='笔记标签关联表';

-- ----------------------------
-- 待办事项表
-- ----------------------------
CREATE TABLE IF NOT EXISTS `todo` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL COMMENT '关联用户ID',
  `title` varchar(255) NOT NULL COMMENT '任务标题',
  `status` tinyint(1) DEFAULT 0 COMMENT '状态：0=未完成，1=已完成',
  `priority` tinyint(1) DEFAULT 0 COMMENT '优先级：0=普通，1=重要，2=紧急',
  `remind_at` datetime DEFAULT NULL COMMENT '提醒时间，用于提醒中心',
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `is_deleted` tinyint(1) DEFAULT 0 COMMENT '回收站标记：0=正常，1=已删除(在回收站)',
  `deleted_at` datetime DEFAULT NULL COMMENT '回收时间',
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='待办事项表';

-- ----------------------------
-- 番茄钟记录表
-- ----------------------------
CREATE TABLE IF NOT EXISTS `pomodoro_record` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL COMMENT '关联用户ID',
  `duration` int NOT NULL COMMENT '专注时长（分钟）',
  `date` date NOT NULL COMMENT '专注日期',
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='番茄钟记录表';

-- ----------------------------
-- 用户登录设备表
-- ----------------------------
CREATE TABLE IF NOT EXISTS `device_sessions` (
  `id` int NOT NULL AUTO_INCREMENT COMMENT '自增主键',
  `user_id` int NOT NULL COMMENT '用户ID',
  `device_id` varchar(64) NOT NULL COMMENT '设备唯一标识',
  `browser` varchar(100) DEFAULT '' COMMENT '浏览器',
  `os` varchar(100) DEFAULT '' COMMENT '操作系统',
  `ip` varchar(45) DEFAULT '' COMMENT '登录IP',
  `login_time` datetime DEFAULT CURRENT_TIMESTAMP COMMENT '登录时间',
  `last_active` datetime DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '最后活跃时间',
  `is_current` tinyint(1) DEFAULT 0 COMMENT '是否本机设备：0=否，1=是',
  `is_online` tinyint(1) DEFAULT 1 COMMENT '是否在线：0=离线，1=在线',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_user_device` (`user_id`,`device_id`),
  KEY `idx_user_id` (`user_id`),
  KEY `idx_device_id` (`device_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='用户登录设备表';

-- ============================================
-- 测试数据
-- ============================================

-- 用户表测试数据
INSERT INTO `users` VALUES (1, '2769168680@qq.com', '$2b$10$zLiGe.jC9jy/a4snXA39je5f1cpurk.lUZE/45qMn47/w9JBdgNhi', '山楂皮', '/uploads/avatars/avatar-1778816698712-435089031.png', '2026-05-15 10:51:42', '2026-05-15 11:44:58');

-- 分类表测试数据
INSERT INTO `categories` VALUES (1, '工作', 0, 1, '2026-05-12 17:14:59');
INSERT INTO `categories` VALUES (2, '生活', 0, 1, '2026-05-12 17:14:59');
INSERT INTO `categories` VALUES (6, '学习', 0, 1, '2026-05-13 22:02:34');
INSERT INTO `categories` VALUES (9, '学的东西', 0, 1, '2026-05-14 09:26:24');

-- 笔记表测试数据
INSERT INTO `notes` VALUES (1, 1, '周一日报', '今天完成了登录页面', 'markdown', 1, 0, 0, 'published', 0, '2026-05-12 17:14:59', '2026-05-14 09:42:42', NULL);
INSERT INTO `notes` VALUES (2, 1, '购物清单', '牛奶, 面包, 鸡蛋', 'markdown', 2, 1, 0, 'published', 0, '2026-05-12 17:14:59', '2026-05-14 09:42:47', NULL);

-- 标签表测试数据
INSERT INTO `tags` VALUES (1, 1, '工作', '#3b82f6', '2026-05-12 17:14:59');
INSERT INTO `tags` VALUES (2, 1, '生活', '#10b981', '2026-05-12 17:14:59');
INSERT INTO `tags` VALUES (3, 1, '重要', '#ef4444', '2026-05-13 10:00:00');

-- 笔记标签关联测试数据
INSERT INTO `note_tags` VALUES (1, 1, 1);
INSERT INTO `note_tags` VALUES (2, 2, 2);

-- 待办事项测试数据
INSERT INTO `todo` VALUES (1, 1, '完成项目需求文档编写', 0, 2, NULL, '2026-05-13 20:24:58', NULL, NULL);
INSERT INTO `todo` VALUES (2, 1, '去超市买牛奶和面包', 1, 0, NULL, '2026-05-13 20:24:58', NULL, NULL);
INSERT INTO `todo` VALUES (3, 1, '晚上 8 点团队周会', 0, 1, '2026-05-13 20:00:00', '2026-05-13 20:24:58', NULL, NULL);
INSERT INTO `todo` VALUES (6, 0, '学习', 1, 0, NULL, '2026-05-13 22:19:30', NULL, NULL);

-- 番茄钟记录测试数据
INSERT INTO `pomodoro_record` VALUES (1, 1, 25, '2026-05-13', '2026-05-13 20:24:58');
INSERT INTO `pomodoro_record` VALUES (2, 1, 45, '2026-05-12', '2026-05-13 20:24:58');
INSERT INTO `pomodoro_record` VALUES (3, 1, 25, '2026-05-12', '2026-05-13 20:24:58');

-- 设备表测试数据
INSERT INTO `device_sessions` VALUES (1, 1, 'b7278d6c-f467-405c-9dd8-5d2cca4f04d5', 'Edge', 'Windows 10', '::1', '2026-05-15 10:52:07', '2026-05-15 10:52:07', 1, 1);

SET FOREIGN_KEY_CHECKS = 1;
