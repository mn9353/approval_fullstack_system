const util = require('util');
const db = require('../db');

module.exports = util.promisify(db.query).bind(db);
