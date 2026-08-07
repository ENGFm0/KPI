-- ============================================================
-- إنجاز (Enjaz) — مخطط قاعدة البيانات | idempotent
-- ============================================================
CREATE OR REPLACE FUNCTION set_updated_at() RETURNS trigger AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END;
$$ LANGUAGE plpgsql;

-- المستخدمون: مدير واحد (admin) + موظفون (employee)
CREATE TABLE IF NOT EXISTS users (
  id                    BIGSERIAL PRIMARY KEY,
  username              VARCHAR(150) UNIQUE NOT NULL,
  full_name             VARCHAR(255),
  job_title             VARCHAR(150),
  password_hash         VARCHAR(255) NOT NULL,
  role                  VARCHAR(20) NOT NULL DEFAULT 'employee'
                        CHECK (role IN ('admin', 'employee')),
  must_change_password  BOOLEAN NOT NULL DEFAULT false,
  is_active             BOOLEAN NOT NULL DEFAULT true,
  last_login_at         TIMESTAMPTZ,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- المسميات الوظيفية
CREATE TABLE IF NOT EXISTS job_titles (
  id         BIGSERIAL PRIMARY KEY,
  name       VARCHAR(150) UNIQUE NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- مؤشرات الأداء
CREATE TABLE IF NOT EXISTS kpis (
  id            BIGSERIAL PRIMARY KEY,
  title         VARCHAR(255) NOT NULL,
  owner_id      BIGINT REFERENCES users(id) ON DELETE CASCADE,
  target_value  NUMERIC(14,2),
  current_value NUMERIC(14,2) NOT NULL DEFAULT 0,
  unit          VARCHAR(30),
  period        VARCHAR(20) DEFAULT 'monthly'
                CHECK (period IN ('daily','weekly','monthly','quarterly','annual')),
  created_by    BIGINT REFERENCES users(id) ON DELETE SET NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- المهام والخطط
CREATE TABLE IF NOT EXISTS tasks (
  id           BIGSERIAL PRIMARY KEY,
  title        VARCHAR(255) NOT NULL,
  kind         VARCHAR(10) NOT NULL DEFAULT 'task' CHECK (kind IN ('task','plan')),
  owner_id     BIGINT REFERENCES users(id) ON DELETE CASCADE,
  assigned_by  BIGINT REFERENCES users(id) ON DELETE SET NULL, -- من المدير إن وُجد
  kpi_id       BIGINT REFERENCES kpis(id) ON DELETE SET NULL,
  priority     VARCHAR(20) NOT NULL DEFAULT 'medium' CHECK (priority IN ('low','medium','high','critical')),
  status       VARCHAR(20) NOT NULL DEFAULT 'todo' CHECK (status IN ('todo','in_progress','done')),
  due_date     DATE,
  progress     INT NOT NULL DEFAULT 0,           -- للخطط: نسبة التقدّم 0-100
  completed_at TIMESTAMPTZ,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- رموز التحديث
CREATE TABLE IF NOT EXISTS refresh_tokens (
  id         BIGSERIAL PRIMARY KEY,
  user_id    BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash CHAR(64) NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  revoked_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_rt_hash ON refresh_tokens(token_hash);

CREATE INDEX IF NOT EXISTS idx_kpis_owner ON kpis(owner_id);
CREATE INDEX IF NOT EXISTS idx_tasks_owner ON tasks(owner_id);
CREATE INDEX IF NOT EXISTS idx_tasks_kind ON tasks(kind);

DROP TRIGGER IF EXISTS trg_users_u ON users;
CREATE TRIGGER trg_users_u BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION set_updated_at();
DROP TRIGGER IF EXISTS trg_kpis_u ON kpis;
CREATE TRIGGER trg_kpis_u BEFORE UPDATE ON kpis FOR EACH ROW EXECUTE FUNCTION set_updated_at();
DROP TRIGGER IF EXISTS trg_tasks_u ON tasks;
CREATE TRIGGER trg_tasks_u BEFORE UPDATE ON tasks FOR EACH ROW EXECUTE FUNCTION set_updated_at();
