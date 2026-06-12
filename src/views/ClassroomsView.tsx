import { useState, useEffect } from 'react';
import { db, collection, query, where, getDocs, updateDoc, doc, onSnapshot, addDoc, deleteDoc } from '../lib/firebase';
import { BookOpen, Users, Plus, ArrowRight, Lock, BookMarked, Layers, Presentation, Trash2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { SyllabusView } from '../views/SyllabusView';

export function ClassroomsView({ user, profile, isGuestMode }: any) {
  const [classrooms, setClassrooms] = useState<any[]>([]);
  const [joinCode, setJoinCode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [activeClassroom, setActiveClassroom] = useState<any>(null);
  
  // Active classroom state
  const [showSyllabus, setShowSyllabus] = useState(false);
  const [modules, setModules] = useState<any[]>([]);
  const [assignments, setAssignments] = useState<any[]>([]);
  const [isAddingModule, setIsAddingModule] = useState(false);
  const [isAddingAssignment, setIsAddingAssignment] = useState(false);

  // New module fields
  const [moduleTitle, setModuleTitle] = useState('');
  const [moduleContent, setModuleContent] = useState('');

  // New assignment fields
  const [assignmentTitle, setAssignmentTitle] = useState('');
  const [assignmentDesc, setAssignmentDesc] = useState('');
  const [assignmentDue, setAssignmentDue] = useState('');

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const code = params.get('join');
    if (code) {
      setJoinCode(code);
    }
  }, []);

  useEffect(() => {
    if (isGuestMode || !user || !profile) {
      setLoading(false);
      return;
    }

    if (profile.role === 'admin') {
      const q = query(collection(db, 'classrooms'), where('adminId', '==', user.uid));
      const unsub = onSnapshot(q, (snap) => {
        setClassrooms(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
        setLoading(false);
      });
      return () => unsub();
    } else {
      const joinedIds = profile.joinedClassrooms || [];
      if (joinedIds.length === 0) {
        setClassrooms([]);
        setLoading(false);
        return;
      }
      
      const unsubscribeList: any[] = [];
      const fetchClassrooms = async () => {
        // Simple client side filtering since 'in' max is 10
        const q = query(collection(db, 'classrooms'));
        const unsub = onSnapshot(q, (snap) => {
          const all = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
          setClassrooms(all.filter(c => joinedIds.includes(c.id)));
          setLoading(false);
        });
        unsubscribeList.push(unsub);
      };
      fetchClassrooms();
      return () => unsubscribeList.forEach(fn => fn());
    }
  }, [user, profile, isGuestMode]);

  useEffect(() => {
    if (!activeClassroom) return;

    const qMod = query(collection(db, 'classroomModules'), where('classroomId', '==', activeClassroom.id));
    const unsubMod = onSnapshot(qMod, (snap) => {
      setModules(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });

    const qAssign = query(collection(db, 'classroomAssignments'), where('classroomId', '==', activeClassroom.id));
    const unsubAssign = onSnapshot(qAssign, (snap) => {
      setAssignments(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });

    return () => {
      unsubMod();
      unsubAssign();
    };
  }, [activeClassroom]);

  const handleJoinClassroom = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    
    if (isGuestMode) {
      setError('গেস্ট মোডে ক্লাসরুমে যোগ দেওয়া সম্ভব নয়।');
      return;
    }

    try {
      const q = query(collection(db, 'classrooms'), where('joinCode', '==', joinCode));
      const snap = await getDocs(q);
      
      if (snap.empty) {
        setError('সঠিক কোড দিন। কোনো ক্লাসরুম পাওয়া যায়নি।');
        return;
      }

      const room = snap.docs[0];
      const joined = profile?.joinedClassrooms || [];
      if (joined.includes(room.id)) {
        setError('আপনি ইতিমধ্যে এই ক্লাসরুমে আছেন।');
        return;
      }

      await updateDoc(doc(db, 'users', user.uid), {
        joinedClassrooms: [...joined, room.id]
      });

      setJoinCode('');
      setActiveClassroom({ id: room.id, ...room.data() });
    } catch (err: any) {
      setError(err.message || 'একটি ত্রুটি হয়েছে।');
    }
  };

  const addModule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!moduleTitle.trim()) return;
    await addDoc(collection(db, 'classroomModules'), {
      classroomId: activeClassroom.id,
      title: moduleTitle,
      content: moduleContent,
      createdAt: new Date().toISOString()
    });
    setModuleTitle('');
    setModuleContent('');
    setIsAddingModule(false);
  };

  const addAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assignmentTitle.trim()) return;
    await addDoc(collection(db, 'classroomAssignments'), {
      classroomId: activeClassroom.id,
      title: assignmentTitle,
      description: assignmentDesc,
      dueDate: assignmentDue,
      createdAt: new Date().toISOString()
    });
    setAssignmentTitle('');
    setAssignmentDesc('');
    setAssignmentDue('');
    setIsAddingAssignment(false);
  };

  const deleteModule = async (id: string) => {
    await deleteDoc(doc(db, 'classroomModules', id));
  };

  const deleteAssignment = async (id: string) => {
    await deleteDoc(doc(db, 'classroomAssignments', id));
  };

  if (activeClassroom) {
    const isAdmin = profile?.role === 'admin' && activeClassroom.adminId === user?.uid;
    return (
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6 pt-4 text-left">
        <button onClick={() => setActiveClassroom(null)} className="text-sm font-bold text-slate-500 hover:text-red-600 transition-colors">
          ← ফিরে যান
        </button>

        <div className="bg-indigo-600 rounded-[2rem] p-8 text-white relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500 rounded-full -mr-32 -mt-32 blur-3xl opacity-50"></div>
          <h2 className="text-3xl font-black mb-2 relative z-10">{activeClassroom.title}</h2>
          <p className="text-indigo-100 font-medium relative z-10 mb-4">{activeClassroom.description}</p>
          
          <div className="relative z-10 flex flex-wrap items-center gap-3">
            {activeClassroom.title.includes('BBA') && activeClassroom.title.includes('English') && (
              <button 
                onClick={() => setShowSyllabus(!showSyllabus)}
                className="bg-white text-indigo-600 px-5 py-2.5 rounded-xl font-bold text-sm hover:bg-slate-50 transition-colors shadow-sm"
              >
                {showSyllabus ? 'লেসন প্ল্যান লুকান' : 'লেসন প্ল্যান দেখুন'}
              </button>
            )}
            
            {isAdmin && (
              <div className="inline-block bg-white/20 px-4 py-2.5 rounded-xl text-sm font-mono font-bold tracking-widest backdrop-blur-md">
                কোড: {activeClassroom.joinCode}
              </div>
            )}
           </div>
        </div>

        {activeClassroom.title.includes('BBA') && activeClassroom.title.includes('English') && showSyllabus && (
            <SyllabusView profile={profile} />
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div>
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-bold flex items-center gap-2"><BookMarked className="text-indigo-600"/> আলোচ্য বিষয়</h3>
              {isAdmin && !isAddingModule && (
                <button onClick={() => setIsAddingModule(true)} className="text-sm bg-indigo-50 text-indigo-600 px-3 py-1.5 rounded-lg font-bold hover:bg-indigo-100"><Plus size={16}/></button>
              )}
            </div>

            {isAddingModule && (
              <form onSubmit={addModule} className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 mb-4 space-y-3">
                <input type="text" placeholder="মডিউলের শিরোনাম" value={moduleTitle} onChange={e=>setModuleTitle(e.target.value)} required className="w-full bg-slate-50 border p-2 rounded-xl text-sm outline-none focus:border-indigo-400" />
                <textarea placeholder="বিবরণ / লিংক" value={moduleContent} onChange={e=>setModuleContent(e.target.value)} className="w-full bg-slate-50 border p-2 rounded-xl text-sm outline-none focus:border-indigo-400 min-h-[80px]" />
                <div className="flex justify-end gap-2 text-xs">
                  <button type="button" onClick={() => setIsAddingModule(false)} className="px-3 py-1 text-slate-500 font-bold">বাতিল</button>
                  <button type="submit" className="bg-indigo-600 text-white px-3 py-1 rounded-lg font-bold">যোগ করুন</button>
                </div>
              </form>
            )}

            <div className="space-y-3">
              {modules.length === 0 ? <p className="text-slate-400 text-sm">কোনো মডিউল নেই।</p> :
                modules.map(m => (
                  <div key={m.id} className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 flex justify-between items-start">
                    <div>
                      <h4 className="font-bold text-slate-800">{m.title}</h4>
                      <p className="text-sm text-slate-500 mt-1 whitespace-pre-wrap">{m.content}</p>
                    </div>
                    {isAdmin && <button onClick={() => deleteModule(m.id)} className="text-slate-300 hover:text-red-500"><Trash2 size={16}/></button>}
                  </div>
                ))
              }
            </div>
          </div>

          <div>
             <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-bold flex items-center gap-2"><Layers className="text-red-600"/> অ্যাসাইনমেন্ট / কাজ</h3>
              {isAdmin && !isAddingAssignment && (
                <button onClick={() => setIsAddingAssignment(true)} className="text-sm bg-red-50 text-red-600 px-3 py-1.5 rounded-lg font-bold hover:bg-red-100"><Plus size={16}/></button>
              )}
            </div>

            {isAddingAssignment && (
              <form onSubmit={addAssignment} className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 mb-4 space-y-3">
                <input type="text" placeholder="শিরোনাম" value={assignmentTitle} onChange={e=>setAssignmentTitle(e.target.value)} required className="w-full bg-slate-50 border p-2 rounded-xl text-sm outline-none focus:border-red-400" />
                <textarea placeholder="বিবরণ" value={assignmentDesc} onChange={e=>setAssignmentDesc(e.target.value)} className="w-full bg-slate-50 border p-2 rounded-xl text-sm outline-none focus:border-red-400 min-h-[80px]" />
                <div className="space-y-1">
                  <label className="text-[10px] uppercase font-bold text-slate-400">জমাদানের শেষ তারিখ</label>
                  <input type="date" value={assignmentDue} onChange={e=>setAssignmentDue(e.target.value)} className="w-full bg-slate-50 border p-2 rounded-xl text-sm outline-none focus:border-red-400" />
                </div>
                <div className="flex justify-end gap-2 text-xs">
                  <button type="button" onClick={() => setIsAddingAssignment(false)} className="px-3 py-1 text-slate-500 font-bold">বাতিল</button>
                  <button type="submit" className="bg-red-600 text-white px-3 py-1 rounded-lg font-bold">যোগ করুন</button>
                </div>
              </form>
            )}

            <div className="space-y-3">
              {assignments.length === 0 ? <p className="text-slate-400 text-sm">কোনো অ্যাসাইনমেন্ট নেই।</p> :
                assignments.map(a => (
                  <div key={a.id} className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 flex justify-between items-start">
                    <div>
                      <h4 className="font-bold text-slate-800">{a.title}</h4>
                      <p className="text-sm text-slate-500 mt-1">{a.description}</p>
                      {a.dueDate && (
                        <p className="text-xs font-bold text-red-500 mt-2 bg-red-50 inline-block px-2 py-1 rounded">
                          শেষ তারিখ: {new Date(a.dueDate).toLocaleDateString('bn-BD')}
                        </p>
                      )}
                    </div>
                    {isAdmin && <button onClick={() => deleteAssignment(a.id)} className="text-slate-300 hover:text-red-500"><Trash2 size={16}/></button>}
                  </div>
                ))
              }
            </div>
          </div>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="space-y-8 pt-4 text-left">
      <div>
        <h2 className="text-2xl font-bold text-slate-800 tracking-tight flex items-center gap-2">
          <Presentation className="text-indigo-600" /> আমার ক্লাসরুম
        </h2>
        <p className="text-slate-500 text-sm mt-1">শিক্ষক এবং বন্ধুদের সাথে যুক্ত থাকুন</p>
      </div>

      <form onSubmit={handleJoinClassroom} className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm flex flex-col md:flex-row gap-4 max-w-xl">
        <div className="relative flex-1">
          <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
          <input 
            type="text" 
            placeholder="ক্লাসরুম কোড (যেমন: XYZ123)"
            value={joinCode}
            onChange={e => setJoinCode(e.target.value)}
            className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-3 pl-12 pr-4 text-sm font-bold font-mono tracking-widest uppercase focus:outline-none focus:border-indigo-400 focus:bg-white transition-all shadow-inner"
          />
        </div>
        <button type="submit" disabled={!joinCode.trim()} className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-3 rounded-2xl font-bold text-sm shadow-md disabled:opacity-50 transition-all flex justify-center items-center gap-2 shrink-0 border border-indigo-700">
          জয়েন করুন <ArrowRight size={16} />
        </button>
      </form>
      
      {error && <p className="text-red-500 text-sm font-bold">{error}</p>}

      {loading ? (
        <div className="flex justify-center py-10"><div className="w-8 h-8 border-4 border-indigo-100 border-t-indigo-600 rounded-full animate-spin"></div></div>
      ) : classrooms.length === 0 ? (
        <div className="text-center py-16 bg-slate-50 rounded-[2rem] border border-dashed border-slate-200">
          <Presentation size={48} className="mx-auto text-slate-300 mb-4" />
          <p className="text-slate-500 font-bold">আপনি এখনও কোনো ক্লাসরুমে যুক্ত হননি।</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {classrooms.map(room => (
            <div key={room.id} onClick={() => setActiveClassroom(room)} className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm hover:shadow-md hover:border-indigo-100 transition-all cursor-pointer group">
              <div className="flex items-center gap-4 mb-4">
                 <div className="w-12 h-12 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 group-hover:scale-110 transition-transform">
                    <BookOpen size={24} />
                 </div>
                 <div>
                   <h3 className="font-bold text-slate-800 leading-tight">{room.title}</h3>
                 </div>
              </div>
              <p className="text-sm text-slate-500 line-clamp-2">{room.description}</p>
            </div>
          ))}
        </div>
      )}
    </motion.div>
  );
}
