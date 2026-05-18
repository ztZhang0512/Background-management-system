// 用户角色关联模型，对应数据库表：sys_user_role，关联用户与角色
module.exports = (sequelize, DataTypes) => {
  const SysUserRole = sequelize.define(
    'SysUserRole',
    {
      id: {
        type: DataTypes.STRING(36),
        primaryKey: true,
        defaultValue: DataTypes.UUIDV4,
      },
      user_id: {
        type: DataTypes.STRING(36),
      },
      role_id: {
        type: DataTypes.STRING(36),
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
      },
    },
    {
      tableName: 'sys_user_role',
      timestamps: false,
    }
  );

  return SysUserRole;
};
