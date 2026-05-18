/*
  Auth 控制器，负责与身份认证和授权相关的核心功能，包括：
  - 发送与验证手机验证码（注册、登录、找回密码、管理员登录、更换手机号等用途）
  - 普通用户注册、登录（支持密码登录与验证码登录，验证码登录支持自动注册）
  - 普通用户/管理员的密码重置与修改
  - 管理后台账号的账号密码登录与验证码登录
  - 记录登录日志以便审计与安全分析
*/

const { v4: uuidv4 } = require('../utils/uuid');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const db = require('../models');
const { Op } = require('sequelize');
const { checkSensitiveWords } = require('../utils/sensitiveWords');
const { OrdinaryUser, VerificationCode, SysUser, SysUserRole, SysRole, SysLoginLog } = db;

const JWT_SECRET = process.env.JWT_SECRET;

// 生成 6 位数字验证码
function genCode() {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

// 将登录相关的信息写入 SysLoginLog 表
async function writeLoginLog(opts) {
  try {
    if (!SysLoginLog) return;
    const {
      userId = null,
      username = null,
      account = null,
      ip = null,
      userAgent = null,
      loginResult = 1,
      loginType = 0,
      failReason = null,
    } = opts || {};

    await SysLoginLog.create({
      id: uuidv4(),
      user_id: userId,
      username: username || account || null,
      account: account || null,
      login_ip: ip || null,
      login_result: loginResult ? 1 : 0,
      login_type: loginType,
      fail_reason: failReason || null,
      user_agent: userAgent || null,
      create_time: new Date(),
      is_del: 0,
    });
  } catch (err) {
    // 日志写入不可影响主流程，记录到控制台即可
    console.error('writeLoginLog error:', err);
  }
}

/*
  发送验证码接口
  根据 purpose（用途）向指定手机号生成并保存验证码记录（5 分钟过期）
  支持用途：'register', 'login', 'reset_password', 'admin_login', 'change_phone'

  - 对相同手机号+用途做 60 秒频率限制
  - 根据用途校验手机号是否已注册或是否为管理员手机号
  - 生成 6 位验证码并写入 `VerificationCode` 表，expire_time 为 5 分钟后
*/
exports.sendCode = async (req, res) => {
  const phone = req.body?.phone || req.query?.phone;
  const purpose = req.body?.purpose || req.query?.purpose;

  if (!phone || !purpose) {
    return res.status(400).json({ code: 1, message: 'phone and purpose required' });
  }

  try {
    // 同一手机号同用途 60 秒内只能发送一次
    const sixtyAgo = new Date(Date.now() - 60 * 1000);
    const recent = await VerificationCode.findOne({
      where: {
        phone,
        purpose,
        create_time: {
          [Op.gte]: sixtyAgo,
        },
      },
      order: [['create_time', 'DESC']],
    });

    if (recent) {
      return res
        .status(429)
        .json({ code: 2, message: '请求太频繁，请稍后再试！' });
    }

    // 校验手机号状态
    if (purpose === 'register') {
      // 注册：要求手机号不存在
      const user = await OrdinaryUser.findOne({ where: { phone, is_del: 0 } });
      if (user) {
        return res.json({ code: 1, message: '该手机号已注册，请直接登录' });
      }
    } else if (purpose === 'reset_password') {
      // 找回密码：要求手机号存在
      const user = await OrdinaryUser.findOne({ where: { phone, is_del: 0 } });
      if (!user) {
           return res.json({ code: 1, message: '该手机号未注册' });
      }
    } else if (purpose === 'admin_login') {
      // 后台登录验证码
      const user = await SysUser.findOne({ where: { phone, is_del: 0 } });
      if (!user) {
        return res.json({ code: 1, message: '该手机号未绑定管理员账号' });
      }
    } else if (purpose === 'change_phone') {
       // 更换手机号要求新手机号未被注册
       const user = await OrdinaryUser.findOne({ where: { phone, is_del: 0 } });
       if (user) {
         return res.json({ code: 1, message: '该手机号已被其他账号绑定' });
       }
    }

    const code = genCode();
    const expireTime = new Date(Date.now() + 5 * 60 * 1000); // 5 分钟

    await VerificationCode.create({
      id: uuidv4(),
      phone,
      code,
      purpose,
      is_used: 0,
      expire_time: expireTime,
    });

    // 在控制台打印
    console.log(`Verification code for ${phone} (${purpose}): ${code}`);

    const includeCodeInResponse = process.env.NODE_ENV !== 'production' || process.env.SHOW_CODE_IN_RESPONSE === 'true';

    return res.json({
      code: 0,
      message: 'ok',
      data: includeCodeInResponse ? { code } : undefined,
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ code: 500, message: 'internal error' });
  }
};

/*
  普通用户注册接口，使用手机号 + 验证码 + 昵称 + 密码创建普通用户账号并自动登录返回 token。
  - 校验验证码（用途为 'register'）且未过期未被消费
  - 昵称进行敏感词检查，若包含敏感词则拒绝注册
  - 对相同手机号再次检查是否已存在
  - 使用 bcrypt 对密码进行哈希后存储
  - 创建用户后将该验证码标记为已使用，并签发 24 小时有效的 JWT
 */
exports.register = async (req, res) => {
  const { phone, code, nickname, password } = req.body;

  if (!phone || !code || !nickname || !password) {
    return res.status(400).json({ code: 1, message: '请完整填写手机号、验证码、昵称和密码' });
  }

  try {
    // 验证验证码
    const now = new Date();
    const vRow = await VerificationCode.findOne({
      where: {
        phone,
        code,
        purpose: 'register',
        is_used: 0,
        expire_time: { [Op.gt]: now }
      }
    });

    if (!vRow) {
      return res.json({ code: 1, message: '验证码无效或已过期' });
    }

    // 检查昵称是否包含敏感词
    const sensitiveCheck = checkSensitiveWords(nickname);
    if (sensitiveCheck.hasSensitive) {
      return res.json({ 
        code: 1, 
        message: `昵称包含敏感词，请修改文本内容` 
      });
    }

    // 再次检查是否已注册
    let user = await OrdinaryUser.findOne({ where: { phone, is_del: 0 } });
    if (user) {
      return res.json({ code: 1, message: '该手机号已注册，请前往登录' });
    }

    // 处理密码
    const hashedPassword = await bcrypt.hash(password, 10);

    // 创建用户
    user = await OrdinaryUser.create({
      id: uuidv4(),
      phone,
      password: hashedPassword,
      nickname: nickname,
      avatar_url: '/uploads/avatars/photo.jpg', 
      status: 1,
      create_time: new Date(),
      is_del: 0
    });

    // 标记验证码已使用
    vRow.is_used = 1;
    await vRow.save();

    // 自动登录，签发 token
    const token = jwt.sign(
      { id: user.id, phone: user.phone, type: 'user' }, 
      JWT_SECRET, 
      { expiresIn: '24h' } // 改为24小时过期
    );

    return res.json({
      code: 0,
      message: '注册成功',
      data: {
        token,
        user: {
          id: user.id,
          nickname: user.nickname,
          phone: user.phone,
          avatar_url: user.avatar_url,
          type: 'user',
          has_password: true
        }
      }
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ code: 500, message: 'Server error' });
  }
};

/*
  普通用户登录接口
  - 若 type === 'code' 且用户不存在，支持使用验证码自动创建用户（自动注册）
  - 验证码登录会校验 `VerificationCode` 表中未消费且未过期的验证码（允许 purpose 为 'login' 或 'register'）
  - 密码登录会校验 bcrypt 哈希后的密码匹配
  - 登录成功会更新用户 `last_login_time`，写登录成功日志并签发 24 小时有效 JWT
  - 登录失败会写失败日志，并返回适当的错误码与信息
*/
exports.login = async (req, res) => {
  const { phone, password, code, type } = req.body;

  if (!phone) {
    return res.status(400).json({ code: 1, message: '请输入手机号' });
  }

  try {
    let user = await OrdinaryUser.findOne({ where: { phone, is_del: 0 } });
    
    // 如果是验证码登录且用户不存在 -> 自动注册
    if (!user && type === 'code') {
       if (!code) {
           return res.json({ code: 1, message: '请输入验证码' });
       }
       
       const safeCode = String(code).trim();
       const safePhone = String(phone).trim();

       // 校验验证码 
       const now = new Date();
       const vRow = await VerificationCode.findOne({
          where: {
              phone: safePhone, 
              code: safeCode, 
              // 允许 login 或 register 目的的验证码用于登录
              purpose: { [Op.or]: ['login', 'register'] }, 
              is_used: 0,
              expire_time: { [Op.gt]: now }
          }
       });
       
       if (!vRow) {
           return res.json({ code: 1, message: '验证码无效或已过期' });
       }
       
       // 执行自动注册
       user = await OrdinaryUser.create({
          id: uuidv4(),
          phone,
          nickname: `用户${phone.slice(-4)}`, // 默认昵称
          status: 1,
          create_time: new Date(),
          is_del: 0
       });
       
       // 验证码将在后续统一流程中被标记为已使用，此处不需重复标记
    }
    
    // 如果是密码登录但用户不存在
    if (!user && type !== 'code') {
      await writeLoginLog({
        userId: null,
        username: phone,
        account: phone,
        ip: req.ip,
        userAgent: req.get('User-Agent'),
        loginResult: 0,
        loginType: 1,
        failReason: '用户不存在',
      });
      return res.json({ code: 1004, message: '用户不存在，请先注册或使用验证码登录' });
    }

    if (user.status === 0) {
      await writeLoginLog({
        userId: user.id,
        username: user.nickname || user.phone,
        account: user.phone,
        ip: req.ip,
        userAgent: req.get('User-Agent'),
        loginResult: 0,
        loginType: type === 'code' ? 1 : 0,
        failReason: '账号已被禁用',
      });
      return res.json({ code: 1005, message: '账号已被禁用' });
    }

    if (type === 'code') {
      if (!code) {
        await writeLoginLog({
          userId: user.id,
          username: user.nickname || user.phone,
          account: user.phone,
          ip: req.ip,
          userAgent: req.get('User-Agent'),
          loginResult: 0,
          loginType: 1,
          failReason: '缺少验证码',
        });
        return res.json({ code: 1, message: '请输入验证码' });
      }
      
      // 格式化验证码，防止类型或空格导致的问题
      const safeCode = String(code).trim();
      const safePhone = String(phone).trim();

      // 验证验证码
      const now = new Date();
      const vRow = await VerificationCode.findOne({
        where: {
            phone: safePhone, 
            code: safeCode, 
            // 允许 'login' 或 'register' 用途
            purpose: { [Op.or]: ['login', 'register'] }, 
            is_used: 0,
            expire_time: { [Op.gt]: now }
        }
      });
      if (!vRow) {
        await writeLoginLog({
          userId: user.id,
          username: user.nickname || user.phone,
          account: user.phone,
          ip: req.ip,
          userAgent: req.get('User-Agent'),
          loginResult: 0,
          loginType: 1,
          failReason: '验证码无效或已过期',
        });
        return res.json({ code: 1002, message: '验证码无效或已过期' });
      }
      // 消耗验证码
      vRow.is_used = 1;
      await vRow.save();

    } else {
      // 密码登录
      if (!password) {
        await writeLoginLog({
          userId: user.id,
          username: user.nickname || user.phone,
          account: user.phone,
          ip: req.ip,
          userAgent: req.get('User-Agent'),
          loginResult: 0,
          loginType: 0,
          failReason: '缺少密码',
        });
        return res.json({ code: 1, message: '请输入密码' });
      }
      if (!user.password) {
        await writeLoginLog({
          userId: user.id,
          username: user.nickname || user.phone,
          account: user.phone,
          ip: req.ip,
          userAgent: req.get('User-Agent'),
          loginResult: 0,
          loginType: 0,
          failReason: '未设置密码',
        });
        return res.json({ code: 1, message: '未设置密码，请使用验证码登录' });
      }
      
      const match = await bcrypt.compare(password, user.password);
      if (!match) {
        await writeLoginLog({
          userId: user.id,
          username: user.nickname || user.phone,
          account: user.phone,
          ip: req.ip,
          userAgent: req.get('User-Agent'),
          loginResult: 0,
          loginType: 0,
          failReason: '手机号或密码错误',
        });
        return res.json({ code: 1005, message: '手机号或密码错误' });
      }
    }

    // 更新登录时间
    user.last_login_time = new Date();
    await user.save();

    // 写入登录成功日志
    try {
      await writeLoginLog({
        userId: user.id,
        username: user.nickname || user.phone,
        account: user.phone,
        ip: req.ip,
        userAgent: req.get('User-Agent'),
        loginResult: 1,
        loginType: type === 'code' ? 1 : 0,
      });
    } catch (e) {
      // 忽略
    }

    // 签发 token
    const token = jwt.sign(
      { id: user.id, phone: user.phone, type: 'user' },
      JWT_SECRET,
      { expiresIn: '24h' } // 改为24小时过期
    );

    return res.json({
      code: 0,
      message: '登录成功',
      data: {
        token,
        user: {
          id: user.id,
          nickname: user.nickname,
          phone: user.phone,
          avatar_url: user.avatar_url,
          type: 'user',
          has_password: !!user.password
        }
      }
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ code: 500, message: 'Server error' });
  }
};

// 普通用户重置密码
exports.resetPassword = async (req, res) => {
  const { phone, code, newPassword } = req.body;
  const purpose = 'reset_password';

  if (!phone || !code || !newPassword) {
    return res.status(400).json({ code: 1, message: 'Params required' });
  }

  try {
    // 1. 验证验证码
    const now = new Date();
    const vCode = await VerificationCode.findOne({
      where: {
        phone,
        code,
        purpose,
        is_used: 0,
        expire_time: { [Op.gt]: now },
      },
    });

    if (!vCode) {
      return res.json({ code: 1, message: '验证码无效或已过期' });
    }

    // 2. 查找用户
    const user = await OrdinaryUser.findOne({ where: { phone, is_del: 0 } });
    if (!user) {
      return res.json({ code: 1, message: '用户不存在' });
    }

    // 3. 更新密码
    const hashed = await bcrypt.hash(newPassword, 10);
    user.password = hashed;
    user.modify_time = new Date();
    await user.save();

    // 4. 标记验证码已使用
    vCode.is_used = 1;
    await vCode.save();

    res.json({ code: 0, message: '密码修改成功' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ code: 500, message: 'Server error' });
  }
};

/*
  管理后台账号密码登录
  - 校验账号存在并匹配密码
  - 查询账号所拥有的角色并判断是否包含允许访问后台的角色
  - 若无角色或无后台访问权限则拒绝登录
  - 登录成功返回 7 天有效的 JWT
*/
exports.adminLogin = async (req, res) => {
  const { account, password } = req.body;

  if (!account || !password) {
    return res.status(400).json({ code: 1, message: 'account and password required' });
  }

  try {
    const user = await SysUser.findOne({ where: { account, is_del: 0 } });

    if (!user) {
      await writeLoginLog({
        userId: null,
        username: account,
        account: account,
        ip: req.ip,
        userAgent: req.get('User-Agent'),
        loginResult: 0,
        loginType: 0,
        failReason: '用户不存在',
      });
      return res.status(200).json({ code: 1004, message: '用户不存在' });
    }

    const match = await bcrypt.compare(password, user.password);

    if (!match) {
      await writeLoginLog({
        userId: user.id,
        username: user.nickname || user.account,
        account: account,
        ip: req.ip,
        userAgent: req.get('User-Agent'),
        loginResult: 0,
        loginType: 0,
        failReason: '用户名或密码错误',
      });
      return res.status(200).json({ code: 1005, message: '用户名或密码错误' });
    }

    // 获取用户角色
    const userRoles = await SysUserRole.findAll({ where: { user_id: user.id } });
    if (!userRoles || userRoles.length === 0) {
      await writeLoginLog({
        userId: user.id,
        username: user.nickname || user.account,
        account: account,
        ip: req.ip,
        userAgent: req.get('User-Agent'),
        loginResult: 0,
        loginType: 0,
        failReason: '账号无角色',
      });
      return res.status(200).json({ code: 403, message: '无权访问：该账号没有任何角色' });
    }

    const roleIds = userRoles.map(ur => ur.role_id);
    const roles = await SysRole.findAll({ where: { id: roleIds } });
    const roleCodes = roles.map(r => r.role_code);

    const token = jwt.sign({ id: user.id, account: user.account, roles: roleCodes }, JWT_SECRET, {
      expiresIn: '7d',
    });

    // 写入登录成功日志
    try {
      await writeLoginLog({
        userId: user.id,
        username: user.nickname || user.account,
        account: account,
        ip: req.ip,
        userAgent: req.get('User-Agent'),
        loginResult: 1,
        loginType: 0,
      });
    } catch (e) {
      // ignore
    }

    return res.json({
      code: 0,
      message: 'ok',
      data: {
        token,
        user: {
          id: user.id,
          account: user.account,
          nickname: user.nickname,
          phone: user.phone,
          roles: roleCodes,
        },
      },
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ code: 500, message: 'internal error' });
  }
};

/*
  验证码登录入口（支持管理员与普通用户）
  当 body.purpose === 'admin_login' 时走管理员验证码登录流程，否则委托给普通用户的 `login`（并确保 type='code'）。
 */
exports.loginByCode = async (req, res) => {
  const { phone, code, purpose } = req.body;

  // 非管理员验证码登录，复用普通登录逻辑
  if (purpose !== 'admin_login') {
    // 转给普通 login，确保 type='code'
    req.body.type = 'code';
    return exports.login(req, res);
  }

  // 管理员通过验证码登录流程
  if (!phone || !code) {
    return res.status(400).json({ code: 1, message: '手机号和验证码为必填' });
  }

  try {
    const now = new Date();
    const vRow = await VerificationCode.findOne({
      where: { phone, code, purpose: 'admin_login', is_used: 0, expire_time: { [Op.gt]: now } },
    });

    if (!vRow) {
      return res.json({ code: 1002, message: '验证码无效或已过期' });
    }

    // 查管理员账号
    const user = await SysUser.findOne({ where: { phone, is_del: 0 } });
    if (!user) {
      await writeLoginLog({
        userId: null,
        username: phone,
        account: phone,
        ip: req.ip,
        userAgent: req.get('User-Agent'),
        loginResult: 0,
        loginType: 1,
        failReason: '管理员账号不存在',
      });
      return res.json({ code: 1004, message: '用户不存在' });
    }

    // 检查角色（同 adminLogin 的逻辑）
    const userRoles = await SysUserRole.findAll({ where: { user_id: user.id } });
    if (!userRoles || userRoles.length === 0) {
      await writeLoginLog({
        userId: user.id,
        username: user.nickname || user.account,
        account: user.account,
        ip: req.ip,
        userAgent: req.get('User-Agent'),
        loginResult: 0,
        loginType: 1,
        failReason: '无角色',
      });
      return res.json({ code: 403, message: '无权访问：该账号没有任何角色' });
    }

    const roleIds = userRoles.map(ur => ur.role_id);
    const roles = await SysRole.findAll({ where: { id: roleIds } });
    const roleCodes = roles.map(r => r.role_code);

    // 标记验证码已使用
    vRow.is_used = 1;
    await vRow.save();

    // 更新登录时间
    user.last_login_time = new Date();
    await user.save();

    // 签发 token
    const token = jwt.sign({ id: user.id, account: user.account, roles: roleCodes }, JWT_SECRET, {
      expiresIn: '7d',
    });

    // 写登录成功日志
    try {
      await writeLoginLog({
        userId: user.id,
        username: user.nickname || user.account,
        account: user.account,
        ip: req.ip,
        userAgent: req.get('User-Agent'),
        loginResult: 1,
        loginType: 1,
      });
    } catch (e) {}

    return res.json({
      code: 0,
      message: 'ok',
      data: {
        token,
        user: {
          id: user.id,
          account: user.account,
          nickname: user.nickname,
          phone: user.phone,
          roles: roleCodes,
        },
      },
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ code: 500, message: 'internal error' });
  }
};

/*
  在已登录状态下修改管理员密码
  验证旧密码正确后使用 bcrypt 哈希并更新密码与修改时间/修改者字段
*/
exports.updatePassword = async (req, res) => {
  const { oldPassword, newPassword } = req.body;
  const userId = req.user.id;

  if (!oldPassword || !newPassword) {
    return res.status(400).json({ code: 1, message: '请输入旧密码和新密码' });
  }

  try {
    const user = await SysUser.findByPk(userId);
    if (!user) {
      return res.status(404).json({ code: 404, message: '用户不存在' });
    }

    // 验证旧密码
    const match = await bcrypt.compare(oldPassword, user.password);
    if (!match) {
      return res.json({ code: 1, message: '旧密码错误' });
    }

    // 更新密码
    const hashed = await bcrypt.hash(newPassword, 10);
    user.password = hashed;
    user.modify_time = new Date();
    user.modify_user_id = userId;
    await user.save();

    res.json({ code: 0, message: '密码修改成功' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ code: 500, message: 'Server error' });
  }
};

/*
  管理员重置密码（找回密码）
  - 验证 `purpose = 'reset_password'` 的验证码
  - 校验传入的手机号与账号匹配后更新密码，成功后将验证码标记为已用
*/
exports.adminResetPassword = async (req, res) => {
  const { phone, code, newPassword, account } = req.body;
  const purpose = 'reset_password';

  if (!phone || !code || !newPassword || !account) {
    return res.status(400).json({ code: 1, message: 'Params required' });
  }

  try {
    // 1. 验证验证码
    const now = new Date();
    const vCode = await VerificationCode.findOne({
      where: {
        phone,
        code,
        purpose,
        is_used: 0,
        expire_time: { [Op.gt]: now },
      },
    });

    if (!vCode) {
      return res.json({ code: 1, message: '验证码无效或已过期' });
    }

    // 2. 查找用户
    const user = await SysUser.findOne({ where: { phone, account, is_del: 0 } });
    if (!user) {
      return res.json({ code: 1, message: '该手机号和账号不匹配' });
    }

    // 3. 更新密码
    const hashed = await bcrypt.hash(newPassword, 10);
    user.password = hashed;
    user.modify_time = new Date();
    await user.save();

    // 4. 标记验证码已使用
    vCode.is_used = 1;
    await vCode.save();

    res.json({ code: 0, message: '密码重置成功' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ code: 500, message: 'Server error' });
  }
};

