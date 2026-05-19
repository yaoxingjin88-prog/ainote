/*
 Navicat Premium Dump SQL

 Source Server         : sql102
 Source Server Type    : MySQL
 Source Server Version : 80036 (8.0.36)
 Source Host           : localhost:3306
 Source Schema         : biji

 Target Server Type    : MySQL
 Target Server Version : 80036 (8.0.36)
 File Encoding         : 65001

 Date: 15/05/2026 17:58:39
*/

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

-- ----------------------------
-- Table structure for categories
-- ----------------------------
DROP TABLE IF EXISTS `categories`;
CREATE TABLE `categories`  (
  `id` int NOT NULL AUTO_INCREMENT COMMENT '分类ID，主键，自增',
  `name` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NOT NULL COMMENT '分类名称，比如：工作、生活',
  `parent_id` int NULL DEFAULT 0 COMMENT '父级ID，0代表顶级分类，其他数字代表子分类',
  `user_id` int NOT NULL COMMENT '用户ID',
  `created_at` datetime NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  PRIMARY KEY (`id`) USING BTREE
) ENGINE = InnoDB AUTO_INCREMENT = 11 CHARACTER SET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci COMMENT = '分类表' ROW_FORMAT = Dynamic;

-- ----------------------------
-- Records of categories
-- ----------------------------
INSERT INTO `categories` VALUES (1, '工作', 0, 1, '2026-05-12 17:14:59');
INSERT INTO `categories` VALUES (2, '生活', 0, 1, '2026-05-12 17:14:59');
INSERT INTO `categories` VALUES (6, '学习', 0, 1, '2026-05-13 22:02:34');
INSERT INTO `categories` VALUES (9, '学的东西', 0, 1, '2026-05-14 09:26:24');

-- ----------------------------
-- Table structure for device_sessions
-- ----------------------------
DROP TABLE IF EXISTS `device_sessions`;
CREATE TABLE `device_sessions`  (
  `id` int NOT NULL AUTO_INCREMENT COMMENT '自增主键',
  `user_id` int NOT NULL COMMENT '用户ID',
  `device_id` varchar(64) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NOT NULL COMMENT '设备唯一标识',
  `browser` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NULL DEFAULT '' COMMENT '浏览器',
  `os` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NULL DEFAULT '' COMMENT '操作系统',
  `ip` varchar(45) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NULL DEFAULT '' COMMENT '登录IP',
  `login_time` datetime NULL DEFAULT CURRENT_TIMESTAMP COMMENT '登录时间',
  `last_active` datetime NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '最后活跃',
  `is_current` tinyint(1) NULL DEFAULT 0 COMMENT '是否本机设备',
  `is_online` tinyint(1) NULL DEFAULT 1 COMMENT '是否在线',
  PRIMARY KEY (`id`) USING BTREE,
  UNIQUE INDEX `uk_user_device`(`user_id` ASC, `device_id` ASC) USING BTREE,
  INDEX `idx_user_id`(`user_id` ASC) USING BTREE,
  INDEX `idx_device_id`(`device_id` ASC) USING BTREE
) ENGINE = InnoDB AUTO_INCREMENT = 2 CHARACTER SET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci COMMENT = '用户登录设备表' ROW_FORMAT = Dynamic;

-- ----------------------------
-- Records of device_sessions
-- ----------------------------
INSERT INTO `device_sessions` VALUES (1, 1, 'b7278d6c-f467-405c-9dd8-5d2cca4f04d5', 'Edge', 'Windows 10', '::1', '2026-05-15 10:52:07', '2026-05-15 10:52:07', 1, 1);

-- ----------------------------
-- Table structure for notes
-- ----------------------------
DROP TABLE IF EXISTS `notes`;
CREATE TABLE `notes`  (
  `id` int NOT NULL AUTO_INCREMENT COMMENT '笔记ID，主键，自增',
  `user_id` int NOT NULL COMMENT '用户ID',
  `title` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NOT NULL COMMENT '笔记标题',
  `content` text CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NULL COMMENT '笔记内容',
  `category_id` int NULL DEFAULT 0 COMMENT '所属分类ID，对应categories表的id',
  `is_deleted` tinyint(1) NULL DEFAULT 0 COMMENT '回收站标记：0=正常，1=已删除(在回收站)',
  `created_at` datetime NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `updated_at` datetime NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  `deleted_at` datetime NULL DEFAULT NULL COMMENT '回收时间',
  PRIMARY KEY (`id`) USING BTREE
) ENGINE = InnoDB AUTO_INCREMENT = 4 CHARACTER SET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci COMMENT = '笔记表' ROW_FORMAT = Dynamic;

