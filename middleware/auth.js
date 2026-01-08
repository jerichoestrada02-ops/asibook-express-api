const jwt = require("jsonwebtoken");
const User = require("../models/User");

module.exports = async function auth(req, res, next) {
  try {
    const header = req.headers.authorization || "";
    const [type, token] = header.split(" ");

    if (type !== "Bearer" || !token) {
      return res.status(401).json({ message: "Missing or invalid Authorization header." });
    }

    const payload = jwt.verify(token, process.env.JWT_SECRET);

    // attach user info
    req.user = { id: payload.id, role: payload.role, email: payload.email };

    // optional: verify user still exists in DB
    const exists = await User.findById(payload.id).select("_id role email");
    if (!exists) return res.status(401).json({ message: "User not found." });

    // keep role consistent with DB if you want
    req.user.role = exists.role;

    next();
  } catch (err) {
    console.error("AUTH MIDDLEWARE ERROR:", err);
    return res.status(401).json({ message: "Unauthorized." });
  }
};
