/*
 Navicat Premium 数据导出

 数据库:       biji
 服务器类型:   MySQL
 服务器版本:   8.0.36
 文件编码:     UTF-8
*/

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

-- ----------------------------
-- 分类表
-- ----------------------------
DROP TABLE IF EXISTS `categories`;
CREATE TABLE `categories` (
  `id` int NOT NULL AUTO_INCREMENT COMMENT '分类ID，主键，自增',
  `name` varchar(50) NOT NULL COMMENT '分类名称，比如：工作、生活',
  `parent_id` int DEFAULT 0 COMMENT '父级ID，0代表顶级分类，其他数字代表子分类',
  `user_id` int NOT NULL COMMENT '用户ID',
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=11 DEFAULT CHARSET=utf8mb4 COMMENT='分类表';

-- ----------------------------
-- 分类表测试数据
-- ----------------------------
INSERT INTO `categories` VALUES (1, '工作', 0, 1, '2026-05-12 17:14:59');
INSERT INTO `categories` VALUES (2, '生活', 0, 1, '2026-05-12 17:14:59');
INSERT INTO `categories` VALUES (6, '学习', 0, 1, '2026-05-13 22:02:34');
INSERT INTO `categories` VALUES (9, '学的东西', 0, 1, '2026-05-14 09:26:24');

-- ----------------------------
-- 用户登录设备表
-- ----------------------------
DROP TABLE IF EXISTS `device_sessions`;
CREATE TABLE `device_sessions` (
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
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COMMENT='用户登录设备表';

-- ----------------------------
-- 设备表测试数据
-- ----------------------------
INSERT INTO `device_sessions` VALUES (1, 1, 'b7278d6c-f467-405c-9dd8-5d2cca4f04d5', 'Edge', 'Windows 10', '::1', '2026-05-15 10:52:07', '2026-05-15 10:52:07', 1, 1);

-- ----------------------------
-- 笔记表
-- ----------------------------
DROP TABLE IF EXISTS `notes`;
CREATE TABLE `notes` (
  `id` int NOT NULL AUTO_INCREMENT COMMENT '笔记ID，主键，自增',
  `user_id` int NOT NULL COMMENT '用户ID',
  `title` varchar(255) NOT NULL COMMENT '笔记标题',
  `content` text COMMENT '笔记内容',
  `category_id` int DEFAULT 0 COMMENT '所属分类ID，对应categories表的id',
  `is_deleted` tinyint(1) DEFAULT 0 COMMENT '回收站标记：0=正常，1=已删除(在回收站)',
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `updated_at` datetime DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  `deleted_at` datetime DEFAULT NULL COMMENT '回收时间',
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COMMENT='笔记表';

-- ----------------------------
-- 笔记表测试数据
-- ----------------------------
INSERT INTO `notes` VALUES (1, 1, '周一日报', '今天完成了登录页面', 1, 0, '2026-05-12 17:14:59', '2026-05-14 09:42:42', NULL);
INSERT INTO `notes` VALUES (2, 1, '购物清单', '牛奶, 面包, 鸡蛋', 2, 0, '2026-05-12 17:14:59', '2026-05-14 09:42:47', NULL);

-- ----------------------------
-- 番茄钟记录表
-- ----------------------------
DROP TABLE IF EXISTS `pomodoro_record`;
CREATE TABLE `pomodoro_record` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL COMMENT '关联用户ID',
  `duration` int NOT NULL COMMENT '专注时长（分钟）',
  `date` date NOT NULL COMMENT '专注日期',
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COMMENT='番茄钟记录表';

-- ----------------------------
-- 番茄钟记录测试数据
-- ----------------------------
INSERT INTO `pomodoro_record` VALUES (1, 1, 25, '2026-05-13', '2026-05-13 20:24:58');
INSERT INTO `pomodoro_record` VALUES (2, 1, 45, '2026-05-12', '2026-05-13 20:24:58');
INSERT INTO `pomodoro_record` VALUES (3, 1, 25, '2026-05-12', '2026-05-13 20:24:58');

-- ----------------------------
-- 待办事项表
-- ----------------------------
DROP TABLE IF EXISTS `todo`;
CREATE TABLE `todo` (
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
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COMMENT='待办事项表';

-- ----------------------------
-- 待办事项测试数据
-- ----------------------------
INSERT INTO `todo` VALUES (1, 1, '完成项目需求文档编写', 0, 2, NULL, '2026-05-13 20:24:58', NULL, NULL);
INSERT INTO `todo` VALUES (2, 1, '去超市买牛奶和面包', 1, 0, NULL, '2026-05-13 20:24:58', NULL, NULL);
INSERT INTO `todo` VALUES (3, 1, '晚上 8 点团队周会', 0, 1, '2026-05-13 20:00:00', '2026-05-13 20:24:58', NULL, NULL);
INSERT INTO `todo` VALUES (6, 0, '学习', 1, 0, NULL, '2026-05-13 22:19:30', NULL, NULL);

-- ----------------------------
-- 用户表
-- ----------------------------
DROP TABLE IF EXISTS `users`;
CREATE TABLE `users` (
  `id` int NOT NULL AUTO_INCREMENT,
  `email` varchar(255) NOT NULL COMMENT '邮箱',
  `password` varchar(255) NOT NULL COMMENT '加密密码',
  `nickname` varchar(50) DEFAULT NULL COMMENT '昵称',
  `avatar` varchar(500) DEFAULT NULL COMMENT '头像URL',
  `created_at` timestamp DEFAULT CURRENT_TIMESTAMP COMMENT '注册时间',
  `updated_at` timestamp DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `email` (`email`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COMMENT='用户表';

-- ----------------------------
-- 用户表测试数据
-- ----------------------------
INSERT INTO `users` VALUES (1, '2769168680@qq.com', '$2b$10$zLiGe.jC9jy/a4snXA39je5f1cpurk.lUZE/45qMn47/w9JBdgNhi', '山楂皮', '/uploads/avatars/avatar-1778816698712-435089031.png', '2026-05-15 10:51:42', '2026-05-15 11:44:58');

SET FOREIGN_KEY_CHECKS = 1;
