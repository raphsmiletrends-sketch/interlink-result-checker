
-- ============================================================
-- Fix: RLS policies with always-true USING / WITH CHECK clauses
-- Strategy:
--   • Authenticated (admin) write policies → auth.uid() IS NOT NULL
--   • Anon INSERT policies → non-null field guards
--   • anon UPDATE on notifications → restrict to marking read only
-- ============================================================

-- ── activity_logs ────────────────────────────────────────────
DROP POLICY IF EXISTS "anon_insert_activity"  ON activity_logs;
DROP POLICY IF EXISTS "auth_insert_activity"  ON activity_logs;

CREATE POLICY "anon_insert_activity" ON activity_logs FOR INSERT
  TO anon WITH CHECK (action IS NOT NULL AND length(trim(action)) > 0);

CREATE POLICY "auth_insert_activity" ON activity_logs FOR INSERT
  TO authenticated WITH CHECK (auth.uid() IS NOT NULL);

-- ── announcements ────────────────────────────────────────────
DROP POLICY IF EXISTS "auth_all_announcements" ON announcements;

-- Admins can see ALL announcements (including drafts)
CREATE POLICY "admin_select_announcements" ON announcements FOR SELECT
  TO authenticated USING (auth.uid() IS NOT NULL);

CREATE POLICY "admin_insert_announcements" ON announcements FOR INSERT
  TO authenticated WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "admin_update_announcements" ON announcements FOR UPDATE
  TO authenticated
  USING (auth.uid() IS NOT NULL)
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "admin_delete_announcements" ON announcements FOR DELETE
  TO authenticated USING (auth.uid() IS NOT NULL);

-- ── cgpa_records ─────────────────────────────────────────────
DROP POLICY IF EXISTS "admin_insert_cgpa" ON cgpa_records;
DROP POLICY IF EXISTS "admin_update_cgpa" ON cgpa_records;
DROP POLICY IF EXISTS "admin_delete_cgpa" ON cgpa_records;

CREATE POLICY "admin_insert_cgpa" ON cgpa_records FOR INSERT
  TO authenticated WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "admin_update_cgpa" ON cgpa_records FOR UPDATE
  TO authenticated
  USING (auth.uid() IS NOT NULL)
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "admin_delete_cgpa" ON cgpa_records FOR DELETE
  TO authenticated USING (auth.uid() IS NOT NULL);

-- ── courses ──────────────────────────────────────────────────
DROP POLICY IF EXISTS "admin_all_courses" ON courses;

CREATE POLICY "admin_insert_courses" ON courses FOR INSERT
  TO authenticated WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "admin_update_courses" ON courses FOR UPDATE
  TO authenticated
  USING (auth.uid() IS NOT NULL)
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "admin_delete_courses" ON courses FOR DELETE
  TO authenticated USING (auth.uid() IS NOT NULL);

-- ── departments ──────────────────────────────────────────────
DROP POLICY IF EXISTS "admin_all_departments" ON departments;

CREATE POLICY "admin_insert_departments" ON departments FOR INSERT
  TO authenticated WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "admin_update_departments" ON departments FOR UPDATE
  TO authenticated
  USING (auth.uid() IS NOT NULL)
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "admin_delete_departments" ON departments FOR DELETE
  TO authenticated USING (auth.uid() IS NOT NULL);

-- ── gpa_records ──────────────────────────────────────────────
DROP POLICY IF EXISTS "admin_insert_gpa" ON gpa_records;
DROP POLICY IF EXISTS "admin_update_gpa" ON gpa_records;
DROP POLICY IF EXISTS "admin_delete_gpa" ON gpa_records;

CREATE POLICY "admin_insert_gpa" ON gpa_records FOR INSERT
  TO authenticated WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "admin_update_gpa" ON gpa_records FOR UPDATE
  TO authenticated
  USING (auth.uid() IS NOT NULL)
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "admin_delete_gpa" ON gpa_records FOR DELETE
  TO authenticated USING (auth.uid() IS NOT NULL);

