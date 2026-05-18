// 身份认证模块API接口封装
// 包含发送验证码、验证码登录、管理员登录、密码修改与重置、登出等功能
import request from './axios';

// 发送短信验证码
export const sendVerifyCode = async (data) => {
  const res = await request({
    url: '/auth/send-code', 
    method: 'post',
    data
  });
  return res;
};

// 验证码登录
export const loginByCode = async (data) => {
  const res = await request({
    url: '/auth/loginByCode',
    method: 'post',
    data
  });
  return res;
};

// 管理员登录
export const adminLogin = async (data) => {
  const res = await request({
    url: '/auth/adminLogin',
    method: 'post',
    data
  });
  return res;
};

// 修改用户密码
export const updatePassword = async (data) => {
  const res = await request({
    url: '/auth/updatePassword',
    method: 'post',
    data
  });
  return res;
};

// 重置用户密码
export const resetPassword = async (data) => {
  const res = await request({
    url: '/auth/resetPassword',
    method: 'post',
    data
  });
  return res;
};

// 管理员重置密码
export const adminResetPassword = async (data) => {
  const res = await request({
    url: '/auth/adminResetPassword',
    method: 'post',
    data
  });
  return res;
};

// 用户退出登录
export const logout = () => {
  // 清除本地存储的身份验证Token
  localStorage.removeItem('user_token');
  localStorage.removeItem('admin_token');
  return { code: 0, message: '登出成功' };
};
