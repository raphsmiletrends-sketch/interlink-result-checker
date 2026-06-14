
-- Enable RLS on all tables
ALTER TABLE schools ENABLE ROW LEVEL SECURITY;
ALTER TABLE departments ENABLE ROW LEVEL SECURITY;
ALTER TABLE programmes ENABLE ROW LEVEL SECURITY;
ALTER TABLE sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE students ENABLE ROW LEVEL SECURITY;
ALTER TABLE student_pins ENABLE ROW LEVEL SECURITY;
ALTER TABLE pin_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE pin_reset_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE login_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE results ENABLE ROW LEVEL SECURITY;
ALTER TABLE gpa_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE cgpa_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE result_verification ENABLE ROW LEVEL SECURITY;
ALTER TABLE transcript_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE activity_logs ENABLE ROW LEVEL SECURITY;

-- Public read-only tables (reference data)
CREATE POLICY "public_read_schools" ON schools FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "admin_all_schools" ON schools FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE POLICY "public_read_departments" ON departments FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "admin_all_departments" ON departments FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE POLICY "public_read_programmes" ON programmes FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "admin_all_programmes" ON programmes FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE POLICY "public_read_sessions" ON sessions FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "admin_all_sessions" ON sessions FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE POLICY "public_read_courses" ON courses FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "admin_all_courses" ON courses FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- Students: admins manage, anon can look up by matric for auth
CREATE POLICY "anon_read_students_for_auth" ON students FOR SELECT TO anon USING (true);
CREATE POLICY "auth_read_students" ON students FOR SELECT TO authenticated USING (true);
CREATE POLICY "admin_insert_students" ON students FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "admin_update_students" ON students FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "admin_delete_students" ON students FOR DELETE TO authenticated USING (true);

-- Student PINs: anon can read hash for verification, admin manages
CREATE POLICY "anon_read_active_pins" ON student_pins FOR SELECT TO anon USING (is_active = true);
CREATE POLICY "auth_read_pins" ON student_pins FOR SELECT TO authenticated USING (true);
CREATE POLICY "admin_insert_pins" ON student_pins FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "admin_update_pins" ON student_pins FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "admin_delete_pins" ON student_pins FOR DELETE TO authenticated USING (true);

-- Pin history: admin only
CREATE POLICY "auth_read_pin_history" ON pin_history FOR SELECT TO authenticated USING (true);
CREATE POLICY "admin_insert_pin_history" ON pin_history FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "admin_update_pin_history" ON pin_history FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "admin_delete_pin_history" ON pin_history FOR DELETE TO authenticated USING (true);

-- Login attempts: anon can insert, admin can read
CREATE POLICY "anon_insert_login_attempts" ON login_attempts FOR INSERT TO anon WITH CHECK (true);
CREATE POLICY "auth_read_login_attempts" ON login_attempts FOR SELECT TO authenticated USING (true);
CREATE POLICY "auth_insert_login_attempts" ON login_attempts FOR INSERT TO authenticated WITH CHECK (true);

-- Results: anon reads published, admin manages all
CREATE POLICY "anon_read_published_results" ON results FOR SELECT TO anon USING (is_published = true);
CREATE POLICY "auth_read_results" ON results FOR SELECT TO authenticated USING (true);
CREATE POLICY "admin_insert_results" ON results FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "admin_update_results" ON results FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "admin_delete_results" ON results FOR DELETE TO authenticated USING (true);

-- GPA Records
CREATE POLICY "anon_read_gpa" ON gpa_records FOR SELECT TO anon USING (true);
CREATE POLICY "auth_read_gpa" ON gpa_records FOR SELECT TO authenticated USING (true);
CREATE POLICY "admin_insert_gpa" ON gpa_records FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "admin_update_gpa" ON gpa_records FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "admin_delete_gpa" ON gpa_records FOR DELETE TO authenticated USING (true);

-- CGPA Records
CREATE POLICY "anon_read_cgpa" ON cgpa_records FOR SELECT TO anon USING (true);
CREATE POLICY "auth_read_cgpa" ON cgpa_records FOR SELECT TO authenticated USING (true);
CREATE POLICY "admin_insert_cgpa" ON cgpa_records FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "admin_update_cgpa" ON cgpa_records FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "admin_delete_cgpa" ON cgpa_records FOR DELETE TO authenticated USING (true);

-- Result Verification: public readable
CREATE POLICY "public_read_verification" ON result_verification FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "admin_insert_verification" ON result_verification FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "admin_update_verification" ON result_verification FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "admin_delete_verification" ON result_verification FOR DELETE TO authenticated USING (true);

-- Transcript Requests: anon can insert, admin manages
CREATE POLICY "anon_insert_transcript" ON transcript_requests FOR INSERT TO anon WITH CHECK (true);
CREATE POLICY "auth_insert_transcript" ON transcript_requests FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "anon_read_own_transcript" ON transcript_requests FOR SELECT TO anon USING (true);
CREATE POLICY "auth_read_transcript" ON transcript_requests FOR SELECT TO authenticated USING (true);
CREATE POLICY "admin_update_transcript" ON transcript_requests FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "admin_delete_transcript" ON transcript_requests FOR DELETE TO authenticated USING (true);

-- Notifications
CREATE POLICY "anon_read_notifications" ON notifications FOR SELECT TO anon USING (true);
CREATE POLICY "auth_read_notifications" ON notifications FOR SELECT TO authenticated USING (true);
CREATE POLICY "auth_insert_notifications" ON notifications FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "auth_update_notifications" ON notifications FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "admin_delete_notifications" ON notifications FOR DELETE TO authenticated USING (true);
CREATE POLICY "anon_update_notifications" ON notifications FOR UPDATE TO anon USING (true) WITH CHECK (true);

-- Announcements: public read published
CREATE POLICY "public_read_announcements" ON announcements FOR SELECT TO anon, authenticated USING (is_published = true);
CREATE POLICY "auth_all_announcements" ON announcements FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- Activity Logs: admin only
CREATE POLICY "auth_read_activity" ON activity_logs FOR SELECT TO authenticated USING (true);
CREATE POLICY "auth_insert_activity" ON activity_logs FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "anon_insert_activity" ON activity_logs FOR INSERT TO anon WITH CHECK (true);

-- Pin Reset Requests
CREATE POLICY "anon_insert_pin_reset" ON pin_reset_requests FOR INSERT TO anon WITH CHECK (true);
CREATE POLICY "auth_read_pin_reset" ON pin_reset_requests FOR SELECT TO authenticated USING (true);
CREATE POLICY "auth_update_pin_reset" ON pin_reset_requests FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "auth_delete_pin_reset" ON pin_reset_requests FOR DELETE TO authenticated USING (true);
