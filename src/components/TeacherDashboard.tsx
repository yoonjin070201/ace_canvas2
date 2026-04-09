import React, { useState, useEffect } from 'react';
import { doc, onSnapshot, setDoc, serverTimestamp, updateDoc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '@/src/lib/firebase';
import { useAuth } from '@/src/lib/AuthContext';
import { Schedule, Activity, TIME_SLOTS, DAYS, DEFAULT_COLORS, SUBJECT_COLORS } from '@/src/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { LogOut, LayoutDashboard, Eye, Megaphone, CheckCircle2, XCircle, Palette } from 'lucide-react';
import { Switch } from '@/components/ui/switch';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';

export const TeacherDashboard: React.FC = () => {
  const { user, logout } = useAuth();
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [weeklyData, setWeeklyData] = useState<Record<string, Record<number, string>>>({});
  const [slotTimes, setSlotTimes] = useState<Record<number, { start: string; end: string }>>({});
  const [customColors, setCustomColors] = useState<Record<string, string>>({});
  const [settings, setSettings] = useState({ voiceEnabled: true, fiveMinAlertEnabled: true });
  const [emergencyMsg, setEmergencyMsg] = useState('');
  const [isEmergencyActive, setIsEmergencyActive] = useState(false);
  const [editingCell, setEditingCell] = useState<{ day: string; slot: number } | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;

    // Load schedule for selected date
    const schedulePath = `schedules/${selectedDate}`;
    const unsubscribeSchedule = onSnapshot(
      doc(db, schedulePath),
      (docSnap) => {
        if (docSnap.exists()) {
          const data = docSnap.data();
          const timetable = data.timetable || {};
          const newGrid: any = {};
          const newSlotTimes: any = {};
          
          TIME_SLOTS.forEach((slot, idx) => {
            const t = timetable[slot.label];
            if (t) {
              newSlotTimes[idx] = { start: t.start, end: t.end };
              if (!newGrid['월']) newGrid['월'] = {};
              newGrid['월'][idx] = t.monday || '';
              if (!newGrid['화']) newGrid['화'] = {};
              newGrid['화'][idx] = t.tuesday || '';
              if (!newGrid['수']) newGrid['수'] = {};
              newGrid['수'][idx] = t.wednesday || '';
              if (!newGrid['목']) newGrid['목'] = {};
              newGrid['목'][idx] = t.thursday || '';
              if (!newGrid['금']) newGrid['금'] = {};
              newGrid['금'][idx] = t.friday || '';
            }
          });
          
          setWeeklyData(newGrid);
          setSlotTimes(newSlotTimes);
          setCustomColors(data.colors || {});
          setIsEmergencyActive(data.emergency?.active || false);
          setEmergencyMsg(data.emergency?.message || '');
        } else {
          // Reset if no document exists for this date
          setWeeklyData({});
          setSlotTimes({});
        }
      },
      (error) => {
        console.error('Schedule load error:', error);
        setError('데이터를 불러오지 못했어요. Firebase Firestore 설정 또는 권한을 확인해주세요.');
      }
    );

    // Load settings
    const settingsPath = `display_settings/${user.uid}`;
    const unsubscribeSettings = onSnapshot(
      doc(db, settingsPath),
      (docSnap) => {
        if (docSnap.exists()) {
          setSettings(docSnap.data() as any);
        }
      },
      (error) => {
        console.error('Settings load error:', error);
        setError('데이터를 불러오지 못했어요. Firebase Firestore 설정 또는 권한을 확인해주세요.');
      }
    );

    return () => {
      unsubscribeSchedule();
      unsubscribeSettings();
    };
  }, [user]);

  const saveWeeklyData = async (newGrid: any, newColors: any, newSlotTimes?: any) => {
    if (!user) return;
    const path = `schedules/${selectedDate}`;
    
    const timetable: any = {};
    TIME_SLOTS.forEach((slot, idx) => {
      const currentTimes = newSlotTimes || slotTimes;
      timetable[slot.label] = {
        start: currentTimes[idx]?.start || slot.start,
        end: currentTimes[idx]?.end || slot.end,
        monday: newGrid['월']?.[idx] || '',
        tuesday: newGrid['화']?.[idx] || '',
        wednesday: newGrid['수']?.[idx] || '',
        thursday: newGrid['목']?.[idx] || '',
        friday: newGrid['금']?.[idx] || '',
      };
    });

    try {
      await setDoc(doc(db, path), {
        date: selectedDate,
        timetable,
        colors: newColors,
        teacherId: user.uid, // Keep for security rules
        updatedAt: serverTimestamp(),
      }, { merge: true });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  };

  const saveSettings = async (newSettings: any) => {
    if (!user) return;
    const path = `display_settings/${user.uid}`;
    try {
      await setDoc(doc(db, path), {
        ...newSettings,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  };

  const handleCellChange = (day: string, slot: number, value: string) => {
    const newGrid = { ...weeklyData };
    if (!newGrid[day]) newGrid[day] = {};
    newGrid[day][slot] = value;
    setWeeklyData(newGrid);
    saveWeeklyData(newGrid, customColors, slotTimes);
  };

  const handleTimeChange = (idx: number, field: 'start' | 'end', value: string) => {
    const newSlotTimes = { ...slotTimes };
    if (!newSlotTimes[idx]) {
      newSlotTimes[idx] = { ...TIME_SLOTS[idx] };
    }
    newSlotTimes[idx][field] = value;
    setSlotTimes(newSlotTimes);
    saveWeeklyData(weeklyData, customColors, newSlotTimes);
  };

  const handleEmergency = async (active: boolean) => {
    if (!user) return;
    const path = `schedules/${selectedDate}`;
    try {
      await updateDoc(doc(db, path), {
        'emergency.active': active,
        'emergency.message': active ? emergencyMsg : '',
        'emergency.updatedAt': serverTimestamp(),
        'teacherId': user.uid, // Ensure teacherId is always there
      });
      if (!active) setEmergencyMsg('');
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  };

  const handleColorChange = (day: string, slot: number, color: string) => {
    const newColors = { ...customColors };
    newColors[`${day}-${slot}`] = color;
    setCustomColors(newColors);
    saveWeeklyData(weeklyData, newColors, slotTimes);
  };

  const getCellColor = (day: string, slot: number) => {
    const title = weeklyData[day]?.[slot] || '';
    if (customColors[`${day}-${slot}`]) return customColors[`${day}-${slot}`];
    
    for (const [subject, color] of Object.entries(SUBJECT_COLORS)) {
      if (title.includes(subject)) return color;
    }
    return DEFAULT_COLORS.DEFAULT;
  };

  return (
    <div className="min-h-screen bg-[#FFF7CC] p-6 font-sans">
      <div className="max-w-7xl mx-auto space-y-8">
        {error && (
          <div className="bg-red-500 text-white p-4 rounded-2xl text-center font-bold shadow-lg animate-bounce">
            {error}
          </div>
        )}
        {/* Header */}
        <div className="flex items-center justify-between bg-white p-8 rounded-[40px] shadow-xl border-4 border-white">
          <div className="flex items-center gap-6">
            <div className="p-5 bg-[#0ea5e9] rounded-[25px] shadow-lg shadow-blue-100">
              <LayoutDashboard className="h-8 w-8 text-white" />
            </div>
            <div>
              <h1 className="text-3xl font-black text-slate-900">교사용 시간표 관리</h1>
              <p className="text-slate-500 font-bold text-lg">{user?.email}</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <Button 
              variant="outline" 
              onClick={() => window.open('/', '_blank')} 
              className="rounded-2xl h-14 px-6 text-lg font-black border-4 border-slate-100 hover:bg-slate-50"
            >
              <Eye className="h-5 w-5 mr-2" /> 학생 화면
            </Button>
            <Button 
              variant="ghost" 
              onClick={logout} 
              className="rounded-2xl h-14 px-6 text-lg font-bold text-slate-400 hover:text-red-500"
            >
              <LogOut className="h-5 w-5 mr-2" /> 로그아웃
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-4 gap-8">
          {/* Left Panel: Settings & Emergency */}
          <div className="space-y-8">
            {/* Settings */}
            <Card className="rounded-[40px] border-none shadow-xl overflow-hidden">
              <CardHeader className="bg-slate-900 text-white p-6">
                <CardTitle className="text-2xl font-black">음성 및 알림 설정</CardTitle>
              </CardHeader>
              <CardContent className="p-8 space-y-6">
                <div className="flex items-center justify-between">
                  <Label className="text-xl font-bold text-slate-700">안내 음성 사용</Label>
                  <Switch 
                    checked={settings.voiceEnabled} 
                    onCheckedChange={(val) => {
                      const newSettings = { ...settings, voiceEnabled: val };
                      setSettings(newSettings);
                      saveSettings(newSettings);
                    }}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <Label className="text-xl font-bold text-slate-700">5분 전 알림 사용</Label>
                  <Switch 
                    checked={settings.fiveMinAlertEnabled} 
                    onCheckedChange={(val) => {
                      const newSettings = { ...settings, fiveMinAlertEnabled: val };
                      setSettings(newSettings);
                      saveSettings(newSettings);
                    }}
                  />
                </div>
              </CardContent>
            </Card>

            {/* Emergency */}
            <Card className="rounded-[40px] border-none shadow-xl bg-red-50 overflow-hidden border-4 border-red-100">
              <CardHeader className="p-6">
                <CardTitle className="text-2xl font-black text-red-600 flex items-center gap-3">
                  <Megaphone className="h-6 w-6" /> 긴급 방송
                </CardTitle>
              </CardHeader>
              <CardContent className="p-6 pt-0 space-y-4">
                <Input 
                  placeholder="예: 지금부터 대피훈련을 시작합니다" 
                  value={emergencyMsg}
                  onChange={e => setEmergencyMsg(e.target.value)}
                  className="rounded-2xl h-14 text-lg font-bold border-4 border-red-100 focus:border-red-300 px-5 bg-white"
                />
                <Button 
                  onClick={() => handleEmergency(!isEmergencyActive)} 
                  className={`w-full rounded-[25px] h-16 font-black text-xl shadow-lg ${isEmergencyActive ? 'bg-slate-800 hover:bg-slate-900' : 'bg-red-600 hover:bg-red-700 shadow-red-100'}`}
                >
                  {isEmergencyActive ? <XCircle className="mr-2" /> : <CheckCircle2 className="mr-2" />}
                  {isEmergencyActive ? '긴급 방송 종료' : '긴급 방송 시작'}
                </Button>
              </CardContent>
            </Card>
          </div>

          {/* Main Panel: Weekly Grid */}
          <Card className="xl:col-span-3 rounded-[50px] border-none shadow-2xl overflow-hidden bg-white">
            <CardHeader className="p-8 border-b-4 border-slate-50 flex flex-row items-center justify-between">
              <div className="flex flex-col gap-2">
                <CardTitle className="text-3xl font-black text-slate-800">주간 시간표</CardTitle>
                <div className="flex items-center gap-2">
                  <Label className="text-sm font-bold text-slate-500">날짜 선택:</Label>
                  <Input 
                    type="date" 
                    value={selectedDate} 
                    onChange={(e) => setSelectedDate(e.target.value)}
                    className="h-10 w-48 rounded-xl border-2 border-slate-200 px-4 font-bold"
                  />
                </div>
              </div>
              <div className="flex gap-2">
                <div className="flex items-center gap-2 px-4 py-2 bg-[#FFF7CC] rounded-full text-sm font-bold">국어</div>
                <div className="flex items-center gap-2 px-4 py-2 bg-[#DFF4FF] rounded-full text-sm font-bold">수학</div>
                <div className="flex items-center gap-2 px-4 py-2 bg-[#DFFFE8] rounded-full text-sm font-bold">체육</div>
                <div className="flex items-center gap-2 px-4 py-2 bg-[#FFEDD5] rounded-full text-sm font-bold">점심</div>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full border-collapse">
                  <thead>
                    <tr className="bg-slate-50">
                      <th className="p-6 border-b-4 border-r-4 border-slate-100 text-xl font-black text-slate-400 w-48">시간</th>
                      {DAYS.map(day => (
                        <th key={day} className="p-6 border-b-4 border-r-4 border-slate-100 text-2xl font-black text-slate-700">{day}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {TIME_SLOTS.map((slot, idx) => (
                      <tr key={idx}>
                        <td className="p-6 border-b-4 border-r-4 border-slate-100 bg-slate-50">
                          <div className="text-xl font-black text-slate-800">{slot.label}</div>
                          <div className="flex items-center gap-2 mt-2">
                            <Input 
                              className="h-10 w-24 text-sm font-bold border-2 border-slate-200 rounded-xl px-3 bg-white focus:border-blue-400"
                              value={slotTimes[idx]?.start ?? slot.start}
                              onChange={(e) => handleTimeChange(idx, 'start', e.target.value)}
                            />
                            <span className="text-slate-400 font-bold">~</span>
                            <Input 
                              className="h-10 w-24 text-sm font-bold border-2 border-slate-200 rounded-xl px-3 bg-white focus:border-blue-400"
                              value={slotTimes[idx]?.end ?? slot.end}
                              onChange={(e) => handleTimeChange(idx, 'end', e.target.value)}
                            />
                          </div>
                        </td>
                        {DAYS.map(day => (
                          <td 
                            key={`${day}-${idx}`} 
                            className="p-2 border-b-4 border-r-4 border-slate-100 transition-colors relative group"
                            style={{ backgroundColor: getCellColor(day, idx) }}
                          >
                            <textarea
                              placeholder="클릭해서 입력"
                              value={weeklyData[day]?.[idx] || ''}
                              onChange={(e) => handleCellChange(day, idx, e.target.value)}
                              className="w-full h-24 p-4 bg-transparent border-2 border-transparent hover:border-slate-200 focus:border-[#0ea5e9] rounded-2xl resize-none text-xl font-black text-slate-800 placeholder:text-slate-300 placeholder:font-bold focus:outline-none transition-all border-dashed"
                            />
                            <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
                              <Popover>
                                <PopoverTrigger asChild>
                                  <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full bg-white/50 hover:bg-white">
                                    <Palette className="h-4 w-4 text-slate-600" />
                                  </Button>
                                </PopoverTrigger>
                                <PopoverContent className="w-48 p-3 rounded-2xl border-4 border-slate-50 shadow-xl">
                                  <div className="grid grid-cols-3 gap-2">
                                    {Object.entries(DEFAULT_COLORS).map(([name, color]) => (
                                      <button
                                        key={name}
                                        onClick={() => handleColorChange(day, idx, color)}
                                        className="w-full h-10 rounded-lg border-2 border-slate-100 hover:border-slate-300 transition-all"
                                        style={{ backgroundColor: color }}
                                      />
                                    ))}
                                    <button
                                      onClick={() => {
                                        const newColors = { ...customColors };
                                        delete newColors[`${day}-${idx}`];
                                        setCustomColors(newColors);
                                        saveWeeklyData(weeklyData, newColors, slotTimes);
                                      }}
                                      className="col-span-3 mt-2 text-xs font-bold text-slate-400 hover:text-slate-600"
                                    >
                                      기본 색상으로 복구
                                    </button>
                                  </div>
                                </PopoverContent>
                              </Popover>
                            </div>
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

