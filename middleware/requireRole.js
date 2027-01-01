// Opens a page only for one role. Example: router.get('/staff', requireRole('staff'), ...)
function requireRole(role) {
  return (req, res, next) => {
    if (!req.session.user) return res.redirect('/login');
    if (req.session.user.role !== role) {
      return res.status(403).render('403', { title: 'No access' });
    }
    next();
  };
}

module.exports = requireRole;
