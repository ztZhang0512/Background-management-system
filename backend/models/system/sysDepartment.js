// 部门模型，对应数据库表：sys_department，用于维护组织架构的树形结构
module.exports = (sequelize, DataTypes) => {
  const SysDepartment = sequelize.define(
    'SysDepartment',
    {
      id: {
        type: DataTypes.STRING(36),
        primaryKey: true,
      },
      dept_name: {
        type: DataTypes.STRING(100),
        allowNull: false,
        comment: '部门名称'
      },
      parent_id: {
        type: DataTypes.STRING(36),
        allowNull: true,
        comment: '上级部门ID'
      },
      sort_order: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0,
        comment: '排序号'
      },
      status: {
        type: DataTypes.TINYINT,
        allowNull: false,
        defaultValue: 1,
        comment: '状态(1-正常,0-禁用)'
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
      tableName: 'sys_department',
      timestamps: false,
    }
  );

  return SysDepartment;
};
