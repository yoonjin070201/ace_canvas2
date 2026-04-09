import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { GraduationCap, School } from 'lucide-react';
import { motion } from 'motion/react';

interface Props {
  onSelect: (role: 'student' | 'teacher') => void;
}

export const LandingPage: React.FC<Props> = ({ onSelect }) => {
  return (
    <div className="min-h-screen bg-[#FEF9C3] flex flex-col items-center justify-center p-6">
      <motion.div 
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="text-center space-y-12 max-w-2xl w-full"
      >
        <div className="space-y-4">
          <h1 className="text-6xl font-black text-slate-900 tracking-tight">
            우리반 시간표 알리미
          </h1>
          <p className="text-2xl text-slate-700 font-bold">
            오늘도 즐겁고 활기찬 학교 생활!
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <Card 
            className="rounded-[40px] border-none shadow-2xl hover:scale-105 transition-transform cursor-pointer bg-white overflow-hidden"
            onClick={() => onSelect('student')}
          >
            <CardContent className="p-10 flex flex-col items-center gap-6">
              <div className="w-24 h-24 bg-[#E0F2FE] rounded-3xl flex items-center justify-center">
                <GraduationCap className="h-12 w-12 text-blue-600" />
              </div>
              <div className="space-y-2">
                <h2 className="text-3xl font-black text-slate-900">학생으로 시작하기</h2>
                <p className="text-slate-500 font-bold">우리반 시간표를 확인해요</p>
              </div>
            </CardContent>
          </Card>

          <Card 
            className="rounded-[40px] border-none shadow-2xl hover:scale-105 transition-transform cursor-pointer bg-slate-900 overflow-hidden"
            onClick={() => onSelect('teacher')}
          >
            <CardContent className="p-10 flex flex-col items-center gap-6">
              <div className="w-24 h-24 bg-slate-800 rounded-3xl flex items-center justify-center">
                <School className="h-12 w-12 text-white" />
              </div>
              <div className="space-y-2">
                <h2 className="text-3xl font-black text-white">교사로 시작하기</h2>
                <p className="text-slate-400 font-bold">시간표를 관리하고 안내해요</p>
              </div>
            </CardContent>
          </Card>
        </div>
      </motion.div>
    </div>
  );
};
