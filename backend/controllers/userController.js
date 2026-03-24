const userService = require('../services/userService');

async function getUsers(req, res) {
  try {
    const users = await userService.listUsers();
    return res.json(users);
  } catch (error) {
    return res.status(500).json(error);
  }
}

async function login(req, res) {
  try {
    const user = await userService.login(req.body || {});
    return res.status(200).json({
      success: true,
      message: 'Login successful',
      user
    });
  } catch (error) {
    const status = error.status || 500;
    if (status === 500) {
      return res.status(500).json({
        success: false,
        message: 'Database error'
      });
    }
    return res.status(status).json({
      success: false,
      message: error.message
    });
  }
}

async function createUser(req, res) {
  try {
    const user = await userService.createUser(req.body || {});
    return res.status(201).json({
      success: true,
      message: 'User created successfully',
      user
    });
  } catch (error) {
    const status = error.status || 500;
    if (status === 500) {
      return res.status(500).json({
        success: false,
        message: 'Database error'
      });
    }
    return res.status(status).json({
      success: false,
      message: error.message
    });
  }
}

module.exports = {
  getUsers,
  login,
  createUser
};
