# 通用管理后台模板

<p align="center">
  <img src="frontend/public/images/logo.png" alt="logo" width="80">
</p>

<p align="center">
  一款基于 Vue 3 + Node.js 的通用管理后台模板，适合快速搭建企业级后台管理系统。
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Vue-3.5-green" alt="Vue 3">
  <img src="https://img.shields.io/badge/Vite-7.2-blue" alt="Vite">
  <img src="https://img.shields.io/badge/Node.js-20+-brightgreen" alt="Node.js">
  <img src="https://img.shields.io/badge/Express-5.1-orange" alt="Express">
  <img src="https://img.shields.io/badge/MySQL-8.0-blue" alt="MySQL">
  <img src="https://img.shields.io/badge/License-MIT-yellow" alt="License">
</p>

---

## ✨ 功能特性

- 👤 **用户管理** — 管理员账号的增删改查、状态控制、密码加密、所属部门绑定
- 🎭 **角色管理** — 角色定义、菜单权限绑定、用户关联
- 📋 **菜单管理** — 树形菜单配置、拖拽排序、动态权限控制
- 🏢 **部门管理** — 树形组织架构、支持多级部门、部门与用户联动
- 🏗️ **实体管理** — 动态元数据管理，无需改代码即可扩展业务实体与字段
- 🔧 **通用选项集** — 统一维护下拉选项、枚举值等基础数据
- ⚙️ **系统配置** — 动态配置品牌名称、Logo、网站图标、登录标题等
- 🔐 **JWT 认证** — 基于 JSON Web Token 的登录态管理
- 📤 **文件上传** — 支持 Logo、网站图标等图片上传

---

## 🛠️ 技术栈

| 层级 | 技术 |
|------|------|
| **前端** | Vue 3 + Vite + Ant Design Vue + Pinia + Vue Router 4 + Tailwind CSS |
| **后端** | Node.js + Express + Sequelize ORM + MySQL + JWT + bcrypt |

---

## 📁 目录结构

```
.
├── backend/                 # 后端服务
│   ├── app.js               # 入口文件
│   ├── config/              # 配置文件
│   ├── controllers/         # 控制器
│   ├── middlewares/         # 中间件（JWT 认证、角色校验）
│   ├── models/              # Sequelize 数据模型
│   ├── public/uploads/      # 上传文件目录
│   ├── routes/              # 路由定义
│   └── utils/               # 工具函数
├── frontend/                # 前端应用
│   ├── public/              # 静态资源
│   ├── src/
│   │   ├── api/             # API 接口封装
│   │   ├── components/      # 通用组件
│   │   ├── config/          # 配置文件
│   │   ├── router/          # 路由配置
│   │   ├── stores/          # Pinia 状态管理
│   │   ├── utils/           # 工具函数
│   │   └── views/           # 页面视图
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── database/
│   └── init.sql             # 数据库初始化脚本
├── README.md
└── .gitignore
```

---

## 🚀 快速开始

### 环境要求

- [Node.js](https://nodejs.org/) >= 18
- [MySQL](https://www.mysql.com/) >= 8.0

### 1. 克隆项目

```bash
git clone https://github.com/your-username/admin-template.git
cd admin-template
```

### 2. 数据库初始化

```sql
CREATE DATABASE admin_template CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

```bash
mysql -u root -p admin_template < database/init.sql
```

### 3. 启动后端

```bash
cd backend

# 复制环境变量文件并修改配置
copy config\.env.example config\.env
# 编辑 config/.env，设置 DB_PASS 和 JWT_SECRET

npm install
npm start
```

后端服务默认运行在 `http://localhost:4000`

### 4. 启动前端

```bash
cd frontend

# 复制环境变量文件
# 编辑 .env，设置 VITE_API_BASE_URL（默认 http://localhost:4000/api）

npm install
npm run dev
```

前端开发服务器默认运行在 `http://localhost:5173`

---

## 🔑 默认账号

| 字段 | 值 |
|------|------|
| 账号 | `admin` |
| 密码 | `admin123` |
| 角色 | `developer_admin`（开发管理员，拥有所有菜单权限） |

> ⚠️ 首次登录后，建议立即进入【系统管理 → 用户管理】修改默认密码。

---

## ⚙️ 系统配置

登录后进入【系统管理 → 系统配置】，可以动态修改：

| 配置项 | 说明 |
|--------|------|
| 品牌名称 | 左侧栏顶部显示的品牌文字 |
| Logo 路径 | 左侧栏和登录页的系统 Logo |
| 网站图标路径 | 浏览器标签页 favicon |
| 登录页标题 | 登录页系统名称下方显示的文字 |

所有配置修改后即时生效，无需刷新页面。

---

## 📝 环境变量说明

### 后端 `backend/config/.env`

| 变量名 | 说明 | 默认值 |
|--------|------|--------|
| `PORT` | 服务端口 | `4000` |
| `DB_HOST` | 数据库地址 | `localhost` |
| `DB_PORT` | 数据库端口 | `3306` |
| `DB_USER` | 数据库用户名 | `root` |
| `DB_PASS` | 数据库密码 | 必填 |
| `DB_NAME` | 数据库名称 | `admin_template` |
| `JWT_SECRET` | JWT 密钥 | 必填 |
| `PROTECTED_ROLE_CODE` | 受保护角色（不可被普通管理员分配） | `developer_admin` |

### 前端 `frontend/.env`

| 变量名 | 说明 | 默认值 |
|--------|------|--------|
| `VITE_API_BASE_URL` | 后端 API 地址 | `http://localhost:4000/api` |

---

## 📸 截图

> TODO: 添加项目截图

---

## 🤝 贡献

欢迎提交 Issue 和 Pull Request。

---

## 📄 License

[MIT](LICENSE)
