export interface Activity {
  id: string;
  title: string;
  startTime: string; // HH:mm
  endTime: string;   // HH:mm
  voiceText: string;
  color: string;
  icon?: string;
  order: number;
  enabled: boolean;
}

export interface Emergency {
  active: boolean;
  message: string;
  updatedAt: any;
}

export interface Schedule {
  date: string; // YYYY-MM-DD
  classId: string;
  activities: Activity[];
  emergency?: Emergency;
  settings?: {
    voiceEnabled: boolean;
    fiveMinAlertEnabled: boolean;
  };
  updatedAt?: any;
  updatedBy?: string;
}

export const TIME_SLOTS = [
  { label: '1교시', start: '09:00', end: '09:40' },
  { label: '2교시', start: '09:50', end: '10:30' },
  { label: '3교시', start: '10:40', end: '11:20' },
  { label: '4교시', start: '11:30', end: '12:10' },
  { label: '점심시간', start: '12:10', end: '13:10' },
  { label: '5교시', start: '13:10', end: '13:50' },
  { label: '6교시', start: '14:00', end: '14:40' },
  { label: '7교시', start: '14:40', end: '15:20' },
  { label: '방과후', start: '15:30', end: '16:30' },
];

export const DAYS = ['월', '화', '수', '목', '금'];

export const DEFAULT_COLORS = {
  KOREAN: '#FFF7CC', // 연노랑
  MATH: '#DFF4FF',   // 연하늘
  PE: '#DFFFE8',     // 연민트
  LUNCH: '#FFEDD5',  // 연주황
  DEFAULT: '#F8FAFC', // 기본
};

export const SUBJECT_COLORS: Record<string, string> = {
  '국어': DEFAULT_COLORS.KOREAN,
  '수학': DEFAULT_COLORS.MATH,
  '체육': DEFAULT_COLORS.PE,
  '점심시간': DEFAULT_COLORS.LUNCH,
};

