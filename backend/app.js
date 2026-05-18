// 后端主入口

const path = require('path');
require('dotenv').config({ path: path.join(__dirname, 'config', '.env') });
const express = require('express');
const cors = require('cors');
const db = require('./models');

const app = express();
// 默认端口改为 4000
const PORT = process.env.PORT || 4000;

app.use(cors());

// 将日志中间件移到顶部，记录所有请求以便调试
app.use((req, res, next) => {
  console.log('--- 收到请求 ---');
  console.log(`${new Date().toISOString()} - ${req.method} ${req.originalUrl || req.url}`);
  console.log('用户代理:', req.get('User-Agent'));
  console.log('引用来源:', req.get('Referer'));
  next();
});

// app.use(bodyParser.json());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 静态文件服务：将 /uploads 路由映射到 public/uploads 目录
app.use('/uploads', express.static(path.join(__dirname, 'public/uploads'))); 

// 进程级错误捕获：未捕获的同步异常
process.on('uncaughtException', (err) => {
  console.error('未捕获异常：', err);
});

// 进程级错误捕获：未处理的 Promise 拒绝
process.on('unhandledRejection', (reason, promise) => {
  console.error('未处理的 Promise 拒绝：', reason);
});

// 全局错误处理中间件：统一记录并返回错误信息
app.use((err, req, res, next) => {
  console.error('全局错误处理器：', err);
  if (!res.headersSent) {
    res.status(500).json({ code: 500, message: '内部服务器错误', error: err.message });
  }
});

// 加载路由
const authRoutes = require('./routes/auth');
app.use('/api/auth', authRoutes);

// 后台系统管理路由
const adminSystemRoutes = require('./routes/admin_system');
app.use('/api/admin/system', adminSystemRoutes);

// 简单健康检查
app.get('/ping', (req, res) => {
  res.json({ code: 0, message: 'pong' });
});

/*
  应用启动入口：
  - 验证并连接数据库
  - 启动 HTTP 服务并监听端口
*/
async function start() {
  try {
    await db.sequelize.authenticate();
    console.log('数据库已连接');

    // 本地调试用的测试路由
    app.get('/test', (req, res) => {
      res.send('Hello World!');
    });

    const server = app.listen(PORT, () => {
      console.log(`服务器已启动，监听端口 ${PORT}`);
    });

  } catch (err) {
    console.error('无法连接数据库：', err);
    process.exit(1);
  }
}

start();
