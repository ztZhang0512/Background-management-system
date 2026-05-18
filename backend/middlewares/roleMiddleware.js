// 角色校验中间件，保护管理类路由，仅允许已登录且拥有角色的用户访问
const db = require('../models');

const SysUserRole = db.SysUserRole;

module.exports = async function (req, res, next) {
  // 当前请求的用户 ID，依赖先前的认证中间件将用户信息挂载到 req.user
  const userId = req.user?.id;

  if (!userId) {
    return res.status(401).json({ code: 401, message: 'Unauthorized' });
  }

  try {
    // 从关联表查询该用户的角色记录
    const userRoles = await SysUserRole.findAll({ where: { user_id: userId } });

    if (!userRoles || userRoles.length === 0) {
      return res.status(403).json({ code: 403, message: 'Forbidden: no role' });
    }

    next();
  } catch (err) {
    // 将错误打印为中文前缀，便于日志快速定位
    console.error('角色校验中间件错误：', err);
    return res.status(500).json({ code: 500, message: 'internal error: ' + err.message });
  }
};
