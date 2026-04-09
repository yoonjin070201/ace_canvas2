import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/src/lib/AuthContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { LogIn, Chrome, Apple, AlertCircle, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export const TeacherLogin: React.FC = () => {
  const { user, loginWithGoogle, loginWithApple } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (user) {
      navigate('/teacher/dashboard');
    }
  }, [user, navigate]);

  const handleLogin = async (provider: 'google' | 'apple') => {
    setLoading(true);
    setError(null);
    try {
      if (provider === 'google') {
        await loginWithGoogle();
      } else {
        await loginWithApple();
      }
      navigate('/teacher/dashboard');
    } catch (err: any) {
      console.error('Login error:', err);
      let message = '로그인에 실패했어요. 다시 시도해주세요.';
      
      if (err.code === 'auth/configuration-not-found') {
        message = provider === 'google' ? '현재 Google 로그인이 설정되지 않았습니다.' : 'Apple 로그인 설정이 완료되지 않았습니다.';
      } else if (err.code === 'auth/popup-blocked') {
        message = '팝업이 차단되었습니다. 브라우저 설정을 확인해주세요.';
      } else if (err.code === 'auth/operation-not-allowed') {
        message = '해당 로그인 방식이 활성화되지 않았습니다. Firebase 설정을 확인해주세요.';
      } else if (err.code === 'auth/unauthorized-domain') {
        message = '현재 도메인이 승인되지 않았습니다. Firebase 설정을 확인해주세요.';
      }
      
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FFF7CC] flex items-center justify-center p-6 font-sans relative overflow-hidden">
      <Card className="max-w-lg w-full rounded-[50px] border-none shadow-2xl p-8 z-10">
        <CardHeader className="text-center space-y-6">
          <div className="mx-auto w-24 h-24 bg-blue-600 rounded-[30px] flex items-center justify-center mb-4 shadow-xl shadow-blue-100">
            <LogIn className="h-12 w-12 text-white" />
          </div>
          <CardTitle className="text-5xl font-black text-slate-900">교사 로그인</CardTitle>
          <p className="text-slate-500 font-bold text-xl">시간표를 관리하려면 로그인하세요</p>
        </CardHeader>
        <CardContent className="pt-10 space-y-4">
          <Button 
            onClick={() => handleLogin('google')} 
            disabled={loading}
            className="w-full h-20 rounded-3xl bg-white border-4 border-slate-100 hover:bg-slate-50 text-slate-800 text-2xl font-black shadow-sm flex items-center justify-center gap-4 transition-all active:scale-95"
          >
            {loading ? (
              <div className="flex items-center gap-3">
                <Loader2 className="h-8 w-8 animate-spin text-blue-500" />
                <span>로그인 중입니다...</span>
              </div>
            ) : (
              <>
                <Chrome className="h-8 w-8 text-blue-500" /> Google 계정으로 로그인
              </>
            )}
          </Button>
          
          <Button 
            onClick={() => handleLogin('apple')} 
            disabled={loading}
            className="w-full h-20 rounded-3xl bg-black hover:bg-slate-900 text-white text-2xl font-black shadow-sm flex items-center justify-center gap-4 transition-all active:scale-95"
          >
            {loading ? (
              <div className="flex items-center gap-3">
                <Loader2 className="h-8 w-8 animate-spin text-white" />
                <span>로그인 중입니다...</span>
              </div>
            ) : (
              <>
                <Apple className="h-8 w-8" /> Apple 계정으로 로그인
              </>
            )}
          </Button>

          <p className="mt-10 text-center text-lg font-bold text-slate-400">
            등록된 교사 계정만 관리자 권한을 가집니다.
          </p>
        </CardContent>
      </Card>

      <AnimatePresence>
        {error && (
          <motion.div 
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 50 }}
            className="fixed bottom-10 left-1/2 -translate-x-1/2 bg-white border-4 border-red-100 px-8 py-4 rounded-3xl shadow-2xl flex items-center gap-4 z-50"
          >
            <div className="bg-red-500 p-2 rounded-xl">
              <AlertCircle className="h-6 w-6 text-white" />
            </div>
            <div className="flex flex-col">
              <span className="text-red-600 font-black text-lg">{error}</span>
              <span className="text-slate-400 text-sm font-bold">Firebase 설정을 확인해주세요.</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
