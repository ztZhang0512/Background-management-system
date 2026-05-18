// 实体模型，对应数据库表：sys_entity，用于定义系统的实体及其对应的数据表
module.exports = (sequelize, DataTypes) => {
  const SysEntity = sequelize.define(
    'SysEntity',
    {
      id: {
        type: DataTypes.STRING(36),
        primaryKey: true,
      },
      entity_name: {
        type: DataTypes.STRING(100),
      },
      entity_code: {
        type: DataTypes.STRING(100),
        allowNull: false,
      },
      description: {
        type: DataTypes.STRING(255),
      },
      table_name: {
        type: DataTypes.STRING(100),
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
      tableName: 'sys_entity',
      timestamps: false,
    }
  );

  return SysEntity;
};
