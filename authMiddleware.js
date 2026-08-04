const jwt = require("jsonwebtoken");

function auth(req, res, next) {
  const token = req.cookies && req.cookies.token;

  if (!token) {
    return res.status(401).json({
      message: "Login First",
    });
  }

  try {
    jwt.verify(token, "mysecret");
    return next();
  } catch (error) {
    return res.status(401).json({
      message: "Invalid Token",
    });
  }
}

module.exports = auth;