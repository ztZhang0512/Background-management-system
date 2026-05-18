const jwt = require('jsonwebtoken');
const JWT_SECRET = process.env.JWT_SECRET;

/*
  JWT 验证中间件
  - 从请求头 Authorization 中读取 Bearer token
  - 使用 JWT_SECRET 验证 token，验证通过则将解析后的载荷赋值到 req.user，并继续执行下一个中间件
  - 当 token 缺失、格式不对或验证失败时，直接返回 401 响应，不会调用 next()
*/

module.exports = function (req, res, next) {
  // 从请求头读取 Authorization，期望格式为：Bearer <token>
  const auth = req.headers.authorization;

  if (!auth) {
    return res.status(401).json({ code: 401, message: 'Unauthorized' });
  }

  const parts = auth.split(' ');

  // 校验基本格式：两部分且以 Bearer 开头
  if (parts.length !== 2 || parts[0] !== 'Bearer') {
    return res.status(401).json({ code: 401, message: 'Invalid token format' });
  }

  const token = parts[1];

  try {
    // 验证并解码 token，将解码后的 payload 挂载到 req.user
    const payload = jwt.verify(token, JWT_SECRET);
    req.user = payload;
    next();
  } catch (err) {
    // token 无效或过期
    return res.status(401).json({ code: 401, message: 'Token invalid or expired' });
  }
};
