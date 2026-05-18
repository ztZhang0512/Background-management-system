// 系统角色模型，对应数据库表：sys_role，用于定义系统的角色信息
module.exports = (sequelize, DataTypes) => {
  const SysRole = sequelize.define(
    'SysRole',
    {
      id: {
        type: DataTypes.STRING(36),
        primaryKey: true,
      },
      role_code: {
        type: DataTypes.STRING(100),
      },
      role_name: {
        type: DataTypes.STRING(100),
      },
      description: {
        type: DataTypes.STRING(255),
      },
      create_time: {
        type: DataTypes.DATE,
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
        defaultValue: 0
      }
    },
    {
      tableName: 'sys_role',
      timestamps: false,
    }
  );

  return SysRole;
};
