export default function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);
  let status = error.status || 500;
  let message = error.message;
  if (error.code === 11000) {
    status = 409;
    message = "This username, email, or entry already exists.";
  }
  if (error.name === "ValidationError" || error.name === "CastError") {
    status = 400;
    message = "Some fields are invalid. Please check your input.";
  }
  if (error.code === "LIMIT_FILE_SIZE") {
    status = 413;
    message = "Video must be 50 MB or smaller.";
  }
  if (error.name === "MulterError" && status === 500) {
    status = 400;
    message = "Upload one MP4 or WebM video in the video field.";
  }
  if (status >= 500) {
    console.error(error);
    message = "The server could not complete this request. Please try again.";
  }
  res.status(status).json({ message });
}
