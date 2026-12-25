const jwt = require('jsonwebtoken');

function protectAdmin(req, res, next) {
  const authorization = req.headers.authorization || '';
  const [scheme, token] = authorization.split(' ');

  if (scheme !== 'Bearer' || !token) {
    return res.status(401).json({ message: 'Admin token is required.' });
  }

  if (!process.env.JWT_SECRET) {
    return next(new Error('JWT_SECRET is not configured.'));
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    if (!decoded || decoded.role !== 'admin') {
      return res.status(401).json({ message: 'Invalid or expired admin token.' });
    }
    req.admin = decoded;
    return next();
  } catch (_error) {
    return res.status(401).json({ message: 'Invalid or expired admin token.' });
  }
}

module.exports = { protectAdmin };
