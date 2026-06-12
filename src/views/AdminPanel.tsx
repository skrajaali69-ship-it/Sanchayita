import { useState, useEffect } from 'react';
import { db, collection, onSnapshot, query, addDoc, deleteDoc, doc, where, updateDoc, setDoc } from '../lib/firebase';
import { Users, Trash2, ShieldCheck, BookOpen, Plus, Copy, BookMarked, Layers, ArrowLeft, Edit2, Link } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { auth } from '../lib/firebase';
import { SyllabusView } from '../views/SyllabusView';

export function AdminPanel() {
  const [users, setUsers] = useState<any[]>([]);
  const [classrooms, setClassrooms] = useState<any[]>([]);
  const [blogs, setBlogs] = useState<any[]>([]);
  const [marqueeText, setMarqueeText] = useState('স্বাগতম সঞ্চয়িতা ব্লগে!');
  const [isEditingMarquee, setIsEditingMarquee] = useState(false);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'users' | 'classrooms' | 'topStudents' | 'blogs'>('users');
  const [topStudents, setTopStudents] = useState<any[]>([]);
  const [isAddingTopStudent, setIsAddingTopStudent] = useState(false);
  const [tsName, setTsName] = useState('');
  const [tsClass, setTsClass] = useState('');
  const [tsCollege, setTsCollege] = useState('');
  const [tsDesc, setTsDesc] = useState('');
  const [tsPhoto, setTsPhoto] = useState('');
  
  const [isAddingBlog, setIsAddingBlog] = useState(false);
  const [blogTitle, setBlogTitle] = useState('');
  const [blogContent, setBlogContent] = useState('');
  const [blogTag, setBlogTag] = useState('');
  
  const [isCreatingClassroom, setIsCreatingClassroom] = useState(false);
  const [newClassroomTitle, setNewClassroomTitle] = useState('');
  const [newClassroomDesc, setNewClassroomDesc] = useState('');
  
  // Active classroom state
  const [activeClassroom, setActiveClassroom] = useState<any>(null);
  const [showSyllabus, setShowSyllabus] = useState(false);
  const [modules, setModules] = useState<any[]>([]);
  const [assignments, setAssignments] = useState<any[]>([]);
  const [isAddingModule, setIsAddingModule] = useState(false);
  const [isAddingAssignment, setIsAddingAssignment] = useState(false);

  const [moduleTitle, setModuleTitle] = useState('');
  const [moduleContent, setModuleContent] = useState('');
  const [assignmentTitle, setAssignmentTitle] = useState('');
  const [assignmentDesc, setAssignmentDesc] = useState('');
  const [assignmentDue, setAssignmentDue] = useState('');

  useEffect(() => {
    const qUsers = query(collection(db, 'users'));
    const unsubscribeUsers = onSnapshot(qUsers, (snapshot) => {
      const usersData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setUsers(usersData);
    });

    const qClassrooms = query(collection(db, 'classrooms'));
    const unsubscribeClassrooms = onSnapshot(qClassrooms, (snapshot) => {
      const classroomsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setClassrooms(classroomsData);
      setLoading(false);
    });

    const qTopStudents = query(collection(db, 'topStudents'));
    const unsubscribeTopStudents = onSnapshot(qTopStudents, (snapshot) => {
      const tsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setTopStudents(tsData);
    });

    const qBlogs = query(collection(db, 'blogs'));
    const unsubscribeBlogs = onSnapshot(qBlogs, (snapshot) => {
      const bData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setBlogs(bData);
    });

    const unsubscribeSettings = onSnapshot(doc(db, 'settings', 'marquee'), (docSnapshot) => {
      if (docSnapshot.exists()) {
        setMarqueeText(docSnapshot.data().text || 'স্বাগতম সঞ্চয়িতা ব্লগে!');
      }
    }, (error) => {
      console.error('Error fetching marquee:', error);
    });

    return () => {
      unsubscribeUsers();
      unsubscribeClassrooms();
      unsubscribeTopStudents();
      unsubscribeBlogs();
      unsubscribeSettings();
    };
  }, []);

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

  const [editingClassroom, setEditingClassroom] = useState<any>(null);
  const [editingClassroomTitle, setEditingClassroomTitle] = useState('');
  const [editingClassroomDesc, setEditingClassroomDesc] = useState('');

  const handleUpdateClassroom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingClassroomTitle.trim() || !editingClassroom) return;

    await updateDoc(doc(db, 'classrooms', editingClassroom.id), {
      title: editingClassroomTitle,
      description: editingClassroomDesc,
    });

    setEditingClassroom(null);
    setEditingClassroomTitle('');
    setEditingClassroomDesc('');
  };

  const handleCreateClassroom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newClassroomTitle.trim()) return;

    const code = Math.random().toString(36).substring(2, 8).toUpperCase();
    await addDoc(collection(db, 'classrooms'), {
      adminId: auth.currentUser?.uid,
      title: newClassroomTitle,
      description: newClassroomDesc,
      joinCode: code,
      createdAt: new Date().toISOString()
    });

    setNewClassroomTitle('');
    setNewClassroomDesc('');
    setIsCreatingClassroom(false);
  };

  const handleDeleteClassroom = async (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    await deleteDoc(doc(db, 'classrooms', id));
    if (activeClassroom?.id === id) setActiveClassroom(null);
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

  const addTopStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tsName.trim()) return;
    await addDoc(collection(db, 'topStudents'), {
      name: tsName,
      className: tsClass,
      college: tsCollege,
      description: tsDesc,
      photoUrl: tsPhoto,
      createdAt: new Date().toISOString()
    });
    setTsName('');
    setTsClass('');
    setTsCollege('');
    setTsDesc('');
    setTsPhoto('');
    setIsAddingTopStudent(false);
  };

  const deleteTopStudent = async (id: string) => {
    await deleteDoc(doc(db, 'topStudents', id));
  };

  const saveMarqueeText = async () => {
    try {
      await setDoc(doc(db, 'settings', 'marquee'), { text: marqueeText }, { merge: true });
      setIsEditingMarquee(false);
    } catch (e) {
      console.error(e);
      alert('মারকুই টেক্সট সেভ করতে সমস্যা হয়েছে।');
    }
  };

  const addBlog = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!blogTitle.trim() || !blogContent.trim()) return;
    await addDoc(collection(db, 'blogs'), {
      title: blogTitle,
      content: blogContent,
      tag: blogTag || 'সাধারণ',
      authorId: auth.currentUser?.uid,
      authorName: auth.currentUser?.displayName || 'অ্যাডমিন',
      createdAt: new Date().toISOString()
    });
    setBlogTitle('');
    setBlogContent('');
    setBlogTag('');
    setIsAddingBlog(false);
  };

  const deleteBlog = async (id: string) => {
    await deleteDoc(doc(db, 'blogs', id));
  };

  const deleteModule = async (id: string) => {
    await deleteDoc(doc(db, 'classroomModules', id));
  };

  const deleteAssignment = async (id: string) => {
    await deleteDoc(doc(db, 'classroomAssignments', id));
  };

  if (activeClassroom) {
    return (
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6 pt-4 text-left">
        <button onClick={() => setActiveClassroom(null)} className="flex items-center gap-2 text-sm font-bold text-slate-500 hover:text-red-600 transition-colors">
          <ArrowLeft size={16} /> ফিরে যান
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
            
            <div className="inline-block bg-white/20 px-4 py-2.5 rounded-xl text-sm font-mono font-bold tracking-widest backdrop-blur-md">
              কোড: {activeClassroom.joinCode}
            </div>
          </div>
        </div>

        {activeClassroom.title.includes('BBA') && activeClassroom.title.includes('English') && showSyllabus && (
            <SyllabusView profile={{ role: 'admin' }}/>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div>
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-bold flex items-center gap-2 text-slate-800"><BookMarked className="text-indigo-600"/> আলোচ্য বিষয়</h3>
              {!isAddingModule && (
                <button onClick={() => setIsAddingModule(true)} className="text-sm bg-indigo-50 text-indigo-600 px-3 py-1.5 rounded-lg font-bold hover:bg-indigo-100"><Plus size={16}/></button>
              )}
            </div>

            {isAddingModule && (
              <form onSubmit={addModule} className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 mb-4 space-y-3">
                <input type="text" placeholder="মডিউলের শিরোনাম" value={moduleTitle} onChange={e=>setModuleTitle(e.target.value)} required className="w-full bg-slate-50 border p-3 rounded-xl text-sm outline-none focus:border-indigo-400" />
                <textarea placeholder="বিবরণ / লিংক" value={moduleContent} onChange={e=>setModuleContent(e.target.value)} className="w-full bg-slate-50 border p-3 rounded-xl text-sm outline-none focus:border-indigo-400 min-h-[100px]" />
                <div className="flex justify-end gap-2 text-xs">
                  <button type="button" onClick={() => setIsAddingModule(false)} className="px-4 py-2 text-slate-500 font-bold hover:bg-slate-50 rounded-lg">বাতিল</button>
                  <button type="submit" className="bg-indigo-600 outline-none text-white px-4 py-2 rounded-lg font-bold hover:bg-indigo-700">যোগ করুন</button>
                </div>
              </form>
            )}

            <div className="space-y-3">
              {modules.length === 0 ? <p className="text-slate-400 text-sm">কোনো মডিউল নেই।</p> :
                modules.map(m => (
                  <div key={m.id} className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 flex justify-between items-start">
                    <div>
                      <h4 className="font-bold text-slate-800">{m.title}</h4>
                      <p className="text-sm text-slate-500 mt-2 whitespace-pre-wrap">{m.content}</p>
                    </div>
                    <button onClick={() => deleteModule(m.id)} className="text-slate-300 hover:text-red-500 p-1"><Trash2 size={16}/></button>
                  </div>
                ))
              }
            </div>
          </div>

          <div>
             <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-bold flex items-center gap-2 text-slate-800"><Layers className="text-red-600"/> অ্যাসাইনমেন্ট / কাজ</h3>
              {!isAddingAssignment && (
                <button onClick={() => setIsAddingAssignment(true)} className="text-sm bg-red-50 text-red-600 px-3 py-1.5 rounded-lg font-bold hover:bg-red-100"><Plus size={16}/></button>
              )}
            </div>

            {isAddingAssignment && (
              <form onSubmit={addAssignment} className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 mb-4 space-y-3">
                <input type="text" placeholder="শিরোনাম" value={assignmentTitle} onChange={e=>setAssignmentTitle(e.target.value)} required className="w-full bg-slate-50 border p-3 rounded-xl text-sm outline-none focus:border-red-400" />
                <textarea placeholder="বিবরণ" value={assignmentDesc} onChange={e=>setAssignmentDesc(e.target.value)} className="w-full bg-slate-50 border p-3 rounded-xl text-sm outline-none focus:border-red-400 min-h-[100px]" />
                <div className="space-y-1">
                  <label className="text-[10px] uppercase font-bold text-slate-400">জমাদানের শেষ তারিখ</label>
                  <input type="date" value={assignmentDue} onChange={e=>setAssignmentDue(e.target.value)} className="w-full bg-slate-50 border p-3 rounded-xl text-sm outline-none focus:border-red-400" />
                </div>
                <div className="flex justify-end gap-2 text-xs">
                  <button type="button" onClick={() => setIsAddingAssignment(false)} className="px-4 py-2 text-slate-500 font-bold hover:bg-slate-50 rounded-lg">বাতিল</button>
                  <button type="submit" className="bg-red-600 disabled:opacity-50 text-white px-4 py-2 rounded-lg font-bold hover:bg-red-700">যোগ করুন</button>
                </div>
              </form>
            )}

            <div className="space-y-3">
              {assignments.length === 0 ? <p className="text-slate-400 text-sm">কোনো অ্যাসাইনমেন্ট নেই।</p> :
                assignments.map(a => (
                  <div key={a.id} className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 flex justify-between items-start">
                    <div>
                      <h4 className="font-bold text-slate-800">{a.title}</h4>
                      <p className="text-sm text-slate-500 mt-2">{a.description}</p>
                      {a.dueDate && (
                        <p className="text-xs font-bold text-red-500 mt-3 bg-red-50 inline-block px-2 py-1 rounded">
                          শেষ তারিখ: {new Date(a.dueDate).toLocaleDateString('bn-BD')}
                        </p>
                      )}
                    </div>
                    <button onClick={() => deleteAssignment(a.id)} className="text-slate-300 hover:text-red-500 p-1"><Trash2 size={16}/></button>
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
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="space-y-6 pt-4 text-left"
    >
      <div className="flex justify-between items-end">
        <div>
          <h2 className="text-2xl font-black text-slate-800 tracking-tight flex items-center gap-3">
            <ShieldCheck className="text-red-600" size={28} /> অ্যাডমিন প্যানেল
          </h2>
          <p className="text-sm text-slate-500 font-medium">সিস্টেম ওভারভিউ এবং ম্যানেজমেন্ট</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-[1.5rem] border border-slate-100 shadow-sm flex flex-col justify-center">
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">মোট ইউজার</p>
          <p className="text-3xl font-black text-slate-800">{users.length}</p>
        </div>
        <div className="bg-white p-5 rounded-[1.5rem] border border-slate-100 shadow-sm flex flex-col justify-center">
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">অ্যাক্টিভ স্টুডেন্ট</p>
          <p className="text-3xl font-black text-red-600">{users.filter(u => u.role === 'student').length}</p>
        </div>
        <div className="bg-white p-5 rounded-[1.5rem] border border-slate-100 shadow-sm flex flex-col justify-center">
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">অ্যাডমিন</p>
          <p className="text-3xl font-black text-indigo-600">{users.filter(u => u.role === 'admin').length}</p>
        </div>
        <div className="bg-white p-5 rounded-[1.5rem] border border-slate-100 shadow-sm flex flex-col justify-center">
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">মোট ক্লাসরুম</p>
          <p className="text-3xl font-black text-green-600">{classrooms.length}</p>
        </div>
      </div>

      <div className="flex gap-2 p-1 bg-slate-100 rounded-2xl w-fit">
        <button
          onClick={() => setActiveTab('users')}
          className={`px-6 py-2 rounded-xl text-sm font-bold transition-all ${
            activeTab === 'users' ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-700'
          }`}
        >
          ইউজার লিস্ট
        </button>
        <button
          onClick={() => setActiveTab('classrooms')}
          className={`px-6 py-2 rounded-xl text-sm font-bold transition-all ${
            activeTab === 'classrooms' ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-700'
          }`}
        >
          ক্লাসরুম
        </button>
        <button
          onClick={() => setActiveTab('topStudents')}
          className={`px-6 py-2 rounded-xl text-sm font-bold transition-all ${
            activeTab === 'topStudents' ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-700'
          }`}
        >
          শীর্ষ শিক্ষার্থী
        </button>
        <button
          onClick={() => setActiveTab('blogs')}
          className={`px-6 py-2 rounded-xl text-sm font-bold transition-all ${
            activeTab === 'blogs' ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-700'
          }`}
        >
          ব্লগ
        </button>
      </div>

      <AnimatePresence mode="wait">
        {activeTab === 'users' && (
          <motion.div key="users" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
            <div className="bg-white rounded-[2rem] border border-slate-100 shadow-sm overflow-hidden">
              <div className="p-6 border-b border-slate-50">
                <h3 className="font-bold text-slate-800 flex items-center gap-2">
                  <Users size={18} /> ইউজার লিস্ট
                </h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead className="bg-slate-50/50">
                    <tr>
                      <th className="px-6 py-4 text-xs font-black text-slate-400 uppercase tracking-widest">ইউজার</th>
                      <th className="px-6 py-4 text-xs font-black text-slate-400 uppercase tracking-widest">ইমেইল</th>
                      <th className="px-6 py-4 text-xs font-black text-slate-400 uppercase tracking-widest">রোল</th>
                      <th className="px-6 py-4 text-xs font-black text-slate-400 uppercase tracking-widest">অ্যাকশন</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {users.map((user) => (
                      <tr key={user.id} className="hover:bg-slate-50/50 transition-colors">
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-600 font-bold text-xs uppercase">
                              {user.displayName?.[0] || user.email?.[0] || 'U'}
                            </div>
                            <span className="font-bold text-sm text-slate-700">{user.displayName || 'Anonymous'}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <span className="text-xs font-medium text-slate-500">{user.email}</span>
                        </td>
                        <td className="px-6 py-4">
                          <span className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-widest ${
                            user.role === 'admin' ? 'bg-indigo-50 text-indigo-600' : 'bg-red-50 text-red-600'
                          }`}>
                            {user.role}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <button className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition-all">
                            <Trash2 size={16} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </motion.div>
        )}

        {activeTab === 'classrooms' && (
          <motion.div key="classrooms" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="space-y-6">
            <div className="flex justify-between items-center bg-white p-4 rounded-[2rem] border border-slate-100 shadow-sm">
              <h3 className="font-bold text-slate-800 ml-2">সব ক্লাসরুম</h3>
              <button 
                onClick={() => { setIsCreatingClassroom(true); setEditingClassroom(null); }}
                className="flex items-center gap-2 bg-red-600 hover:bg-red-700 text-white px-5 py-2.5 rounded-full font-bold text-sm transition-all shadow-md shadow-red-200"
              >
                <Plus size={16} /> নতুন ক্লাসরুম
              </button>
            </div>

            {isCreatingClassroom && (
              <form onSubmit={handleCreateClassroom} className="bg-white p-6 rounded-[2rem] border border-blue-100 shadow-sm space-y-4">
                <h4 className="font-bold text-slate-800">ক্লাসরুম তৈরি করুন</h4>
                <div className="space-y-3">
                  <input
                    type="text"
                    placeholder="ক্লাসরুমের নাম (যেমন: বাংলা ব্যাকরণ - ব্যাচ ১)"
                    value={newClassroomTitle}
                    onChange={(e) => setNewClassroomTitle(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-red-400 focus:bg-white transition-all"
                    required
                  />
                  <textarea
                    placeholder="বিস্তারিত বিবরণ (ঐচ্ছিক)"
                    value={newClassroomDesc}
                    onChange={(e) => setNewClassroomDesc(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm min-h-[100px] resize-none focus:outline-none focus:border-red-400 focus:bg-white transition-all"
                  />
                </div>
                <div className="flex gap-3 justify-end">
                  <button type="button" onClick={() => setIsCreatingClassroom(false)} className="px-5 py-2.5 rounded-xl font-bold text-sm text-slate-500 hover:bg-slate-100 transition-all">বাতিল</button>
                  <button type="submit" className="px-6 py-2.5 rounded-xl font-bold text-sm text-white bg-slate-800 hover:bg-slate-900 transition-all">তৈরি করুন</button>
                </div>
              </form>
            )}

            {editingClassroom && (
              <form onSubmit={handleUpdateClassroom} className="bg-white p-6 rounded-[2rem] border border-blue-100 shadow-sm space-y-4">
                <h4 className="font-bold text-slate-800">ক্লাসরুম এডিট করুন</h4>
                <div className="space-y-3">
                  <input
                    type="text"
                    placeholder="ক্লাসরুমের নাম (যেমন: বাংলা ব্যাকরণ - ব্যাচ ১)"
                    value={editingClassroomTitle}
                    onChange={(e) => setEditingClassroomTitle(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-red-400 focus:bg-white transition-all"
                    required
                  />
                  <textarea
                    placeholder="বিস্তারিত বিবরণ (ঐচ্ছিক)"
                    value={editingClassroomDesc}
                    onChange={(e) => setEditingClassroomDesc(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm min-h-[100px] resize-none focus:outline-none focus:border-red-400 focus:bg-white transition-all"
                  />
                </div>
                <div className="flex gap-3 justify-end">
                  <button type="button" onClick={() => setEditingClassroom(null)} className="px-5 py-2.5 rounded-xl font-bold text-sm text-slate-500 hover:bg-slate-100 transition-all">বাতিল</button>
                  <button type="submit" className="px-6 py-2.5 rounded-xl font-bold text-sm text-white bg-slate-800 hover:bg-slate-900 transition-all">সংরক্ষণ করুন</button>
                </div>
              </form>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {classrooms.length === 0 ? (
                <div className="col-span-full py-12 text-center text-slate-400">
                  <BookOpen size={48} className="mx-auto mb-4 opacity-20" />
                  <p>কোনো ক্লাসরুম পাওয়া যায়নি</p>
                </div>
              ) : (
                classrooms.map(room => (
                  <div key={room.id} onClick={() => setActiveClassroom(room)} className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm hover:shadow-md hover:border-indigo-100 transition-all cursor-pointer group relative">
                    <div className="flex justify-between items-start mb-4">
                      <div className="w-12 h-12 rounded-2xl bg-indigo-50 flex items-center justify-center text-indigo-600 group-hover:scale-110 transition-transform">
                        <BookOpen size={20} />
                      </div>
                      <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-all">
                        <button onClick={(e) => { e.stopPropagation(); setEditingClassroom(room); setEditingClassroomTitle(room.title); setEditingClassroomDesc(room.description || ''); setIsCreatingClassroom(false); }} className="p-2 text-slate-300 hover:text-indigo-600 hover:bg-indigo-50 rounded-xl transition-all">
                          <Edit2 size={16} />
                        </button>
                        <button onClick={(e) => handleDeleteClassroom(room.id, e)} className="p-2 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all">
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>
                    <h4 className="font-bold text-slate-800 text-lg mb-1 leading-tight">{room.title}</h4>
                    <p className="text-xs text-slate-500 mb-6 line-clamp-2 min-h-[2rem]">{room.description}</p>
                    
                    <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 flex items-center justify-between" onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">কোড:</span>
                        <span className="font-mono font-bold text-slate-700">{room.joinCode}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <button 
                          onClick={(e) => {
                            e.stopPropagation();
                            const publicLink = `${window.location.origin}/?join=${room.joinCode}`;
                            navigator.clipboard.writeText(publicLink);
                            alert('পাবলিক লিংক কপি করা হয়েছে!');
                          }}
                          className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all"
                          title="Copy Public Link"
                        >
                          <Link size={14} />
                        </button>
                        <button 
                          onClick={(e) => {
                            e.stopPropagation();
                            navigator.clipboard.writeText(room.joinCode);
                            alert('কোড কপি করা হয়েছে!');
                          }}
                          className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all"
                          title="Copy Join Code"
                        >
                          <Copy size={14} />
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </motion.div>
        )}

        {activeTab === 'topStudents' && (
          <motion.div key="topStudents" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="space-y-6">
            <div className="flex justify-between items-center bg-white p-4 rounded-[2rem] border border-slate-100 shadow-sm">
              <h3 className="font-bold text-slate-800 ml-2">শীর্ষ শিক্ষার্থী (Top Students)</h3>
              <button 
                onClick={() => setIsAddingTopStudent(true)}
                className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2.5 rounded-full font-bold text-sm transition-all shadow-md shadow-indigo-200"
              >
                <Plus size={16} /> নতুন শিক্ষার্থী
              </button>
            </div>

            {isAddingTopStudent && (
              <form onSubmit={addTopStudent} className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm space-y-4">
                <h4 className="font-bold text-slate-800">নতুন শীর্ষ শিক্ষার্থী যোগ করুন</h4>
                <div className="grid md:grid-cols-2 gap-4">
                  <input
                    type="text" placeholder="শিক্ষার্থীর নাম" value={tsName} onChange={(e) => setTsName(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-indigo-400" required
                  />
                  <input
                    type="text" placeholder="ক্লাস / ব্যাচ" value={tsClass} onChange={(e) => setTsClass(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-indigo-400" required
                  />
                  <input
                    type="text" placeholder="কলেজ / স্কুলের নাম" value={tsCollege} onChange={(e) => setTsCollege(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-indigo-400" required
                  />
                  <input
                    type="url" placeholder="ছবির URL (Photo Link)" value={tsPhoto} onChange={(e) => setTsPhoto(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-indigo-400" required
                  />
                </div>
                <textarea
                  placeholder="শিক্ষার্থীর কৃতিত্ব / বর্ণনা" value={tsDesc} onChange={(e) => setTsDesc(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm min-h-[100px] resize-none focus:outline-none focus:border-indigo-400" required
                />
                <div className="flex gap-3 justify-end">
                  <button type="button" onClick={() => setIsAddingTopStudent(false)} className="px-5 py-2.5 rounded-xl font-bold text-sm text-slate-500 hover:bg-slate-100">বাতিল</button>
                  <button type="submit" className="px-6 py-2.5 rounded-xl font-bold text-sm text-white bg-indigo-600 hover:bg-indigo-700">সংরক্ষণ করুন</button>
                </div>
              </form>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {topStudents.length === 0 ? (
                <div className="col-span-full py-12 text-center text-slate-400">
                  <Users size={48} className="mx-auto mb-4 opacity-20" />
                  <p>কোনো শীর্ষ শিক্ষার্থী পাওয়া যায়নি</p>
                </div>
              ) : (
                topStudents.map(ts => (
                  <div key={ts.id} className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm relative group overflow-hidden">
                    <button onClick={() => deleteTopStudent(ts.id)} className="absolute top-4 right-4 p-2 bg-white/80 backdrop-blur text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all shadow opacity-0 group-hover:opacity-100 z-10">
                      <Trash2 size={16} />
                    </button>
                    <div className="w-20 h-20 mx-auto rounded-full bg-indigo-50 border-4 border-white shadow-md overflow-hidden mb-4">
                      {ts.photoUrl ? (
                         <img src={ts.photoUrl} alt={ts.name} className="w-full h-full object-cover" />
                      ) : (
                         <div className="w-full h-full flex items-center justify-center font-bold text-indigo-300 text-2xl">{ts.name.charAt(0)}</div>
                      )}
                    </div>
                    <div className="text-center">
                      <h4 className="font-bold text-slate-800 text-lg">{ts.name}</h4>
                      <p className="text-xs font-bold text-indigo-600 mb-1">{ts.className}</p>
                      <p className="text-xs text-slate-500 mb-3">{ts.college}</p>
                      <p className="text-sm text-slate-600 italic">"{ts.description}"</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </motion.div>
        )}
        
        {activeTab === 'blogs' && (
          <motion.div key="blogs" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="space-y-6">
            <div className="flex justify-between items-center bg-white p-4 rounded-[2rem] border border-slate-100 shadow-sm">
              <h3 className="font-bold text-slate-800 ml-2">ব্লগ ম্যানেজমেন্ট</h3>
              <button 
                onClick={() => setIsAddingBlog(true)}
                className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2.5 rounded-full font-bold text-sm transition-all shadow-md shadow-indigo-200"
              >
                <Plus size={16} /> নতুন ব্লগ লিখুন
              </button>
            </div>

            <div className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm space-y-4">
              <div className="flex justify-between items-center">
                <h4 className="font-bold text-slate-800">মারকুই নিউজ আপডেট</h4>
                {!isEditingMarquee ? (
                  <button onClick={() => setIsEditingMarquee(true)} className="text-indigo-600 hover:bg-indigo-50 px-3 py-1.5 rounded-lg text-sm font-bold transition-colors">সম্পাদনা করুন</button>
                ) : (
                  <button onClick={saveMarqueeText} className="bg-indigo-600 hover:bg-indigo-700 text-white px-3 py-1.5 rounded-lg text-sm font-bold transition-all shadow-sm">সংরক্ষণ করুন</button>
                )}
              </div>
              
              {isEditingMarquee ? (
                <textarea
                  value={marqueeText}
                  onChange={(e) => setMarqueeText(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-indigo-400 h-24"
                  placeholder="মারকুই টেক্সট লিখুন..."
                />
              ) : (
                <div className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm text-slate-700">
                  {marqueeText}
                </div>
              )}
            </div>

            {isAddingBlog && (
              <form onSubmit={addBlog} className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm space-y-4">
                <h4 className="font-bold text-slate-800">নতুন ব্লগ লিখুন</h4>
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <input
                      type="text" placeholder="ব্লগের শিরোনাম" value={blogTitle} onChange={(e) => setBlogTitle(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-indigo-400" required
                    />
                    <input
                      type="text" placeholder="ট্যাগ (যেমন: প্রস্তুতি, গল্প, সাধারণ)" value={blogTag} onChange={(e) => setBlogTag(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-indigo-400"
                    />
                  </div>
                  <textarea
                    placeholder="ব্লগের বিস্তারিত লেখা (এখানে মার্কডাউন ব্যবহার করতে পারেন)" value={blogContent} onChange={(e) => setBlogContent(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm h-32 focus:outline-none focus:border-indigo-400" required
                  />
                </div>
                <div className="flex gap-3 justify-end mt-4">
                  <button type="button" onClick={() => setIsAddingBlog(false)} className="px-5 py-2.5 rounded-xl font-bold text-sm text-slate-500 hover:bg-slate-100 transition-all">বাতিল</button>
                  <button type="submit" className="px-6 py-2.5 rounded-xl font-bold text-sm text-white bg-indigo-600 hover:bg-indigo-700 shadow-md shadow-indigo-200 transition-all">সংরক্ষণ করুন</button>
                </div>
              </form>
            )}

            <div className="grid grid-cols-1 gap-6">
              {blogs.length === 0 ? (
                <div className="col-span-full py-12 text-center text-slate-400">
                  <BookOpen size={48} className="mx-auto mb-4 opacity-20" />
                  <p>কোনো ব্লগ রেকর্ড পাওয়া যায়নি</p>
                </div>
              ) : (
                blogs.map(blog => (
                  <div key={blog.id} className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm relative group overflow-hidden">
                    <button onClick={() => deleteBlog(blog.id)} className="absolute top-4 right-4 p-2 bg-white text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all shadow opacity-0 group-hover:opacity-100 z-10">
                      <Trash2 size={16} />
                    </button>
                    <div>
                      <div className="flex gap-2 items-center mb-2">
                        <span className="px-2.5 py-1 bg-indigo-50 text-indigo-600 text-[10px] font-black rounded-lg uppercase tracking-widest">{blog.tag || 'সাধারণ'}</span>
                        <p className="text-xs text-slate-500">প্রকাশিত: {new Date(blog.createdAt).toLocaleDateString('bn-BD')}</p>
                      </div>
                      <h4 className="font-bold text-slate-800 text-lg mb-2">{blog.title}</h4>
                      <p className="text-sm text-slate-600 line-clamp-2">{blog.content}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
