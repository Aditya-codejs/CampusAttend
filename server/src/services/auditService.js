const AuditLog = require('../models/AuditLog');

const logAction = async (actor, action, targetType = '', targetId = '', details = {}, req = null) => {
  try {
    const log = new AuditLog({
      actor: actor ? actor._id || actor : null,
      actorName: actor ? actor.name || 'System' : 'System',
      actorRole: actor ? actor.role || 'system' : 'system',
      action,
      targetType,
      targetId: targetId ? targetId.toString() : '',
      details,
      ipAddress: req ? (req.ip || req.connection.remoteAddress || '') : '',
      userAgent: req ? (req.headers['user-agent'] || '') : '',
      timestamp: new Date(),
    });
    await log.save();
    return log;
  } catch (err) {
    console.error('Audit log error:', err.message);
  }
};

module.exports = { logAction };
