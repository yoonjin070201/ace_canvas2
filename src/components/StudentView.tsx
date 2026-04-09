import React, { useEffect, useState, useMemo } from 'react';
import { format, differenceInSeconds } from 'date-fns';
import { doc, onSnapshot } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '@/src/lib/firebase';
import { Activity, TIME_SLOTS, DAYS, SUBJECT_COLORS, DEFAULT_COLORS } from '@/src/types';
import { Badge } from '@/components/ui/badge';
import { motion, AnimatePresence } from 'motion/react';
import { Volume2, Clock, ArrowRight, AlertTriangle, Sparkles } from 'lucide-react';

interface StudentViewProps {
  studentInfo: { class: string; number: string; name: string } | null;
}

export const StudentView: React.FC<StudentViewProps> = ({ studentInfo }) => {
  const [weeklyData, setWeeklyData] = useState<any>(null);
  const [settings, setSettings] = useState({ voiceEnabled: true, fiveMinAlertEnabled: true });
  const [error, setError] = useState<string | null>(null);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [lastAnnouncedId, setLastAnnouncedId] = useState<string | null>(null);
  const [hasShownFiveMinAlert, setHasShownFiveMinAlert] = useState<string | null>(null);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [transitionActivity, setTransitionActivity] = useState<Activity | null>(null);
  const [showFiveMinAlert, setShowFiveMinAlert] = useState(false);

  // Update clock every second
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Listen to weekly schedule and settings
  useEffect(() => {
    const today = new Date().toISOString().split('T')[0];
    const schedulePath = `schedules/${today}`;
    
    let unsubscribeSettings: (() => void) | null = null;

    const unsubscribeSchedule = onSnapshot(
      doc(db, schedulePath),
      (docSnap) => {
        if (docSnap.exists()) {
          const data = docSnap.data();
          setWeeklyData(data);
          setError(null);

          // If we have a teacherId, listen to their settings
          if (data.teacherId && !unsubscribeSettings) {
            const settingsPath = `display_settings/${data.teacherId}`;
            unsubscribeSettings = onSnapshot(
              doc(db, settingsPath),
              (settingsSnap) => {
                if (settingsSnap.exists()) {
                  setSettings(settingsSnap.data() as any);
                }
              },
              (err) => console.error('Settings load error:', err)
            );
          }
        } else {
          setWeeklyData(null);
          setError('등록된 시간표가 없습니다.');
        }
      },
      (err) => {
        console.error('Schedule load error:', err);
        setError('데이터를 불러오지 못했어요. Firebase Firestore 설정 또는 권한을 확인해주세요.');
      }
    );

    return () => {
      unsubscribeSchedule();
      if (unsubscribeSettings) unsubscribeSettings();
    };
  }, []);

  const activities = useMemo(() => {
    if (!weeklyData || !weeklyData.timetable) return [];
    
    const dayMap = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
    const todayKey = dayMap[currentTime.getDay()];
    
    if (todayKey === "sunday" || todayKey === "saturday") return []; // Weekend
    
    const timetable = weeklyData.timetable;
    const result: Activity[] = [];
    
    // We iterate through TIME_SLOTS to maintain order
    TIME_SLOTS.forEach((slot, idx) => {
      const data = timetable[slot.label];
      if (data) {
        const title = data[todayKey];
        if (title) {
          let color = DEFAULT_COLORS.DEFAULT;
          for (const [subject, c] of Object.entries(SUBJECT_COLORS)) {
            if (title.includes(subject)) color = c;
          }
          
          // Custom colors are stored by Day-SlotIndex in the teacher dashboard
          // But here we need to map the Korean day name back
          const dayName = DAYS[currentTime.getDay() - 1];
          if (weeklyData.colors?.[`${dayName}-${idx}`]) {
            color = weeklyData.colors[`${dayName}-${idx}`];
          }

          result.push({
            id: `${todayKey}-${idx}`,
            title,
            startTime: data.start || slot.start,
            endTime: data.end || slot.end,
            voiceText: `${title} 시간이 시작되었습니다.`,
            color,
            order: idx,
            enabled: true
          });
        }
      }
    });
    return result;
  }, [weeklyData, currentTime]);

  const { currentActivity, nextActivity, status } = useMemo(() => {
    if (activities.length === 0) {
      return { currentActivity: null, nextActivity: null, status: 'no-schedule' };
    }

    const nowStr = format(currentTime, 'HH:mm');
    const firstActivity = activities[0];
    const lastActivity = activities[activities.length - 1];

    if (nowStr < firstActivity.startTime) {
      return { currentActivity: null, nextActivity: firstActivity, status: 'before-start' };
    }

    if (nowStr >= lastActivity.endTime) {
      return { currentActivity: null, nextActivity: null, status: 'after-end' };
    }

    let current: Activity | null = null;
    let next: Activity | null = null;

    for (let i = 0; i < activities.length; i++) {
      const act = activities[i];
      if (nowStr >= act.startTime && nowStr < act.endTime) {
        current = act;
        next = activities[i + 1] || null;
        break;
      }
      if (i < activities.length - 1 && nowStr >= act.endTime && nowStr < activities[i+1].startTime) {
        return { currentActivity: null, nextActivity: activities[i+1], status: 'between' };
      }
    }

    return { currentActivity: current, nextActivity: next, status: 'ongoing' };
  }, [activities, currentTime]);

  useEffect(() => {
    if (currentActivity && currentActivity.id !== lastAnnouncedId) {
      // Only show transition overlay if this is a change from a previous activity
      // This prevents the "Activity Ended" screen from showing on initial load/refresh
      if (lastAnnouncedId !== null) {
        setTransitionActivity(currentActivity);
        setIsTransitioning(true);
        setTimeout(() => setIsTransitioning(false), 3000);
      }

      if (settings.voiceEnabled !== false) {
        announce(currentActivity.voiceText || `${currentActivity.title} 시간이 시작되었습니다.`);
      }
      setLastAnnouncedId(currentActivity.id);
    }
  }, [currentActivity, lastAnnouncedId, settings]);

  const announce = (text: string) => {
    if ('speechSynthesis' in window) {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'ko-KR';
      window.speechSynthesis.speak(utterance);
    }
  };

  const getRemainingSeconds = () => {
    if (!currentActivity) return 0;
    const now = currentTime;
    const [endH, endM] = currentActivity.endTime.split(':').map(Number);
    const endTime = new Date(now);
    endTime.setHours(endH, endM, 0, 0);
    return Math.max(0, differenceInSeconds(endTime, now));
  };

  const getRemainingTimeText = () => {
    const diff = getRemainingSeconds();
    if (diff <= 0) return "0분 0초";
    const m = Math.floor(diff / 60);
    const s = diff % 60;
    return `${m}분 ${s}초`;
  };

  const getProgress = () => {
    if (!currentActivity) return 0;
    const now = currentTime;
    const [startH, startM] = currentActivity.startTime.split(':').map(Number);
    const [endH, endM] = currentActivity.endTime.split(':').map(Number);
    
    const startTime = new Date(now);
    startTime.setHours(startH, startM, 0, 0);
    const endTime = new Date(now);
    endTime.setHours(endH, endM, 0, 0);
    
    const total = differenceInSeconds(endTime, startTime);
    const elapsed = differenceInSeconds(now, startTime);
    
    // User wants: 100% at start, 0% at end
    return Math.min(100, Math.max(0, ((total - elapsed) / total) * 100));
  };

  useEffect(() => {
    if (!currentActivity || settings.fiveMinAlertEnabled === false) {
      setShowFiveMinAlert(false);
      return;
    }
    const diff = getRemainingSeconds();
    if (diff > 290 && diff <= 300) {
      if (hasShownFiveMinAlert !== currentActivity.id) {
        setHasShownFiveMinAlert(currentActivity.id);
        setShowFiveMinAlert(true);
        setTimeout(() => setShowFiveMinAlert(false), 10000);
      }
    }
  }, [currentActivity, currentTime, hasShownFiveMinAlert, settings]);

  // Circular Progress Colors
  const progressColor = useMemo(() => {
    const diff = getRemainingSeconds();
    if (diff <= 60) return '#F87171'; // 연빨강 (Red-400)
    if (diff <= 300) return '#FB923C'; // 연주황 (Orange-400)
    return '#7DD3FC'; // 연하늘 (Sky-300)
  }, [currentTime, currentActivity]);

  const radius = 90;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (getProgress() / 100) * circumference;

  if (!weeklyData && !error) {
    return (
      <div className="min-h-screen bg-[#FFF7CC] flex items-center justify-center">
        <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FFF7CC] flex flex-col items-center justify-center p-6 font-sans overflow-hidden">
      {error && (
        <div className="fixed top-8 left-1/2 -translate-x-1/2 z-[60] bg-red-500 text-white px-8 py-4 rounded-2xl shadow-2xl font-black text-xl animate-bounce">
          {error}
        </div>
      )}
      {/* Emergency Overlay */}
      <AnimatePresence>
        {weeklyData?.emergency?.active && (
          <motion.div 
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-red-600 p-10"
          >
            <div className="text-center space-y-12 max-w-5xl">
              <motion.div animate={{ scale: [1, 1.2, 1] }} transition={{ repeat: Infinity, duration: 1 }}>
                <AlertTriangle className="h-64 w-64 text-white mx-auto" />
              </motion.div>
              <h2 className="text-[8rem] font-black text-white leading-tight drop-shadow-2xl">
                {weeklyData.emergency.message}
              </h2>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Transition Animation */}
      <AnimatePresence>
        {isTransitioning && transitionActivity && (
          <motion.div 
            initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 1.2 }}
            className="fixed inset-0 z-40 flex flex-col items-center justify-center bg-[#DFF4FF] p-10"
          >
            <div className="text-center space-y-10">
              <motion.img 
                src="https://picsum.photos/seed/cute-bear/400/400" alt="Cute Bear" 
                className="w-80 h-80 rounded-full border-8 border-white shadow-2xl mx-auto"
                animate={{ rotate: [0, 10, -10, 0] }} transition={{ repeat: Infinity, duration: 2 }}
                referrerPolicy="no-referrer"
              />
              <div className="space-y-4">
                <h2 className="text-7xl font-black text-slate-800">새로운 활동을 시작해요!</h2>
                <p className="text-5xl font-bold text-slate-500">준비되었나요? ✨</p>
                <div className="mt-8 bg-white px-10 py-6 rounded-[40px] shadow-xl inline-block">
                  <p className="text-4xl font-black text-blue-600">이번 시간: {transitionActivity.title}</p>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 5-Minute Alert */}
      <AnimatePresence>
        {showFiveMinAlert && (
          <motion.div 
            initial={{ y: -200, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -200, opacity: 0 }}
            className="fixed top-20 z-30 bg-orange-500 text-white px-16 py-8 rounded-[40px] shadow-2xl border-8 border-white"
          >
            <h3 className="text-6xl font-black flex items-center gap-4">⏰ 5분 남았습니다!</h3>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Header Info */}
      <div className="absolute top-8 left-8 flex items-center gap-4">
        <div className="bg-white/80 backdrop-blur-md px-6 py-3 rounded-2xl shadow-sm border-2 border-white font-black text-xl text-slate-600">
          {studentInfo?.class} {studentInfo?.number}번 {studentInfo?.name}
        </div>
      </div>
      <div className="absolute top-8 right-8 flex items-center gap-3 text-slate-600 font-black text-3xl bg-white/50 px-8 py-3 rounded-full backdrop-blur-sm border-2 border-white">
        <Clock className="h-8 w-8" />
        {format(currentTime, 'HH:mm:ss')}
      </div>

      <AnimatePresence mode="wait">
        {status === 'ongoing' && currentActivity ? (
          <motion.div
            key="ongoing" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}
            className="w-full max-w-5xl space-y-16 text-center"
          >
            <div className="space-y-6">
              <Badge 
                variant="outline" className="px-10 py-4 text-3xl rounded-full border-4 bg-white shadow-md"
                style={{ borderColor: currentActivity.color, color: '#334155' }}
              >
                지금은 이 시간이에요!
              </Badge>
              <h1 className="text-[12rem] font-black tracking-tighter text-slate-900 leading-none drop-shadow-sm">
                {currentActivity.title}
              </h1>
            </div>

            {/* Circular Countdown Progress Bar */}
            <div className="relative flex flex-col items-center justify-center">
              <svg className="w-[300px] h-[300px] transform -rotate-90">
                {/* Background Circle */}
                <circle
                  cx="150" cy="150" r={radius}
                  stroke="#E2E8F0" strokeWidth="14" fill="transparent"
                />
                {/* Progress Circle */}
                <motion.circle
                  cx="150" cy="150" r={radius}
                  stroke={progressColor} strokeWidth="14" fill="transparent"
                  strokeDasharray={circumference}
                  animate={{ strokeDashoffset: offset }}
                  transition={{ duration: 1, ease: "linear" }}
                  strokeLinecap="round"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-3xl font-bold text-slate-400 mb-1">남은 시간</span>
                <span className="text-7xl font-black text-slate-800 tabular-nums">
                  {getRemainingTimeText()}
                </span>
              </div>
            </div>

            {nextActivity && (
              <motion.div 
                initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                className="bg-white/90 backdrop-blur-md rounded-[50px] p-12 shadow-2xl flex items-center justify-between border-8 border-white"
              >
                <div className="flex items-center gap-10">
                  <div className="p-6 rounded-[30px] bg-[#E0F2FE]"><ArrowRight className="h-12 w-12 text-blue-600" /></div>
                  <div className="text-left">
                    <p className="text-slate-400 font-black text-3xl">다음 활동</p>
                    <p className="text-6xl font-black text-slate-800">{nextActivity.title}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-slate-400 font-black text-3xl">시작 시간</p>
                  <p className="text-6xl font-black text-slate-800">{nextActivity.startTime}</p>
                </div>
              </motion.div>
            )}
          </motion.div>
        ) : status === 'before-start' ? (
          <motion.div key="before-start" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="text-center space-y-12">
            <div className="bg-white/80 p-16 rounded-[60px] shadow-2xl border-8 border-[#DFF4FF]">
              <h1 className="text-8xl font-black text-slate-800 mb-8">오늘 수업이 아직 시작되지 않았어요</h1>
              {nextActivity && (
                <div className="space-y-4">
                  <p className="text-5xl font-bold text-slate-500">첫 활동: <span className="text-blue-600 font-black">{nextActivity.title}</span></p>
                  <p className="text-4xl font-bold text-slate-400">{nextActivity.startTime}에 시작합니다</p>
                </div>
              )}
            </div>
            <p className="text-4xl text-slate-500 font-black animate-bounce">조금만 기다려주세요! ☀️</p>
          </motion.div>
        ) : status === 'after-end' ? (
          <motion.div key="after-end" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="text-center space-y-12">
            <div className="relative w-96 h-96 mx-auto">
              <div className="absolute inset-0 bg-orange-200 rounded-full animate-pulse" />
              <img src="https://picsum.photos/seed/happy-bear/400/400" alt="Happy Bear" className="relative z-10 rounded-full border-8 border-white shadow-2xl" referrerPolicy="no-referrer" />
              <motion.div animate={{ rotate: [0, 20, 0] }} transition={{ repeat: Infinity, duration: 1 }} className="absolute -top-10 -right-10 bg-white px-10 py-6 rounded-[30px] shadow-xl border-4 border-orange-200">
                <Sparkles className="h-12 w-12 text-yellow-500 mx-auto mb-2" /><p className="text-4xl font-black text-orange-600">수고했어요!</p>
              </motion.div>
            </div>
            <div className="space-y-6">
              <h1 className="text-9xl font-black text-slate-800">오늘 활동이 모두 끝났어요!</h1>
              <p className="text-4xl text-slate-500 font-black">즐거운 하교 시간 되세요! 🐻👋</p>
            </div>
          </motion.div>
        ) : (
          <motion.div key="no-schedule" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center space-y-12">
            <div className="relative w-80 h-80 mx-auto">
              <div className="absolute inset-0 bg-blue-100 rounded-full animate-pulse" />
              <img src="https://picsum.photos/seed/resting-bear/400/400" alt="Resting Bear" className="relative z-10 rounded-full border-8 border-white shadow-2xl" referrerPolicy="no-referrer" />
            </div>
            <div className="space-y-6">
              <h1 className="text-7xl font-black text-slate-800">{status === 'between' ? '지금은 쉬는 시간이에요!' : '등록된 시간표가 없어요'}</h1>
              {nextActivity && (
                <div className="bg-white/80 p-10 rounded-[40px] shadow-xl border-4 border-white inline-block">
                  <p className="text-4xl font-bold text-slate-500">다음 활동: <span className="text-blue-600 font-black">{nextActivity.title}</span></p>
                  <p className="text-3xl font-bold text-slate-400 mt-2">{nextActivity.startTime}에 시작합니다</p>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <button 
        onClick={() => currentActivity && announce(currentActivity.voiceText || `${currentActivity.title} 시간이 시작되었습니다.`)}
        className="fixed bottom-8 right-8 p-8 bg-white rounded-full shadow-2xl hover:scale-110 transition-transform border-4 border-[#E0F2FE] text-blue-500 z-20"
      >
        <Volume2 className="h-12 w-12" />
      </button>
    </div>
  );
};
