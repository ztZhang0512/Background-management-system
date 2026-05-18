/*
  菜单控制器，  本模块负责菜单相关的接口：
  - 为前端返回用户可见的菜单树（基于用户角色权限与子节点可见性规则）
  - 后台管理接口：列出所有菜单（包含关联角色）、创建/更新/删除菜单并维护角色关联
*/
const { SysMenu, SysRole, SysUser } = require('../../models');
const { Op } = require('sequelize');
const { v4: uuidv4 } = require('../../utils/uuid');

/*
 * 递归构建菜单树
 * - 输入：扁平菜单数组（每项含 parent_id）
 * - 输出：嵌套的树形结构，子节点按 `sort_order` 排序
 * @param {Array} items - 菜单项数组，可能是 Sequelize 实例或普通对象
 * @param {string|null} parentId - 父节点 ID（根节点为 null）
 * @returns {Array} 树形菜单
 */
const buildTree = (items, parentId = null) => {
  return items
    .filter((item) => item.parent_id === parentId) // 查找当前父节点的子节点
    .map((item) => {
      // 将 Sequelize 实例转换为普通对象，便于后续处理与序列化
      const plain = item.get ? item.get({ plain: true }) : item;

      // 处理角色关联：如果包含关联对象，将其转换为 role_code 的数组
      if (plain.roles && Array.isArray(plain.roles)) {
        plain.roles = plain.roles.map(r => r.role_code);
      } else {
        plain.roles = []; // 确保字段始终为数组，避免前端处理异常
      }

      // 递归构建子节点
      const children = buildTree(items, plain.id);
      if (children.length) {
        plain.children = children;
      }
      return plain;
    })
    // 按 sort_order 升序排序（缺省值为 0）
    .sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0));
};

