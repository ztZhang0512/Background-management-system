// 系统配置控制器，负责系统配置项的查询与批量更新
const db = require('../../models');
const { Op } = require('sequelize');

module.exports = {
  // 获取所有配置列表
  async list(req, res) {
    try {
      const configs = await db.SysConfig.findAll({
        attributes: { exclude: ['is_del'] },
        where: { is_del: 0 },
        order: [['config_key', 'ASC']]
      });
      res.json({ code: 0, data: configs });
    } catch (err) {
      console.error(err);
      res.status(500).json({ code: 1, message: 'server error: ' + err.message });
    }
  },

  // 根据 key 获取单个配置值（公共接口，无需 roleMiddleware）
  async get(req, res) {
    try {
      const { key } = req.body || {};
      let configs;
      if (key) {
        const config = await db.SysConfig.findOne({
          attributes: ['config_key', 'config_value'],
          where: { config_key: key, is_del: 0 }
        });
        configs = config ? { [config.config_key]: config.config_value } : {};
      } else {
        const rows = await db.SysConfig.findAll({
          attributes: ['config_key', 'config_value'],
          where: { is_del: 0 }
        });
        configs = {};
        rows.forEach(row => {
          configs[row.config_key] = row.config_value;
        });
      }
      res.json({ code: 0, data: configs });
    } catch (err) {
      console.error(err);
      res.status(500).json({ code: 1, message: 'server error: ' + err.message });
    }
  },

  // 批量更新配置
  async update(req, res) {
    try {
      const configs = req.body;
      if (!configs || typeof configs !== 'object') {
        return res.json({ code: 400, message: '配置数据不能为空' });
      }

      for (const key of Object.keys(configs)) {
        const value = configs[key];
        const [config] = await db.SysConfig.findOrCreate({
          where: { config_key: key, is_del: 0 },
          defaults: {
            id: require('../../utils/uuid').v4(),
            config_key: key,
            config_value: value,
            create_time: new Date(),
            is_del: 0
          }
        });
        if (config.config_value !== value) {
          config.config_value = value;
          config.modify_time = new Date();
          await config.save();
        }
      }

      res.json({ code: 0, message: '配置更新成功' });
    } catch (err) {
      console.error(err);
      res.status(500).json({ code: 1, message: 'server error: ' + err.message });
    }
  }
};
