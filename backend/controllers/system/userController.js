// 用户控制器，负责管理系统用户的增删改查操作以及与角色的关联管理。

const PROTECTED_ROLE = process.env.PROTECTED_ROLE_CODE || 'developer_admin';
const db = require('../../models');
const { Op } = require('sequelize');
const bcrypt = require('bcrypt');
const { v4: uuidv4 } = require('../../utils/uuid');

module.exports = {
  // 获取用户列表，支持关键字搜索（昵称、账号、手机号）
  // 获取用户列表，支持关键字搜索（昵称、账号、手机号）及按部门筛选
  async list(req, res) {
    try {
      const { q, dept_id } = req.body || {}; // 搜索关键字、部门ID
      const where = { is_del: 0 }; // 只查询未删除用户

      // 如果提供了搜索关键字，则在 nickname、account、phone 上模糊匹配
      if (q) {
        where[Op.or] = [
          { nickname: { [Op.like]: `%${q}%` } },
          { account: { [Op.like]: `%${q}%` } },
          { phone: { [Op.like]: `%${q}%` } }
        ];
      }

      // 按部门筛选
      if (dept_id) {
        where.dept_id = dept_id;
      }

      const users = await db.SysUser.findAll({
        attributes: ['id', 'account', 'nickname', 'phone', 'dept_id', 'create_time'], // 指定返回字段
        where,
        include: [
          {
            model: db.SysRole,
            as: 'roles',
            attributes: ['id', 'role_name', 'role_code'], // 返回角色基础信息
            through: { attributes: [] } // 不返回中间表字段
          },
          {
            model: db.SysDepartment,
            as: 'department',
            attributes: ['id', 'dept_name']
          }
        ],
        order: [['create_time', 'DESC']],
      });
      res.json({ code: 0, data: users });
    } catch (err) {
      console.error(err);
      res.status(500).json({ code: 1, message: '服务器错误' });
    }
  },
  // 获取单个用户详情，返回用户基础字段及 roles,以 role_code 数组形式回显，便于前端回填
  // 获取单个用户详情，返回用户基础字段、部门及 roles,以 role_code 数组形式回显，便于前端回填
  async get(req, res) {
    try {
      const { id } = req.body;
      const user = await db.SysUser.findByPk(id, {
        attributes: ['id', 'account', 'nickname', 'phone', 'dept_id', 'create_time'],
        include: [
          {
            model: db.SysRole,
            as: 'roles',
            attributes: ['id', 'role_code'], // 编辑回显只需 role_code 或 id
            through: { attributes: [] }
          },
          {
            model: db.SysDepartment,
            as: 'department',
            attributes: ['id', 'dept_name']
          }
        ]
      });

      if (!user) {
        return res.json({ code: 404, message: '用户不存在' });
      }

      // 将 roles 转换为简单的 role_code 数组，方便前端使用
      const data = user.toJSON();
      data.roles = data.roles.map(r => r.role_code);

      res.json({ code: 0, data });
    } catch (err) {
      console.error(err);
      res.status(500).json({ code: 1, message: '服务器错误' });
    }
  },
  /*
    创建用户
    - 步骤：1) 参数校验 2) 账号/手机号唯一性校验 3) 密码哈希 4) 入库 5) 关联角色（有权限校验）
  */
  async create(req, res) {
    try {
      const { account, nickname, password, phone, roles, dept_id } = req.body;

      // 基本校验：账号与密码必填
      if (!account || !password) {
        return res.json({ code: 400, message: '账号、密码为必填项' });
      }

      // 部门有效性校验
      if (dept_id) {
        const dept = await db.SysDepartment.findByPk(dept_id);
        if (!dept || dept.is_del === 1) {
          return res.json({ code: 400, message: '所属部门不存在或已删除' });
        }
      }

      // 账号唯一性校验
      const existAccount = await db.SysUser.findOne({
        where: { account, is_del: 0 }
      });
      if (existAccount) {
        return res.json({ code: 400, message: '该账号已存在' });
      }

      // 手机号唯一性校验
      if (phone) {
        const existPhone = await db.SysUser.findOne({
          where: { phone, is_del: 0 }
        });
        if (existPhone) {
          return res.json({ code: 400, message: '该手机号已存在' });
        }
      }

      // 密码哈希处理
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(password, salt);

      // 创建用户记录
      const newUser = await db.SysUser.create({
        id: uuidv4(),
        account,
        nickname,
        password: hashedPassword,
        phone: phone || null,
        dept_id: dept_id || null,
        create_time: new Date(),
        create_user_id: req.user ? req.user.id : null,
        is_del: 0
      });

      // 关联角色：如果提供 roles 列表，先做权限校验（防止普通管理员分配受保护角色）
      if (roles && Array.isArray(roles) && roles.length > 0) {
        // 当前操作者的角色（从 authMiddleware 注入的 req.user中取）
        const operatorRoles = req.user.roles || [];
        const isDeveloperAdmin = operatorRoles.includes(PROTECTED_ROLE);
        const hasProtectedRole = roles.includes(PROTECTED_ROLE);

        // 非开发管理员不得分配受保护角色
        if (hasProtectedRole && !isDeveloperAdmin) {
           return res.json({ code: 403, message: '权限不足：您无权分配该受保护角色' });
        }

        const dbRoles = await db.SysRole.findAll({
          where: { role_code: { [Op.in]: roles } }
        });
        await newUser.setRoles(dbRoles); // Sequelize 自动维护中间表
      }

      res.json({ code: 0, message: '创建成功', data: newUser });
    } catch (err) {
      console.error(err);
      res.status(500).json({ code: 1, message: '服务器错误' });
    }
  },

  /*
    更新用户
    - 支持修改 nickname、phone、password、roles
    - 密码修改会重新哈希
    - roles 更新同样包含受保护角色的权限校验
  */
  async update(req, res) {
    try {
      const { id, nickname, password, phone, roles, dept_id } = req.body;

      const user = await db.SysUser.findByPk(id);
      if (!user) {
        return res.json({ code: 404, message: '用户不存在' });
      }

      // 更新基础字段
      if (nickname) user.nickname = nickname;
      if (phone !== undefined) user.phone = phone || null; // 允许清空手机号

      // 部门有效性校验及更新
      if (dept_id !== undefined) {
        if (dept_id) {
          const dept = await db.SysDepartment.findByPk(dept_id);
          if (!dept || dept.is_del === 1) {
            return res.json({ code: 400, message: '所属部门不存在或已删除' });
          }
        }
        user.dept_id = dept_id || null;
      }

      // 密码处理
      if (password) {
         const salt = await bcrypt.genSalt(10);
         user.password = await bcrypt.hash(password, salt);
      }

      user.modify_time = new Date();
      if (req.user) user.modify_user_id = req.user.id;

      await user.save();

      // 更新角色关联
      if (roles && Array.isArray(roles)) {
        const operatorRoles = req.user.roles || [];
        const isDeveloperAdmin = operatorRoles.includes(PROTECTED_ROLE);
        const hasProtectedRole = roles.includes(PROTECTED_ROLE);

        if (hasProtectedRole && !isDeveloperAdmin) {
           return res.json({ code: 403, message: '权限不足：您无权分配该受保护角色' });
        }

        const dbRoles = await db.SysRole.findAll({
          where: { role_code: { [Op.in]: roles } }
        });
        await user.setRoles(dbRoles);
      }

      res.json({ code: 0, message: '更新成功' });
    } catch (err) {
      console.error(err);
      res.status(500).json({ code: 1, message: '服务器错误' });
    }
  },

  // 删除用户
  async remove(req, res) {
    try {
      const { id } = req.body;
      const user = await db.SysUser.findByPk(id);
      if (!user) {
        return res.json({ code: 404, message: '用户不存在' });
      }

      // 逻辑删除
      user.is_del = 1;
      user.modify_time = new Date();
      if (req.user) user.modify_user_id = req.user.id;
      await user.save();

      res.json({ code: 0, message: '删除成功' });
    } catch (err) {
      console.error(err);
      res.status(500).json({ code: 1, message: '服务器错误' });
    }
  }
};