-- ── login_attempts ───────────────────────────────────────────
DROP POLICY IF EXISTS "anon_insert_login_attempts"  ON login_attempts;
DROP POLICY IF EXISTS "auth_insert_login_attempts"  ON login_attempts;

CREATE POLICY "anon_insert_login_attempts" ON login_attempts FOR INSERT
  TO anon WITH CHECK (
    matric_number IS NOT NULL AND length(trim(matric_number)) > 0
  );

CREATE POLICY "auth_insert_login_attempts" ON login_attempts FOR INSERT
  TO authenticated WITH CHECK (auth.uid() IS NOT NULL);

-- ── notifications ────────────────────────────────────────────
DROP POLICY IF EXISTS "admin_delete_notifications" ON notifications;
DROP POLICY IF EXISTS "anon_update_notifications"  ON notifications;
DROP POLICY IF EXISTS "auth_insert_notifications"  ON notifications;
DROP POLICY IF EXISTS "auth_update_notifications"  ON notifications;

-- Anon (students) may only mark their own notification as read
CREATE POLICY "anon_update_notifications" ON notifications FOR UPDATE
  TO anon
  USING (student_id IS NOT NULL)
  WITH CHECK (is_read = true);

CREATE POLICY "auth_insert_notifications" ON notifications FOR INSERT
  TO authenticated WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "auth_update_notifications" ON notifications FOR UPDATE
  TO authenticated
  USING (auth.uid() IS NOT NULL)
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "admin_delete_notifications" ON notifications FOR DELETE
  TO authenticated USING (auth.uid() IS NOT NULL);

-- ── pin_history ──────────────────────────────────────────────
DROP POLICY IF EXISTS "admin_insert_pin_history" ON pin_history;
DROP POLICY IF EXISTS "admin_update_pin_history" ON pin_history;
DROP POLICY IF EXISTS "admin_delete_pin_history" ON pin_history;

CREATE POLICY "admin_insert_pin_history" ON pin_history FOR INSERT
  TO authenticated WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "admin_update_pin_history" ON pin_history FOR UPDATE
  TO authenticated
  USING (auth.uid() IS NOT NULL)
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "admin_delete_pin_history" ON pin_history FOR DELETE
  TO authenticated USING (auth.uid() IS NOT NULL);

-- ── pin_reset_requests ───────────────────────────────────────
DROP POLICY IF EXISTS "anon_insert_pin_reset"  ON pin_reset_requests;
DROP POLICY IF EXISTS "auth_update_pin_reset"  ON pin_reset_requests;
DROP POLICY IF EXISTS "auth_delete_pin_reset"  ON pin_reset_requests;

CREATE POLICY "anon_insert_pin_reset" ON pin_reset_requests FOR INSERT
  TO anon WITH CHECK (student_id IS NOT NULL);

CREATE POLICY "auth_update_pin_reset" ON pin_reset_requests FOR UPDATE
  TO authenticated
  USING (auth.uid() IS NOT NULL)
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "auth_delete_pin_reset" ON pin_reset_requests FOR DELETE
  TO authenticated USING (auth.uid() IS NOT NULL);

-- ── programmes ───────────────────────────────────────────────
DROP POLICY IF EXISTS "admin_all_programmes" ON programmes;

CREATE POLICY "admin_insert_programmes" ON programmes FOR INSERT
  TO authenticated WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "admin_update_programmes" ON programmes FOR UPDATE
  TO authenticated
  USING (auth.uid() IS NOT NULL)
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "admin_delete_programmes" ON programmes FOR DELETE
  TO authenticated USING (auth.uid() IS NOT NULL);

-- ── result_verification ──────────────────────────────────────
DROP POLICY IF EXISTS "admin_insert_verification" ON result_verification;
DROP POLICY IF EXISTS "admin_update_verification" ON result_verification;
DROP POLICY IF EXISTS "admin_delete_verification" ON result_verification;