-- ----------------------------
-- Records of notes
-- ----------------------------
INSERT INTO `notes` VALUES (1, 1, '周一日报', '今天完成了登录页面', 1, 0, '2026-05-12 17:14:59', '2026-05-14 09:42:42', NULL);
INSERT INTO `notes` VALUES (2, 1, '购物清单', '牛奶, 面包, 鸡蛋', 2, 0, '2026-05-12 17:14:59', '2026-05-14 09:42:47', NULL);

-- ----------------------------
-- Table structure for pomodoro_record
-- ----------------------------
DROP TABLE IF EXISTS `pomodoro_record`;
CREATE TABLE `pomodoro_record`  (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL COMMENT '关联用户ID',
  `duration` int NOT NULL COMMENT '专注时长（分钟）',
  `date` date NOT NULL COMMENT '专注日期',
  `created_at` datetime NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`) USING BTREE
) ENGINE = InnoDB AUTO_INCREMENT = 4 CHARACTER SET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci ROW_FORMAT = Dynamic;

-- ----------------------------
-- Records of pomodoro_record
-- ----------------------------
INSERT INTO `pomodoro_record` VALUES (1, 1, 25, '2026-05-13', '2026-05-13 20:24:58');
INSERT INTO `pomodoro_record` VALUES (2, 1, 45, '2026-05-12', '2026-05-13 20:24:58');
INSERT INTO `pomodoro_record` VALUES (3, 1, 25, '2026-05-12', '2026-05-13 20:24:58');

-- ----------------------------
-- Table structure for todo
-- ----------------------------
DROP TABLE IF EXISTS `todo`;
CREATE TABLE `todo`  (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL COMMENT '关联用户ID',
  `title` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NOT NULL COMMENT '任务标题',
  `status` tinyint(1) NULL DEFAULT 0 COMMENT '状态：0未完成，1已完成',
  `priority` tinyint(1) NULL DEFAULT 0 COMMENT '优先级：0普通，1重要，2紧急',
  `remind_at` datetime NULL DEFAULT NULL COMMENT '提醒时间，用于提醒中心',
  `created_at` datetime NULL DEFAULT CURRENT_TIMESTAMP,
  `is_deleted` tinyint(1) NULL DEFAULT 0 COMMENT '回收站标记：0=正常，1=已删除(在回收站)',
  `deleted_at` datetime NULL DEFAULT NULL COMMENT '回收时间',
  PRIMARY KEY (`id`) USING BTREE
) ENGINE = InnoDB AUTO_INCREMENT = 7 CHARACTER SET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci ROW_FORMAT = Dynamic;

-- 为已存在的 todo 表添加软删除字段
ALTER TABLE `todo`
  ADD COLUMN `is_deleted` tinyint(1) NULL DEFAULT 0 COMMENT '回收站标记：0=正常，1=已删除(在回收站)' AFTER `created_at`,
  ADD COLUMN `deleted_at` datetime NULL DEFAULT NULL COMMENT '回收时间' AFTER `is_deleted`;

-- ----------------------------
-- Records of todo
-- ----------------------------
INSERT INTO `todo` VALUES (1, 1, '完成项目需求文档编写', 0, 2, NULL, '2026-05-13 20:24:58');
INSERT INTO `todo` VALUES (2, 1, '去超市买牛奶和面包', 1, 0, NULL, '2026-05-13 20:24:58');
INSERT INTO `todo` VALUES (3, 1, '晚上 8 点团队周会', 0, 1, '2026-05-13 20:00:00', '2026-05-13 20:24:58');
INSERT INTO `todo` VALUES (6, 0, '学习', 1, 0, NULL, '2026-05-13 22:19:30');

-- ----------------------------
-- Table structure for users
-- ----------------------------
DROP TABLE IF EXISTS `users`;
CREATE TABLE `users`  (
  `id` int NOT NULL AUTO_INCREMENT,
  `email` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NOT NULL COMMENT '邮箱',
  `password` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NOT NULL COMMENT '加密密码',
  `nickname` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NULL DEFAULT NULL COMMENT '昵称',
  `avatar` varchar(500) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NULL DEFAULT NULL COMMENT '头像URL',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`) USING BTREE,
  UNIQUE INDEX `email`(`email` ASC) USING BTREE
) ENGINE = InnoDB AUTO_INCREMENT = 2 CHARACTER SET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci COMMENT = '用户表' ROW_FORMAT = Dynamic;

-- ----------------------------
-- Records of users
-- ----------------------------
INSERT INTO `users` VALUES (1, '2769168680@qq.com', '$2b$10$zLiGe.jC9jy/a4snXA39je5f1cpurk.lUZE/45qMn47/w9JBdgNhi', '山楂皮', '/uploads/avatars/avatar-1778816698712-435089031.png', '2026-05-15 10:51:42', '2026-05-15 11:44:58');

SET FOREIGN_KEY_CHECKS = 1;
