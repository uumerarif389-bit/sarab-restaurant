function emitDashboardUpdate(req, type) {
  const io = req.app.get('io');

  if (!io) {
    throw new Error('Socket.IO is not available on the application.');
  }

  io.to('admin-dashboard').emit('dashboard:update', { type });
}

module.exports = emitDashboardUpdate;
