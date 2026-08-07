'use strict';
const express = require('express');
const { query } = require('../db/pool');
const { requireAuth, requireAdmin } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/error');

const router = express.Router();
router.use(requireAuth, requireAdmin);

// ملخص أداء الفريق للمدير
router.get('/team', asyncHandler(async (req, res) => {
  const rows = (await query(`
    SELECT u.id, u.username, u.full_name, u.job_title,
      COALESCE(tk.total,0) AS total_tasks, COALESCE(tk.done,0) AS done_tasks, COALESCE(tk.overdue,0) AS overdue_tasks,
      CASE WHEN COALESCE(tk.total,0)>0 THEN ROUND(tk.done::numeric*100/tk.total,0) ELSE 0 END AS task_pct,
      COALESCE(kp.attain,0) AS kpi_attainment
    FROM users u
    LEFT JOIN (SELECT owner_id uid, COUNT(*) total, COUNT(*) FILTER (WHERE status='done') done,
                      COUNT(*) FILTER (WHERE status<>'done' AND due_date IS NOT NULL AND due_date<CURRENT_DATE) overdue
                 FROM tasks GROUP BY owner_id) tk ON tk.uid=u.id
    LEFT JOIN (SELECT owner_id uid, ROUND(AVG(CASE WHEN target_value>0 THEN LEAST(current_value/target_value*100,100) END)::numeric,0) attain
                 FROM kpis GROUP BY owner_id) kp ON kp.uid=u.id
    WHERE u.role='employee' AND u.is_active
    ORDER BY task_pct DESC`)).rows;
  const totals = (await query(`
    SELECT (SELECT COUNT(*)::int FROM users WHERE role='employee' AND is_active) AS employees,
           (SELECT COUNT(*)::int FROM kpis) AS kpis,
           (SELECT COUNT(*)::int FROM tasks WHERE status='done') AS tasks_done,
           (SELECT COUNT(*)::int FROM tasks WHERE status<>'done' AND due_date IS NOT NULL AND due_date<CURRENT_DATE) AS at_risk`)).rows[0];
  res.json({ members: rows, totals });
}));

module.exports = router;
