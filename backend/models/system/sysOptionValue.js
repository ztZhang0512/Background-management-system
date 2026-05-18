// 通用选项值模型，对应数据库表：sys_option_value，存储数据字典的具体选项值
module.exports = (sequelize, DataTypes) => {
  const SysOptionValue = sequelize.define(
    'SysOptionValue',
    {
      id: {
        type: DataTypes.STRING(36),
        primaryKey: true,
      },
      option_set_id: {
        type: DataTypes.STRING(36),
        allowNull: false,
      },
      value_code: {
        type: DataTypes.STRING(50),
        allowNull: false,
      },
      value_name: {
        type: DataTypes.STRING(100),
        allowNull: false,
      },
      sort_order: {
        type: DataTypes.INTEGER,
        defaultValue: 0,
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
      tableName: 'sys_option_value',
      timestamps: false,
    }
  );

  return SysOptionValue;
};
