import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';

interface StudentEntryProps {
  onEntry: (data: { class: string; number: string; name: string }) => void;
  onBack: () => void;
}

export const StudentEntry: React.FC<StudentEntryProps> = ({ onEntry, onBack }) => {
  const [formData, setFormData] = useState({
    class: '',
    number: '',
    name: '',
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (formData.class && formData.number && formData.name) {
      onEntry(formData);
    }
  };

  return (
    <div className="min-h-screen bg-[#FFF7CC] flex flex-col items-center justify-center p-6 font-sans">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-lg bg-white rounded-[50px] p-12 shadow-2xl border-8 border-[#DFF4FF]"
      >
        <h2 className="text-5xl font-black text-slate-800 text-center mb-10">
          학생 입장하기
        </h2>
        
        <form onSubmit={handleSubmit} className="space-y-8">
          <div className="space-y-4">
            <Label className="text-2xl font-black text-slate-600 ml-2">반</Label>
            <Input
              placeholder="예: 3-1"
              value={formData.class}
              onChange={(e) => setFormData({ ...formData, class: e.target.value })}
              className="h-16 text-2xl rounded-2xl border-4 border-slate-100 focus:border-[#DFF4FF] font-bold px-6"
            />
          </div>
          
          <div className="space-y-4">
            <Label className="text-2xl font-black text-slate-600 ml-2">번호</Label>
            <Input
              type="number"
              placeholder="예: 15"
              value={formData.number}
              onChange={(e) => setFormData({ ...formData, number: e.target.value })}
              className="h-16 text-2xl rounded-2xl border-4 border-slate-100 focus:border-[#DFF4FF] font-bold px-6"
            />
          </div>
          
          <div className="space-y-4">
            <Label className="text-2xl font-black text-slate-600 ml-2">이름</Label>
            <Input
              placeholder="예: 홍길동"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="h-16 text-2xl rounded-2xl border-4 border-slate-100 focus:border-[#DFF4FF] font-bold px-6"
            />
          </div>
          
          <div className="flex flex-col gap-4 pt-4">
            <Button
              type="submit"
              className="h-20 bg-[#0ea5e9] hover:bg-[#0284c7] text-3xl font-black rounded-3xl text-white shadow-lg transition-all"
            >
              입장하기
            </Button>
            <Button
              type="button"
              variant="ghost"
              onClick={onBack}
              className="h-16 text-xl font-bold text-slate-400 hover:text-slate-600"
            >
              뒤로 가기
            </Button>
          </div>
        </form>
      </motion.div>
    </div>
  );
};
