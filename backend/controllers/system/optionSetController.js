// 选项集管理控制器，负责系统通用选项集以及选项值的增删改查操作
const db = require('../../models'); // Sequelize 模型集合
const { v4: uuidv4 } = require('../../utils/uuid'); // 生成 UUID v4
const { Op } = require('sequelize'); // Sequelize 操作符

module.exports = {
  // 列表接口
  async list(req, res) {
    try {
      const { q } = req.body || {}; // 搜索关键字
      const where = { is_del: 0 }; // 默认只查询未删除的数据

      if (q) {
        // 支持对 set_name 与 set_code 的模糊匹配
        where[Op.or] = [
          { set_name: { [Op.like]: `%${q}%` } },
          { set_code: { [Op.like]: `%${q}%` } },
        ];
      }

      const optionSets = await db.SysOptionSet.findAll({
        where,
        attributes: { exclude: ['create_user_id', 'is_del', 'modify_time', 'modify_user_id'] },
        order: [['create_time', 'DESC']],
      });

      res.json({ code: 0, data: optionSets });
    } catch (err) {
      console.error(err);
      res.status(500).json({ code: 1, message: err.message });
    }
  },

  // 详情接口
  async get(req, res) {
    try {
      const { id } = req.body; // 目标选项集 id
      const optionSet = await db.SysOptionSet.findOne({
        where: { id, is_del: 0 },
        attributes: { exclude: ['create_user_id', 'is_del', 'modify_time', 'modify_user_id'] },
        include: [
          {
            model: db.SysOptionValue,
            as: 'values',
            where: { is_del: 0 },
            required: false,
            attributes: { exclude: ['create_user_id', 'is_del', 'modify_time', 'modify_user_id'] },
            order: [['sort_order', 'ASC']],
          },
        ],
        order: [[{ model: db.SysOptionValue, as: 'values' }, 'sort_order', 'ASC']],
      });

      if (!optionSet) {
        return res.status(404).json({ code: 1, message: '未找到对应的选项集' });
      }

      res.json({ code: 0, data: optionSet });
    } catch (err) {
      console.error(err);
      res.status(500).json({ code: 1, message: '服务器错误' });
    }
  },

  // 创建接口
  async create(req, res) {
    const t = await db.sequelize.transaction(); // 事务对象
    try {
      const { set_code, set_name, description, values } = req.body;
      const userId = req.user ? (req.user.id || req.user.userId) : null; // 当前操作用户 id
      if (!userId) {
        // 若未鉴权或 req.user 不存在，记录警告以便排查
        console.warn('Warning: userId is null in SysOptionSet.create. req.user:', req.user);
      }

      // 校验 set_code 是否已存在
      const existing = await db.SysOptionSet.findOne({
        where: { set_code, is_del: 0 },
      });
      if (existing) {
        await t.rollback();
        return res.status(400).json({ code: 1, message: '选项集编码已存在' });
      }

      // 创建选项集主记录
      const newSet = await db.SysOptionSet.create(
        {
          id: uuidv4(),
          set_code,
          set_name,
          description,
          create_user_id: userId,
          create_time: new Date(),
        },
        { transaction: t }
      );

      // 如果传入 values，则批量插入对应的选项值
      if (values && values.length > 0) {
        const valueRecords = values.map((v, index) => ({
          id: uuidv4(),
          option_set_id: newSet.id,
          value_code: v.value_code,
          value_name: v.value_name,
          sort_order: v.sort_order !== undefined ? v.sort_order : index,
          description: v.description,
          create_user_id: userId,
          create_time: new Date(),
        }));
        await db.SysOptionValue.bulkCreate(valueRecords, { transaction: t });
      }

      await t.commit();
      res.json({ code: 0, message: '创建成功', data: newSet });
    } catch (err) {
      await t.rollback();
      console.error(err);
      res.status(500).json({ code: 1, message: '服务器错误' });
    }
  },

  // 更新接口
  async update(req, res) {
    const t = await db.sequelize.transaction();
    try {
      const { id, set_name, description, values } = req.body;
      const userId = req.user ? (req.user.id || req.user.userId) : null; // 当前操作用户 id
      if (!userId) {
        console.warn('Warning: userId is null in SysOptionSet.update. req.user:', req.user);
      }

      const optionSet = await db.SysOptionSet.findOne({ where: { id, is_del: 0 } });
      if (!optionSet) {
        await t.rollback();
        return res.status(404).json({ code: 1, message: '未找到对应的选项集' });
      }

      // 更新主记录的可修改字段与审计信息
      await optionSet.update(
        {
          set_name,
          description,
          modify_time: new Date(),
          modify_user_id: userId,
        },
        { transaction: t }
      );

      if (values && Array.isArray(values)) {
        // 获取该选项集下的全部值，以便进行新增/更新/软删除
        const existingValues = await db.SysOptionValue.findAll({
          where: { option_set_id: id },
        });

        // 将现有值按 value_code 建立映射，便于快速定位
        const existingMap = new Map(existingValues.map((v) => [v.value_code, v]));
        const processedCodes = new Set(); // 记录本次请求处理过的 value_code

        for (let i = 0; i < values.length; i++) {
          const v = values[i];
          const existing = existingMap.get(v.value_code);

          if (existing) {
            // 已存在：更新内容并恢复为未删除状态
            await existing.update(
              {
                value_name: v.value_name,
                sort_order: v.sort_order !== undefined ? v.sort_order : i,
                description: v.description,
                is_del: 0, // 恢复已删除的记录
                modify_time: new Date(),
                modify_user_id: userId,
              },
              { transaction: t }
            );
          } else {
            // 不存在：创建新记录
            await db.SysOptionValue.create(
              {
                id: uuidv4(),
                option_set_id: id,
                value_code: v.value_code,
                value_name: v.value_name,
                sort_order: v.sort_order !== undefined ? v.sort_order : i,
                description: v.description,
                create_user_id: userId,
                create_time: new Date(),
              },
              { transaction: t }
            );
          }
          processedCodes.add(v.value_code);
        }

        // 对数据库中存在但本次请求未包含的、且当前为未删除状态的值进行软删除
        for (const existing of existingValues) {
          if (!processedCodes.has(existing.value_code) && existing.is_del === 0) {
            await existing.update(
              {
                is_del: 1,
                modify_time: new Date(),
                modify_user_id: userId,
              },
              { transaction: t }
            );
          }
        }
      }

      await t.commit();
      res.json({ code: 0, message: '更新成功' });
    } catch (err) {
      await t.rollback();
      console.error(err);
      res.status(500).json({ code: 1, message: '服务器错误' });
    }
  },

  // 逻辑删除接口
  async remove(req, res) {
    const t = await db.sequelize.transaction();
    try {
      const { id } = req.body; // 要删除的选项集 id
      const userId = req.user ? (req.user.id || req.user.userId) : null; // 操作人 id

      // 软删除选项集
      await db.SysOptionSet.update(
        { is_del: 1, modify_time: new Date(), modify_user_id: userId },
        { where: { id }, transaction: t }
      );
      // 软删除该选项集下的所有选项值
      await db.SysOptionValue.update(
        { is_del: 1, modify_time: new Date(), modify_user_id: userId },
        { where: { option_set_id: id }, transaction: t }
      );

      await t.commit();
      res.json({ code: 0, message: '删除成功' });
    } catch (err) {
      await t.rollback();
      console.error(err);
      res.status(500).json({ code: 1, message: '服务器错误' });
    }
  },

  // 根据 set_code 获取选项集详情（公共接口）
  async getByCode(req, res) {
    try {
      const { code } = req.body; // 选项集编码
      const optionSet = await db.SysOptionSet.findOne({
        where: { set_code: code, is_del: 0 },
        attributes: { exclude: ['create_user_id', 'is_del', 'modify_time', 'modify_user_id'] },
        include: [
          {
            model: db.SysOptionValue,
            as: 'values',
            where: { is_del: 0 },
            required: false,
            attributes: { exclude: ['create_user_id', 'is_del', 'modify_time', 'modify_user_id'] },
            order: [['sort_order', 'ASC']],
          },
        ],
        order: [[{ model: db.SysOptionValue, as: 'values' }, 'sort_order', 'ASC']],
      });

      if (!optionSet) {
        return res.status(404).json({ code: 1, message: '未找到对应的选项集' });
      }

      res.json({ code: 0, data: optionSet });
    } catch (err) {
      console.error(err);
      res.status(500).json({ code: 1, message: '服务器错误' });
    }
  },
};


