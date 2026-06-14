export type Programme = {
  id: string;
  name: string;
  code: 'ND' | 'HND';
};

export type School = {
  id: string;
  name: string;
  code: string;
};

export type Department = {
  id: string;
  name: string;
  code: string;
  school_id: string | null;
  hod_name: string | null;
  status: 'active' | 'inactive';
  schools?: School;
};

export type Session = {
  id: string;
  name: string;
  is_current: boolean;
  created_at: string;
};

export type Level = 'ND1' | 'ND2' | 'HND1' | 'HND2';
export type Semester = 'First' | 'Second';

export type Course = {
  id: string;
  code: string;
  title: string;
  credit_units: number;
  department_id: string;
  programme_id: string;
  level: Level;
  semester: Semester;
  status: 'active' | 'inactive';
  departments?: Department;
  programmes?: Programme;
};

export type Student = {
  id: string;
  matric_number: string;
  full_name: string;
  department_id: string | null;
  programme_id: string | null;
  level: Level;
  email: string | null;
  phone: string | null;
  gender: 'Male' | 'Female' | 'Other' | null;
  admission_year: number | null;
  passport_url: string | null;
  status: 'active' | 'inactive' | 'locked';
  created_at: string;
  departments?: Department;
  programmes?: Programme;
};

export type StudentPin = {
  id: string;
  student_id: string;
  pin_hash: string;
  session_id: string | null;
  is_active: boolean;
  created_at: string;
};

export type Result = {
  id: string;
  student_id: string;
  course_id: string;
  session_id: string;
  level: Level;
  semester: Semester;
  score: number | null;
  grade: string | null;
  grade_point: number | null;
  quality_point: number | null;
  is_approved: boolean;
  is_published: boolean;
  courses?: Course;
};

export type GpaRecord = {
  id: string;
  student_id: string;
  session_id: string;
  level: Level;
  semester: Semester;
  total_credit_registered: number;
  total_credit_passed: number;
  total_quality_points: number;
  gpa: number;
  sessions?: Session;
};

export type CgpaRecord = {
  id: string;
  student_id: string;
  total_credit_units: number;
  total_quality_points: number;
  cgpa: number;
  classification: string | null;
};

export type ResultVerification = {
  id: string;
  student_id: string;
  session_id: string | null;
  level: string | null;
  semester: string | null;
  verification_number: string;
  qr_code_data: string | null;
  created_at: string;
  students?: Student;
  sessions?: Session;
};

export type TranscriptRequest = {
  id: string;
  student_id: string;
  purpose: string | null;
  delivery_address: string | null;
  status: 'pending' | 'processing' | 'completed' | 'rejected';
  admin_note: string | null;
  created_at: string;
  resolved_at: string | null;
  students?: Student;
};

export type Notification = {
  id: string;
  student_id: string | null;
  title: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'error';
  is_read: boolean;
  created_at: string;
};

export type Announcement = {
  id: string;
  title: string;
  content: string;
  is_published: boolean;
  created_at: string;
};

export type ActivityLog = {
  id: string;
  admin_email: string | null;
  action: string;
  entity_type: string | null;
  details: Record<string, unknown> | null;
  created_at: string;
};

export type LoginAttempt = {
  id: string;
  matric_number: string;
  attempted_at: string;
  success: boolean;
};

export type PinHistory = {
  id: string;
  student_id: string;
  replaced_at: string;
  reason: string | null;
};

export type StudentSession = {
  studentId: string;
  matricNumber: string;
  fullName: string;
  departmentId: string | null;
  programmeId: string | null;
  level: Level;
};
