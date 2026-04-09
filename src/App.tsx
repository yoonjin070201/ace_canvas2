/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './lib/AuthContext';
import { StudentView } from './components/StudentView';
import { TeacherDashboard } from './components/TeacherDashboard';
import { TeacherLogin } from './components/TeacherLogin';
import { ErrorBoundary } from './components/ErrorBoundary';
import { StartScreen } from './components/StartScreen';
import { StudentEntry } from './components/StudentEntry';

const AppContent = () => {
  const { user, loading } = useAuth();
  const [studentInfo, setStudentInfo] = useState<{ class: string; number: string; name: string } | null>(null);
  const navigate = useNavigate();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FFF7CC]">
        <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-blue-600"></div>
      </div>
    );
  }

  return (
    <Routes>
      <Route path="/" element={
        <StartScreen 
          onStartStudent={() => navigate('/student/entry')} 
          onStartTeacher={() => navigate('/teacher/login')} 
        />
      } />
      
      <Route path="/student/entry" element={
        <StudentEntry 
          onEntry={(info) => {
            setStudentInfo(info);
            navigate('/student/view');
          }} 
          onBack={() => navigate('/')}
        />
      } />
      
      <Route path="/student/view" element={
        studentInfo ? <StudentView studentInfo={studentInfo} /> : <Navigate to="/student/entry" />
      } />
      
      <Route path="/teacher/login" element={
        user ? <Navigate to="/teacher/dashboard" /> : <TeacherLogin />
      } />
      
      <Route path="/teacher/dashboard" element={
        user ? <TeacherDashboard /> : <Navigate to="/teacher/login" />
      } />

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/" />} />
    </Routes>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <AuthProvider>
          <AppContent />
        </AuthProvider>
      </BrowserRouter>
    </ErrorBoundary>
  );
}

