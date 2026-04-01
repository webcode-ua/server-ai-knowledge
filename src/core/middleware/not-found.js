const notFoundHandler = (_req, res) => {
  res.status(404).json({
    error: 'not_found',
    message: 'Route not found'
  });
};

module.exports = { notFoundHandler };
