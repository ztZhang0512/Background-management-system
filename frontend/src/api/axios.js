// Axios实例配置模块

import axios from 'axios';
const isDev = import.meta.env.DEV;
let defaultBase;

// 根据当前环境配置API的基础请求地址
// 开发环境下优先读取环境变量，若无则使用本地4000端口直连避免跨域代理问题
// 生产环境下通常使用相对路径/api，配合反向代理服务器转发请求
if (isDev) {
  defaultBase = import.meta.env.VITE_API_BASE_URL || 'http://localhost:4000/api';
} else {
  defaultBase = import.meta.env.VITE_API_BASE_URL || '/api';
}

// 创建axios实例对象，设置默认超时时间和基础路径
const instance = axios.create({
  baseURL: defaultBase,
  timeout: 10000,
});

// 添加请求拦截器，在发送请求之前做一些统一处理
instance.interceptors.request.use((config) => {
  /*
   Token自动注入逻辑：
   当请求发送时，拦截器会检查请求的URL地址
   若URL包含/admin，则认为是后台管理请求，自动读取admin_token
   否则默认为普通用户请求，读取user_token，实现不同角色的鉴权
  */
  try {
    let token = null;
    // 获取当前请求的URL字符串，防止为空
    const reqUrl = (config.url || '').toString();
    // 判断请求路径中是否包含 /admin 关键字
    const isAdminRequest = reqUrl.indexOf('/admin') !== -1;
    // 根据请求类型从localStorage读取对应的Token
    if (isAdminRequest) {
      token = localStorage.getItem('admin_token');
    } else {
      token = localStorage.getItem('user_token');
    }

    // 如果Token存在，则将其放入请求头的Authorization字段中
    if (token) {
      config.headers = config.headers || {};
      config.headers.Authorization = `Bearer ${token}`;
    }
  } catch (err) {
    // 捕获拦截器内部的异常，不阻断请求流程，仅在控制台打印警告
    console.warn('axios请求拦截器发生错误:', err);
  }
  return config;
});

export default instance;
