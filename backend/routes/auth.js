// 认证相关路由定义
const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const authMiddleware = require('../middlewares/authMiddleware');

// 发送验证码
router.post('/send-code', authController.sendCode);
router.post('/sendCode', authController.sendCode); // 前端兼容

// 普通用户注册
router.post('/register', authController.register);

// 普通用户登录（密码/验证码）
router.post('/login', authController.login);
// 兼容前端调用，按历史命名提供别名
router.post('/loginByCode', authController.loginByCode);

// 普通用户重置密码
router.post('/reset-password', authController.resetPassword);
// 兼容前端旧路径
router.post('/resetPassword', authController.resetPassword);

// 管理员账号密码登录
router.post('/adminLogin', authController.adminLogin);

// 管理员重置密码
router.post('/adminResetPassword', authController.adminResetPassword);

// 修改密码（需登录，通用）
router.post('/updatePassword', authMiddleware, authController.updatePassword);

module.exports = router;
