// 角色管理控制器，负责系统角色的增删改查以及角色与菜单、用户的关联管理。
const db = require('../../models'); // Sequelize 模型集合
const { Op } = require('sequelize'); // Sequelize 操作符集合
const { v4: uuidv4 } = require('../../utils/uuid'); // UUID v4 生成器

module.exports = {
  // 获取角色列表
  async list(req, res) {
    try {
      const { q } = req.body || {}; // 搜索关键字
      const where = { is_del: 0 }; // 只查询未删除的记录

      if (q) {
        // 支持按角色名或角色编码模糊搜索
        where[Op.or] = [
          { role_name: { [Op.like]: `%${q}%` } },
          { role_code: { [Op.like]: `%${q}%` } }
        ];
      }

      const roles = await db.SysRole.findAll({
        attributes: { exclude: ['create_user_id', 'is_del', 'modify_time', 'modify_user_id'] },
        where,
        order: [['create_time', 'DESC']]
      });
      res.json({ code: 0, data: roles });
    } catch (err) {
      console.error(err);
      res.status(500).json({ code: 1, message: 'server error: ' + err.message });
    }
  },

  // 获取单个角色详情
  async get(req, res) {
    try {
      const { id } = req.body; // 角色 id
      const role = await db.SysRole.findByPk(id, {
        attributes: { exclude: ['create_user_id', 'is_del', 'modify_time', 'modify_user_id'] }
      });
      if (!role) {
        return res.json({ code: 404, message: 'Role not found' });
      }
      res.json({ code: 0, data: role });
    } catch (err) {
      console.error(err);
      res.status(500).json({ code: 1, message: 'server error' });
    }
  },

  // 创建角色
  async create(req, res) {
    try {
      const { role_name, role_code, description } = req.body;
      if (!role_name || !role_code) {
        return res.json({ code: 400, message: 'role_name and role_code are required' });
      }

      // 校验编码唯一性
      const existingRole = await db.SysRole.findOne({ where: { role_code } });
      if (existingRole) {
        return res.json({ code: 400, message: 'Role code already exists' });
      }

      // 创建角色并写入审计字段
      const role = await db.SysRole.create({
        id: uuidv4(),
        role_name,
        role_code,
        description,
        create_time: new Date(),
        create_user_id: req.user ? req.user.id : null,
        is_del: 0
      });

      res.json({ code: 0, data: role });
    } catch (err) {
      console.error(err);
      res.status(500).json({ code: 1, message: 'server error' });
    }
  },

  // 更新角色
  async update(req, res) {
    try {
      const { id, role_name, description } = req.body; 
      
      const role = await db.SysRole.findByPk(id);
      if (!role) {
        return res.json({ code: 404, message: 'Role not found' });
      }

      // 更新可变字段及审计信息
      role.role_name = role_name || role.role_name;
      role.description = description !== undefined ? description : role.description;
      role.modify_time = new Date();
      if (req.user) {
        role.modify_user_id = req.user.id; 
      }
      await role.save();

      res.json({ code: 0, data: role });
    } catch (err) {
      console.error(err);
      res.status(500).json({ code: 1, message: 'server error' });
    }
  },

  // 逻辑删除角色
  async remove(req, res) {
    try {
      const { id } = req.body; // 要删除的角色 id
      const role = await db.SysRole.findByPk(id);
      if (!role) {
        return res.json({ code: 404, message: 'Role not found' });
      }
      
      // 软删除并记录审计信息
      role.is_del = 1;
      role.modify_time = new Date();
      if (req.user) {
        role.modify_user_id = req.user.id;
      }
      await role.save();

      res.json({ code: 0, message: 'Deleted' });
    } catch (err) {
      console.error(err);
      res.status(500).json({ code: 1, message: 'server error' });
    }
  },

  // 获取角色关联的菜单（仅返回叶子节点 ID）
  async getRoleMenus(req, res) {
    try {
      const { id } = req.body; // 角色 id
      const role = await db.SysRole.findByPk(id, {
        include: [{
          model: db.SysMenu,
          as: 'menus',
          attributes: ['id']
        }]
      });

      if (!role) {
        return res.json({ code: 404, message: 'Role not found' });
      }

      const menuIds = role.menus.map(menu => menu.id); // 角色直接关联的菜单 ID 列表

      // 过滤出叶子节点，查找 menuIds 中哪些 ID 同时作为其他菜单的 parent_id
      if (menuIds.length > 0) {
         const parentMenus = await db.SysMenu.findAll({
            attributes: ['parent_id'],
            where: {
               parent_id: { [Op.in]: menuIds },
               is_del: 0
            },
            group: ['parent_id']
         });
         
         const parentIdSet = new Set(parentMenus.map(item => item.parent_id));
         // 只保留非父节点的 ID
         const leafIds = menuIds.filter(id => !parentIdSet.has(id));
         
         return res.json({ code: 0, data: leafIds });
      }

      res.json({ code: 0, data: menuIds });
    } catch (err) {
      console.error(err);
      res.status(500).json({ code: 1, message: 'server error' });
    }
  },

  // 更新角色菜单关联
  async updateRoleMenus(req, res) {
    try {
      const { id, menuIds } = req.body; // menuIds：菜单 ID 数组

      const role = await db.SysRole.findByPk(id);
      if (!role) {
        return res.json({ code: 404, message: 'Role not found' });
      }

      // 使用 Sequelize 自动生成的 setMenus 方法设置关联（belongsToMany）
      await role.setMenus(menuIds);

      res.json({ code: 0, message: 'Menus updated' });
    } catch (err) {
      console.error(err);
      res.status(500).json({ code: 1, message: 'server error' });
    }
  },

  // 获取角色关联的用户
  async getRoleUsers(req, res) {
    try {
      const { id } = req.body; // 角色 id
      const role = await db.SysRole.findByPk(id, {
        include: [{
          model: db.SysUser,
          as: 'users',
          attributes: ['id', 'nickname', 'account', 'phone', 'create_time'],
          where: { is_del: 0 },
          required: false,
          through: { attributes: [] } 
        }]
      });

      if (!role) {
        return res.json({ code: 404, message: 'Role not found' });
      }

      res.json({ code: 0, data: role.users });

    } catch (err) {
      console.error(err);
      res.status(500).json({ code: 1, message: 'server error' });
    }
  },
  
  /*
   将用户添加到角色
   支持单个或批量添加用户到角色，使用 Sequelize 的 addUsers 方法添加关联
  */
  async addRoleUser(req, res) {
    try {
      const { id, userId, userIds: inputUserIds } = req.body; // id: 角色 id
      let userIds = inputUserIds;

      if (!userIds && userId) {
        userIds = [userId]; // 支持单个 userId 转为数组处理
      }

      if (!userIds || !Array.isArray(userIds) || userIds.length === 0) {
        return res.json({ code: 400, message: 'No users specified' });
      }

      const role = await db.SysRole.findByPk(id);
      if (!role) return res.json({ code: 404, message: 'Role not found' });

      // 直接调用 Sequelize 自动生成的 addUsers 方法批量添加用户关联（接受 ID 数组）
      await role.addUsers(userIds);
      
      res.json({ code: 0, message: 'Users added' });
    } catch (err) {
      console.error(err);
      res.status(500).json({ code: 1, message: 'server error' });
    }
  },

  // 从角色移除用户，查找角色与用户并移除关联
  async removeRoleUser(req, res) {
    try {
      const { id, userId } = req.body; 

      const role = await db.SysRole.findByPk(id);
      if (!role) return res.json({ code: 404, message: 'Role not found' });

      const user = await db.SysUser.findByPk(userId);
      if (!user) return res.json({ code: 404, message: 'User not found' });

      await role.removeUser(user); // 使用 Sequelize 自动生成的 removeUser 方法移除关联
      res.json({ code: 0 });
    } catch (err) {
      console.error(err);
      res.status(500).json({ code: 1, message: 'server error' });
    }
  }
};
