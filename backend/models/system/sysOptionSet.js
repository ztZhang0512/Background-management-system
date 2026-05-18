// 通用选项集模型，对应数据库表：sys_option_set，存储常用数据字典的集合定义
module.exports = (sequelize, DataTypes) => {
  const SysOptionSet = sequelize.define(
    'SysOptionSet',
    {
      id: {
        type: DataTypes.STRING(36),
        primaryKey: true,
      },
      set_code: {
        type: DataTypes.STRING(50),
        allowNull: false,
      },
      set_name: {
        type: DataTypes.STRING(100),
        allowNull: false,
      },
      description: {
        type: DataTypes.STRING(255),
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
      tableName: 'sys_option_set',
      timestamps: false,
    }
  );

  return SysOptionSet;
};

