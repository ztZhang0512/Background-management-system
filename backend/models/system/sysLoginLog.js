// 系统登录日志模型，对应数据库表：sys_login_log，记录用户的登录日志信息
module.exports = (sequelize, DataTypes) => {
  const SysLoginLog = sequelize.define(
    'SysLoginLog',
    {
      id: {
        type: DataTypes.STRING(36),
        primaryKey: true,
      },
      user_id: {
        type: DataTypes.STRING(36),
        allowNull: true,
      },
      username: {
        type: DataTypes.STRING(50),
        allowNull: true,
      },
      account: {
        type: DataTypes.STRING(255),
        allowNull: true,
      },
      login_ip: {
        type: DataTypes.STRING(50),
        allowNull: true,
      },
      login_result: {
        type: DataTypes.TINYINT,
        allowNull: false,
        defaultValue: 1,
      },
      login_type: {
        type: DataTypes.TINYINT,
        allowNull: false,
        defaultValue: 0,
      },
      fail_reason: {
        type: DataTypes.STRING(255),
        allowNull: true,
      },
      user_agent: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      create_time: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW,
      },
      is_del: {
        type: DataTypes.TINYINT,
        allowNull: false,
        defaultValue: 0,
      },
    },
    {
      tableName: 'sys_login_log',
      timestamps: false,
    }
  );

  return SysLoginLog;
};
