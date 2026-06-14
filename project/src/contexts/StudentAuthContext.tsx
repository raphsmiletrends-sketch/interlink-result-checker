import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { StudentSession } from '../types';

type StudentAuthContextType = {
  session: StudentSession | null;
  setSession: (s: StudentSession | null) => void;
  logout: () => void;
};

const StudentAuthContext = createContext<StudentAuthContextType | null>(null);

const SESSION_KEY = 'ip_student_session';

export function StudentAuthProvider({ children }: { children: ReactNode }) {
  const [session, setSessionState] = useState<StudentSession | null>(() => {
    try {
      const stored = sessionStorage.getItem(SESSION_KEY);
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  });

  const setSession = (s: StudentSession | null) => {
    setSessionState(s);
    if (s) {
      sessionStorage.setItem(SESSION_KEY, JSON.stringify(s));
    } else {
      sessionStorage.removeItem(SESSION_KEY);
    }
  };

  const logout = () => setSession(null);

  return (
    <StudentAuthContext.Provider value={{ session, setSession, logout }}>
      {children}
    </StudentAuthContext.Provider>
  );
}

export function useStudentAuth() {
  const ctx = useContext(StudentAuthContext);
  if (!ctx) throw new Error('useStudentAuth must be used within StudentAuthProvider');
  return ctx;
}
