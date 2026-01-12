
import React, { useState, useEffect } from 'react';
import { listLessonsFromPDF, generateQuizFromLesson } from './services/geminiService';
import { AppState, Quiz, UserAnswer } from './types';
import QuizPlayer from './components/QuizPlayer';
import ResultView from './components/ResultView';

const App: React.FC = () => {
  const [state, setState] = useState<AppState>('WELCOME');
  const [error, setError] = useState<string | null>(null);
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [userAnswers, setUserAnswers] = useState<UserAnswer[]>([]);
  const [numQuestions, setNumQuestions] = useState(10);
  const [file, setFile] = useState<File | null>(null);
  const [lessons, setLessons] = useState<string[]>([]);
  const [selectedLesson, setSelectedLesson] = useState<string>("");

  // Kiểm tra xem helper aistudio có tồn tại không
  const aistudio = (window as any).aistudio;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
      setError(null);
      setLessons([]);
      setSelectedLesson("");
    }
  };

  const handleError = (err: any) => {
    console.error(err);
    const msg = err.message || "";
    
    // Nếu lỗi do chưa chọn Key hoặc Key không tìm thấy, mở hộp thoại chọn Key
    if (msg.includes("Requested entity was not found") && aistudio) {
      setError("Vui lòng cấu hình API Key từ dự án có trả phí để tiếp tục.");
      aistudio.openSelectKey();
    } else {
      setError(msg || "Đã có lỗi xảy ra. Vui lòng thử lại.");
    }
  };

  const handleOpenKeySelection = async () => {
    if (aistudio) {
      await aistudio.openSelectKey();
      // Theo quy tắc, giả định chọn thành công và cho phép vào app
      setState('IDLE');
    } else {
      setError("Hệ thống quản lý Key không khả dụng trong môi trường này.");
    }
  };

  const handleScanLessons = async () => {
    if (!file) return;

    setState('LISTING_LESSONS');
    setError(null);
    try {
      const foundLessons = await listLessonsFromPDF(file);
      if (foundLessons.length === 0) {
        throw new Error("Không tìm thấy danh sách bài học cụ thể. Hãy thử file PDF khác rõ nét hơn.");
      }
      setLessons(foundLessons);
      setState('SELECTING_LESSON');
    } catch (err: any) {
      handleError(err);
      setState('IDLE');
    }
  };

  const handleStartQuiz = async () => {
    if (!file || !selectedLesson) return;
    
    setState('GENERATING');
    setError(null);

    try {
      const generatedQuiz = await generateQuizFromLesson(file, selectedLesson, numQuestions);
      setQuiz(generatedQuiz);
      setState('QUIZ');
    } catch (err: any) {
      handleError(err);
      setState('SELECTING_LESSON');
    }
  };

  const finishQuiz = (answers: UserAnswer[]) => {
    setUserAnswers(answers);
    setState('RESULT');
  };

  const resetApp = () => {
    setState('IDLE');
    setQuiz(null);
    setFile(null);
    setLessons([]);
    setSelectedLesson("");
    setUserAnswers([]);
    setError(null);
  };

  const handleBackToSelection = () => {
    setQuiz(null);
    setUserAnswers([]);
    setSelectedLesson("");
    setState('SELECTING_LESSON');
  };

  return (
    <div className="min-h-screen pb-12 bg-[#f8fafc]">
      {state !== 'WELCOME' && (
        <nav className="bg-white border-b border-slate-100 sticky top-0 z-50 shadow-sm">
          <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
            <div className="flex items-center gap-3 cursor-pointer" onClick={resetApp}>
              <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center shadow-lg shadow-indigo-200 transform transition-transform hover:scale-105">
                <svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                </svg>
              </div>
              <h1 className="text-xl font-black bg-clip-text text-transparent bg-gradient-to-r from-indigo-600 to-sky-600 uppercase tracking-tight">
                Hệ thống lại kiến thức
              </h1>
            </div>
          </div>
        </nav>
      )}

      <main className={`max-w-6xl mx-auto px-6 ${state === 'WELCOME' ? 'flex items-center justify-center min-h-screen' : 'pt-12'}`}>
        
        {state === 'WELCOME' && (
          <div className="w-full max-w-md bg-white rounded-[2rem] shadow-2xl p-10 border border-slate-100 text-center animate-in fade-in zoom-in duration-500">
            <div className="mb-8 flex justify-center">
              <div className="relative">
                <div className="absolute -inset-1 bg-indigo-100 rounded-full blur-lg opacity-50"></div>
                <svg className="relative w-24 h-24 text-indigo-500" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                   <path d="M12 2C10.3431 2 9 3.34315 9 5V6H6C4.89543 6 4 6.89543 4 8V18C4 19.1046 4.89543 20 6 20H18C19.1046 20 20 19.1046 20 18V8C20 6.89543 19.1046 6 18 6H15V5C15 3.34315 13.6569 2 12 2Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                   <path d="M9 11H9.01" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
                   <path d="M15 11H15.01" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
                   <path d="M10 15C10 15 11 16 12 16C13 16 14 15 14 15" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                   <path d="M12 2V4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                   <path d="M7 6V4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                   <path d="M17 6V4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </div>
            </div>

            <h2 className="text-3xl font-black text-indigo-600 mb-2 uppercase tracking-tight">ỨNG DỤNG SOẠN KHBD</h2>
            <p className="text-slate-500 font-medium mb-10 leading-relaxed">
              Hệ thống ôn tập kiến thức thông minh<br/>với trợ lý Gemini AI
            </p>

            <div className="space-y-4">
              <div className="text-left">
                <label className="flex items-center text-sm font-bold text-slate-700 mb-2 gap-2">
                  <span className="text-lg">🤖</span> Trạng thái Gemini AI
                </label>
                <div className="w-full p-4 bg-slate-50 rounded-2xl border border-slate-200 flex items-center justify-between">
                  <span className="text-slate-500 text-sm font-medium">Khóa API: Tự động/Hệ thống</span>
                  <div className="flex items-center gap-1.5 px-2 py-1 bg-green-100 rounded-full">
                    <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                    <span className="text-[10px] font-bold text-green-700 uppercase">Sẵn sàng</span>
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-3">
                <button
                  onClick={() => setState('IDLE')}
                  className="w-full py-5 rounded-2xl bg-indigo-600 text-white font-black text-lg shadow-xl shadow-indigo-100 hover:bg-indigo-700 transition-all transform hover:scale-[1.02] active:scale-[0.98]"
                >
                  Bắt đầu ngay
                </button>

                {aistudio && (
                  <button
                    onClick={handleOpenKeySelection}
                    className="w-full py-3 rounded-xl border-2 border-slate-100 text-slate-500 font-bold text-sm hover:bg-slate-50 transition-all flex items-center justify-center gap-2"
                  >
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
                    </svg>
                    Cấu hình API Key (nếu cần)
                  </button>
                )}
              </div>

              <div className="pt-4 border-t border-slate-50">
                <p className="text-slate-400 text-[11px] leading-snug">
                  Lưu ý: Bạn nên sử dụng API Key từ một dự án GCP có tính phí (Paid project) để đảm bảo hiệu suất tối ưu. 
                  <a href="https://ai.google.dev/gemini-api/docs/billing" target="_blank" rel="noreferrer" className="text-indigo-400 ml-1 hover:underline">Xem tài liệu Billing</a>
                </p>
              </div>
            </div>
          </div>
        )}

        {state === 'IDLE' && (
          <div className="max-w-xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
            <div className="text-center space-y-4">
              <h2 className="text-4xl font-black text-slate-900 leading-tight">ÔN TẬP KIẾN THỨC</h2>
              <p className="text-slate-500 text-lg leading-relaxed">Tải tài liệu PDF bài học để AI giúp bạn soạn đề trắc nghiệm.</p>
            </div>

            <div className="bg-white p-8 rounded-3xl shadow-xl border border-slate-100 space-y-8">
              <div className="space-y-4">
                <label className="block text-sm font-bold text-slate-700 uppercase tracking-wider text-center">Bước 1: Tải tài liệu SGK (PDF)</label>
                <div className={`relative group border-2 border-dashed rounded-2xl p-10 transition-all ${file ? 'border-indigo-500 bg-indigo-50 shadow-inner' : 'border-slate-200 hover:border-indigo-400 bg-slate-50'}`}>
                  <input 
                    type="file" 
                    accept="application/pdf"
                    onChange={handleFileChange}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10" 
                  />
                  <div className="text-center">
                    {file ? (
                      <div className="space-y-3">
                        <div className="w-14 h-14 bg-indigo-600 rounded-2xl flex items-center justify-center mx-auto shadow-lg transform transition-transform group-hover:scale-110">
                          <svg className="w-8 h-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                          </svg>
                        </div>
                        <p className="text-indigo-900 font-bold text-lg truncate max-w-[250px] mx-auto">{file.name}</p>
                        <p className="text-indigo-600 text-sm font-medium">Sẵn sàng phân tích bài học</p>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        <div className="w-16 h-16 bg-white rounded-2xl flex items-center justify-center mx-auto shadow-sm group-hover:scale-110 transition-transform">
                          <svg className="w-8 h-8 text-slate-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                          </svg>
                        </div>
                        <p className="text-slate-600 font-bold">Thả file PDF vào đây hoặc nhấn để chọn</p>
                        <p className="text-slate-400 text-sm">Chấp nhận sách giáo khoa, bài giảng...</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {error && (
                <div className="p-4 bg-red-50 border border-red-100 rounded-xl flex items-start gap-3">
                  <svg className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <p className="text-red-700 text-sm font-medium leading-relaxed">{error}</p>
                </div>
              )}

              <button
                disabled={!file}
                onClick={handleScanLessons}
                className={`w-full py-5 rounded-2xl font-black text-xl text-white shadow-xl transition-all transform hover:scale-[1.02] active:scale-[0.98] ${
                  file ? 'bg-indigo-600 hover:bg-indigo-700 shadow-indigo-200' : 'bg-slate-300 cursor-not-allowed shadow-none'
                }`}
              >
                Tiếp tục: Tìm bài học
              </button>
            </div>
          </div>
        )}

        {state === 'SELECTING_LESSON' && (
          <div className="max-w-2xl mx-auto space-y-8 animate-in slide-in-from-right-8 duration-500">
            <div className="text-center space-y-2">
              <h2 className="text-3xl font-black text-slate-900">Chọn nội dung muốn ôn tập</h2>
              <p className="text-slate-500">Tìm thấy {lessons.length} bài học/chương trong tài liệu.</p>
            </div>

            <div className="bg-white p-8 rounded-3xl shadow-xl border border-slate-100 space-y-8">
              <div className="space-y-4">
                <label className="block text-sm font-bold text-slate-700 uppercase tracking-wider">Danh sách bài học</label>
                <div className="grid grid-cols-1 gap-3 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
                  {lessons.map((lesson, idx) => (
                    <button
                      key={idx}
                      onClick={() => setSelectedLesson(lesson)}
                      className={`p-5 text-left rounded-2xl border-2 transition-all group relative overflow-hidden ${
                        selectedLesson === lesson 
                        ? 'border-indigo-600 bg-indigo-50 text-indigo-900 font-bold shadow-md' 
                        : 'border-slate-100 hover:border-indigo-300 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex justify-between items-center relative z-10">
                        <span className="flex-1 pr-4">{lesson}</span>
                        {selectedLesson === lesson && (
                          <svg className="w-5 h-5 text-indigo-600" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                          </svg>
                        )}
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-4">
                <div className="flex justify-between items-end">
                  <label className="text-sm font-bold text-slate-700 uppercase tracking-wider">Độ dài đề thi</label>
                  <span className="text-indigo-600 font-black text-xl">{numQuestions} câu hỏi</span>
                </div>
                <input 
                  type="range" 
                  min="5" 
                  max="20" 
                  step="5"
                  value={numQuestions}
                  onChange={(e) => setNumQuestions(parseInt(e.target.value))}
                  className="w-full h-2.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                />
              </div>

              <div className="flex gap-4">
                <button
                  onClick={() => setState('IDLE')}
                  className="flex-1 py-4 rounded-2xl font-bold text-slate-500 border-2 border-slate-100 hover:bg-slate-50 transition-all active:scale-95"
                >
                  Quay lại
                </button>
                <button
                  disabled={!selectedLesson}
                  onClick={handleStartQuiz}
                  className={`flex-[2] py-4 rounded-2xl font-black text-white shadow-lg transition-all transform hover:scale-[1.02] active:scale-95 ${
                    selectedLesson ? 'bg-indigo-600 hover:bg-indigo-700 shadow-indigo-200' : 'bg-slate-300 cursor-not-allowed'
                  }`}
                >
                  Bắt đầu tạo câu hỏi
                </button>
              </div>
            </div>
          </div>
        )}

        {(state === 'LISTING_LESSONS' || state === 'GENERATING') && (
          <div className="flex flex-col items-center justify-center py-20 text-center space-y-8 animate-in zoom-in duration-500">
            <div className="relative">
              <div className="w-24 h-24 border-8 border-slate-100 border-t-indigo-600 rounded-full animate-spin"></div>
              <div className="absolute inset-0 flex items-center justify-center">
                <svg className="w-8 h-8 text-indigo-600 animate-bounce" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
              </div>
            </div>
            <div className="space-y-3">
              <h2 className="text-2xl font-bold text-slate-800">
                {state === 'LISTING_LESSONS' ? 'Đang đọc mục lục tài liệu...' : 'Đang biên soạn câu hỏi từ nội dung bài...'}
              </h2>
              <p className="text-slate-500 max-w-xs mx-auto">Gemini AI đang phân tích dữ liệu chuyên sâu để tạo ra các câu hỏi chính xác nhất.</p>
            </div>
          </div>
        )}

        {state === 'QUIZ' && quiz && (
          <QuizPlayer quiz={quiz} onFinish={finishQuiz} />
        )}

        {state === 'RESULT' && quiz && (
          <div className="animate-in fade-in duration-700">
            <ResultView 
              quiz={quiz} 
              userAnswers={userAnswers} 
              onRestart={resetApp} 
              onContinue={handleBackToSelection}
            />
          </div>
        )}
      </main>

      <style dangerouslySetInnerHTML={{ __html: `
        .custom-scrollbar::-webkit-scrollbar {
          width: 8px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: #f1f5f9;
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: #cbd5e1;
          border-radius: 10px;
          border: 2px solid #f1f5f9;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: #94a3b8;
        }
      `}} />
    </div>
  );
};

export default App;