module.exports = {
  /*
    获取当前登录用户的菜单（返回用户可见的菜单树），具体步骤如下
      1. 读取用户的角色集合
      2. 读取所有启用且未删除的菜单及其角色关联
      3. 计算每个菜单项的可见性（叶子节点基于自身角色权限；分支节点只要存在可见子节点则可见）
      4. 过滤不可见菜单并构建树返回
  */
  async getUserMenus(req, res) {
    try {
      const userId = req.user.id;
      // 1. 获取用户已有角色
      const user = await SysUser.findByPk(userId, {
        include: [{ model: SysRole, as: 'roles' }],
      });
      if (!user) {
        return res.json({ code: 0, data: [] });
      }
      // 用户角色编码数组，用于后续权限判断
      const roleCodes = user.roles.map(r => r.role_code);

      // 2. 获取所有启用的菜单 (包含角色关联)，按 sort_order 排序
      const allMenus = await SysMenu.findAll({
        where: { visible: true, is_del: 0 },
        attributes: { exclude: ['create_user_id', 'is_del', 'modify_time', 'modify_user_id'] },
        include: [
          {
            model: SysRole,
            as: 'roles',
            attributes: ['role_code'],
          },
        ],
        order: [['sort_order', 'ASC']],
      });

      // 将 Sequelize 实例转换为普通对象并规范化 roles 字段为 role_code 数组
      const plainMenus = allMenus.map(m => {
        const p = m.get({ plain: true });
        p.roles = p.roles ? p.roles.map(r => r.role_code) : [];
        return p;
      });

      // 3. 计算可见性：构建 id -> 菜单、parent -> children 的映射，便于递归计算
      const menuMap = new Map();
      const childrenMap = new Map(); // 物理子节点映射
      
      plainMenus.forEach(m => {
        menuMap.set(m.id, m);
        if (m.parent_id) {
          if (!childrenMap.has(m.parent_id)) childrenMap.set(m.parent_id, []);
          childrenMap.get(m.parent_id).push(m.id);
        }
      });

      const visibleIds = new Set();
      const memo = new Map(); // 缓存节点可见性计算结果，避免重复递归

      // 判断单个菜单项是否基于自身角色可见
      const hasPermission = (menu) => {
        if (!menu.roles || menu.roles.length === 0) return false;
        return menu.roles.some(code => roleCodes.includes(code));
      };
      
      // 递归计算菜单可见性：叶子节点由自身权限决定；分支节点只要有一个子节点可见即可见
      const checkVisible = (menuId) => {
        if (memo.has(menuId)) return memo.get(menuId);
        
        const menu = menuMap.get(menuId);
        if (!menu) return false;

        const childIds = childrenMap.get(menuId) || [];
        
        let isVisible = false;
        if (childIds.length === 0) {
          // 叶子节点：完全由自身权限决定
          isVisible = hasPermission(menu);
        } else {
          // 分支节点：只要有一个子节点可见，自己就可见
          // 此处故意忽略父节点本身的权限配置，以解决“空壳父菜单”问题
          isVisible = childIds.some(childId => checkVisible(childId));
        }

        memo.set(menuId, isVisible);
        return isVisible;
      };

      // 遍历所有节点以确保 memo 覆盖全表，防止孤立节点漏算
      plainMenus.forEach(m => {
        if (checkVisible(m.id)) {
          visibleIds.add(m.id);
        }
      });
      
      // 4. 过滤不可见菜单并构建树返回
      const filteredMenus = plainMenus.filter(m => visibleIds.has(m.id));
      const tree = buildTree(filteredMenus, null);

      res.json({ code: 0, data: tree });
    } catch (err) {
      console.error('获取用户菜单失败:', err);
      res.status(500).json({ code: 1, message: 'Server error' });
    }
  },

  /*
    列出所有菜单
    - 返回树形结构，包含与角色的关联信息（仅包含角色 code/name）
   */
  async list(req, res) {
    try {
      const menus = await SysMenu.findAll({
        where: { is_del: 0 },
        attributes: { exclude: ['create_user_id', 'is_del', 'modify_time', 'modify_user_id'] },
        include: [
          { 
            model: SysRole, 
            as: 'roles',
            attributes: ['role_code', 'role_name'] // 仅需 code
          }
        ],
        order: [['sort_order', 'ASC']],
      });
      const tree = buildTree(menus, null);
      res.json({ code: 0, data: tree });
    } catch (err) {
      console.error('列出菜单失败:', err);
      res.status(500).json({ code: 1, message: 'Server error' });
    }
  },

  /*
    创建菜单
    - 支持传入 `id`，若未提供则自动生成 UUID
    - 可同时传入 `roles` 数组以建立菜单与角色的多对多关联
   */
  async create(req, res) {
    try {
      const { id, menu_name, roles } = req.body || {};
      // ID 可选，未提供则自动生成
      if (!menu_name) {
        // menu_name 为必填项，用于展示与唯一标识
        return res.status(400).json({ code: 1, message: 'Menu Name is required' });
      }
      
      const finalId = id || uuidv4();

      if (id) {
          const exist = await SysMenu.findByPk(id);
          if (exist) {
            return res.status(400).json({ code: 1, message: 'Menu ID already exists' });
          }
      }

      const menu = await SysMenu.create({
        ...req.body,
        id: finalId,
        create_time: new Date()
      });

      // 处理角色关联：将 role_code 转换为角色实体并建立关联
      if (roles && Array.isArray(roles)) {
        const dbRoles = await SysRole.findAll({
          where: { role_code: { [Op.in]: roles } }
        });
        await menu.setRoles(dbRoles);
      }

      res.json({ code: 0, message: 'Created', data: menu });
    } catch (err) {
      console.error(err);
      res.status(500).json({ code: 1, message: 'Server error' });
    }
  },

  /*
    更新菜单
    - 支持更新菜单字段以及角色关联（传入 roles 数组）
  */
  async update(req, res) {
    try {
      const { id, roles } = req.body;
      const menu = await SysMenu.findByPk(id);
      if (!menu) {
        return res.status(404).json({ code: 1, message: 'Menu not found' });
      }
      
      const { id: _, ...updateData } = req.body; // 排除 id 字段，避免误更新
      await menu.update(updateData);

      // 更新角色关联
      if (roles && Array.isArray(roles)) {
        const dbRoles = await SysRole.findAll({
            where: { role_code: { [Op.in]: roles } }
        });
        await menu.setRoles(dbRoles);
      }

      res.json({ code: 0, message: 'Updated' });
    } catch (err) {
      console.error(err);
      res.status(500).json({ code: 1, message: 'Server error' });
    }
  },

  // 删除菜单,若存在子菜单则拒绝删除以避免数据不一致
  async remove(req, res) {
    try {
      const { id } = req.body;
      const childrenCount = await SysMenu.count({ where: { parent_id: id, is_del: 0 } });
      if (childrenCount > 0) {
        return res.status(400).json({ code: 1, message: '无法删除有子菜单的菜单' });
      }

      await SysMenu.update({ is_del: 1 }, { where: { id } });
      res.json({ code: 0, message: 'Deleted' });
    } catch (err) {
      console.error(err);
      res.status(500).json({ code: 1, message: 'Server error' });
    }
  }
};
