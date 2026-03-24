const HttpError = require('../utils/httpError');
const { hashPassword, verifyPassword } = require('../utils/password');
const userRepository = require('../repositories/userRepository');

const ROLE_NAME_BY_ID = {
  1: 'LEADERSHIP',
  2: 'MANAGER',
  3: 'TEAM_LEAD',
  4: 'EMPLOYEE'
};
const ALLOWED_ROLE_IDS = [1, 2, 3, 4];

async function listUsers() {
  return userRepository.getAllUsers();
}

async function login({ username, password }) {
  const normalizedUsername = String(username || '').trim();

  if (!normalizedUsername || !password) {
    throw new HttpError(400, 'username and password are required');
  }

  const user = await userRepository.findByLoginIdentifier(normalizedUsername);

  if (!user) {
    throw new HttpError(401, 'Invalid username or password');
  }

  if (!user.is_active) {
    throw new HttpError(403, 'User account is inactive');
  }

  const isValidPassword = verifyPassword(password, user.password_hash);
  if (!isValidPassword) {
    throw new HttpError(401, 'Invalid username or password');
  }

  if (!String(user.password_hash || '').startsWith('scrypt$')) {
    const upgradedHash = hashPassword(password);
    await userRepository.updatePasswordHashById(user.id, upgradedHash);
  }

  const { password_hash, ...safeUser } = user;
  return {
    ...safeUser,
    role_name: ROLE_NAME_BY_ID[safeUser.role_id] || 'UNKNOWN'
  };
}

function normalizeDepartment(value) {
  const department = String(value || '').trim().toUpperCase();
  return department || null;
}

function formatEmployeeCode(numberValue) {
  return `EMP${String(numberValue).padStart(3, '0')}`;
}

async function generateUniqueEmployeeCode() {
  let next = (await userRepository.getMaxEmployeeCodeNumber()) + 1;
  return formatEmployeeCode(next);
}

async function resolveManagerId({ roleId, department }) {
  if (roleId === 1) return null;

  if (roleId === 2) {
    const leadership = await userRepository.findAnyActiveLeadership();
    if (!leadership) {
      throw new HttpError(400, 'No active leadership user found to assign as manager');
    }
    return leadership.id;
  }

  if (!department) {
    throw new HttpError(400, 'department is required for TEAM_LEAD and EMPLOYEE roles');
  }

  if (roleId === 3) {
    const deptManager = await userRepository.findActiveManagerByDepartment(department);
    if (deptManager) return deptManager.id;

    const anyManager = await userRepository.findAnyActiveManager();
    if (!anyManager) {
      throw new HttpError(400, `No active manager found for department ${department}`);
    }
    return anyManager.id;
  }

  if (roleId === 4) {
    const teamLead = await userRepository.findActiveTeamLeadByDepartment(department);
    if (!teamLead) {
      throw new HttpError(400, `No active team lead found for department ${department}`);
    }
    return teamLead.id;
  }

  throw new HttpError(400, 'Invalid role_id');
}

async function createUser(payload) {
  const name = String(payload.name || '').trim();
  const email = String(payload.email || '').trim().toLowerCase();
  const password = String(payload.password || '');
  const roleId = Number(payload.role_id);
  const department = normalizeDepartment(payload.department);

  if (!name) throw new HttpError(400, 'name is required');
  if (!email) throw new HttpError(400, 'email is required');
  if (!password) throw new HttpError(400, 'password is required');
  if (!Number.isInteger(roleId) || !ALLOWED_ROLE_IDS.includes(roleId)) {
    throw new HttpError(400, 'role_id must be one of: 1, 2, 3, 4');
  }

  const existingEmailUser = await userRepository.findByEmail(email);
  if (existingEmailUser) {
    throw new HttpError(409, 'Email already exists');
  }

  const passwordHash = hashPassword(password);
  const managerId = await resolveManagerId({ roleId, department });

  let lastError = null;
  for (let attempt = 0; attempt < 10; attempt += 1) {
    const employeeCode = await generateUniqueEmployeeCode();

    try {
      const userId = await userRepository.createUser({
        name,
        email,
        passwordHash,
        employeeCode,
        roleId,
        managerId,
        department
      });

      const createdUser = await userRepository.findUserSafeById(userId);
      return {
        ...createdUser,
        role_name: ROLE_NAME_BY_ID[createdUser.role_id] || 'UNKNOWN'
      };
    } catch (error) {
      lastError = error;
      if (error && error.code === 'ER_DUP_ENTRY') {
        continue;
      }
      throw error;
    }
  }

  if (lastError && lastError.code === 'ER_DUP_ENTRY') {
    throw new HttpError(409, 'Could not generate a unique employee_code. Please retry.');
  }

  throw new HttpError(500, 'Failed to create user');
}

module.exports = {
  listUsers,
  login,
  createUser
};
