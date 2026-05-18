// 系统用户模型，对应数据库表：sys_user，用于管理后台登录用户及基础信息
module.exports = (sequelize, DataTypes) => {
  const SysUser = sequelize.define(
    'SysUser',
    {
      id: {
        type: DataTypes.STRING(36),
        primaryKey: true,
      },
      account: {
        type: DataTypes.STRING(50),
        allowNull: false,
        unique: true,
        comment: '账号'
      },
      password: {
        type: DataTypes.STRING(100),
        allowNull: false,
      },
      nickname: {
        type: DataTypes.STRING(50),
      },
      phone: {
        type: DataTypes.STRING(20),
        allowNull: true,
        unique: true,
      },
      email: {
        type: DataTypes.STRING(100),
      },
      dept_id: {
        type: DataTypes.STRING(36),
        allowNull: true,
        comment: '所属部门ID'
      },
      avatar_url: {
        type: DataTypes.STRING(255),
        defaultValue: '/uploads/avatars/photo.jpg'
      },
      status: {
        type: DataTypes.TINYINT,
        allowNull: false,
        defaultValue: 1,
      },
      last_login_time: {
        type: DataTypes.DATE,
      },
      create_time: {
        type: DataTypes.DATE,
        allowNull: false,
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
        allowNull: false,
        defaultValue: 0,
      },
    },
    {
      tableName: 'sys_user',
      timestamps: false,
    }
  );

  return SysUser;
};
