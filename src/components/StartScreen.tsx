import React from 'react';
import { motion } from 'motion/react';

interface StartScreenProps {
  onStartStudent: () => void;
  onStartTeacher: () => void;
}

export const StartScreen: React.FC<StartScreenProps> = ({ onStartStudent, onStartTeacher }) => {
  return (
    <div className="min-h-screen bg-gradient-to-b from-[#FFF7CC] to-[#DFF4FF] flex flex-col items-center justify-center p-6 font-sans">
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center space-y-12"
      >
        <h1 className="text-8xl font-black text-slate-800 tracking-tighter">
          오늘의 시간표
        </h1>
        
        <div className="flex flex-col gap-6 w-full max-w-md mx-auto">
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={onStartStudent}
            className="w-full py-8 bg-white rounded-[40px] shadow-xl border-4 border-[#DFF4FF] text-4xl font-black text-slate-800 hover:bg-slate-50 transition-colors"
          >
            학생으로 시작하기
          </motion.button>
          
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={onStartTeacher}
            className="w-full py-8 bg-white rounded-[40px] shadow-xl border-4 border-[#FFF7CC] text-4xl font-black text-slate-800 hover:bg-slate-50 transition-colors"
          >
            교사로 시작하기
          </motion.button>
        </div>
      </motion.div>
    </div>
  );
};
