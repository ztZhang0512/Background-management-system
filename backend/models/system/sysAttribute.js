// 系统属性模型，对应数据库表：sys_attribute，用于定义实体的属性
module.exports = (sequelize, DataTypes) => {
  const SysAttribute = sequelize.define(
    'SysAttribute',
    {
      id: {
        type: DataTypes.STRING(36),
        primaryKey: true,
      },
      entity_id: {
        type: DataTypes.STRING(36),
        allowNull: false,
      },
      attribute_name: {
        type: DataTypes.STRING(50),
        allowNull: false,
      },
      display_name: {
        type: DataTypes.STRING(50),
        allowNull: false,
      },
      type: {
        type: DataTypes.STRING(20),
        allowNull: false,
      },
      length: {
        type: DataTypes.INTEGER,
        defaultValue: 0,
      },
      is_nullable: {
        type: DataTypes.TINYINT,
        defaultValue: 1,
      },
      lookup_entity_id: {
        type: DataTypes.STRING(36),
      },
      picklist: {
        type: DataTypes.TEXT,
      },
      is_system_att: {
        type: DataTypes.TINYINT,
        defaultValue: 0,
      },
      default_value: {
        type: DataTypes.STRING(255),
      },
      sort_order: {
        type: DataTypes.INTEGER,
        defaultValue: 0,
      },
      is_visible: {
        type: DataTypes.TINYINT,
        defaultValue: 1,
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
      tableName: 'sys_attribute',
      timestamps: false,
    }
  );

  return SysAttribute;
};