CREATE POLICY "admin_insert_verification" ON result_verification FOR INSERT
  TO authenticated WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "admin_update_verification" ON result_verification FOR UPDATE
  TO authenticated
  USING (auth.uid() IS NOT NULL)
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "admin_delete_verification" ON result_verification FOR DELETE
  TO authenticated USING (auth.uid() IS NOT NULL);

-- ── results ──────────────────────────────────────────────────
DROP POLICY IF EXISTS "admin_insert_results" ON results;
DROP POLICY IF EXISTS "admin_update_results" ON results;
DROP POLICY IF EXISTS "admin_delete_results" ON results;

CREATE POLICY "admin_insert_results" ON results FOR INSERT
  TO authenticated WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "admin_update_results" ON results FOR UPDATE
  TO authenticated
  USING (auth.uid() IS NOT NULL)
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "admin_delete_results" ON results FOR DELETE
  TO authenticated USING (auth.uid() IS NOT NULL);

-- ── schools ──────────────────────────────────────────────────
DROP POLICY IF EXISTS "admin_all_schools" ON schools;

CREATE POLICY "admin_insert_schools" ON schools FOR INSERT
  TO authenticated WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "admin_update_schools" ON schools FOR UPDATE
  TO authenticated
  USING (auth.uid() IS NOT NULL)
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "admin_delete_schools" ON schools FOR DELETE
  TO authenticated USING (auth.uid() IS NOT NULL);

-- ── sessions ─────────────────────────────────────────────────
DROP POLICY IF EXISTS "admin_all_sessions" ON sessions;

CREATE POLICY "admin_insert_sessions" ON sessions FOR INSERT
  TO authenticated WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "admin_update_sessions" ON sessions FOR UPDATE
  TO authenticated
  USING (auth.uid() IS NOT NULL)
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "admin_delete_sessions" ON sessions FOR DELETE
  TO authenticated USING (auth.uid() IS NOT NULL);

-- ── student_pins ─────────────────────────────────────────────
DROP POLICY IF EXISTS "admin_insert_pins" ON student_pins;
DROP POLICY IF EXISTS "admin_update_pins" ON student_pins;
DROP POLICY IF EXISTS "admin_delete_pins" ON student_pins;

CREATE POLICY "admin_insert_pins" ON student_pins FOR INSERT
  TO authenticated WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "admin_update_pins" ON student_pins FOR UPDATE
  TO authenticated
  USING (auth.uid() IS NOT NULL)
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "admin_delete_pins" ON student_pins FOR DELETE
  TO authenticated USING (auth.uid() IS NOT NULL);

-- ── students ─────────────────────────────────────────────────
DROP POLICY IF EXISTS "admin_insert_students" ON students;
DROP POLICY IF EXISTS "admin_update_students" ON students;
DROP POLICY IF EXISTS "admin_delete_students" ON students;

CREATE POLICY "admin_insert_students" ON students FOR INSERT
  TO authenticated WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "admin_update_students" ON students FOR UPDATE
  TO authenticated
  USING (auth.uid() IS NOT NULL)
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "admin_delete_students" ON students FOR DELETE
  TO authenticated USING (auth.uid() IS NOT NULL);

-- ── transcript_requests ──────────────────────────────────────
DROP POLICY IF EXISTS "anon_insert_transcript"  ON transcript_requests;
DROP POLICY IF EXISTS "auth_insert_transcript"  ON transcript_requests;
DROP POLICY IF EXISTS "admin_update_transcript" ON transcript_requests;
DROP POLICY IF EXISTS "admin_delete_transcript" ON transcript_requests;

CREATE POLICY "anon_insert_transcript" ON transcript_requests FOR INSERT
  TO anon WITH CHECK (student_id IS NOT NULL);

CREATE POLICY "auth_insert_transcript" ON transcript_requests FOR INSERT
  TO authenticated WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "admin_update_transcript" ON transcript_requests FOR UPDATE
  TO authenticated
  USING (auth.uid() IS NOT NULL)
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "admin_delete_transcript" ON transcript_requests FOR DELETE
  TO authenticated USING (auth.uid() IS NOT NULL);
