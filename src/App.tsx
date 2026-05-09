/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Plus, 
  FileText, 
  Play, 
  Upload, 
  Download, 
  CheckCircle, 
  XCircle, 
  ArrowRight, 
  ArrowLeft,
  PlusCircle,
  Check,
  X,
  Home, 
  User, 
  Hash,
  Loader2,
  Trophy,
  RefreshCw,
  Eye,
  Trash2,
  LayoutDashboard,
  BookOpen,
  PieChart,
  Settings,
  HelpCircle,
  Menu,
  Moon,
  Sun,
  Search,
  Bell,
  Sparkles,
  Zap,
  ShieldCheck,
  SearchCode,
  Share2
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { Question, Quiz, QuizAttempt } from './types.ts';
import { extractTextFromWord, extractTextFromPDF, exportQuizToExcel, shuffleArray } from './services/fileProcessing.ts';
import { generateEnhancedQuiz } from './services/gemini.ts';
import { ChatBot } from './components/ChatBot.tsx';

type View = 'start' | 'create' | 'take-preview' | 'taking' | 'result' | 'tutorial' | 'dashboard' | 'analytics' | 'history';

const Logo = ({ size = 40, className = "" }: { size?: number, className?: string }) => (
  <div className={`relative flex items-center justify-center shrink-0 ${className}`} style={{ width: size, height: size }}>
    <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-xl">
      <defs>
        <linearGradient id="logoGradient" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#7E6DFF" />
          <stop offset="100%" stopColor="#5849D6" />
        </linearGradient>
        <filter id="glow">
          <feGaussianBlur stdDeviation="2.5" result="coloredBlur" />
          <feMerge>
            <feMergeNode in="coloredBlur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      
      {/* Background */}
      <rect x="0" y="0" width="100" height="100" rx="28" fill="url(#logoGradient)" />
      
      {/* Network Constellation */}
      <g stroke="white" strokeWidth="0.5" opacity="0.4" filter="url(#glow)">
        <circle cx="50" cy="50" r="35" fill="none" strokeDasharray="2 4" />
        <circle cx="50" cy="15" r="1.5" fill="white" />
        <circle cx="85" cy="50" r="1.5" fill="white" />
        <circle cx="50" cy="85" r="1.5" fill="white" />
        <circle cx="15" cy="50" r="1.5" fill="white" />
        <circle cx="75" cy="25" r="1.5" fill="white" />
        <circle cx="75" cy="75" r="1.5" fill="white" />
        <circle cx="25" cy="75" r="1.5" fill="white" />
        <circle cx="25" cy="25" r="1.5" fill="white" />
        
        <line x1="50" y1="15" x2="75" y2="25" />
        <line x1="75" y1="25" x2="85" y2="50" />
        <line x1="85" y1="50" x2="75" y2="75" />
        <line x1="75" y1="75" x2="50" y2="85" />
        <line x1="50" y1="85" x2="25" y2="75" />
        <line x1="25" y1="75" x2="15" y2="50" />
        <line x1="15" y1="50" x2="25" y2="25" />
        <line x1="25" y1="25" x2="50" y2="15" />
        
        <line x1="50" y1="15" x2="50" y2="85" />
        <line x1="15" y1="50" x2="85" y2="50" />
      </g>

      {/* The Letter T */}
      <text 
        x="50" 
        y="65" 
        textAnchor="middle" 
        fill="white" 
        fontSize="55" 
        fontWeight="900" 
        fontFamily="serif"
        filter="url(#glow)"
      >
        T
      </text>
    </svg>
  </div>
);

