import { writeAudit, getClientIp } from "../utils/helpers.js";

export function auditAction(action, moduleName) {
  return (req, res, next) => {
    const originalJson = res.json.bind(res);

    res.json = function (body) {
      if (req.user && body?.success !== false) {
        writeAudit({
          userId: req.user._id,
          action,
          module: moduleName,
          details: req.auditDetails || `${action} on ${moduleName}`,
          ipAddress: getClientIp(req),
        }).catch((err) => {
          // Fire and forget; log failures silently without interrupting API response
          console.error("[Audit Error]: Failed to write audit log", err.message);
        });
      }
      return originalJson(body);
    };

    next();
  };
}