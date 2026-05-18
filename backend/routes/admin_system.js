// 后台系统管理路由
const express = require('express');
const router = express.Router();
const entityController = require('../controllers/system/entityController');
const optionSetController = require('../controllers/system/optionSetController');
const roleController = require('../controllers/system/roleController');
const menuController = require('../controllers/system/menuController');
const userController = require('../controllers/system/userController');
const deptController = require('../controllers/system/deptController');
const sysConfigController = require('../controllers/system/sysConfigController');
const authMiddleware = require('../middlewares/authMiddleware');
const roleMiddleware = require('../middlewares/roleMiddleware');

// 获取实体列表
router.post('/entity/getListData', authMiddleware, roleMiddleware, entityController.list);
//获取实体详情
router.post('/entity/getDetail', authMiddleware, roleMiddleware, entityController.get);
// 创建实体数据
router.post('/entity/createData', authMiddleware, roleMiddleware, entityController.create);
// 更新实体数据
router.post('/entity/updateData', authMiddleware, roleMiddleware, entityController.update);
// 逻辑删除实体
router.post('/entity/deleteData', authMiddleware, roleMiddleware, entityController.remove);

// 同步所有实体结构
router.post('/entity/syncAllEntities', authMiddleware, roleMiddleware, entityController.syncAll);
// 同步单个实体
router.post('/entity/syncEntity', authMiddleware, roleMiddleware, entityController.sync);

// 获取选项集列表
router.post('/option-set/getListData', authMiddleware, roleMiddleware, optionSetController.list);
// 获取选项集详情
router.post('/option-set/getDetail', authMiddleware, roleMiddleware, optionSetController.get);
// 创建选项集
router.post('/option-set/createData', authMiddleware, roleMiddleware, optionSetController.create);
// 更新选项集
router.post('/option-set/updateData', authMiddleware, roleMiddleware, optionSetController.update);
// 删除选项集
router.post('/option-set/deleteData', authMiddleware, roleMiddleware, optionSetController.remove);

// 获取角色列表
router.post('/role/getListData', authMiddleware, roleMiddleware, roleController.list);
// 获取角色详情
router.post('/role/getDetail', authMiddleware, roleMiddleware, roleController.get);
// 创建角色
router.post('/role/createData', authMiddleware, roleMiddleware, roleController.create);
// 更新角色
router.post('/role/updateData', authMiddleware, roleMiddleware, roleController.update);
// 删除角色
router.post('/role/deleteData', authMiddleware, roleMiddleware, roleController.remove);

// 获取角色菜单
router.post('/role/getRoleMenus', authMiddleware, roleMiddleware, roleController.getRoleMenus);
// 更新角色菜单
router.post('/role/updateRoleMenus', authMiddleware, roleMiddleware, roleController.updateRoleMenus);

// 获取角色下的用户
router.post('/role/getRoleUsers', authMiddleware, roleMiddleware, roleController.getRoleUsers);
// 为角色添加用户
router.post('/role/addRoleUser', authMiddleware, roleMiddleware, roleController.addRoleUser);
// 从角色移除用户
router.post('/role/removeRoleUser', authMiddleware, roleMiddleware, roleController.removeRoleUser);

// 获取当前登录用户的菜单树
router.post('/menu/getUserMenus', authMiddleware, menuController.getUserMenus);

// 获取菜单列表
router.post('/menu/getListData', authMiddleware, roleMiddleware, menuController.list);
// 创建菜单
router.post('/menu/createData', authMiddleware, roleMiddleware, menuController.create);
// 更新菜单
router.post('/menu/updateData', authMiddleware, roleMiddleware, menuController.update);
// 删除菜单
router.post('/menu/deleteData', authMiddleware, roleMiddleware, menuController.remove);

// 获取用户列表
router.post('/user/getListData', authMiddleware, roleMiddleware, userController.list);
// 获取用户详情
router.post('/user/getDetail', authMiddleware, roleMiddleware, userController.get);
// 创建用户
router.post('/user/createData', authMiddleware, roleMiddleware, userController.create);
// 更新用户
router.post('/user/updateData', authMiddleware, roleMiddleware, userController.update);
// 逻辑删除用户
router.post('/user/deleteData', authMiddleware, roleMiddleware, userController.remove);

// 获取部门树列表
router.post('/dept/getListData', authMiddleware, roleMiddleware, deptController.list);
// 获取部门详情
router.post('/dept/getDetail', authMiddleware, roleMiddleware, deptController.get);
// 创建部门
router.post('/dept/createData', authMiddleware, roleMiddleware, deptController.create);
// 更新部门
router.post('/dept/updateData', authMiddleware, roleMiddleware, deptController.update);
// 删除部门
router.post('/dept/deleteData', authMiddleware, roleMiddleware, deptController.remove);

// 获取配置列表
router.post('/sys-config/getListData', authMiddleware, roleMiddleware, sysConfigController.list);
// 获取公共配置（无需 authMiddleware / roleMiddleware）
router.post('/sys-config/getConfig', sysConfigController.get);
// 更新配置
router.post('/sys-config/updateData', authMiddleware, roleMiddleware, sysConfigController.update);

const uploadController = require('../controllers/system/uploadController');
router.post('/upload', authMiddleware, roleMiddleware, uploadController.uploadSingle);

module.exports = router;
