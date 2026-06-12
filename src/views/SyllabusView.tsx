import { useState, useEffect } from 'react';
import { ChevronDown, CheckCircle2, Circle } from 'lucide-react';
import { topics, academicTopics } from '../data/syllabus';
import { db, doc, onSnapshot, setDoc } from '../lib/firebase';

export function SyllabusView({ profile }: { profile?: any }) {
  const [openTopic, setOpenTopic] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'foundation' | 'academic'>('foundation');
  const [completedLessons, setCompletedLessons] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const unsubscribe = onSnapshot(doc(db, 'settings', 'syllabusProgress'), (docSnapshot) => {
      if (docSnapshot.exists()) {
        setCompletedLessons(docSnapshot.data() || {});
      }
    });

    return () => unsubscribe();
  }, []);

  const toggleLesson = async (lessonId: string, currentState: boolean) => {
    if (profile?.role !== 'admin') return;
    
    // Optimistic update
    const newCompleted = { ...completedLessons, [lessonId]: !currentState };
    setCompletedLessons(newCompleted);

    try {
      await setDoc(doc(db, 'settings', 'syllabusProgress'), newCompleted, { merge: true });
    } catch (e) {
      console.error("Error updating progress", e);
      // Revert optimism if failed
      setCompletedLessons(completedLessons);
    }
  };

  return (
    <div className="w-full max-w-[900px] mx-auto py-6">
      {/* Tabs */}
      <div className="flex gap-4 mb-6">
        <button 
          onClick={() => setActiveTab('foundation')}
          className={`px-6 py-3 rounded-xl font-bold text-sm transition-all flex-1 md:flex-none ${
            activeTab === 'foundation' 
              ? 'bg-indigo-600 text-white shadow-md border-indigo-600' 
              : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
          }`}
        >
          Foundation
        </button>
        <button 
          onClick={() => setActiveTab('academic')}
          className={`px-6 py-3 rounded-xl font-bold text-sm transition-all flex-1 md:flex-none ${
            activeTab === 'academic' 
              ? 'bg-indigo-600 text-white shadow-md border-indigo-600' 
              : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
          }`}
        >
          Academic
        </button>
      </div>

      {activeTab === 'foundation' && (
        <>
          {/* Top Stats Row */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-8">
        <div className="bg-[#fafaf7] p-5 rounded-2xl flex flex-col items-center md:items-start text-center md:text-left shadow-sm border border-slate-100">
            <span className="text-[1.75rem] font-semibold text-[#1a73e8] mb-1 leading-none">{topics.length}</span>
            <span className="text-[#5f6368] text-sm font-medium">Topics</span>
        </div>
        <div className="bg-[#fafaf7] p-5 rounded-2xl flex flex-col items-center md:items-start text-center md:text-left shadow-sm border border-slate-100">
            <span className="text-[1.75rem] font-semibold text-[#b06000] mb-1 leading-none">
              {topics.reduce((acc, t) => acc + t.lessons.length, 0)}
            </span>
            <span className="text-[#5f6368] text-sm font-medium">Lessons</span>
        </div>
        <div className="bg-[#fafaf7] p-5 rounded-2xl flex flex-col items-center md:items-start text-center md:text-left shadow-sm border border-slate-100">
            <span className="text-[1.75rem] font-semibold text-[#d93025] mb-1 leading-none">3</span>
            <span className="text-[#5f6368] text-sm font-medium">Levels</span>
        </div>
      </div>

      {/* Topics List */}
      <div className="flex flex-col gap-4">
        {topics.map((topic) => {
          const isOpen = openTopic === topic.num;
          return (
            <div 
              key={topic.num} 
              className="bg-white border border-slate-200 rounded-2xl overflow-hidden relative shadow-sm transition-all"
            >
              <div 
                className="flex items-center justify-between p-5 cursor-pointer relative z-10 bg-transparent"
                onClick={() => setOpenTopic(isOpen ? null : topic.num)}
              >
                {/* Left side */}
                <div className="flex items-center gap-5">
                  <div 
                    className="w-11 h-11 rounded-full flex items-center justify-center font-semibold text-base shrink-0"
                    style={{ backgroundColor: topic.bg, color: topic.color }}
                  >
                    {topic.num}
                  </div>
                  <div>
                    <h2 className="text-[1.15rem] font-semibold text-slate-900 mb-1">{topic.title}</h2>
                    <p className="text-sm text-slate-500">{topic.subtitle}</p>
                  </div>
                </div>

                {/* Right side */}
                <div className="flex flex-col md:flex-row items-end md:items-center gap-2 md:gap-3">
                  <span 
                    className="px-3.5 py-1.5 rounded-full text-[13px] font-medium shrink-0" 
                    style={{ backgroundColor: topic.bg, color: topic.color }}
                  >
                    {topic.week}
                  </span>
                  <span className="bg-slate-50 border border-slate-200 px-3.5 py-1.5 rounded-full text-[13px] font-medium text-slate-700 shrink-0">
                    {topic.sessions}
                  </span>
                  <ChevronDown className={`text-slate-400 w-6 h-6 transition-transform duration-300 ml-2 hidden md:block ${isOpen ? 'rotate-180' : ''}`} />
                </div>
                
                {/* Progress bar line spanning the bottom of the unexpanded card */}
                <div 
                  className="absolute bottom-0 left-0 h-1 rounded-r-md transition-all duration-700" 
                  style={{ width: `${(topic.lessons.filter((_, idx) => completedLessons[`${topic.num}-${idx}`]).length / topic.lessons.length) * 100}%`, backgroundColor: topic.color }}
                />
              </div>

              {/* Body Content */}
              {isOpen && (
                <div className="border-t border-slate-100">
                  <div className="grid grid-cols-[60px_60px_1fr] bg-slate-50/80 px-6 py-4 font-bold text-[11px] text-slate-800 tracking-wider">
                     <div className="text-center">DONE</div>
                     <div className="text-center">NO.</div>
                     <div className="pl-6">আলোচ্য বিষয়</div>
                  </div>
                  <div>
                    {topic.lessons.map((lesson, idx) => {
                      const lessonId = `${topic.num}-${idx}`;
                      const isCompleted = !!completedLessons[lessonId];
                      return (
                        <div 
                          key={idx} 
                          className="grid grid-cols-[60px_60px_1fr] border-b last:border-b-0 border-slate-100 px-6 py-4 hover:bg-slate-50/50 transition-colors"
                        >
                          <div className="flex justify-center items-start pt-1">
                            <button
                              onClick={() => toggleLesson(lessonId, isCompleted)}
                              className={`flex-shrink-0 transition-all ${profile?.role === 'admin' ? 'cursor-pointer hover:scale-110' : 'cursor-default'} ${isCompleted ? 'text-green-500' : 'text-slate-300'}`}
                              disabled={profile?.role !== 'admin'}
                            >
                              {isCompleted ? <CheckCircle2 className="w-5 h-5 drop-shadow-sm" /> : <div className="w-5 h-5 rounded border-[2px] border-slate-300 bg-white" />}
                            </button>
                          </div>
                          
                          <div className="flex justify-center items-start pt-1">
                             <div className="bg-slate-900 text-white w-[18px] h-[18px] rounded-full flex items-center justify-center text-[10px] font-bold">
                               {idx + 1}
                             </div>
                          </div>
                          
                          <div className={`pl-6 text-[14px] leading-relaxed font-semibold tracking-tight ${isCompleted ? "text-slate-400 line-through decoration-slate-300" : "text-slate-700"}`}>
                            {lesson}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
        </>
      )}

      {activeTab === 'academic' && (
        <>
          {/* Top Stats Row */}
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-8">
            <div className="bg-[#fafaf7] p-5 rounded-2xl flex flex-col items-center md:items-start text-center md:text-left shadow-sm border border-slate-100">
                <span className="text-[1.75rem] font-semibold text-[#1a73e8] mb-1 leading-none">{academicTopics.length}</span>
                <span className="text-[#5f6368] text-sm font-medium">Topics</span>
            </div>
            <div className="bg-[#fafaf7] p-5 rounded-2xl flex flex-col items-center md:items-start text-center md:text-left shadow-sm border border-slate-100">
                <span className="text-[1.75rem] font-semibold text-[#b06000] mb-1 leading-none">
                  {academicTopics.reduce((acc, t) => acc + t.lessons.length, 0)}
                </span>
                <span className="text-[#5f6368] text-sm font-medium">Lessons</span>
            </div>
            <div className="bg-[#fafaf7] p-5 rounded-2xl flex flex-col items-center md:items-start text-center md:text-left shadow-sm border border-slate-100">
                <span className="text-[1.75rem] font-semibold text-[#d93025] mb-1 leading-none">4</span>
                <span className="text-[#5f6368] text-sm font-medium">Units</span>
            </div>
          </div>

          <div className="flex flex-col gap-4">
            {academicTopics.map((topic) => {
              const isOpen = openTopic === topic.num;
              return (
                <div 
                  key={topic.num} 
                  className="bg-white border border-slate-200 rounded-2xl overflow-hidden relative shadow-sm transition-all"
                >
                  <div 
                    className="flex items-center justify-between p-5 cursor-pointer relative z-10 bg-transparent"
                    onClick={() => setOpenTopic(isOpen ? null : topic.num)}
                  >
                    {/* Left side */}
                    <div className="flex items-center gap-5">
                      <div 
                        className="w-11 h-11 rounded-full flex items-center justify-center font-semibold text-base shrink-0"
                        style={{ backgroundColor: topic.bg, color: topic.color }}
                      >
                        {topic.num}
                      </div>
                      <div>
                        <h2 className="text-[1.15rem] font-semibold text-slate-900 mb-1">{topic.title}</h2>
                        <p className="text-sm text-slate-500">{topic.subtitle}</p>
                      </div>
                    </div>

                    {/* Right side */}
                    <div className="flex flex-col md:flex-row items-end md:items-center gap-2 md:gap-3">
                      <span 
                        className="px-3.5 py-1.5 rounded-full text-[13px] font-medium shrink-0" 
                        style={{ backgroundColor: topic.bg, color: topic.color }}
                      >
                        {topic.week}
                      </span>
                      <span className="bg-slate-50 border border-slate-200 px-3.5 py-1.5 rounded-full text-[13px] font-medium text-slate-700 shrink-0">
                        {topic.sessions}
                      </span>
                      <ChevronDown className={`text-slate-400 w-6 h-6 transition-transform duration-300 ml-2 hidden md:block ${isOpen ? 'rotate-180' : ''}`} />
                    </div>
                    
                    {/* Progress bar line spanning the bottom of the unexpanded card */}
                    <div 
                      className="absolute bottom-0 left-0 h-1 rounded-r-md transition-all duration-700" 
                      style={{ width: `${(topic.lessons.filter((_, idx) => completedLessons[`${topic.num}-${idx}`]).length / topic.lessons.length) * 100}%`, backgroundColor: topic.color }}
                    />
                  </div>

                  {/* Body Content */}
                  {isOpen && (
                    <div className="border-t border-slate-100">
                      <div className="grid grid-cols-[60px_60px_1fr] bg-slate-50/80 px-6 py-4 font-bold text-[11px] text-slate-800 tracking-wider">
                         <div className="text-center">DONE</div>
                         <div className="text-center">NO.</div>
                         <div className="pl-6">আলোচ্য বিষয়</div>
                      </div>
                      <div>
                        {topic.lessons.map((lesson, idx) => {
                          const lessonId = `${topic.num}-${idx}`;
                          const isCompleted = !!completedLessons[lessonId];
                          return (
                            <div 
                              key={idx} 
                              className="grid grid-cols-[60px_60px_1fr] border-b last:border-b-0 border-slate-100 px-6 py-4 hover:bg-slate-50/50 transition-colors"
                            >
                              <div className="flex justify-center items-start pt-1">
                                <button
                                  onClick={() => toggleLesson(lessonId, isCompleted)}
                                  className={`flex-shrink-0 transition-all ${profile?.role === 'admin' ? 'cursor-pointer hover:scale-110' : 'cursor-default'} ${isCompleted ? 'text-green-500' : 'text-slate-300'}`}
                                  disabled={profile?.role !== 'admin'}
                                >
                                  {isCompleted ? <CheckCircle2 className="w-5 h-5 drop-shadow-sm" /> : <div className="w-5 h-5 rounded border-[2px] border-slate-300 bg-white" />}
                                </button>
                              </div>
                              
                              <div className="flex justify-center items-start pt-1">
                                 <div className="bg-slate-900 text-white w-[18px] h-[18px] rounded-full flex items-center justify-center text-[10px] font-bold">
                                   {idx + 1}
                                 </div>
                              </div>
                              
                              <div className={`pl-6 text-[14px] leading-relaxed font-semibold tracking-tight ${isCompleted ? "text-slate-400 line-through decoration-slate-300" : "text-slate-700"}`}>
                                {lesson}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
