// 系统配置模型，对应数据库表：sys_config，用于存储系统动态配置项
module.exports = (sequelize, DataTypes) => {
  const SysConfig = sequelize.define(
    'SysConfig',
    {
      id: {
        type: DataTypes.STRING(36),
        primaryKey: true,
      },
      config_key: {
        type: DataTypes.STRING(50),
      },
      config_value: {
        type: DataTypes.TEXT,
      },
      description: {
        type: DataTypes.STRING(255),
      },
      create_time: {
        type: DataTypes.DATE,
      },
      modify_time: {
        type: DataTypes.DATE,
      },
      is_del: {
        type: DataTypes.TINYINT,
        defaultValue: 0,
      },
    },
    {
      tableName: 'sys_config',
      timestamps: false,
    }
  );

  return SysConfig;
};
