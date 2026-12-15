export function fail(res, status, message, errors = []) {
  return res.status(status).json({ success: false, message, errors });
}
export function ok(res, data, message = "OK", status = 200) {
  return res.status(status).json({ success: true, message, data });
}
export function handleError(err, req, res, next) {
  if (res.headersSent) return next(err);
  if (err.code === 11000)
    return fail(
      res,
      409,
      err.keyPattern?.email ? "Email already registered" : "Duplicate record",
    );
  if (err.name === "VersionError")
    return fail(res, 409, "Issue changed. Reload and try again.");
  if (err.type === "entity.too.large")
    return fail(res, 413, "Request too large");
  if (err.status === 400 || ["ValidationError", "CastError"].includes(err.name))
    return fail(res, 400, "Invalid request");
  console.error("Request failed", err.name);
  return fail(res, 500, "Internal server error");
}
