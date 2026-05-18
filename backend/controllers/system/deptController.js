// 部门控制器，负责管理组织架构的增删改查及树形结构维护

const db = require('../../models');
const { Op } = require('sequelize');
const { v4: uuidv4 } = require('../../utils/uuid');

// 辅助函数：将扁平数组递归组装为树形结构
function buildTree(flatList, parentId = null) {
  return flatList
    .filter(item => (item.parent_id === parentId) || (parentId === null && !item.parent_id))
    .sort((a, b) => a.sort_order - b.sort_order)
    .map(item => {
      const node = { ...item };
      const children = buildTree(flatList, item.id);
      if (children.length > 0) {
        node.children = children;
      }
      return node;
    });
}

// 辅助函数：获取某节点的所有子孙节点 ID（包括自身）
async function getDescendantIds(deptId, includeSelf = true) {
  const ids = includeSelf ? [deptId] : [];
  const children = await db.SysDepartment.findAll({
    where: { parent_id: deptId, is_del: 0 },
    attributes: ['id']
  });
  for (const child of children) {
    ids.push(child.id);
    const grandChildren = await getDescendantIds(child.id, false);
    ids.push(...grandChildren);
  }
  return ids;
}

module.exports = {
  // 获取部门树列表，支持按名称搜索
  async list(req, res) {
    try {
      const { q } = req.body || {};
      const where = { is_del: 0 };

      let flatList = [];
      if (q) {
        // 搜索模式：先匹配名称，再获取所有相关节点（匹配节点 + 祖先）
        const matched = await db.SysDepartment.findAll({
          where: { ...where, dept_name: { [Op.like]: `%${q}%` } },
          attributes: ['id', 'dept_name', 'parent_id', 'sort_order', 'status', 'create_time'],
          order: [['sort_order', 'ASC']]
        });

        const matchedIds = new Set(matched.map(m => m.id));
        const relatedIds = new Set(matchedIds);

        // 向上补齐父节点
        for (const item of matched) {
          let currentPid = item.parent_id;
          while (currentPid) {
            if (!relatedIds.has(currentPid)) {
              relatedIds.add(currentPid);
              const parent = await db.SysDepartment.findByPk(currentPid, {
                attributes: ['id', 'dept_name', 'parent_id', 'sort_order', 'status', 'create_time']
              });
              if (parent) {
                flatList.push(parent.toJSON());
                currentPid = parent.parent_id;
              } else {
                break;
              }
            } else {
              break;
            }
          }
        }

        // 合并匹配节点（避免重复）
        for (const item of matched) {
          if (!flatList.find(f => f.id === item.id)) {
            flatList.push(item.toJSON());
          }
        }
      } else {
        flatList = await db.SysDepartment.findAll({
          where,
          attributes: ['id', 'dept_name', 'parent_id', 'sort_order', 'status', 'create_time'],
          order: [['sort_order', 'ASC']]
        });
        flatList = flatList.map(item => item.toJSON());
      }

      const tree = buildTree(flatList);
      res.json({ code: 0, data: tree });
    } catch (err) {
      console.error(err);
      res.status(500).json({ code: 1, message: '服务器错误' });
    }
  },

  // 获取单个部门详情
  async get(req, res) {
    try {
      const { id } = req.body;
      const dept = await db.SysDepartment.findByPk(id, {
        attributes: ['id', 'dept_name', 'parent_id', 'sort_order', 'status', 'create_time']
      });
      if (!dept || dept.is_del === 1) {
        return res.json({ code: 404, message: '部门不存在' });
      }
      res.json({ code: 0, data: dept });
    } catch (err) {
      console.error(err);
      res.status(500).json({ code: 1, message: '服务器错误' });
    }
  },

  // 新增部门
  async create(req, res) {
    try {
      const { dept_name, parent_id, sort_order } = req.body;

      if (!dept_name || dept_name.trim().length === 0) {
        return res.json({ code: 400, message: '部门名称为必填项' });
      }

      const trimmedName = dept_name.trim();

      // 同级部门名称唯一性校验
      const siblingWhere = {
        dept_name: trimmedName,
        is_del: 0
      };
      if (parent_id) {
        siblingWhere.parent_id = parent_id;
      } else {
        siblingWhere.parent_id = { [Op.is]: null };
      }

      const exist = await db.SysDepartment.findOne({ where: siblingWhere });
      if (exist) {
        return res.json({ code: 400, message: '同级部门下已存在同名部门' });
      }

      // 校验父部门有效性
      if (parent_id) {
        const parent = await db.SysDepartment.findByPk(parent_id);
        if (!parent || parent.is_del === 1) {
          return res.json({ code: 400, message: '上级部门不存在或已删除' });
        }
      }

      const newDept = await db.SysDepartment.create({
        id: uuidv4(),
        dept_name: trimmedName,
        parent_id: parent_id || null,
        sort_order: sort_order || 0,
        status: 1,
        create_time: new Date(),
        create_user_id: req.user ? req.user.id : null,
        is_del: 0
      });

      res.json({ code: 0, message: '创建成功', data: newDept });
    } catch (err) {
      console.error(err);
      res.status(500).json({ code: 1, message: '服务器错误' });
    }
  },

  // 修改部门
  async update(req, res) {
    try {
      const { id, dept_name, parent_id, sort_order, status } = req.body;

      const dept = await db.SysDepartment.findByPk(id);
      if (!dept || dept.is_del === 1) {
        return res.json({ code: 404, message: '部门不存在' });
      }

      // ROOT 部门不允许修改名称（可选限制）
      if (dept.dept_name === 'ROOT' && dept_name && dept_name !== 'ROOT') {
        return res.json({ code: 403, message: 'ROOT 部门名称不可修改' });
      }

      // 防环校验：parent_id 不能为自身或其子孙
      if (parent_id !== undefined && parent_id) {
        if (parent_id === id) {
          return res.json({ code: 400, message: '上级部门不能为自身' });
        }
        const descendantIds = await getDescendantIds(id);
        if (descendantIds.includes(parent_id)) {
          return res.json({ code: 400, message: '上级部门不能为自己的子孙节点' });
        }
        const parent = await db.SysDepartment.findByPk(parent_id);
        if (!parent || parent.is_del === 1) {
          return res.json({ code: 400, message: '上级部门不存在或已删除' });
        }
      }

      // 同名校验（排除自身）
      if (dept_name && dept_name.trim()) {
        const trimmedName = dept_name.trim();
        const siblingWhere = {
          dept_name: trimmedName,
          is_del: 0,
          id: { [Op.ne]: id }
        };
        const targetParentId = parent_id !== undefined ? parent_id : dept.parent_id;
        if (targetParentId) {
          siblingWhere.parent_id = targetParentId;
        } else {
          siblingWhere.parent_id = { [Op.is]: null };
        }
        const exist = await db.SysDepartment.findOne({ where: siblingWhere });
        if (exist) {
          return res.json({ code: 400, message: '同级部门下已存在同名部门' });
        }
        dept.dept_name = trimmedName;
      }

      if (parent_id !== undefined) dept.parent_id = parent_id || null;
      if (sort_order !== undefined) dept.sort_order = sort_order;
      if (status !== undefined) dept.status = status;

      dept.modify_time = new Date();
      if (req.user) dept.modify_user_id = req.user.id;

      await dept.save();
      res.json({ code: 0, message: '更新成功' });
    } catch (err) {
      console.error(err);
      res.status(500).json({ code: 1, message: '服务器错误' });
    }
  },

  // 删除部门（逻辑删除）
  async remove(req, res) {
    try {
      const { id } = req.body;
      const dept = await db.SysDepartment.findByPk(id);
      if (!dept || dept.is_del === 1) {
        return res.json({ code: 404, message: '部门不存在' });
      }

      // ROOT 不可删除
      if (dept.dept_name === 'ROOT') {
        return res.json({ code: 403, message: 'ROOT 部门不可删除' });
      }

      // 校验是否有子部门
      const hasChildren = await db.SysDepartment.findOne({
        where: { parent_id: id, is_del: 0 }
      });
      if (hasChildren) {
        return res.json({ code: 400, message: '该部门下存在子部门，不可删除' });
      }

      // 校验是否有未删除用户
      const hasUsers = await db.SysUser.findOne({
        where: { dept_id: id, is_del: 0 }
      });
      if (hasUsers) {
        return res.json({ code: 400, message: '该部门下存在用户，不可删除' });
      }

      dept.is_del = 1;
      dept.modify_time = new Date();
      if (req.user) dept.modify_user_id = req.user.id;
      await dept.save();

      res.json({ code: 0, message: '删除成功' });
    } catch (err) {
      console.error(err);
      res.status(500).json({ code: 1, message: '服务器错误' });
    }
  }
};
