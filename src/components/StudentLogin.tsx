import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { motion } from 'motion/react';

interface Props {
  onLogin: (info: { class: string; number: string; name: string }) => void;
}

export const StudentLogin: React.FC<Props> = ({ onLogin }) => {
  const [info, setInfo] = useState({ class: '3-1', number: '', name: '' });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (info.class && info.number && info.name) {
      onLogin(info);
    }
  };

  return (
    <div className="min-h-screen bg-[#E0F2FE] flex items-center justify-center p-6">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-md w-full"
      >
        <Card className="rounded-[40px] border-none shadow-2xl overflow-hidden">
          <CardHeader className="bg-white text-center pb-2 pt-10">
            <CardTitle className="text-4xl font-black text-slate-900">반가워요!</CardTitle>
            <p className="text-slate-500 font-bold">정보를 입력하고 시작해볼까요?</p>
          </CardHeader>
          <CardContent className="bg-white p-10 pt-6">
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="space-y-2">
                <Label className="text-lg font-bold">우리 반</Label>
                <Input 
                  value={info.class} 
                  onChange={e => setInfo({...info, class: e.target.value})}
                  className="h-14 rounded-2xl text-lg font-bold border-2 focus:border-blue-400"
                  placeholder="예: 3-1"
                />
              </div>
              <div className="space-y-2">
                <Label className="text-lg font-bold">번호</Label>
                <Input 
                  type="number"
                  value={info.number} 
                  onChange={e => setInfo({...info, number: e.target.value})}
                  className="h-14 rounded-2xl text-lg font-bold border-2 focus:border-blue-400"
                  placeholder="예: 15"
                />
              </div>
              <div className="space-y-2">
                <Label className="text-lg font-bold">이름</Label>
                <Input 
                  value={info.name} 
                  onChange={e => setInfo({...info, name: e.target.value})}
                  className="h-14 rounded-2xl text-lg font-bold border-2 focus:border-blue-400"
                  placeholder="예: 홍길동"
                />
              </div>
              <Button 
                type="submit" 
                className="w-full h-16 rounded-3xl bg-blue-600 hover:bg-blue-700 text-xl font-black shadow-lg shadow-blue-200"
              >
                입장하기
              </Button>
            </form>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
};
