// 系统菜单模型，对应数据库表：sys_menu，存储系统菜单配置及RBAC权限控制
module.exports = (sequelize, DataTypes) => {
  const SysMenu = sequelize.define(
    'SysMenu',
    {
      id: {
        type: DataTypes.STRING(36),
        primaryKey: true,
        comment: '菜单ID (UUID)',
      },
      parent_id: {
        type: DataTypes.STRING(36),
        allowNull: true,
        comment: '父菜单ID',
      },
      menu_name: {
        type: DataTypes.STRING(100),
        allowNull: false,
        comment: '菜单显示名称',
      },
      menu_icon: {
        type: DataTypes.STRING(100),
        comment: '菜单图标 (AntDesign图标名)',
      },
      route_path: {
        type: DataTypes.STRING(200),
        comment: '前端路由路径',
      },
      component: {
        type: DataTypes.STRING(200),
        comment: '组件路径',
      },
      permission_code: {
        type: DataTypes.STRING(100),
        comment: '权限标识 (如 system:user:list)',
      },
      sort_order: {
        type: DataTypes.INTEGER,
        defaultValue: 0,
        comment: '排序号',
      },
      visible: {
        type: DataTypes.BOOLEAN,
        defaultValue: true,
        comment: '是否显示',
      },
      is_link: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
        comment: '是否外链',
      },
      create_time: {
        type: DataTypes.DATE,
        defaultValue: DataTypes.NOW,
      },
      create_user_id: {
        type: DataTypes.STRING(36),
      },
      modify_time: {
        type: DataTypes.DATE,
      },
      modify_user_id: {
        type: DataTypes.STRING(36),
      },
      is_del: {
        type: DataTypes.TINYINT,
        defaultValue: 0,
        comment: '是否删除',
      },
    },
    {
      tableName: 'sys_menu',
      timestamps: false, // 手动管理时间或由数据库默认值处理
    }
  );

  return SysMenu;
};
