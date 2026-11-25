export function sendSuccess(res, data = null, message = 'Success', statusCode = 200) {
  return res.status(statusCode).json({
    success: true,
    message,
    data
  });
}

export function sendError(res, message = 'An error occurred', statusCode = 400, details = null) {
  const payload = {
    success: false,
    error: message
  };

  if (details) {
    payload.details = details;
  }

  return res.status(statusCode).json(payload);
}
