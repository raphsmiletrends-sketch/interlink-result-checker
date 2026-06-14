export type GradeInfo = {
  grade: string;
  gradePoint: number;
};

export function calculateGrade(score: number): GradeInfo {
  if (score >= 75) return { grade: 'A', gradePoint: 4.0 };
  if (score >= 70) return { grade: 'AB', gradePoint: 3.5 };
  if (score >= 65) return { grade: 'B', gradePoint: 3.25 };
  if (score >= 60) return { grade: 'BC', gradePoint: 3.0 };
  if (score >= 55) return { grade: 'C', gradePoint: 2.5 };
  if (score >= 50) return { grade: 'CD', gradePoint: 2.0 };
  if (score >= 45) return { grade: 'D', gradePoint: 1.5 };
  if (score >= 40) return { grade: 'E', gradePoint: 1.0 };
  return { grade: 'F', gradePoint: 0.0 };
}

export function calculateGPA(entries: { creditUnits: number; gradePoint: number }[]): number {
  const totalQualityPoints = entries.reduce((sum, e) => sum + e.creditUnits * e.gradePoint, 0);
  const totalCredits = entries.reduce((sum, e) => sum + e.creditUnits, 0);
  if (totalCredits === 0) return 0;
  return Math.round((totalQualityPoints / totalCredits) * 100) / 100;
}

export function getClassification(cgpa: number): string {
  if (cgpa >= 3.5) return 'Distinction';
  if (cgpa >= 3.0) return 'Upper Credit';
  if (cgpa >= 2.5) return 'Lower Credit';
  if (cgpa >= 2.0) return 'Pass';
  return 'Probation';
}

export function getClassificationColor(classification: string): string {
  switch (classification) {
    case 'Distinction': return 'text-emerald-600 bg-emerald-50 border-emerald-200';
    case 'Upper Credit': return 'text-blue-600 bg-blue-50 border-blue-200';
    case 'Lower Credit': return 'text-sky-600 bg-sky-50 border-sky-200';
    case 'Pass': return 'text-amber-600 bg-amber-50 border-amber-200';
    case 'Probation': return 'text-red-600 bg-red-50 border-red-200';
    default: return 'text-gray-600 bg-gray-50 border-gray-200';
  }
}

export function getGradeColor(grade: string): string {
  switch (grade) {
    case 'A': return 'text-emerald-700 font-bold';
    case 'AB': return 'text-emerald-600 font-semibold';
    case 'B': return 'text-blue-700 font-semibold';
    case 'BC': return 'text-blue-600';
    case 'C': return 'text-amber-600';
    case 'CD': return 'text-amber-500';
    case 'D': return 'text-orange-500';
    case 'E': return 'text-orange-600';
    case 'F': return 'text-red-600 font-bold';
    default: return 'text-gray-600';
  }
}

export function generateVerificationNumber(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let result = 'IPV-';
  for (let i = 0; i < 8; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

export function generatePIN(): string {
  const digits = '0123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjklmnpqrstuvwxyz';
  let pin = '';
  for (let i = 0; i < 8; i++) {
    pin += digits.charAt(Math.floor(Math.random() * digits.length));
  }
  return pin;
}