export default function App() {
  const [view, setView] = useState<View>('start');
  const [loading, setLoading] = useState(false);
  const [currentQuiz, setCurrentQuiz] = useState<Quiz | null>(null);
  const [quizCode, setQuizCode] = useState('');
  const [userName, setUserName] = useState('');
  const [savedQuizzes, setSavedQuizzes] = useState<{ [id: string]: Quiz }>({});
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  
  // Create view states
  const [newQuizQuestions, setNewQuizQuestions] = useState<Question[]>([]);
  const [newQuizTitle, setNewQuizTitle] = useState('');

  // Take view states
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [userAnswers, setUserAnswers] = useState<{ [id: string]: string }>({});
  const [attemptResult, setAttemptResult] = useState<QuizAttempt | null>(null);

  useEffect(() => {
    const saved = localStorage.getItem('quizmaster_quizzes');
    if (saved) {
      setSavedQuizzes(JSON.parse(saved));
    }
  }, []);

  const saveQuiz = (quiz: Quiz) => {
    const updated = { ...savedQuizzes, [quiz.id]: quiz };
    setSavedQuizzes(updated);
    localStorage.setItem('quizmaster_quizzes', JSON.stringify(updated));
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setLoading(true);
    try {
      const isPdf = file.name.toLowerCase().endsWith('.pdf');
      const text = isPdf ? await extractTextFromPDF(file) : await extractTextFromWord(file);
      const enhanced = await generateEnhancedQuiz(text);
      
      const formatted: Question[] = enhanced.map((q, i) => {
        const distractors = q.distractors || [];
        const correctAnswer = q.correctAnswer || '';
        const options = shuffleArray([correctAnswer, ...distractors]);
        return {
          id: crypto.randomUUID(),
          question: q.question || '',
          correctAnswer,
          distractors,
          options,
          explanation: q.explanation || ''
        };
      });

      setNewQuizQuestions(formatted);
      setNewQuizTitle(file.name.replace(/\.[^/.]+$/, ""));
    } catch (err) {
      console.error(err);
      alert("Có lỗi xảy ra khi xử lý file. Vui lòng thử lại.");
    } finally {
      setLoading(false);
    }
  };

  const finalizeQuiz = () => {
    if (!newQuizTitle) {
      alert("Vui lòng nhập tiêu đề bài tập.");
      return;
    }
    const id = Math.random().toString(36).substring(2, 8).toUpperCase();
    const quiz: Quiz = {
      id,
      title: newQuizTitle,
      questions: newQuizQuestions,
      createdAt: Date.now()
    };
    saveQuiz(quiz);
    setNewQuizQuestions([]);
    setNewQuizTitle('');
    setView('start');
    alert(`Đã lưu bài tập với mã: ${id}`);
  };

  const deleteQuiz = (id: string) => {
    if (confirm("Bạn có chắc chắn muốn xóa bài tập này không?")) {
      const updated = { ...savedQuizzes };
      delete updated[id];
      setSavedQuizzes(updated);
      localStorage.setItem('quizmaster_quizzes', JSON.stringify(updated));
    }
  };

  const startQuiz = () => {
    const quiz = savedQuizzes[quizCode];
    if (!quiz) {
      alert("Không tìm thấy mã bài tập này.");
      return;
    }
    if (!userName.trim()) {
      alert("Vui lòng nhập họ và tên.");
      return;
    }
    setCurrentQuiz(quiz);
    setCurrentQuestionIndex(0);
    setUserAnswers({});
    setView('taking');
  };

  const submitQuiz = () => {
    if (!currentQuiz) return;
    
    let score = 0;
    currentQuiz.questions.forEach(q => {
      if (userAnswers[q.id] === q.correctAnswer) {
        score++;
      }
    });

    const result: QuizAttempt = {
      userName,
      quizId: currentQuiz.id,
      score,
      total: currentQuiz.questions.length,
      answers: userAnswers,
      timestamp: Date.now()
    };

    setAttemptResult(result);
    setView('result');
    confetti({
      particleCount: 150,
      spread: 70,
      origin: { y: 0.6 }
    });
  };

  return (
    <div className="min-h-screen bg-surface text-text-main font-sans selection:bg-brand/10">
      {/* Sidebar - Desktop Only */}
      <aside className={`fixed left-0 top-0 bottom-0 z-50 bg-white border-r border-slate-100 transition-all duration-300 ${isSidebarOpen ? 'w-64' : 'w-20'} hidden lg:flex flex-col`}>
        <div className="h-20 flex items-center px-6 gap-3 shrink-0">
          <Logo size={40} />
          {isSidebarOpen && (
            <span className="text-xl font-black tracking-tight text-brand-gradient">
              TungAI
            </span>
          )}
        </div>

        <nav className="flex-1 px-4 py-6 space-y-2 overflow-y-auto scrollbar-hide">
          {[
            { id: 'start', icon: Home, label: 'Trang chủ' },
            { id: 'history', icon: BookOpen, label: 'Kho đề của tôi' },
            { id: 'analytics', icon: PieChart, label: 'Thống kê' },
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => setView(item.id as View)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl transition-all ${
                view === item.id 
                  ? 'bg-brand/5 text-brand font-bold' 
                  : 'text-text-muted hover:bg-slate-50 hover:text-text-main'
              }`}
            >
              <item.icon size={20} />
              {isSidebarOpen && <span className="text-sm">{item.label}</span>}
            </button>
          ))}
          
          <div className="pt-6 mt-6 border-t border-slate-100">
            {[
              { id: 'tutorial', icon: HelpCircle, label: 'Hướng dẫn' },
            ].map((item, idx) => (
              <button
                key={idx}
                onClick={() => item.id && setView(item.id as View)}
                className="w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-text-muted hover:bg-slate-50 hover:text-text-main transition-all"
              >
                <item.icon size={20} />
                {isSidebarOpen && <span className="text-sm">{item.label}</span>}
              </button>
            ))}
          </div>
        </nav>
      </aside>

      {/* Main Container */}
      <div className={`transition-all duration-300 ${isSidebarOpen ? 'lg:pl-64' : 'lg:pl-20'}`}>
        {/* Navbar */}
        <header className="sticky top-0 z-40 glass-effect border-b border-slate-100 h-20 px-6 lg:px-10 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setIsSidebarOpen(!isSidebarOpen)}
              className="p-2 hover:bg-slate-50 rounded-xl transition-all lg:flex hidden"
            >
              <Menu size={20} className="text-text-muted" />
            </button>
            
            {/* Mobile Logo */}
            <div className="flex items-center gap-2 lg:hidden" onClick={() => setView('start')}>
              <Logo size={32} />
              <span className="text-lg font-black tracking-tight text-brand-gradient">TungAI</span>
            </div>

            <div className="relative hidden md:block w-72">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" size={18} />
              <input 
                type="text" 
                placeholder="Tìm kiếm bài tập..."
                className="w-full pl-10 pr-4 py-2.5 bg-slate-100/50 rounded-2xl border-none focus:ring-2 focus:ring-brand/20 transition-all text-sm outline-none"
              />
            </div>
          </div>

          <div className="flex items-center gap-3 lg:gap-5">
             <button 
              onClick={() => setView('create')}
              className="bg-brand-gradient text-white px-5 py-2.5 rounded-2xl font-bold text-sm shadow-premium hover:scale-[1.02] transition-all flex items-center gap-2"
             >
               <Plus size={18} />
               <span className="hidden sm:inline">Tạo mới</span>
             </button>
          </div>
        </header>

        {/* Dynamic Content */}
        <main className="p-6 lg:p-10 max-w-7xl mx-auto">
          <AnimatePresence mode="wait">
            {view === 'start' && (
            <motion.div 
              key="start"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-16"
            >
              {/* Hero Section */}
              <div className="grid lg:grid-cols-2 gap-12 items-center pt-8">
                <div className="space-y-8">
                  <div className="space-y-6">
                    <div className="inline-flex items-center gap-2 px-4 py-1.5 bg-brand/10 text-brand text-xs font-bold uppercase tracking-wider rounded-full">
                      <Sparkles size={14} />
                      AI-Powered Learning 2026
                    </div>
                    <h1 className="text-5xl lg:text-7xl font-black leading-[1.1] tracking-tight text-slate-900">
                      Học tập <span className="text-brand-gradient">thông minh</span> hơn cùng AI
                    </h1>
                    <p className="text-lg text-text-muted leading-relaxed max-w-lg">
                      Tải đề Word/PDF, AI của chúng tôi sẽ tự động tạo bài trắc nghiệm thông minh, giải thích đáp án và thống kê lộ trình học tập của bạn.
                    </p>
                  </div>
                  
                  <div className="flex flex-wrap gap-4">
                    <button 
                      onClick={() => setView('create')}
                      className="px-8 py-4 bg-brand-gradient text-white font-bold rounded-2xl hover:scale-[1.03] transition-all shadow-premium flex items-center gap-2"
                    >
                      <Plus size={20} />
                      Tạo bài tập mới
                    </button>
                    <button 
                      onClick={() => setView('tutorial')}
                      className="px-8 py-4 bg-white text-text-main font-bold rounded-2xl border-2 border-slate-100 hover:border-brand-light hover:bg-brand/5 transition-all flex items-center gap-2"
                    >
                      <Eye size={20} />
                      Xem hướng dẫn
                    </button>
                  </div>

                  <div className="flex items-center gap-8 pt-4">
                    {[
                      { label: 'AI Phân tích đề', icon: Zap },
                      { label: 'Tự động chấm', icon: ShieldCheck },
                      { label: 'Giải thích chi tiết', icon: SearchCode },
                    ].map((feature, idx) => (
                      <div key={idx} className="flex flex-col items-center gap-2">
                        <div className="w-10 h-10 bg-white rounded-xl shadow-soft flex items-center justify-center text-brand">
                          <feature.icon size={20} />
                        </div>
                        <span className="text-[10px] font-bold text-text-muted uppercase tracking-tight">{feature.label}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-white p-8 lg:p-10 rounded-[40px] border border-slate-100 shadow-premium space-y-8 relative overflow-hidden group">
                  <div className="absolute -top-10 -right-10 w-40 h-40 bg-brand/5 rounded-full blur-3xl group-hover:bg-brand/10 transition-all" />
                  
                  <div className="relative space-y-6">
                    <div className="flex items-center justify-between">
                      <h3 className="text-2xl font-black text-slate-800">Làm nhanh bài tập</h3>
                      <div className="w-12 h-12 bg-brand/5 text-brand rounded-2xl flex items-center justify-center shadow-inner">
                        <Hash size={24} />
                      </div>
                    </div>

                    <div className="space-y-5">
                      <div className="space-y-2">
                        <label className="text-[10px] font-black text-text-muted uppercase tracking-widest pl-1">Mã bài tập</label>
                        <div className="relative">
                          <input 
                            type="text" 
                            value={quizCode}
                            onChange={(e) => setQuizCode(e.target.value.toUpperCase())}
                            placeholder="VD: MATH2026"
                            className="w-full pl-4 pr-4 py-4 bg-slate-50 rounded-2xl border-2 border-transparent focus:border-brand-light focus:bg-white transition-all font-bold text-lg outline-none"
                          />
                        </div>
                      </div>
                      <div className="space-y-2">
                        <label className="text-[10px] font-black text-text-muted uppercase tracking-widest pl-1">Họ và tên</label>
                        <div className="relative">
                          <input 
                            type="text" 
                            value={userName}
                            onChange={(e) => setUserName(e.target.value)}
                            placeholder="Nhập tên để lưu kết quả"
                            className="w-full px-4 py-4 bg-slate-50 rounded-2xl border-2 border-transparent focus:border-brand-light focus:bg-white transition-all font-bold outline-none"
                          />
                        </div>
                      </div>
                      <button 
                        onClick={startQuiz}
                        disabled={!quizCode || !userName || loading}
                        className="w-full py-5 bg-brand-gradient text-white font-bold rounded-2xl shadow-premium hover:shadow-brand-light/30 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-3 group transition-all text-lg"
                      >
                        {loading ? <Loader2 className="animate-spin" /> : <>Bắt đầu ngay <ArrowRight size={22} className="group-hover:translate-x-1.5 transition-transform" /></>}
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Quick Access Feature Cards */}
              <div className="grid md:grid-cols-3 gap-8">
                {[
                  { title: "Dashboard thông minh", desc: "Quản lý toàn bộ bài tập và tiến độ học tập cá nhân hóa.", icon: LayoutDashboard },
                  { title: "Giải thích bằng AI", desc: "Mọi câu hỏi đều có giáo viên ảo hướng dẫn chi tiết 24/7.", icon: Sparkles },
                  { title: "Xuất Excel chuyên nghiệp", desc: "Dễ dàng quản lý điểm số và đề thi cho giáo viên.", icon: Download },
                ].map((item, idx) => (
                  <div key={idx} className="glass-effect p-8 rounded-[32px] border border-white/50 shadow-soft hover:shadow-premium transition-all cursor-default group">
                    <div className="w-12 h-12 bg-white rounded-2xl shadow-soft flex items-center justify-center text-brand mb-6 group-hover:scale-110 transition-transform">
                      <item.icon size={24} />
                    </div>
                    <h4 className="text-xl font-bold mb-2">{item.title}</h4>
                    <p className="text-text-muted text-sm leading-relaxed">{item.desc}</p>
                  </div>
                ))}
              </div>
            </motion.div>
          )}

          {/* View Dashboard / History */}
          {(view === 'dashboard' || view === 'history') && (
            <motion.div 
              key="dashboard"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-10 pb-20"
            >
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div className="space-y-2">
                  <h2 className="text-3xl font-black tracking-tight">
                    {view === 'dashboard' ? 'Bảng điều khiển' : 'Kho đề của tôi'}
                  </h2>
                  <p className="text-text-muted text-sm">
                    {view === 'dashboard' ? 'Chào mừng bạn quay trở lại. Hôm nay chúng ta học gì nào?' : 'Nơi lưu trữ tất cả bộ câu hỏi thông minh của bạn.'}
                  </p>
                </div>
                
                <div className="flex items-center gap-3">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" size={16} />
                    <input 
                      type="text" 
                      placeholder="Tìm theo tên..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-2xl text-sm focus:ring-2 focus:ring-brand/20 outline-none transition-all w-full md:w-64"
                    />
                  </div>
                </div>
              </div>

              {Object.keys(savedQuizzes).length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                  {(Object.values(savedQuizzes) as Quiz[])
                    .filter(quiz => quiz.title.toLowerCase().includes(searchTerm.toLowerCase()))
                    .sort((a, b) => b.createdAt - a.createdAt)
                    .map(quiz => (
                      <div key={quiz.id} className="group bg-white p-6 rounded-[32px] border border-slate-100 shadow-soft hover:shadow-premium hover:border-brand-light transition-all relative overflow-hidden">
                        <div className="absolute top-0 right-0 w-32 h-32 bg-brand/5 rounded-full -mr-16 -mt-16 group-hover:bg-brand/10 transition-all" />
                        
                        <div className="relative space-y-6">
                          <div className="flex justify-between items-start">
                            <div className="w-12 h-12 bg-slate-50 text-brand rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform">
                              <FileText size={24} />
                            </div>
                            <div className="flex flex-col items-end gap-2">
                              <span className="text-[10px] font-black text-brand bg-brand/10 px-2.5 py-1 rounded-full uppercase tracking-widest">
                                ID: {quiz.id}
                              </span>
                            </div>
                          </div>

                          <div>
                            <h4 className="font-bold text-lg text-text-main line-clamp-1 mb-1">{quiz.title}</h4>
                            <div className="flex items-center gap-3 text-text-muted text-xs">
                              <span className="flex items-center gap-1"><Hash size={12} /> {quiz.questions.length} câu</span>
                              <span className="w-1 h-1 bg-slate-200 rounded-full" />
                              <span>{new Date(quiz.createdAt).toLocaleDateString()}</span>
                            </div>
                          </div>

                          <div className="pt-2">
                            <div className="h-1.5 w-full bg-slate-50 rounded-full overflow-hidden mb-4">
                              <div className="h-full bg-brand-gradient w-1/4 opacity-20 group-hover:w-full group-hover:opacity-100 transition-all duration-1000" />
                            </div>
                            <div className="flex items-center gap-2">
                              <button 
                                onClick={() => {
                                  setQuizCode(quiz.id);
                                  setView('start');
                                  window.scrollTo({ top: 0, behavior: 'smooth' });
                                }}
                                className="flex-1 py-3 bg-brand-gradient text-white text-xs font-bold rounded-xl hover:shadow-lg transition-all flex items-center justify-center gap-2"
                              >
                                Làm ngay
                                <ArrowRight size={14} />
                              </button>
                              <button 
                                onClick={() => exportQuizToExcel(quiz.title, quiz.questions)}
                                className="p-3 bg-slate-50 text-text-muted hover:text-brand hover:bg-brand/5 rounded-xl transition-all"
                                title="Xuất Excel"
                              >
                                <Download size={16} />
                              </button>
                              <button 
                                onClick={() => deleteQuiz(quiz.id)}
                                className="p-3 bg-slate-50 text-text-muted hover:text-red-500 hover:bg-red-50 rounded-xl transition-all"
                                title="Xóa"
                              >
                                <Trash2 size={16} />
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                  ))}
                </div>
              ) : (
                <div className="py-20 text-center space-y-6">
                  <div className="w-20 h-20 bg-slate-100 rounded-full flex items-center justify-center mx-auto text-text-muted opacity-50">
                    <SearchCode size={40} />
                  </div>
                  <div className="space-y-2">
                    <p className="text-xl font-bold">Chưa có bài tập nào</p>
                    <p className="text-text-muted max-w-sm mx-auto">Hãy bắt đầu bằng cách tạo một bộ câu hỏi mới từ tài liệu của bạn.</p>
                  </div>
                  <button 
                    onClick={() => setView('create')}
                    className="px-6 py-3 bg-brand-gradient text-white font-bold rounded-2xl shadow-premium"
                  >
                    Tạo bài tập đầu tiên
                  </button>
                </div>
              )}
            </motion.div>
          )}

          {view === 'tutorial' && (
            <motion.div 
              key="tutorial"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="max-w-4xl mx-auto space-y-12 pb-20"
            >
              <div className="text-center space-y-4">
                <div className="inline-flex items-center gap-2 px-3 py-1 bg-brand/5 text-brand text-[10px] font-black uppercase tracking-widest rounded-full">
                  <HelpCircle size={14} />
                  Hướng dẫn sử dụng
                </div>
                <h2 className="text-4xl font-black tracking-tight">Bắt đầu <span className="text-brand-gradient">dễ dàng</span> trong 3 giây</h2>
                <p className="text-text-muted max-w-lg mx-auto">Mọi quy trình đều được tối ưu hóa bằng trí tuệ nhân tạo TungAI.</p>
              </div>

              <div className="grid md:grid-cols-2 gap-8">
                {[
                  { step: '01', title: 'Tải lên tài liệu', desc: 'Chọn file Word (.docx) hoặc PDF chứa danh sách câu hỏi của bạn.', icon: Upload, color: 'text-brand bg-brand/5' },
                  { step: '02', title: 'AI Phân tích', desc: 'Hệ thống tự động nhận diện câu hỏi, đáp án và tạo các phương án gây nhiễu thông minh.', icon: Sparkles, color: 'text-amber-500 bg-amber-50' },
                  { step: '03', title: 'Chia sẻ mã', desc: 'Mọi bài tập đều có mã ID duy nhất. Gửi mã này cho học sinh để làm bài.', icon: Share2, color: 'text-emerald-500 bg-emerald-50' },
                  { step: '04', title: 'Theo dõi tiến độ', desc: 'Xem thống kê điểm số và biểu đồ học tập real-time từ dashboard.', icon: PieChart, color: 'text-blue-500 bg-blue-50' },
                ].map((item, idx) => (
                  <div key={idx} className="group bg-white p-8 rounded-[32px] border border-slate-100 shadow-soft hover:shadow-premium transition-all">
                    <div className="flex items-start justify-between mb-6">
                      <div className={`w-14 h-14 rounded-2xl flex items-center justify-center ${item.color} group-hover:scale-110 transition-transform`}>
                        <item.icon size={28} />
                      </div>
                      <span className="text-4xl font-black text-red-500 italic transition-colors delay-75 group-hover:text-red-600">{item.step}</span>
                    </div>
                    <h4 className="text-xl font-bold mb-2">{item.title}</h4>
                    <p className="text-text-muted text-sm leading-relaxed">{item.desc}</p>
                  </div>
                ))}
              </div>

              <div className="flex justify-center">
                <button 
                  onClick={() => setView('start')}
                  className="px-10 py-4 bg-brand-gradient text-white font-bold rounded-2xl shadow-premium hover:scale-[1.02] transition-all flex items-center gap-2"
                >
                  <Home size={20} />
                  Quay lại trang chủ
                </button>
              </div>
            </motion.div>
          )}

          {view === 'create' && (
            <motion.div 
              key="create"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="space-y-12 pb-20"
            >
              <div className="text-center space-y-4 max-w-2xl mx-auto">
                <div className="inline-flex items-center gap-2 px-3 py-1 bg-brand/5 text-brand text-[10px] font-black uppercase tracking-widest rounded-full">
                  <PlusCircle size={14} />
                  Quiz Generation
                </div>
                <h2 className="text-4xl font-black tracking-tight">Tạo bài tập <span className="text-brand-gradient">mới</span></h2>
                <p className="text-text-muted">Tải file Word hoặc PDF, AI sẽ lo phần còn lại cho bạn.</p>
              </div>

              {!newQuizQuestions.length ? (
                <div className="max-w-xl mx-auto">
                  <div className={`relative group p-16 bg-white border-2 border-dashed border-slate-200 rounded-[40px] hover:border-brand-light hover:bg-brand/5 transition-all text-center ${loading ? 'pointer-events-none' : ''}`}>
                    <input 
                      type="file" 
                      accept=".docx,.pdf" 
                      onChange={handleFileUpload}
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    />
                    <div className="space-y-6">
                      <div className="w-20 h-20 bg-brand/5 text-brand rounded-[28px] mx-auto flex items-center justify-center group-hover:scale-110 group-hover:rotate-3 transition-transform shadow-sm">
                        {loading ? <Loader2 size={36} className="animate-spin" /> : <Upload size={36} />}
                      </div>
                      <div className="space-y-2">
                        <p className="text-xl font-bold text-text-main">Thả file vào đây</p>
                        <p className="text-sm text-text-muted">Hỗ trợ .docx, .pdf (Dung lượng &lt; 10MB)</p>
                      </div>
                      <div className="px-8 py-3 bg-brand/10 text-brand text-xs font-black uppercase tracking-widest rounded-2xl group-hover:bg-brand group-hover:text-white transition-all inline-block">Chọn tệp tin</div>
                    </div>
                  </div>
                  {loading && (
                    <motion.div 
                      initial={{ opacity: 0, y: 10 }} 
                      animate={{ opacity: 1, y: 0 }} 
                      className="mt-8 p-6 bg-white rounded-[32px] flex items-center gap-4 border border-slate-100 shadow-premium"
                    >
                      <div className="w-10 h-10 bg-brand/10 rounded-full flex items-center justify-center">
                        <Loader2 size={20} className="text-brand animate-spin" />
                      </div>
                      <div className="space-y-1">
                        <p className="text-sm font-black text-text-main">AI đang đọc tài liệu...</p>
                        <p className="text-[10px] text-text-muted uppercase tracking-wider">Vui lòng chờ trong giây lát</p>
                      </div>
                    </motion.div>
                  )}
                </div>
              ) : (
                <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
                  <div className="flex flex-col md:flex-row gap-6 items-end justify-between bg-white p-8 rounded-[32px] border border-slate-100 shadow-premium relative overflow-hidden">
                    <div className="absolute top-0 left-0 w-1 bg-brand-gradient h-full" />
                    <div className="flex-1 space-y-2 w-full">
                      <label className="text-[10px] font-black text-text-muted uppercase tracking-widest pl-1">Tiêu đề bộ đề AI</label>
                      <div className="relative">
                        <input 
                          type="text" 
                          value={newQuizTitle}
                          onChange={(e) => setNewQuizTitle(e.target.value)}
                          className="w-full text-2xl font-black text-text-main border-none focus:ring-0 outline-none p-0 bg-transparent"
                        />
                        <div className="h-px w-full bg-slate-100 group-focus-within:bg-brand-light transition-all mt-1" />
                      </div>
                    </div>
                    <div className="flex items-center gap-3 w-full md:w-auto">
                      <button 
                        onClick={() => exportQuizToExcel(newQuizTitle, newQuizQuestions)}
                        className="flex-1 md:flex-none flex items-center justify-center gap-2 px-6 py-4 bg-slate-50 text-text-muted font-bold rounded-2xl hover:bg-emerald-50 hover:text-emerald-600 transition-all"
                      >
                        <Download size={18} />
                        <span className="hidden sm:inline text-sm">Xuất Excel</span>
                      </button>
                      <button 
                        onClick={finalizeQuiz}
                        className="flex-1 md:flex-none flex items-center justify-center gap-3 px-8 py-4 bg-brand-gradient text-white font-bold rounded-2xl shadow-premium hover:shadow-brand-light/30 transition-all"
                      >
                        <CheckCircle size={20} />
                        <span className="text-sm">Lưu & Xuất bản</span>
                      </button>
                    </div>
                  </div>

                  <div className="grid gap-6">
                    {newQuizQuestions.map((q, idx) => (
                      <div key={q.id} className="group bg-white p-8 rounded-[32px] border border-slate-100 shadow-soft hover:shadow-premium transition-all space-y-6">
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex items-start gap-5">
                            <span className="flex-shrink-0 w-10 h-10 rounded-xl bg-brand/5 text-brand flex items-center justify-center text-xs font-black">
                              {idx + 1}
                            </span>
                            <div className="space-y-1">
                              <p className="text-lg font-bold text-text-main leading-relaxed">{q.question}</p>
                              <p className="text-[10px] font-black text-text-muted uppercase tracking-widest">Loại: Trắc nghiệm khách quan</p>
                            </div>
                          </div>
                          <button 
                            onClick={() => setNewQuizQuestions(p => p.filter(item => item.id !== q.id))}
                            className="text-text-muted hover:text-red-500 p-2 hover:bg-red-50 rounded-xl transition-all opacity-0 group-hover:opacity-100"
                          >
                            <Trash2 size={18} />
                          </button>
                        </div>
                        
                        <div className="grid md:grid-cols-2 gap-4">
                          <div className="p-5 border-2 border-emerald-500/20 bg-emerald-50/30 rounded-2xl flex items-center gap-4">
                            <div className="w-6 h-6 bg-emerald-500 text-white rounded-full flex items-center justify-center text-[10px] font-bold">✓</div>
                            <span className="text-sm font-bold text-emerald-900">{q.correctAnswer}</span>
                          </div>
                          {q.distractors.map((d, dIdx) => (
                            <div key={dIdx} className="p-5 bg-slate-50/50 border border-slate-100 rounded-2xl flex items-center gap-4">
                               <div className="w-6 h-6 bg-slate-200 text-slate-500 rounded-full flex items-center justify-center text-[10px] font-bold">✕</div>
                               <span className="text-sm text-text-muted font-medium italic">{d}</span>
                            </div>
                          ))}
                        </div>

                        <div className="bg-brand/5 p-5 rounded-2xl border border-brand/10 relative overflow-hidden">
                           <div className="absolute top-0 left-0 w-1 bg-brand h-full opacity-50" />
                           <div className="flex items-center gap-2 mb-2">
                             <Sparkles size={14} className="text-brand" />
                             <span className="text-[10px] font-black text-brand uppercase tracking-widest">AI Thầy Tùng Giải thích</span>
                           </div>
                           <p className="text-sm text-text-main leading-relaxed italic">{q.explanation}</p>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="flex justify-center pt-8">
                    <button 
                      onClick={() => {
                        setNewQuizQuestions([]);
                        setNewQuizTitle('');
                        setView('start');
                      }}
                      className="px-8 py-3 text-text-muted font-black text-xs uppercase tracking-widest hover:text-red-500 transition-colors"
                    >
                      Hủy bỏ & Quay về
                    </button>
                  </div>
                </div>
              )}
            </motion.div>
          )}

          {view === 'taking' && currentQuiz && (
            <motion.div 
              key="taking"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="max-w-3xl mx-auto space-y-8 pb-20"
            >
              <div className="flex items-center justify-between bg-white p-6 rounded-[32px] border border-slate-100 shadow-soft">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-brand/5 text-brand rounded-2xl flex items-center justify-center">
                    <BookOpen size={24} />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-text-main line-clamp-1">{currentQuiz.title}</h2>
                    <p className="text-xs text-text-muted font-medium">Thí sinh: <span className="text-brand font-bold">{userName}</span></p>
                  </div>
                </div>
                <div className="px-5 py-2.5 bg-brand-gradient text-white rounded-2xl font-black text-sm shadow-brand-light/20 shadow-lg">
                  {currentQuestionIndex + 1} / {currentQuiz.questions.length}
                </div>
              </div>

              {/* Progress Bar */}
              <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                <motion.div 
                  initial={{ width: 0 }}
                  animate={{ width: `${((currentQuestionIndex + 1) / currentQuiz.questions.length) * 100}%` }}
                  className="h-full bg-brand-gradient"
                />
              </div>

              <AnimatePresence mode="wait">
                <motion.div 
                  key={currentQuiz.questions[currentQuestionIndex].id}
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="bg-white p-8 md:p-12 rounded-[40px] border border-slate-100 shadow-premium relative overflow-hidden"
                >
                  <div className="absolute top-0 left-0 w-1.5 h-full bg-brand" />
                  <div className="flex justify-between items-start mb-8">
                    <span className="text-[10px] font-black text-brand bg-brand/5 px-3 py-1 rounded-full uppercase tracking-widest">CÂU {String(currentQuestionIndex + 1).padStart(2, '0')}</span>
                  </div>
                  <p className="text-2xl font-bold text-text-main text-center leading-relaxed mb-10">
                    {currentQuiz.questions[currentQuestionIndex].question}
                  </p>

                  <div className="grid gap-4">
                    {currentQuiz.questions[currentQuestionIndex].options.map((option, oIdx) => (
                      <button 
                        key={oIdx}
                        onClick={() => {
                          const qId = currentQuiz.questions[currentQuestionIndex].id;
                          setUserAnswers(p => ({ ...p, [qId]: option }));
                        }}
                        className={`w-full p-6 text-left rounded-[28px] border-2 transition-all flex items-center justify-between group relative overflow-hidden ${
                          userAnswers[currentQuiz.questions[currentQuestionIndex].id] === option 
                            ? 'bg-brand/5 border-brand shadow-brand-light/10 ring-4 ring-brand/5' 
                            : 'bg-slate-50/50 border-slate-100 hover:border-brand-light hover:bg-brand/5 hover:scale-[1.01]'
                        }`}
                      >
                        <div className="flex items-center gap-5">
                          <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-black text-sm transition-all ${
                            userAnswers[currentQuiz.questions[currentQuestionIndex].id] === option 
                              ? 'bg-brand text-white scale-110' 
                              : 'bg-white text-text-muted group-hover:text-brand border border-slate-200'
                          }`}>
                            {String.fromCharCode(65 + oIdx)}
                          </div>
                          <span className={`text-lg font-bold transition-colors ${
                            userAnswers[currentQuiz.questions[currentQuestionIndex].id] === option 
                              ? 'text-brand' 
                              : 'text-text-main group-hover:text-brand'
                          }`}>
                            {option}
                          </span>
                        </div>
                        {userAnswers[currentQuiz.questions[currentQuestionIndex].id] === option && (
                          <motion.div 
                            initial={{ scale: 0 }}
                            animate={{ scale: 1 }}
                            className="bg-brand text-white w-6 h-6 rounded-full flex items-center justify-center"
                          >
                            <CheckCircle size={16} />
                          </motion.div>
                        )}
                      </button>
                    ))}
                  </div>
                </motion.div>
              </AnimatePresence>

              <div className="flex items-center justify-between gap-4">
                <button 
                  disabled={currentQuestionIndex === 0}
                  onClick={() => setCurrentQuestionIndex(p => p - 1)}
                  className="px-8 py-4 bg-white text-text-muted font-bold rounded-2xl border border-slate-200 hover:text-text-main hover:border-brand-light disabled:opacity-30 disabled:cursor-not-allowed transition-all flex items-center gap-2"
                >
                  <ArrowLeft size={20} />
                  Quay lại
                </button>
                {currentQuestionIndex === currentQuiz.questions.length - 1 ? (
                  <button 
                    onClick={submitQuiz}
                    disabled={Object.keys(userAnswers).length < currentQuiz.questions.length}
                    className="flex-1 py-4 bg-brand-gradient text-white font-black rounded-2xl shadow-premium hover:shadow-brand-light/30 disabled:opacity-50 transition-all flex items-center justify-center gap-3"
                  >
                    Nộp bài & Hoàn thành
                    <CheckCircle size={24} />
                  </button>
                ) : (
                  <button 
                    onClick={() => setCurrentQuestionIndex(p => p + 1)}
                    disabled={!userAnswers[currentQuiz.questions[currentQuestionIndex].id]}
                    className="flex-1 py-4 bg-brand-gradient text-white font-black rounded-2xl shadow-premium hover:shadow-brand-light/30 disabled:opacity-50 transition-all flex items-center justify-center gap-3 group"
                  >
                    Câu tiếp theo
                    <ArrowRight size={24} className="group-hover:translate-x-1.5 transition-transform" />
                  </button>
                )}
              </div>
            </motion.div>
          )}

          {view === 'result' && attemptResult && currentQuiz && (
            <motion.div 
              key="result"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="max-w-3xl mx-auto space-y-12 pb-20"
            >
              <div className="text-center space-y-8 bg-white p-10 lg:p-12 rounded-[40px] border border-slate-100 shadow-premium relative overflow-hidden">
                <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-2 bg-brand-gradient" />
                
                <div className="relative inline-block">
                  <motion.div 
                    initial={{ scale: 0, rotate: -45 }}
                    animate={{ scale: 1, rotate: 6 }}
                    transition={{ type: "spring", damping: 12 }}
                    className="w-32 h-32 bg-brand-gradient rounded-[32px] flex items-center justify-center text-white shadow-brand-light/40 shadow-2xl"
                  >
                    <Trophy size={64} className="-rotate-6" />
                  </motion.div>
                  <motion.div 
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.5 }}
                    className="absolute -top-4 -right-4 bg-yellow-400 text-white px-4 py-2 rounded-2xl font-black text-xl shadow-xl shadow-yellow-200/50"
                  >
                    {Math.round((attemptResult.score / attemptResult.total) * 100)}%
                  </motion.div>
                </div>

                <div className="space-y-3">
                  <h2 className="text-4xl font-black tracking-tight text-text-main">
                    {attemptResult.score === attemptResult.total ? 'Tuyệt vời, 10 điểm!' : 'Hoàn thành xuất sắc!'}
                  </h2>
                  <p className="text-text-muted font-medium">Chúc mừng <span className="font-bold text-brand">{attemptResult.userName}</span> đã chinh phục được bài tập này.</p>
                </div>
                
                <div className="grid grid-cols-2 gap-8 py-10 border-y border-slate-100">
                  <div className="space-y-1">
                    <p className="text-5xl font-black text-emerald-500">{attemptResult.score}</p>
                    <p className="text-[10px] font-black text-text-muted uppercase tracking-[0.2em]">Câu trả lời đúng</p>
                  </div>
                  <div className="space-y-1 border-l border-slate-100">
                    <p className="text-5xl font-black text-slate-200">{attemptResult.total}</p>
                    <p className="text-[10px] font-black text-text-muted uppercase tracking-[0.2em]">Tổng số câu hỏi</p>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-4 pt-4">
                  <button 
                    onClick={() => {
                      setView('taking');
                      setCurrentQuestionIndex(0);
                      setUserAnswers({});
                    }}
                    className="flex-1 py-4 bg-brand/5 text-brand font-black rounded-2xl hover:bg-brand hover:text-white transition-all flex items-center justify-center gap-2 group"
                  >
                    <RefreshCw size={20} className="group-hover:rotate-180 transition-transform duration-500" />
                    Thử sức lại
                  </button>
                  <button 
                    onClick={() => setView('start')}
                    className="flex-1 py-4 bg-brand-gradient text-white font-black rounded-2xl shadow-premium hover:shadow-brand-light/40 transition-all flex items-center justify-center gap-2"
                  >
                    <Home size={20} />
                    Về trang chủ
                  </button>
                </div>
              </div>

              <div className="space-y-8">
                <div className="flex items-center justify-between px-2">
                  <h3 className="text-2xl font-black text-text-main">Phân tích chi tiết</h3>
                  <div className="flex items-center gap-2 text-text-muted text-xs font-bold bg-slate-100 px-3 py-1.5 rounded-full uppercase tracking-wider">
                    <Sparkles size={14} className="text-brand" />
                    AI Explanations
                  </div>
                </div>

                <div className="grid gap-6">
                  {currentQuiz.questions.map((q, idx) => {
                    const isCorrect = attemptResult.answers[q.id] === q.correctAnswer;
                    return (
                      <motion.div 
                        initial={{ opacity: 0, y: 20 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        key={q.id} 
                        className="bg-white p-8 rounded-[32px] border border-slate-100 shadow-soft space-y-6 relative overflow-hidden"
                      >
                        <div className={`absolute top-0 left-0 w-1.5 h-full ${isCorrect ? 'bg-emerald-500' : 'bg-red-500'}`} />
                        
                        <div className="flex items-start gap-4">
                          <span className={`flex-shrink-0 w-10 h-10 rounded-xl flex items-center justify-center text-sm font-black ${isCorrect ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-600'}`}>
                            {idx + 1}
                          </span>
                          <p className="text-lg font-bold text-text-main pt-1 leading-relaxed">{q.question}</p>
                        </div>

                        <div className="grid gap-4">
                          <div className={`p-5 rounded-2xl flex items-center justify-between border-2 ${isCorrect ? 'bg-emerald-50/50 border-emerald-500/20' : 'bg-red-50/50 border-red-500/20'}`}>
                            <div className="flex items-center gap-4">
                              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-white ${isCorrect ? 'bg-emerald-500' : 'bg-red-500'}`}>
                                {isCorrect ? <Check size={16} strokeWidth={3} /> : <X size={16} strokeWidth={3} />}
                              </div>
                              <div>
                                <p className="text-[10px] font-black uppercase tracking-widest text-text-muted mb-0.5">Lựa chọn của bạn</p>
                                <p className={`text-base font-bold ${isCorrect ? 'text-emerald-900' : 'text-red-900'}`}>{attemptResult.answers[q.id] || '(Chưa trả lời)'}</p>
                              </div>
                            </div>
                          </div>

                          {!isCorrect && (
                            <div className="p-5 bg-emerald-50/30 border-2 border-emerald-500/10 rounded-2xl flex items-center gap-4">
                              <div className="w-8 h-8 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center">
                                <Check size={16} strokeWidth={3} />
                              </div>
                              <div>
                                <p className="text-[10px] font-black uppercase tracking-widest text-text-muted mb-0.5">Đáp án đúng</p>
                                <p className="text-base font-bold text-emerald-900">{q.correctAnswer}</p>
                              </div>
                            </div>
                          )}

                          <div className="bg-brand/5 p-6 rounded-2xl border border-brand/10 relative">
                             <div className="flex items-center gap-2 mb-3">
                               <Sparkles size={14} className="text-brand" />
                               <span className="text-[10px] font-black text-brand uppercase tracking-widest">AI Thầy Tùng Phân tích</span>
                             </div>
                             <p className="text-sm text-text-main leading-relaxed italic">{q.explanation}</p>
                          </div>
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Footer */}
      <footer className="py-12 px-6 border-t border-gray-100 text-center space-y-4 bg-white mt-20">
        <p className="text-slate-400 text-sm max-w-2xl mx-auto leading-relaxed">
          © 2026 TungAI. Ứng dụng này được phát triển bởi <span className="font-bold text-slate-600">Phạm Thanh Tùng</span> nhằm mục đích hỗ trợ học tập hiệu quả hơn cùng công nghệ AI hiện đại!
        </p>
      </footer>

      {/* Chat Bot */}
      <ChatBot 
        currentContext={
          view === 'taking' && currentQuiz 
            ? `Người dùng đang làm bài: ${currentQuiz.title}. Câu hỏi hiện tại (${currentQuestionIndex + 1}/${currentQuiz.questions.length}): "${currentQuiz.questions[currentQuestionIndex].question}".`
            : view === 'result' && attemptResult && currentQuiz
            ? `Người dùng vừa hoàn thành bài: ${currentQuiz.title}. Điểm số: ${attemptResult.score}/${attemptResult.total}.`
            : undefined
        }
      />
    </div>
  </div>
);
}
