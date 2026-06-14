
-- Schools/Faculties
CREATE TABLE schools (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  code text NOT NULL UNIQUE,
  created_at timestamptz DEFAULT now()
);

-- Departments
CREATE TABLE departments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  code text NOT NULL UNIQUE,
  school_id uuid REFERENCES schools(id) ON DELETE SET NULL,
  hod_name text,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active','inactive')),
  created_at timestamptz DEFAULT now()
);

-- Programmes
CREATE TABLE programmes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  code text NOT NULL UNIQUE CHECK (code IN ('ND','HND')),
  created_at timestamptz DEFAULT now()
);

-- Sessions
CREATE TABLE sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  is_current boolean NOT NULL DEFAULT false,
  created_at timestamptz DEFAULT now()
);

-- Courses
CREATE TABLE courses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL,
  title text NOT NULL,
  credit_units integer NOT NULL DEFAULT 1 CHECK (credit_units > 0),
  department_id uuid REFERENCES departments(id) ON DELETE CASCADE,
  programme_id uuid REFERENCES programmes(id) ON DELETE CASCADE,
  level text NOT NULL CHECK (level IN ('ND1','ND2','HND1','HND2')),
  semester text NOT NULL CHECK (semester IN ('First','Second')),
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active','inactive')),
  created_at timestamptz DEFAULT now(),
  UNIQUE(code, department_id, level, semester)
);

-- Students
CREATE TABLE students (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  matric_number text NOT NULL UNIQUE,
  full_name text NOT NULL,
  department_id uuid REFERENCES departments(id) ON DELETE SET NULL,
  programme_id uuid REFERENCES programmes(id) ON DELETE SET NULL,
  level text NOT NULL CHECK (level IN ('ND1','ND2','HND1','HND2')),
  email text,
  phone text,
  gender text CHECK (gender IN ('Male','Female','Other')),
  admission_year integer,
  passport_url text,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active','inactive','locked')),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Student PINs
CREATE TABLE student_pins (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  pin_hash text NOT NULL,
  session_id uuid REFERENCES sessions(id) ON DELETE SET NULL,
  is_active boolean NOT NULL DEFAULT true,
  created_by uuid,
  created_at timestamptz DEFAULT now()
);

-- PIN History
CREATE TABLE pin_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  pin_hash text NOT NULL,
  replaced_at timestamptz DEFAULT now(),
  replaced_by uuid,
  reason text
);

-- PIN Reset Requests
CREATE TABLE pin_reset_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')),
  note text,
  created_at timestamptz DEFAULT now(),
  resolved_at timestamptz,
  resolved_by uuid
);

-- Login Attempts
CREATE TABLE login_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  matric_number text NOT NULL,
  attempted_at timestamptz DEFAULT now(),
  success boolean NOT NULL DEFAULT false,
  ip_address text
);

-- Results
CREATE TABLE results (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  course_id uuid NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  session_id uuid NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  level text NOT NULL CHECK (level IN ('ND1','ND2','HND1','HND2')),
  semester text NOT NULL CHECK (semester IN ('First','Second')),
  score numeric(5,2) CHECK (score >= 0 AND score <= 100),
  grade text,
  grade_point numeric(4,2),
  quality_point numeric(6,2),
  is_approved boolean NOT NULL DEFAULT false,
  is_published boolean NOT NULL DEFAULT false,
  created_by uuid,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(student_id, course_id, session_id)
);

-- GPA Records
CREATE TABLE gpa_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  session_id uuid NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  level text NOT NULL CHECK (level IN ('ND1','ND2','HND1','HND2')),
  semester text NOT NULL CHECK (semester IN ('First','Second')),
  total_credit_registered integer NOT NULL DEFAULT 0,
  total_credit_passed integer NOT NULL DEFAULT 0,
  total_quality_points numeric(8,2) NOT NULL DEFAULT 0,
  gpa numeric(4,2) NOT NULL DEFAULT 0,
  updated_at timestamptz DEFAULT now(),
  UNIQUE(student_id, session_id, level, semester)
);

-- CGPA Records
CREATE TABLE cgpa_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES students(id) ON DELETE CASCADE UNIQUE,
  total_credit_units integer NOT NULL DEFAULT 0,
  total_quality_points numeric(10,2) NOT NULL DEFAULT 0,
  cgpa numeric(4,2) NOT NULL DEFAULT 0,
  classification text,
  updated_at timestamptz DEFAULT now()
);

-- Result Verification
CREATE TABLE result_verification (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  session_id uuid REFERENCES sessions(id) ON DELETE SET NULL,
  level text,
  semester text,
  verification_number text NOT NULL UNIQUE DEFAULT upper(substring(gen_random_uuid()::text from 1 for 8)),
  qr_code_data text,
  created_at timestamptz DEFAULT now()
);

-- Transcript Requests
CREATE TABLE transcript_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  purpose text,
  delivery_address text,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','processing','completed','rejected')),
  admin_note text,
  created_at timestamptz DEFAULT now(),
  resolved_at timestamptz,
  resolved_by uuid
);

-- Notifications
CREATE TABLE notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid REFERENCES students(id) ON DELETE CASCADE,
  title text NOT NULL,
  message text NOT NULL,
  type text DEFAULT 'info' CHECK (type IN ('info','success','warning','error')),
  is_read boolean NOT NULL DEFAULT false,
  created_at timestamptz DEFAULT now()
);

-- Announcements
CREATE TABLE announcements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  content text NOT NULL,
  is_published boolean NOT NULL DEFAULT false,
  created_by uuid,
  created_at timestamptz DEFAULT now()
);

-- Activity Logs
CREATE TABLE activity_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id uuid,
  admin_email text,
  action text NOT NULL,
  entity_type text,
  entity_id uuid,
  details jsonb,
  created_at timestamptz DEFAULT now()
);
