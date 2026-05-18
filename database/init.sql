-- ----------------------------
-- Table structure for sys_user
-- ----------------------------
DROP TABLE IF EXISTS `sys_user`;
CREATE TABLE `sys_user`  (
  `id` varchar(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'ID',
  `account` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL COMMENT '账号',
  `password` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL COMMENT '加密密码',
  `nickname` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NULL DEFAULT NULL COMMENT '昵称',
  `phone` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NULL DEFAULT NULL COMMENT '手机号',
  `email` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NULL DEFAULT NULL COMMENT '邮箱',
  `dept_id` varchar(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NULL DEFAULT NULL COMMENT '所属部门ID',
  `avatar_url` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NULL DEFAULT NULL COMMENT '头像URL',
  `status` tinyint(0) NOT NULL DEFAULT 1 COMMENT '账号状态(1-正常,0-禁用)',
  `last_login_time` datetime(0) NULL DEFAULT NULL COMMENT '最后登录时间',
  `create_time` datetime(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0) COMMENT '创建时间',
  `create_user_id` varchar(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NULL DEFAULT NULL COMMENT '创建人ID',
  `modify_time` datetime(0) NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP(0) COMMENT '修改时间',
  `is_del` tinyint(0) NOT NULL DEFAULT 0 COMMENT '逻辑删除标识',
  `modify_user_id` varchar(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NULL DEFAULT NULL COMMENT '修改用户id',
  PRIMARY KEY (`id`) USING BTREE,
  UNIQUE INDEX `username_unique`(`account`) USING BTREE,
  UNIQUE INDEX `phone_unique`(`phone`) USING BTREE,
  UNIQUE INDEX `email_unique`(`email`) USING BTREE,
  INDEX `create_user_idx`(`create_user_id`) USING BTREE,
  INDEX `dept_idx`(`dept_id`) USING BTREE
) ENGINE = InnoDB CHARACTER SET = utf8mb4 COLLATE = utf8mb4_unicode_ci COMMENT = '用户表' ROW_FORMAT = Dynamic;

-- ----------------------------
-- Table structure for sys_role
-- ----------------------------
DROP TABLE IF EXISTS `sys_role`;
CREATE TABLE `sys_role`  (
  `id` varchar(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL COMMENT '主键ID(UUID)',
  `role_code` varchar(30) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL COMMENT '角色编码',
  `role_name` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL COMMENT '角色名称',
  `description` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NULL DEFAULT NULL COMMENT '角色描述',
  `create_time` datetime(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0) COMMENT '创建时间',
  `create_user_id` varchar(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NULL DEFAULT NULL COMMENT '创建人ID',
  `modify_time` datetime(0) NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP(0) COMMENT '修改时间',
  `is_del` tinyint(0) NOT NULL DEFAULT 0 COMMENT '逻辑删除标识',
  `modify_user_id` varchar(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NULL DEFAULT NULL COMMENT '修改用户id',
  PRIMARY KEY (`id`) USING BTREE,
  UNIQUE INDEX `role_code_unique`(`role_code`) USING BTREE,
  INDEX `create_user_idx`(`create_user_id`) USING BTREE
) ENGINE = InnoDB CHARACTER SET = utf8mb4 COLLATE = utf8mb4_unicode_ci COMMENT = '角色表' ROW_FORMAT = Dynamic;

-- ----------------------------
-- Table structure for sys_menu
-- ----------------------------
DROP TABLE IF EXISTS `sys_menu`;
CREATE TABLE `sys_menu`  (
  `menu_name` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL COMMENT '菜单显示名称',
  `menu_icon` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NULL DEFAULT NULL COMMENT '菜单图标 (AntDesign图标名)',
  `route_path` varchar(200) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NULL DEFAULT NULL COMMENT '前端路由路径',
  `component` varchar(200) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NULL DEFAULT NULL COMMENT '组件路径',
  `permission_code` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NULL DEFAULT NULL COMMENT '权限标识 (如 system:user:list)',
  `sort_order` int(0) NULL DEFAULT 0 COMMENT '排序号',
  `visible` tinyint(1) NULL DEFAULT 1 COMMENT '是否显示',
  `is_link` tinyint(1) NULL DEFAULT 0 COMMENT '是否外链',
  `create_time` datetime(0) NULL DEFAULT NULL,
  `modify_time` datetime(0) NULL DEFAULT NULL,
  `is_del` tinyint(0) NULL DEFAULT 0,
  `create_user_id` varchar(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NULL DEFAULT NULL,
  `modify_user_id` varchar(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NULL DEFAULT NULL,
  `id` varchar(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `parent_id` varchar(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NULL DEFAULT NULL,
  PRIMARY KEY (`id`) USING BTREE
) ENGINE = InnoDB CHARACTER SET = utf8mb4 COLLATE = utf8mb4_unicode_ci ROW_FORMAT = Dynamic;

-- ----------------------------
-- Table structure for sys_user_role
-- ----------------------------
DROP TABLE IF EXISTS `sys_user_role`;
CREATE TABLE `sys_user_role`  (
  `id` varchar(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL COMMENT '主键ID(UUID)',
  `user_id` varchar(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL COMMENT '用户ID',
  `role_id` varchar(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL COMMENT '角色ID',
  `create_time` datetime(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0) COMMENT '创建时间',
  `create_user_id` varchar(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NULL DEFAULT NULL COMMENT '创建人ID',
  `modify_time` datetime(0) NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP(0) COMMENT '修改时间',
  `is_del` tinyint(0) NOT NULL DEFAULT 0 COMMENT '逻辑删除标识',
  `modify_user_id` varchar(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NULL DEFAULT NULL COMMENT '修改用户id',
  PRIMARY KEY (`id`) USING BTREE,
  UNIQUE INDEX `user_role_unique`(`user_id`, `role_id`) USING BTREE,
  INDEX `role_idx`(`role_id`) USING BTREE,
  INDEX `create_user_idx`(`create_user_id`) USING BTREE,
  CONSTRAINT `fk_user_role_role` FOREIGN KEY (`role_id`) REFERENCES `sys_role` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT `fk_user_role_user` FOREIGN KEY (`user_id`) REFERENCES `sys_user` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT
) ENGINE = InnoDB CHARACTER SET = utf8mb4 COLLATE = utf8mb4_unicode_ci COMMENT = '用户角色关联表' ROW_FORMAT = Dynamic;

-- ----------------------------
-- Table structure for sys_role_menu
-- ----------------------------
DROP TABLE IF EXISTS `sys_role_menu`;
CREATE TABLE `sys_role_menu`  (
  `role_id` varchar(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `menu_id` varchar(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  PRIMARY KEY (`role_id`, `menu_id`) USING BTREE
) ENGINE = InnoDB CHARACTER SET = utf8mb4 COLLATE = utf8mb4_unicode_ci ROW_FORMAT = Dynamic;

-- ----------------------------
-- Table structure for sys_option_set
-- ----------------------------
DROP TABLE IF EXISTS `sys_option_set`;
CREATE TABLE `sys_option_set`  (
  `id` varchar(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL COMMENT '主键ID(UUID)',
  `set_code` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL COMMENT '选项集编码',
  `set_name` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL COMMENT '选项集名称',
  `description` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NULL DEFAULT NULL COMMENT '选项集描述',
  `create_time` datetime(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0) COMMENT '创建时间',
  `create_user_id` varchar(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NULL DEFAULT NULL COMMENT '创建人ID',
  `modify_time` datetime(0) NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP(0) COMMENT '修改时间',
  `is_del` tinyint(0) NOT NULL DEFAULT 0 COMMENT '逻辑删除标识',
  `modify_user_id` varchar(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NULL DEFAULT NULL COMMENT '修改用户id',
  PRIMARY KEY (`id`) USING BTREE,
  UNIQUE INDEX `set_code_unique`(`set_code`) USING BTREE,
  INDEX `create_user_idx`(`create_user_id`) USING BTREE
) ENGINE = InnoDB CHARACTER SET = utf8mb4 COLLATE = utf8mb4_unicode_ci COMMENT = '选项集定义表' ROW_FORMAT = Dynamic;

-- ----------------------------
-- Table structure for sys_option_value
-- ----------------------------
DROP TABLE IF EXISTS `sys_option_value`;
CREATE TABLE `sys_option_value`  (
  `id` varchar(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL COMMENT '主键ID(UUID)',
  `option_set_id` varchar(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL COMMENT '选项集ID',
  `value_code` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL COMMENT '值编码',
  `value_name` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL COMMENT '值名称',
  `sort_order` int(0) NOT NULL DEFAULT 0 COMMENT '排序序号',
  `description` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NULL DEFAULT NULL COMMENT '值描述',
  `create_time` datetime(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0) COMMENT '创建时间',
  `create_user_id` varchar(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NULL DEFAULT NULL COMMENT '创建人ID',
  `modify_time` datetime(0) NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP(0) COMMENT '修改时间',
  `is_del` tinyint(0) NOT NULL DEFAULT 0 COMMENT '逻辑删除标识',
  `modify_user_id` varchar(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NULL DEFAULT NULL COMMENT '修改用户id',
  PRIMARY KEY (`id`) USING BTREE,
  UNIQUE INDEX `option_value_unique`(`option_set_id`, `value_code`) USING BTREE,
  INDEX `option_set_idx`(`option_set_id`) USING BTREE,
  INDEX `create_user_idx`(`create_user_id`) USING BTREE,
  CONSTRAINT `fk_option_value_set` FOREIGN KEY (`option_set_id`) REFERENCES `sys_option_set` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT
) ENGINE = InnoDB CHARACTER SET = utf8mb4 COLLATE = utf8mb4_unicode_ci COMMENT = '选项值表' ROW_FORMAT = Dynamic;

-- ----------------------------
-- Table structure for sys_entity
-- ----------------------------
DROP TABLE IF EXISTS `sys_entity`;
CREATE TABLE `sys_entity`  (
  `id` varchar(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL COMMENT '主键ID(UUID)',
  `entity_code` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL COMMENT '实体编码',
  `entity_name` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL COMMENT '实体名称',
  `table_name` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL COMMENT '表名',
  `description` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NULL DEFAULT NULL COMMENT '实体描述',
  `create_time` datetime(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0) COMMENT '创建时间',
  `create_user_id` varchar(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NULL DEFAULT NULL COMMENT '创建人ID',
  `modify_time` datetime(0) NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP(0) COMMENT '修改时间',
  `is_del` tinyint(0) NOT NULL DEFAULT 0 COMMENT '逻辑删除标识',
  `modify_user_id` varchar(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NULL DEFAULT NULL COMMENT '修改用户id',
  PRIMARY KEY (`id`) USING BTREE,
  UNIQUE INDEX `entity_code_unique`(`entity_code`) USING BTREE,
  UNIQUE INDEX `table_name_unique`(`table_name`) USING BTREE,
  INDEX `create_user_idx`(`create_user_id`) USING BTREE
) ENGINE = InnoDB CHARACTER SET = utf8mb4 COLLATE = utf8mb4_unicode_ci COMMENT = '实体定义表' ROW_FORMAT = Dynamic;

-- ----------------------------
-- Table structure for sys_attribute
-- ----------------------------
DROP TABLE IF EXISTS `sys_attribute`;
CREATE TABLE `sys_attribute`  (
  `id` varchar(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL COMMENT '主键ID(UUID)',
  `entity_id` varchar(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL COMMENT '关联实体ID',
  `attribute_name` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL COMMENT '属性英文名(数据库字段名)',
  `display_name` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL COMMENT '属性显示名(中文描述)',
  `type` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL COMMENT '数据类型(VARCHAR/INT/TEXT/DECIMAL/BOOLEAN/DATE等)',
  `length` int(0) NOT NULL DEFAULT 0 COMMENT '长度(如VARCHAR长度)',
  `is_nullable` tinyint(0) NOT NULL DEFAULT 1 COMMENT '是否可为空(1-是,0-否)',
  `lookup_entity_id` varchar(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NULL DEFAULT NULL COMMENT '关联实体ID(用于外键)',
  `picklist` text CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NULL COMMENT '枚举值列表(格式: value1=display1,value2=display2)',
  `is_system_att` tinyint(0) NOT NULL DEFAULT 0 COMMENT '是否系统字段(1-是,0-否)',
  `default_value` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NULL DEFAULT NULL COMMENT '默认值',
  `sort_order` int(0) NOT NULL DEFAULT 0 COMMENT '显示排序',
  `is_visible` tinyint(0) NOT NULL DEFAULT 1 COMMENT '是否在UI显示(1-显示,0-隐藏)',
  `create_time` datetime(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0) COMMENT '创建时间',
  `create_user_id` varchar(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NULL DEFAULT NULL COMMENT '创建人ID',
  `modify_time` datetime(0) NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP(0) COMMENT '修改时间',
  `modify_user_id` varchar(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NULL DEFAULT NULL COMMENT '修改人ID',
  `is_del` tinyint(0) NOT NULL DEFAULT 0 COMMENT '逻辑删除标识',
  PRIMARY KEY (`id`) USING BTREE,
  UNIQUE INDEX `entity_attr_unique`(`entity_id`, `attribute_name`) USING BTREE,
  INDEX `type_idx`(`type`) USING BTREE,
  INDEX `entity_idx`(`entity_id`) USING BTREE,
  INDEX `create_user_idx`(`create_user_id`) USING BTREE,
  CONSTRAINT `fk_attribute_entity` FOREIGN KEY (`entity_id`) REFERENCES `sys_entity` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT
) ENGINE = InnoDB CHARACTER SET = utf8mb4 COLLATE = utf8mb4_unicode_ci COMMENT = '实体属性表' ROW_FORMAT = Dynamic;

-- ----------------------------
-- Table structure for sys_login_log
-- ----------------------------
DROP TABLE IF EXISTS `sys_login_log`;
CREATE TABLE `sys_login_log`  (
  `id` varchar(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL COMMENT '主键ID(UUID)',
  `user_id` varchar(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NULL DEFAULT NULL COMMENT '用户ID',
  `username` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL COMMENT '登录用户名',
  `account` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL COMMENT '登录账号',
  `login_ip` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NULL DEFAULT NULL COMMENT '登录IP',
  `login_result` tinyint(0) NOT NULL COMMENT '登录结果(1-成功,0-失败)',
  `login_type` tinyint(0) NOT NULL COMMENT '登录方式(0-账号密码，1-验证码)',
  `fail_reason` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NULL DEFAULT NULL COMMENT '失败原因',
  `user_agent` text CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NULL COMMENT '用户代理信息',
  `create_time` datetime(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0) COMMENT '登录时间',
  `is_del` tinyint(0) NOT NULL DEFAULT 0 COMMENT '逻辑删除标识',
  PRIMARY KEY (`id`) USING BTREE,
  INDEX `user_time_idx`(`user_id`, `create_time`) USING BTREE,
  INDEX `ip_time_idx`(`login_ip`, `create_time`) USING BTREE
) ENGINE = InnoDB CHARACTER SET = utf8mb4 COLLATE = utf8mb4_unicode_ci COMMENT = '登录日志表' ROW_FORMAT = Dynamic;

-- ----------------------------
-- Table structure for sys_department
-- ----------------------------
DROP TABLE IF EXISTS `sys_department`;
CREATE TABLE `sys_department` (
  `id` varchar(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL COMMENT '主键ID(UUID)',
  `dept_name` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL COMMENT '部门名称',
  `parent_id` varchar(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NULL DEFAULT NULL COMMENT '上级部门ID',
  `sort_order` int(0) NOT NULL DEFAULT 0 COMMENT '排序号',
  `status` tinyint(0) NOT NULL DEFAULT 1 COMMENT '状态(1-正常,0-禁用)',
  `create_time` datetime(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0) COMMENT '创建时间',
  `create_user_id` varchar(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NULL DEFAULT NULL COMMENT '创建人ID',
  `modify_time` datetime(0) NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP(0) COMMENT '修改时间',
  `modify_user_id` varchar(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NULL DEFAULT NULL COMMENT '修改人ID',
  `is_del` tinyint(0) NOT NULL DEFAULT 0 COMMENT '逻辑删除标识',
  PRIMARY KEY (`id`) USING BTREE,
  INDEX `parent_idx`(`parent_id`) USING BTREE,
  INDEX `create_user_idx`(`create_user_id`) USING BTREE
) ENGINE = InnoDB CHARACTER SET = utf8mb4 COLLATE = utf8mb4_unicode_ci COMMENT = '部门表' ROW_FORMAT = Dynamic;

-- ----------------------------
-- 初始化默认数据
-- ----------------------------

-- 默认角色：开发管理员
INSERT INTO `sys_role` (`id`, `role_code`, `role_name`, `description`, `create_time`, `is_del`)
VALUES ('00000000-0000-0000-0000-000000000001', 'developer_admin', '开发管理员', '系统内置超级管理员', CURRENT_TIMESTAMP, 0);

-- 默认管理员账号（密码: admin123）
INSERT INTO `sys_user` (`id`, `account`, `password`, `nickname`, `phone`, `email`, `dept_id`, `avatar_url`, `status`, `create_time`, `is_del`)
VALUES ('00000000-0000-0000-0000-000000000002', 'admin', '$2b$10$ERoEToeRascFm7LoyAyaVOs24riUbQ8iNq.Fa7zAH8P7m6DvpOsle', '管理员', '13800000000', 'admin@example.com', '00000000-0000-0000-0000-000000000030', '/uploads/avatars/photo.jpg', 1, CURRENT_TIMESTAMP, 0);

-- 默认根部门 ROOT
INSERT INTO `sys_department` (`id`, `dept_name`, `parent_id`, `sort_order`, `status`, `create_time`, `is_del`)
VALUES ('00000000-0000-0000-0000-000000000030', 'ROOT', NULL, 0, 1, CURRENT_TIMESTAMP, 0);

-- 关联默认用户和角色
INSERT INTO `sys_user_role` (`id`, `user_id`, `role_id`, `create_time`, `is_del`)
VALUES ('00000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000001', CURRENT_TIMESTAMP, 0);

-- ----------------------------
-- 初始化默认菜单
-- ----------------------------
-- 系统管理（父菜单）
-- 系统管理（父菜单）
INSERT INTO `sys_menu` (`menu_name`, `menu_icon`, `route_path`, `component`, `permission_code`, `sort_order`, `visible`, `is_link`, `create_time`, `modify_time`, `is_del`, `create_user_id`, `modify_user_id`, `id`, `parent_id`)
VALUES ('系统管理', 'DesktopOutlined', NULL, NULL, NULL, 10, 1, 0, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 0, NULL, NULL, '00000000-0000-0000-0000-000000000010', NULL);

-- 实体管理
INSERT INTO `sys_menu` (`menu_name`, `menu_icon`, `route_path`, `component`, `permission_code`, `sort_order`, `visible`, `is_link`, `create_time`, `modify_time`, `is_del`, `create_user_id`, `modify_user_id`, `id`, `parent_id`)
VALUES ('实体管理', 'CreditCardOutlined', '/admin/system/entity', NULL, NULL, 11, 1, 0, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 0, NULL, NULL, '00000000-0000-0000-0000-000000000012', '00000000-0000-0000-0000-000000000010');

-- 菜单管理
INSERT INTO `sys_menu` (`menu_name`, `menu_icon`, `route_path`, `component`, `permission_code`, `sort_order`, `visible`, `is_link`, `create_time`, `modify_time`, `is_del`, `create_user_id`, `modify_user_id`, `id`, `parent_id`)
VALUES ('菜单管理', 'MenuOutlined', '/admin/system/menu', NULL, NULL, 12, 1, 0, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 0, NULL, NULL, '00000000-0000-0000-0000-000000000013', '00000000-0000-0000-0000-000000000010');

-- 角色管理
-- 角色管理
INSERT INTO `sys_menu` (`menu_name`, `menu_icon`, `route_path`, `component`, `permission_code`, `sort_order`, `visible`, `is_link`, `create_time`, `modify_time`, `is_del`, `create_user_id`, `modify_user_id`, `id`, `parent_id`)
VALUES ('角色管理', 'UserOutlined', '/admin/system/role', NULL, NULL, 13, 1, 0, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 0, NULL, NULL, '00000000-0000-0000-0000-000000000014', '00000000-0000-0000-0000-000000000010');

-- 部门管理
INSERT INTO `sys_menu` (`menu_name`, `menu_icon`, `route_path`, `component`, `permission_code`, `sort_order`, `visible`, `is_link`, `create_time`, `modify_time`, `is_del`, `create_user_id`, `modify_user_id`, `id`, `parent_id`)
VALUES ('部门管理', 'ApartmentOutlined', '/admin/system/dept', NULL, NULL, 14, 1, 0, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 0, NULL, NULL, '00000000-0000-0000-0000-000000000018', '00000000-0000-0000-0000-000000000010');

-- 用户管理
INSERT INTO `sys_menu` (`menu_name`, `menu_icon`, `route_path`, `component`, `permission_code`, `sort_order`, `visible`, `is_link`, `create_time`, `modify_time`, `is_del`, `create_user_id`, `modify_user_id`, `id`, `parent_id`)
VALUES ('用户管理', 'TeamOutlined', '/admin/system/user', NULL, NULL, 15, 1, 0, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 0, NULL, NULL, '00000000-0000-0000-0000-000000000015', '00000000-0000-0000-0000-000000000010');
-- 通用选项集
INSERT INTO `sys_menu` (`menu_name`, `menu_icon`, `route_path`, `component`, `permission_code`, `sort_order`, `visible`, `is_link`, `create_time`, `modify_time`, `is_del`, `create_user_id`, `modify_user_id`, `id`, `parent_id`)
VALUES ('通用选项集', 'CreditCardOutlined', '/admin/system/option', NULL, NULL, 16, 1, 0, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 0, NULL, NULL, '00000000-0000-0000-0000-000000000016', '00000000-0000-0000-0000-000000000010');

-- ----------------------------
-- Table structure for sys_config
-- ----------------------------
DROP TABLE IF EXISTS `sys_config`;
CREATE TABLE `sys_config` (
  `id` varchar(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL COMMENT '主键ID(UUID)',
  `config_key` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL COMMENT '配置键',
  `config_value` text CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NULL COMMENT '配置值',
  `description` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NULL DEFAULT NULL COMMENT '配置描述',
  `create_time` datetime(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0) COMMENT '创建时间',
  `modify_time` datetime(0) NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP(0) COMMENT '修改时间',
  `is_del` tinyint(0) NOT NULL DEFAULT 0 COMMENT '逻辑删除标识',
  PRIMARY KEY (`id`) USING BTREE,
  UNIQUE INDEX `config_key_unique`(`config_key`) USING BTREE
) ENGINE = InnoDB CHARACTER SET = utf8mb4 COLLATE = utf8mb4_unicode_ci COMMENT = '系统配置表' ROW_FORMAT = Dynamic;

-- ----------------------------
-- 初始化默认系统配置
-- ----------------------------
INSERT INTO `sys_config` (`id`, `config_key`, `config_value`, `description`, `create_time`, `modify_time`, `is_del`)
VALUES ('00000000-0000-0000-0000-000000000020', 'brand_name', '管理后台', '品牌名称（显示在左侧栏顶部）', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 0);
INSERT INTO `sys_config` (`id`, `config_key`, `config_value`, `description`, `create_time`, `modify_time`, `is_del`)
VALUES ('00000000-0000-0000-0000-000000000021', 'logo_path', '/images/logo.png', 'Logo 路径（左侧栏和登录页的 Logo）', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 0);
INSERT INTO `sys_config` (`id`, `config_key`, `config_value`, `description`, `create_time`, `modify_time`, `is_del`)
VALUES ('00000000-0000-0000-0000-000000000022', 'login_title', '管理后台', '登录页标题（登录页系统名称下方）', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 0);
-- 系统配置菜单（在系统管理下）
INSERT INTO `sys_menu` (`menu_name`, `menu_icon`, `route_path`, `component`, `permission_code`, `sort_order`, `visible`, `is_link`, `create_time`, `modify_time`, `is_del`, `create_user_id`, `modify_user_id`, `id`, `parent_id`)
VALUES ('系统配置', 'SettingOutlined', '/admin/system/config', NULL, NULL, 17, 1, 0, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 0, NULL, NULL, '00000000-0000-0000-0000-000000000017', '00000000-0000-0000-0000-000000000010');

-- ----------------------------
-- 初始化角色-菜单关联（developer_admin 拥有所有菜单权限）
-- ----------------------------
INSERT INTO `sys_role_menu` (`role_id`, `menu_id`) VALUES ('00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000010');
INSERT INTO `sys_role_menu` (`role_id`, `menu_id`) VALUES ('00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000012');
INSERT INTO `sys_role_menu` (`role_id`, `menu_id`) VALUES ('00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000013');
INSERT INTO `sys_role_menu` (`role_id`, `menu_id`) VALUES ('00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000014');
INSERT INTO `sys_role_menu` (`role_id`, `menu_id`) VALUES ('00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000018');
INSERT INTO `sys_role_menu` (`role_id`, `menu_id`) VALUES ('00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000015');
INSERT INTO `sys_role_menu` (`role_id`, `menu_id`) VALUES ('00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000016');
INSERT INTO `sys_role_menu` (`role_id`, `menu_id`) VALUES ('00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000017');
