/*
  Sequelize 初始化与模型导出
  - 使用环境变量连接 MySQL，若未设置则使用默认值
 */
const { Sequelize } = require('sequelize');
const fs = require('fs');
const path = require('path');

// 读取配置，优先使用环境变量
const DB_HOST = process.env.DB_HOST || '127.0.0.1';
const DB_PORT = process.env.DB_PORT || 3306;
const DB_USER = process.env.DB_USER || 'root';
const DB_PASS = process.env.DB_PASS || '';
const DB_NAME = process.env.DB_NAME || 'admin_template';

// Sequelize 实例
const sequelize = new Sequelize(
  DB_NAME,
  DB_USER,
  DB_PASS,
  {
    host: DB_HOST,
    port: DB_PORT,
    dialect: 'mysql',
    logging: false,
    timezone: '+08:00', 
    dialectOptions: {
      dateStrings: true,
      typeCast: true
    },
    define: {
      timestamps: false,
      underscored: false,
    },
  }
);

const db = {};

// 动态加载 models 目录下的模型文件
const modelsDir = __dirname;
const directories = [path.join(modelsDir, 'system')];

directories.forEach(dir => {
  if (fs.existsSync(dir)) {
    fs
      .readdirSync(dir)
      .filter((file) => {
        return (
          file.indexOf('.') !== 0 && file !== 'index.js' && file.slice(-3) === '.js'
        );
      })
      .forEach((file) => {
        const model = require(path.join(dir, file))(
          sequelize,
          Sequelize.DataTypes
        );
        db[model.name] = model;
      });
  }
});

// 建立模型关联
const { SysOptionSet, SysOptionValue, SysUser, SysRole, SysUserRole, SysMenu, SysDepartment } = db;

if (SysOptionSet && SysOptionValue) {
  SysOptionSet.hasMany(SysOptionValue, {
    foreignKey: 'option_set_id',
    as: 'values',
  });
  SysOptionValue.belongsTo(SysOptionSet, {
    foreignKey: 'option_set_id',
    as: 'optionSet',
  });
}

// 用户与角色关联
if (SysUser && SysRole && SysUserRole) {
  SysUser.belongsToMany(SysRole, {
    through: SysUserRole,
    foreignKey: 'user_id',
    otherKey: 'role_id',
    as: 'roles',
  });
  SysRole.belongsToMany(SysUser, {
    through: SysUserRole,
    foreignKey: 'role_id',
    otherKey: 'user_id',
    as: 'users',
  });
}

// 角色与菜单关联
if (SysRole && SysMenu) {
  SysRole.belongsToMany(SysMenu, {
    through: 'sys_role_menu', // 自动创建关联表
    foreignKey: 'role_id',
    otherKey: 'menu_id',
    as: 'menus',
    timestamps: false,
  });
  SysMenu.belongsToMany(SysRole, {
    through: 'sys_role_menu',
    foreignKey: 'menu_id',
    otherKey: 'role_id',
    as: 'roles',
    timestamps: false,
  });
}

// 菜单自关联
if (SysMenu) {
  SysMenu.hasMany(SysMenu, {
    foreignKey: 'parent_id',
    as: 'children',
  });
  SysMenu.belongsTo(SysMenu, {
    foreignKey: 'parent_id',
    as: 'parent',
  });
}

// 部门自关联（父子树）
if (SysDepartment) {
  SysDepartment.hasMany(SysDepartment, {
    foreignKey: 'parent_id',
    as: 'children',
  });
  SysDepartment.belongsTo(SysDepartment, {
    foreignKey: 'parent_id',
    as: 'parent',
  });
}

// 用户与部门关联
if (SysUser && SysDepartment) {
  SysUser.belongsTo(SysDepartment, {
    foreignKey: 'dept_id',
    as: 'department',
  });
  SysDepartment.hasMany(SysUser, {
    foreignKey: 'dept_id',
    as: 'users',
  });
}

// 导出 sequelize 实例和所有模型
db.sequelize = sequelize;
db.Sequelize = Sequelize;

module.exports = db;
