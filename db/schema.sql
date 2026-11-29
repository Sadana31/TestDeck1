CREATE TABLE IF NOT EXISTS test_cases (
  id              SERIAL PRIMARY KEY,
  tc_code         TEXT GENERATED ALWAYS AS ('TC-' || lpad(id::text, 4, '0')) STORED,
  description     TEXT NOT NULL,
  module          TEXT NOT NULL DEFAULT '',
  application     TEXT NOT NULL DEFAULT '',
  steps           JSONB NOT NULL DEFAULT '[]',
  expected_result TEXT NOT NULL DEFAULT '',
  status          TEXT NOT NULL DEFAULT 'Draft' CHECK (status IN ('Draft','In Review','Reviewed')),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS sprints (
  id         SERIAL PRIMARY KEY,
  name       TEXT NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS sprint_test_cases (
  sprint_id    INT NOT NULL REFERENCES sprints(id) ON DELETE CASCADE,
  test_case_id INT NOT NULL REFERENCES test_cases(id) ON DELETE RESTRICT,
  PRIMARY KEY (sprint_id, test_case_id)
);

CREATE TABLE IF NOT EXISTS cycles (
  id         SERIAL PRIMARY KEY,
  sprint_id  INT NOT NULL REFERENCES sprints(id) ON DELETE CASCADE,
  cycle_no   INT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (sprint_id, cycle_no)
);

CREATE TABLE IF NOT EXISTS results (
  id            SERIAL PRIMARY KEY,
  cycle_id      INT NOT NULL REFERENCES cycles(id) ON DELETE CASCADE,
  test_case_id  INT NOT NULL REFERENCES test_cases(id) ON DELETE RESTRICT,
  status        TEXT NOT NULL DEFAULT 'Not Run' CHECK (status IN ('Not Run','Running','Pass','Fail','Blocked')),
  actual_result TEXT NOT NULL DEFAULT '',
  executed_by   TEXT NOT NULL DEFAULT '',
  started_at    TIMESTAMPTZ,
  finished_at   TIMESTAMPTZ,
  UNIQUE (cycle_id, test_case_id)
);

CREATE TABLE IF NOT EXISTS attachments (
  id           SERIAL PRIMARY KEY,
  test_case_id INT REFERENCES test_cases(id) ON DELETE CASCADE,
  result_id    INT REFERENCES results(id) ON DELETE CASCADE,
  file_name    TEXT NOT NULL,
  stored_name  TEXT NOT NULL,
  mime_type    TEXT NOT NULL,
  size_bytes   INT NOT NULL,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (num_nonnulls(test_case_id, result_id) = 1)
);
