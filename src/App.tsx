import { useState, useEffect, ReactNode, FormEvent } from 'react';
import { Home, CheckSquare, BookOpen, TrendingUp, Plus, Calendar as CalendarIcon, Clock, ChevronRight, ChevronLeft, Download, Trash2, X, Bell, LogOut, ShieldCheck } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { RichTextEditor } from './RichTextEditor';
import { auth, db, doc, getDoc, collection, query, where, onSnapshot, addDoc, updateDoc, deleteDoc, serverTimestamp, logout, increment, orderBy, limit, getDocs, setDoc } from './lib/firebase';
import { onAuthStateChanged, User } from 'firebase/auth';
import { Auth } from './components/Auth';
import { AdminPanel } from './views/AdminPanel';
import { NotesView } from './views/NotesView';

import { ClassroomsView } from './views/ClassroomsView';
import { BlogListView } from './views/BlogListView';
import { Presentation } from 'lucide-react';

// Types
type Tab = 'dashboard' | 'tasks' | 'notes' | 'progress' | 'admin' | 'classrooms' | 'blogs';

interface Task {
  id: string;
  userId: string;
  title: string;
  description?: string;
  completed: boolean;
  date: string;
  reminderTime?: string;
  reminderNotified?: boolean;
  category?: string;
}

interface Note {
  id: string;
  userId: string;
  title: string;
  content: string;
  date: string;
  bgTemplate?: string;
  watermarkStyle?: string;
}

interface UserProfile {
  uid: string;
  email: string;
  displayName?: string;
  role: 'student' | 'admin';
}

export default function App() {
  const [isGuestMode, setIsGuestMode] = useState(() => {
    return localStorage.getItem('sanchayita_is_guest') === 'true';
  });
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<Tab>('dashboard');
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);

  // Active tab from URL
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('join')) {
      setActiveTab('classrooms');
    }
  }, []);

  // Auth Listener
  useEffect(() => {
    if (isGuestMode) {
      setUser({
        uid: 'guest-user',
        email: 'guest@sanchayita.com',
        displayName: 'ভিজিটর (Guest)',
        photoURL: null
      } as unknown as User);
      setProfile({
        uid: 'guest-user',
        email: 'guest@sanchayita.com',
        displayName: 'ভিজিটর',
        role: 'student'
      });
      setLoading(false);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        setLoading(true);
        const userDoc = await getDoc(doc(db, 'users', currentUser.uid));
        if (userDoc.exists()) {
          setProfile(userDoc.data() as UserProfile);
        }
      } else {
        setProfile(null);
      }
      setLoading(false);
    });
    return () => unsubscribe();
  }, [isGuestMode]);

  // Data Sync
  useEffect(() => {
    if (isGuestMode) {
      const localT = localStorage.getItem('sanchayita_guest_tasks');
      const localN = localStorage.getItem('sanchayita_guest_notes');
      
      const loadedTasks = localT ? JSON.parse(localT) : [];
      let loadedNotes = localN ? JSON.parse(localN) : [];
      
      if (loadedNotes.length === 0) {
        loadedNotes = [
          {
            id: 'sample-1',
            userId: 'guest-user',
            title: 'সুখী রাজপুত্র (The Happy Prince)',
            content: `<h3><strong>লেখক : Oscar Wilde</strong></h3>
<p><strong>মজার তথ্য :</strong> অস্কার ওয়াইল্ড গল্পটি প্রথম তাঁর দুই শিশুপুত্র (সিরিল ও ভিভিয়ান)-কে শোনানোর জন্য পড়েছিলেন।</p>
<hr />
<h4><strong>১. সারসংক্ষেপ ও বিশ্লেষণ</strong></h4>
<p>সুখী রাজপুত্রের সোনায় মোড়ানো মূর্তিটি শহরের এক উচু স্তম্ভের ওপর দাঁড়িয়ে আছে। তার দুই চোখে হীরে এবং তলোয়ারের হাতলে একটি মহামূল্যবান চুনী। শহরের শত শত অবহেলিত, ক্ষুধার্ত ও পীড়িত মানুষের দুঃখ দেখে মূর্তির চোখের জল নেমে আসে। এক নিঃসঙ্গ সোয়ালো পাখির সাহায্যে সে একে একে তার তলোয়ারের চুনী, চোখের নীলকান্তমণি এবং শরীরের সমস্ত সোনার পাত বিলিয়ে দেয় ক্ষুধার্ত শিশুদের মাঝে। অবশেষে প্রচন্ড শীতে পাখিটির মৃত্যু হয় এবং রাজপুত্রের সীসার তৈরি হৃদয়টি ভেঙে দু'টুকরো হয়ে যায়।</p>
<h4><strong>২. গুরুত্বপূর্ণ প্রশ্নোত্তর</strong></h4>
<blockquote>
<p><strong>প্রশ্ন: সুখী রাজপুত্র কেন কাঁদছিল?</strong><br /><strong>উত্তর:</strong> রাজপুত্র যখন বেঁচে ছিল, তখন রাজপ্রাসাদের আরাম-আয়েশে মানুষের দুঃখ-কষ্ট সে দেখতে পায়নি। মূর্তিররূপে শহরের উঁচু স্তম্ভে বসার পর সে সমাজের দারিদ্র্য, হতাশা ও তীব্র বেদনা স্বচক্ষে প্রত্যক্ষ করে। এই মর্মস্পর্শী দৃশ্য তাকে ভীষণ কাঁদিয়েছিল।</p>
</blockquote>
<hr />
<h4><strong>৩. কুইজ প্রস্তুতি (ঝটপট রিভিশন)</strong></h4>
<table class="w-full">
<thead>
<tr>
<th>চরিত্র/উপাদান</th>
<th>উৎসর্গ বা ভূমিকা</th>
<th>উপকারভোগী/উদ্দেশ্য</th>
</tr>
</thead>
<tbody>
<tr>
<td><strong>তলোয়ারের চুনী</strong></td>
<td>রাজপুত্রের তলোয়ারের হাতল</td>
<td>দরিদ্র দর্জি মা ও তার অসুস্থ সোনামণি</td>
</tr>
<tr>
<td><strong>প্রথম নীলকান্তমণি (চোখ)</strong></td>
<td>ডান চোখ</td>
<td>ক্ষুধার্ত ও শীতে হিমায়িত নাট্যকার যুবা</td>
</tr>
<tr>
<td><strong>দ্বিতীয় নীলকান্তমণি (চোখ)</strong></td>
<td>বাম চোখ</td>
<td>অসহায় ম্যাচ বিক্রেতা ছোট্ট মেয়েটি</td>
</tr>
<tr>
<td><strong>সোনার পাতসমূহ</strong></td>
<td>সমগ্র মূর্তির শরীর</td>
<td>শহরের অনাহারী দরিদ্র শিশুরা</td>
</tr>
</tbody>
</table>`,
            bgTemplate: 'lavender',
            date: new Date().toISOString()
          },
          {
            id: 'sample-2',
            userId: 'guest-user',
            title: 'প্রমিত বাংলা বানানের নিয়মাবলী',
            content: `<h3><strong>১. 'কি' বনাম 'কী' এর সঠিক প্রয়োগ</strong></h3>
<p>বাংলা বানানে 'কি' এবং 'কী' এর মধ্যে সূক্ষ্ম কিন্তু অত্যন্ত গুরুত্বপূর্ণ পার্থক্য রয়েছে:</p>
<ul>
<li><strong>'কি' (হ্রস্ব ই-কার):</strong> যখন কোনো প্রশ্নের উত্তর কেবল 'হ্যাঁ' বা 'না' দিয়ে দেওয়া সম্ভব হয়।<br /><em>উদাহরণ:</em> তুমি <strong>কি</strong> ভাত খেয়েছো?</li>
<li><strong>'কী' (দীর্ঘ ঈ-কার):</strong> যখন প্রশ্নের উত্তর বিস্তারিত বা বর্ণনামূলক হতে হয়।<br /><em>উদাহরণ:</em> তুমি আজ দুপুরে <strong>কী</strong> খেয়েছো?</li>
</ul>
<hr />
<h3><strong>২. ণ-ত্ব ও ষ-ত্ব বিধানের সংক্ষেপ নিয়ম</strong></h3>
<p>তৎসম শব্দে 'ণ' এবং 'ষ' ব্যবহারের নিয়মাবলি নিচে সহজে ছক আকারে দেওয়া হলো:</p>
<table>
<thead>
<tr>
<th>নিয়ম</th>
<th>সূত্র</th>
<th>উদাহরণ</th>
</tr>
</thead>
<tbody>
<tr>
<td><strong>ঋ, র, ষ এর পর</strong></td>
<td>সবসময় 'ণ' বসে</td>
<td>ঋণ, তর্পণ, ভীষণ, ব্যাকরণ</td>
</tr>
<tr>
<td><strong>ট-বর্গীয় ধ্বনি</strong></td>
<td>যুক্তাক্ষরে 'ণ' হয়</td>
<td>ঘণ্টা, লণ্ঠন, কাণ্ড, পাণ্ডব</td>
</tr>
<tr>
<td><strong>ই-কার/উ-কার উপসর্গ</strong></td>
<td>যুক্ত শব্দে 'ষ' হয়</td>
<td>অবিবেক, সুষমা, প্রতিষেধক</td>
</tr>
</tbody>
</table>
<hr />
<blockquote>
<p><strong>টিপস:</strong> খাঁটি বাংলা, তদ্ভব ও বিদেশী (ইংরেজি, ফারসি ইত্যাদি) শব্দের যুক্ত ব্যঞ্জনে 'ণ' এবং 'ষ' কখনো হয় না; সেখানে সবসময় 'ন' এবং 'স' বা 'শ' বসে। যেমন: গভর্নর, ফটোস্ট্যাট, স্টোর, মাস্টার।</p>
</blockquote>`,
            bgTemplate: 'sand',
            date: new Date(Date.now() - 3600000).toISOString()
          }
        ];
        localStorage.setItem('sanchayita_guest_notes', JSON.stringify(loadedNotes));
      }
      
      setTasks(loadedTasks);
      setNotes(loadedNotes);
      return;
    }

    if (!user) {
      setTasks([]);
      return;
    }

    // Use query for tasks
    const tasksQuery = query(collection(db, 'tasks'), where('userId', '==', user.uid));
    const unsubscribeTasks = onSnapshot(tasksQuery, (snapshot) => {
      const tasksData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }) as Task);
      setTasks(tasksData);
    });

    // Use query for notes
    const notesQuery = query(collection(db, 'notes'), where('userId', '==', user.uid));
    const unsubscribeNotes = onSnapshot(notesQuery, (snapshot) => {
      const notesData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }) as Note);
      setNotes(notesData);
    });

    return () => {
      unsubscribeTasks();
      unsubscribeNotes();
    };
  }, [user, isGuestMode]);

  // Reminder Effect
  useEffect(() => {
    const reminderInterval = setInterval(() => {
      const now = new Date();
      tasks.forEach(task => {
        if (!task.completed && task.reminderTime && !task.reminderNotified) {
          const reminderDate = new Date(task.reminderTime);
          if (now >= reminderDate) {
            if ("Notification" in window && Notification.permission === "granted") {
              try {
                new Notification("কাজ মনে করিয়ে দেওয়া", {
                  body: task.title,
                  icon: "/favicon.ico"
                });
              } catch (e) {
                console.error("Notification failed", e);
              }
            }
            updateTask(task.id, { reminderNotified: true });
          }
        }
      });
    }, 30000);

    return () => clearInterval(reminderInterval);
  }, [tasks]);

  const toggleTask = async (id: string) => {
    const task = tasks.find(t => t.id === id);
    if (task) {
      if (user && !isGuestMode) {
        await updateDoc(doc(db, 'tasks', id), { completed: !task.completed });
        await setDoc(doc(db, 'users', user.uid), { studyScore: increment(!task.completed ? 10 : -10) }, { merge: true }).catch(e => console.error(e));
      } else {
        const updated = tasks.map(t => t.id === id ? { ...t, completed: !t.completed } : t);
        setTasks(updated);
        localStorage.setItem('sanchayita_guest_tasks', JSON.stringify(updated));
      }
    }
  };
  
  const updateTask = async (id: string, updates: Partial<Task>) => {
    if (user && !isGuestMode) {
      await updateDoc(doc(db, 'tasks', id), updates);
    } else {
      const updated = tasks.map(t => t.id === id ? { ...t, ...updates } : t);
      setTasks(updated);
      localStorage.setItem('sanchayita_guest_tasks', JSON.stringify(updated));
    }
  };
  
  const deleteTask = async (id: string) => {
    const task = tasks.find(t => t.id === id);
    if (user && !isGuestMode) {
      await deleteDoc(doc(db, 'tasks', id));
      if (task?.completed) {
        await setDoc(doc(db, 'users', user.uid), { studyScore: increment(-10) }, { merge: true }).catch(e => console.error(e));
      }
    } else {
      const updated = tasks.filter(t => t.id !== id);
      setTasks(updated);
      localStorage.setItem('sanchayita_guest_tasks', JSON.stringify(updated));
    }
    if (selectedTask && selectedTask.id === id) {
      setSelectedTask(null);
    }
  };

  const handleAddTask = async (title: string, date: string, category?: string) => {
    if (user && !isGuestMode) {
      await addDoc(collection(db, 'tasks'), {
        userId: user.uid,
        title,
        completed: false,
        date: date,
        category: category || null
      });
    } else {
      const newTask: Task = {
        id: Math.random().toString(36).substr(2, 9),
        userId: 'guest-user',
        title,
        completed: false,
        date: date,
        category: category || undefined
      };
      const updated = [newTask, ...tasks];
      setTasks(updated);
      localStorage.setItem('sanchayita_guest_tasks', JSON.stringify(updated));
    }
  };

  const handleSaveNote = async (noteId: string | null, noteData: { title: string, content: string, bgTemplate: string }) => {
    if (user && !isGuestMode) {
      if (!noteId) {
        await addDoc(collection(db, 'notes'), {
          ...noteData,
          userId: user.uid,
          date: new Date().toISOString()
        });
      } else {
        await updateDoc(doc(db, 'notes', noteId), noteData);
      }
    } else {
      if (!noteId) {
        const newNote: Note = {
          id: Math.random().toString(36).substr(2, 9),
          userId: 'guest-user',
          ...noteData,
          date: new Date().toISOString()
        };
        const updated = [newNote, ...notes];
        setNotes(updated);
        localStorage.setItem('sanchayita_guest_notes', JSON.stringify(updated));
      } else {
        const updated = notes.map(n => n.id === noteId ? { ...n, ...noteData } : n);
        setNotes(updated);
        localStorage.setItem('sanchayita_guest_notes', JSON.stringify(updated));
      }
    }
  };

  const handleDeleteNote = async (noteId: string) => {
    if (user && !isGuestMode) {
      await deleteDoc(doc(db, 'notes', noteId));
    } else {
      const updated = notes.filter(n => n.id !== noteId);
      setNotes(updated);
      localStorage.setItem('sanchayita_guest_notes', JSON.stringify(updated));
    }
  };

  const handleLogout = async () => {
    if (isGuestMode) {
      setIsGuestMode(false);
      localStorage.removeItem('sanchayita_is_guest');
      setUser(null);
      setProfile(null);
    } else {
      await logout();
    }
  };

  useEffect(() => {
    if (profile?.role === 'admin' && activeTab !== 'admin') {
      setActiveTab('admin');
    } else if (profile && profile.role !== 'admin' && activeTab === 'admin') {
      setActiveTab('dashboard');
    }
  }, [profile, activeTab]);

  if (loading) {
    return (
      <div className="h-screen w-full flex items-center justify-center bg-[#fafaf9]">
        <div className="w-12 h-12 border-4 border-red-100 border-t-red-600 rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!user && !isGuestMode) {
    return <Auth onGuestAccess={() => {
      setIsGuestMode(true);
      localStorage.setItem('sanchayita_is_guest', 'true');
    }} />;
  }

  const requestNotificationPermission = () => {
    if ("Notification" in window) {
      Notification.requestPermission().then(permission => {
        if (permission === 'granted') {
          console.log('Notification permission granted.');
        }
      });
    }
  };

  return (
    <div className="h-[100dvh] w-full bg-[#fafaf9] font-sans text-slate-800 flex flex-col md:flex-row overflow-hidden relative">
      <div className="absolute top-[-50px] left-[-50px] md:left-[200px] w-64 h-64 md:w-96 md:h-96 bg-red-100 rounded-full mix-blend-multiply filter blur-3xl opacity-50 z-0 pointer-events-none"></div>
      <div className="absolute top-[10%] right-[-50px] w-48 h-48 md:w-72 md:h-72 bg-rose-100 rounded-full mix-blend-multiply filter blur-3xl opacity-50 z-0 pointer-events-none"></div>

      <aside className="hidden md:flex flex-col w-72 bg-white/70 backdrop-blur-3xl border-r border-slate-200/60 p-6 z-20 shadow-[4px_0_24px_rgba(0,0,0,0.02)]">
        <div className="mb-12 mt-6 px-4">
          <h1 className="text-3xl font-bold text-slate-800 tracking-tight">সঞ্চয়িতা</h1>
          <p className="text-base text-slate-500 font-medium mt-1">আমার পাঠ, আমার প্রস্তুতি, আমার সঞ্চয়িতা</p>
        </div>
        
        <nav className="flex-1 space-y-3 overflow-y-auto custom-scrollbar pr-2">
          {profile?.role === 'admin' ? (
            <DesktopNavItem active={activeTab === 'admin'} onClick={() => setActiveTab('admin')} icon={<ShieldCheck size={22} />} label="অ্যাডমিন প্যানেল" />
          ) : (
            <>
              <DesktopNavItem active={activeTab === 'dashboard'} onClick={() => setActiveTab('dashboard')} icon={<Home size={22} />} label="হোম" />
              <DesktopNavItem active={activeTab === 'classrooms'} onClick={() => setActiveTab('classrooms')} icon={<Presentation size={22} />} label="ক্লাসরুম" />
              <DesktopNavItem active={activeTab === 'tasks'} onClick={() => setActiveTab('tasks')} icon={<CheckSquare size={22} />} label="কাজ" />
              <DesktopNavItem active={activeTab === 'notes'} onClick={() => setActiveTab('notes')} icon={<BookOpen size={22} />} label="নোট" />
              <DesktopNavItem active={activeTab === 'blogs'} onClick={() => setActiveTab('blogs')} icon={<BookOpen size={22} />} label="ব্লগ" />
              <DesktopNavItem active={activeTab === 'progress'} onClick={() => setActiveTab('progress')} icon={<TrendingUp size={22} />} label="প্রগতি" />
            </>
          )}
        </nav>
        
        <div className="mt-auto space-y-4">
          <button 
            onClick={requestNotificationPermission}
            className="w-full py-2.5 bg-slate-100 text-slate-600 rounded-xl flex items-center justify-center gap-2 hover:bg-slate-200 transition-all font-bold text-xs"
          >
            <Bell size={16} />
            <span>নোটিফিকেশন</span>
          </button>
          
          <button 
            onClick={() => handleLogout()}
            className="w-full py-2.5 bg-slate-50 text-slate-400 rounded-xl flex items-center justify-center gap-2 hover:bg-red-50 hover:text-red-500 transition-all font-bold text-xs"
          >
            <LogOut size={16} />
            <span>লগ আউট</span>
          </button>
        </div>
      </aside>

      <div className="flex-1 flex flex-col relative h-full w-full max-w-[1600px] mx-auto md:px-8">
        <header className="md:hidden px-6 pt-8 pb-4 relative z-10 flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold text-slate-800 tracking-tight">সঞ্চয়িতা</h1>
            <p className="text-[10px] text-slate-500 font-medium">আমার পাঠ, আমার প্রস্তুতি</p>
          </div>
          <div className="flex items-center gap-3">
            <button onClick={() => handleLogout()} className="p-2 bg-white rounded-full shadow-sm border border-slate-200 text-slate-400">
               <LogOut size={20} />
            </button>
            <div className="w-12 h-12 rounded-full bg-red-50 flex items-center justify-center text-red-600 shadow-sm shrink-0 border border-red-100 font-bold overflow-hidden">
              {user?.photoURL ? <img src={user.photoURL} alt="User" /> : profile?.displayName?.[0] || user?.email?.[0] || 'V'}
            </div>
          </div>
        </header>

        <header className="hidden md:flex justify-end pt-10 pb-6 relative z-10 border-b border-transparent">
          <div className="flex items-center gap-4 bg-white/80 backdrop-blur-md px-4 py-2 rounded-2xl shadow-sm border border-slate-100">
            <div className="text-right">
              <p className="text-sm font-bold text-slate-700">{profile?.displayName || user?.displayName || 'ব্যবহারকারী'}</p>
              <p className="text-[10px] font-black uppercase tracking-widest text-red-500">{profile?.role === 'admin' ? 'অ্যাডমিন' : 'স্টুডেন্ট'}</p>
            </div>
            <div className="w-10 h-10 rounded-full bg-red-50 flex items-center justify-center text-red-600 font-bold border border-red-100 overflow-hidden shadow-inner">
              {user?.photoURL ? <img src={user.photoURL} alt="User" /> : profile?.displayName?.[0] || user?.email?.[0] || 'V'}
            </div>
            <div className="w-[1px] h-8 bg-slate-200 block mx-2"></div>
            <button onClick={() => handleLogout()} className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-full transition-all" title="লগ আউট">
               <LogOut size={20} />
            </button>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto px-6 md:px-12 pb-28 md:pb-12 pt-4 md:pt-6 relative z-10 hide-scrollbar">
          <div className="max-w-[1600px] mx-auto">
            <AnimatePresence mode="wait">
              {activeTab === 'dashboard' && <DashboardView key="dashboard" tasks={tasks} notes={notes} toggleTask={toggleTask} setSelectedTask={setSelectedTask} setActiveTab={setActiveTab} isGuestMode={isGuestMode} user={user} />}
              {activeTab === 'classrooms' && <ClassroomsView key="classrooms" user={user} profile={profile} isGuestMode={isGuestMode} />}
              {activeTab === 'tasks' && <TasksView key="tasks" tasks={tasks} toggleTask={toggleTask} user={user} setSelectedTask={setSelectedTask} onAddTask={handleAddTask} />}
              {activeTab === 'notes' && <NotesView key="notes" notes={notes} user={user} profile={profile} onSaveNote={handleSaveNote} onDeleteNote={handleDeleteNote} />}
              {activeTab === 'blogs' && <BlogListView key="blogs" isGuestMode={isGuestMode} />}
              {activeTab === 'progress' && <ProgressView key="progress" tasks={tasks} notes={notes} toggleTask={toggleTask} setSelectedTask={setSelectedTask} user={user} onAddTask={handleAddTask} />}
              {activeTab === 'admin' && profile?.role === 'admin' && <AdminPanel key="admin" />}
            </AnimatePresence>
          </div>
        </main>
        
        {selectedTask && (
          <TaskDetailsModal 
            task={selectedTask} 
            onClose={() => setSelectedTask(null)} 
            onSave={(updates: Partial<Task>) => updateTask(selectedTask.id, updates)}
            onDelete={() => deleteTask(selectedTask.id)}
            toggleTask={() => toggleTask(selectedTask.id)}
          />
        )}

        <nav className="md:hidden absolute bottom-0 left-0 right-0 bg-white/90 backdrop-blur-xl border-t border-slate-200/50 px-6 py-4 flex justify-between items-center z-20 pb-[max(1rem,env(safe-area-inset-bottom))] shadow-[0_-4px_24px_rgba(0,0,0,0.02)]">
          {profile?.role === 'admin' ? (
             <NavItem active={activeTab === 'admin'} onClick={() => setActiveTab('admin')} icon={<ShieldCheck size={22} />} label="অ্যাডমিন প্যানেল" />
          ) : (
            <>
              <NavItem active={activeTab === 'dashboard'} onClick={() => setActiveTab('dashboard')} icon={<Home size={22} />} label="হোম" />
              <NavItem active={activeTab === 'classrooms'} onClick={() => setActiveTab('classrooms')} icon={<Presentation size={22} />} label="ক্লাসরুম" />
              <NavItem active={activeTab === 'tasks'} onClick={() => setActiveTab('tasks')} icon={<CheckSquare size={22} />} label="কাজ" />
              <NavItem active={activeTab === 'notes'} onClick={() => setActiveTab('notes')} icon={<BookOpen size={22} />} label="নোট" />
              <NavItem active={activeTab === 'blogs'} onClick={() => setActiveTab('blogs')} icon={<BookOpen size={22} />} label="ব্লগ" />
              <NavItem active={activeTab === 'progress'} onClick={() => setActiveTab('progress')} icon={<TrendingUp size={22} />} label="প্রগতি" />
            </>
          )}
        </nav>
      </div>
    </div>
  );
}

function DesktopNavItem({ active, onClick, icon, label }: { active: boolean, onClick: () => void, icon: ReactNode, label: string }) {
  return (
    <button onClick={onClick} className={`w-full flex items-center gap-4 px-5 py-4 rounded-2xl transition-all ${active ? 'bg-red-50 text-red-700 font-bold shadow-sm border border-red-100/50' : 'text-slate-500 hover:bg-slate-50 hover:text-red-700 font-medium'}`}>
      <div className={`${active ? 'text-red-600' : 'text-slate-400'}`}>{icon}</div>
      <span className="text-base">{label}</span>
    </button>
  );
}

function NavItem({ active, onClick, icon, label }: { active: boolean, onClick: () => void, icon: ReactNode, label: string }) {
  return (
    <button onClick={onClick} className={`flex flex-col items-center gap-1 transition-colors ${active ? 'text-red-600' : 'text-slate-400'}`}>
      <div className={`p-1.5 rounded-xl transition-colors ${active ? 'bg-red-50' : 'bg-transparent'}`}>{icon}</div>
      <span className="text-[10px] font-bold tracking-tight">{label}</span>
    </button>
  );
}


function TaskDetailsModal({ task, onClose, onSave, onDelete, toggleTask }: any) {
  const [description, setDescription] = useState(task.description || '');
  const [category, setCategory] = useState(task.category || '');
  const [reminderTime, setReminderTime] = useState(task.reminderTime ? new Date(task.reminderTime).toISOString().slice(0, 16) : '');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm" onClick={onClose}>
      <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="bg-white rounded-[2.5rem] w-full max-w-lg shadow-2xl overflow-hidden flex flex-col" onClick={e => e.stopPropagation()}>
        <div className="p-8 border-b border-slate-100 flex justify-between items-start gap-4 text-left">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-2">
              <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-widest ${
                task.completed ? 'bg-green-50 text-green-600' : 'bg-red-50 text-red-600'
              }`}>
                {task.completed ? 'সম্পন্ন' : 'চলমান'}
              </span>
              <span className="text-[10px] font-bold text-slate-400">•</span>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">টাস্ক ডিটেইলস</p>
            </div>
            <h2 className={`text-2xl font-black tracking-tight leading-tight ${task.completed ? 'line-through text-slate-400' : 'text-slate-800'}`}>{task.title}</h2>
            <p className="text-xs font-medium text-slate-500 mt-2 flex items-center gap-1.5">
              <CalendarIcon size={14} className="text-slate-400" />
              {new Date(task.date).toLocaleDateString('bn-BD', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
            </p>
          </div>
          <button onClick={onClose} className="p-2 text-slate-300 hover:text-slate-600 hover:bg-slate-50 rounded-full transition-all group">
            <X size={24} className="group-hover:rotate-90 transition-transform duration-200" />
          </button>
        </div>

        <div className="p-8 flex-1 overflow-y-auto space-y-8 text-left custom-scrollbar">
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <button 
                onClick={(e) => { e.stopPropagation(); toggleTask(); }} 
                className={`flex items-center gap-3 px-6 py-3.5 rounded-2xl font-black text-sm transition-all shadow-sm active:scale-95 ${
                  task.completed 
                    ? 'bg-slate-100 text-slate-600 hover:bg-slate-200' 
                    : 'bg-green-600 text-white hover:bg-green-700 shadow-green-200'
                }`}
              >
                {task.completed ? (
                  <><X size={18} /> অসম্পূর্ণ হিসেবে চিহ্নিত করুন</>
                ) : (
                  <><CheckSquare size={18} /> সম্পন্ন হিসেবে চিহ্নিত করুন</>
                )}
              </button>
              
              <button onClick={onDelete} className="p-3 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-2xl transition-all group" title="মুছুন">
                <Trash2 size={20} className="group-hover:scale-110 transition-transform" />
              </button>
            </div>
          </div>

          <div className="bg-slate-50/50 p-6 rounded-3xl border border-slate-100 space-y-6">
            <div>
              <label className="block text-[11px] font-black text-slate-400 uppercase tracking-widest mb-3 pl-1">বিস্তারিত বিবরণ</label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="আপনার কাজের বিবরণ এখানে লিখুন..."
                className="w-full min-h-[140px] p-4 bg-white border border-slate-100 rounded-2xl focus:outline-none focus:ring-4 focus:ring-red-500/5 focus:border-red-200 resize-none transition-all text-sm font-medium leading-relaxed"
              />
            </div>

            <div className="pt-2">
              <label className="block text-[11px] font-black text-slate-400 uppercase tracking-widest mb-3 pl-1 flex items-center gap-2">
                <ShieldCheck size={14} className="text-red-500" /> ক্যাটাগরি
              </label>
              <div className="flex flex-wrap gap-2">
                {['Homework', 'Project', 'Exam'].map(cat => (
                  <button key={cat} onClick={() => setCategory(cat === category ? '' : cat)} className={`px-4 py-2 rounded-xl text-xs font-bold transition-all border ${category === cat ? 'bg-red-50 text-red-600 border-red-200' : 'bg-white text-slate-500 border-slate-200 hover:bg-slate-50'}`}>
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-2">
              <label className="block text-[11px] font-black text-slate-400 uppercase tracking-widest mb-3 pl-1 flex items-center gap-2">
                <Bell size={14} className="text-red-500" /> রিমাইন্ডার সেট করুন
              </label>
              <div className="relative group">
                <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-red-500 transition-colors">
                  <Clock size={18} />
                </div>
                <input 
                  type="datetime-local" 
                  value={reminderTime}
                  onChange={(e) => setReminderTime(e.target.value)}
                  className="w-full p-4 pl-12 bg-white border border-slate-100 rounded-2xl focus:outline-none focus:ring-4 focus:ring-red-500/5 focus:border-red-200 transition-all text-sm font-bold text-slate-700"
                />
              </div>
              <div className="mt-3 flex items-start gap-2 px-1">
                <ShieldCheck size={12} className="text-slate-300 mt-0.5 shrink-0" />
                <p className="text-[10px] text-slate-400 font-medium leading-tight">রিমাইন্ডার কাজ করার জন্য ব্রাউজার নোটিফিকেশন পারমিশন প্রয়োজন।</p>
              </div>
            </div>
          </div>
        </div>

        <div className="p-8 border-t border-slate-100 flex gap-4 bg-white">
          <button onClick={onClose} className="flex-1 py-4 text-slate-500 bg-slate-50 hover:bg-slate-100 rounded-2xl transition-all font-black text-sm uppercase tracking-widest">বাতিল</button>
          <button onClick={() => { onSave({ description, category: category || null, reminderTime: reminderTime ? new Date(reminderTime).toISOString() : undefined, reminderNotified: false }); onClose(); }} className="flex-[2] py-4 text-white bg-red-600 hover:bg-red-700 rounded-2xl transition-all font-black text-sm shadow-xl shadow-red-200 active:scale-[0.98] uppercase tracking-widest">তথ্য সংরক্ষণ করুন</button>
        </div>
      </motion.div>
    </div>
  );
}

function DashboardView({ tasks, notes, toggleTask, setSelectedTask, setActiveTab, isGuestMode, user }: any) {
  const [currentHour, setCurrentHour] = useState(new Date().getHours());
  const [topStudents, setTopStudents] = useState<any[]>([]);

  useEffect(() => {
    const interval = setInterval(() => setCurrentHour(new Date().getHours()), 60000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    let isMounted = true;
    const fetchTopStudents = async () => {
      if (isGuestMode || !user) {
        if (isGuestMode && isMounted) {
          setTopStudents([
            { id: '1', name: 'রহমান সাহেব', className: 'দ্বাদশ শ্রেণি', college: 'ঢাকা কলেজ', description: 'বিজ্ঞান বিভাগে সর্বোচ্চ নম্বর পেয়েছে।' },
            { id: '2', name: 'ফারিহা খাতুন', className: 'একাদশ শ্রেণি', college: 'ভিকারুননিসা নূন স্কুল এন্ড কলেজ', description: 'জাতীয় বিতর্ক প্রতিযোগিতায় চ্যাম্পিয়ন।' },
          ]);
        }
        return;
      }
      try {
        if (!auth.currentUser) return;
        const q = query(collection(db, 'topStudents'));
        const snapshot = await getDocs(q);
        const students: any[] = [];
        snapshot.forEach(doc => {
          students.push({ id: doc.id, ...doc.data() });
        });
        if (isMounted) setTopStudents(students);
      } catch (e) {
        console.error("Error fetching top students:", e);
      }
    };
    fetchTopStudents();
    return () => { isMounted = false; };
  }, [isGuestMode, user]);

  const pendingTasksCount = tasks.filter((t: any) => !t.completed).length;
  const percentage = tasks.length === 0 ? 0 : Math.round((tasks.filter((t:any)=>t.completed).length / tasks.length) * 100);

  const educationalQuotes = [
    { text: "শিক্ষা হলো সবচেয়ে শক্তিশালী অস্ত্র, যা দিয়ে তুমি বিশ্বকে বদলে দিতে পারো।", author: "নেলসন ম্যান্ডেলা" },
    { text: "জ্ঞানে বিনিয়োগ সবসময় সবচেয়ে ভালো মুনাফা দেয়।", author: "বেঞ্জামিন ফ্র্যাঙ্কলিন" },
    { text: "শিক্ষা মানে শুধুমাত্র তথ্য মুখস্থ করা নয়, বরং মনকে চিন্তা করতে শেখানো।", author: "অ্যালবার্ট আইনস্টাইন" }
  ];
  const quote = educationalQuotes[currentHour % educationalQuotes.length];
  
  let greeting = "শুভ দিন! ✨";
  if (currentHour >= 5 && currentHour < 12) greeting = "শুভ সকাল! 🌅";
  else if (currentHour >= 12 && currentHour < 16) greeting = "শুভ দুপুর! ☀️";
  else if (currentHour >= 16 && currentHour < 18) greeting = "শুভ বিকেল! 🌤️";
  else if (currentHour >= 18 && currentHour < 20) greeting = "শুভ সন্ধ্যা! 🌇";
  else greeting = "শুভ রাত্রি! 🌙";

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="space-y-8 pt-2 pb-10 text-left">
      <div className="bg-gradient-to-br from-[#1e1b4b] to-[#3730a3] rounded-[2rem] p-8 text-white shadow-xl shadow-indigo-900/20 relative overflow-hidden flex flex-col justify-between min-h-[220px]">
        <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/30 rounded-full -mr-32 -mt-32 blur-3xl pointer-events-none"></div>
        <h2 className="text-3xl sm:text-4xl font-black tracking-tight mb-2">{greeting}</h2>
        <p className="text-indigo-100 text-sm sm:text-base font-medium leading-relaxed z-10">
          আজ আপনার <strong className="text-white bg-white/10 px-2 py-0.5 rounded-md">{pendingTasksCount}</strong> টি কাজ বাকি আছে।
        </p>
        <div className="mt-8">
            <div className="flex justify-between text-xs font-bold text-indigo-200 mb-2 uppercase tracking-wider">
              <span>অগ্রগতি</span>
              <span>{percentage}%</span>
            </div>
            <div className="w-full bg-indigo-950/50 rounded-full h-3 border border-white/10 overflow-hidden">
               <motion.div initial={{ width: 0 }} animate={{ width: `${percentage}%` }} className="bg-gradient-to-r from-rose-400 to-red-500 h-full rounded-full" />
            </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div onClick={() => setActiveTab('tasks')} className="bg-white p-5 rounded-[1.5rem] shadow-sm border border-slate-100 flex items-center gap-4 cursor-pointer hover:shadow-md transition-all">
          <div className="w-12 h-12 rounded-2xl bg-red-50 flex items-center justify-center text-red-600"><CheckSquare size={24} /></div>
          <div><p className="text-2xl font-black text-slate-800">{pendingTasksCount}</p><p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">বাকি কাজ</p></div>
        </div>
        <div onClick={() => setActiveTab('notes')} className="bg-white p-5 rounded-[1.5rem] shadow-sm border border-slate-100 flex items-center gap-4 cursor-pointer hover:shadow-md transition-all">
          <div className="w-12 h-12 rounded-2xl bg-indigo-50 flex items-center justify-center text-indigo-600"><BookOpen size={24} /></div>
          <div><p className="text-2xl font-black text-slate-800">{notes.length}</p><p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">মোট নোট</p></div>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
        <div>
          <h3 className="text-xl font-bold text-slate-800 mb-5 flex items-center gap-2">আজকের কাজ</h3>
          <div className="space-y-3">
            {tasks.slice(0, 3).map((task: any) => (
              <div key={task.id} onClick={() => setSelectedTask(task)} className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 flex items-center gap-3 hover:shadow-md transition-all cursor-pointer">
                <button onClick={(e) => { e.stopPropagation(); toggleTask(task.id); }} className={`w-6 h-6 shrink-0 rounded-full flex items-center justify-center border-2 ${task.completed ? 'bg-red-500 border-red-500 text-white' : 'border-slate-300 text-transparent'}`}><CheckSquare size={14} /></button>
                <span className={`text-[15px] font-bold truncate ${task.completed ? 'line-through text-slate-400' : 'text-slate-700'}`}>{task.title}</span>
              </div>
            ))}
          </div>
        </div>
        <div>
          <h3 className="text-xl font-bold text-slate-800 mb-5 flex items-center gap-2">সাম্প্রতিক নোট</h3>
          <div className="space-y-3">
            {notes.slice(0, 3).map((note: any) => (
              <div key={note.id} className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 flex flex-col gap-2 hover:shadow-md transition-all cursor-pointer" onClick={() => setActiveTab('notes')}>
                <h4 className="font-bold text-slate-800 text-[15px] line-clamp-1">{note.title}</h4>
                <p className="text-sm text-slate-500 line-clamp-2 leading-relaxed" dangerouslySetInnerHTML={{ __html: note.content }}></p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-8">
        <h3 className="text-xl font-bold text-slate-800 mb-5 flex items-center gap-2">
          <TrendingUp className="text-indigo-600" size={24} />
          শীর্ষ শিক্ষার্থী (Top Students)
        </h3>
        <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100">
          {topStudents.length === 0 ? (
            <p className="text-slate-500 text-sm">তথ্য পাওয়া যায়নি।</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {topStudents.map((ts) => (
                <div key={ts.id} className="bg-slate-50 p-6 rounded-[2rem] border border-slate-100 shadow-sm relative overflow-hidden">
                  <div className="w-20 h-20 mx-auto rounded-full bg-indigo-100 border-4 border-white shadow-md overflow-hidden mb-4">
                    {ts.photoUrl ? (
                        <img src={ts.photoUrl} alt={ts.name} className="w-full h-full object-cover" />
                    ) : (
                        <div className="w-full h-full flex items-center justify-center font-bold text-indigo-400 text-2xl">{ts.name?.charAt(0) || 'S'}</div>
                    )}
                  </div>
                  <div className="text-center">
                    <h4 className="font-bold text-slate-800 text-lg">{ts.name}</h4>
                    <p className="text-xs font-bold text-indigo-600 mb-1">{ts.className}</p>
                    <p className="text-xs text-slate-500 mb-3">{ts.college}</p>
                    <p className="text-sm text-slate-600 italic">"{ts.description}"</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}

function TasksView({ tasks, toggleTask, user, setSelectedTask, onAddTask }: any) {
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskCategory, setNewTaskCategory] = useState('');
  const addTask = async (e: FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;
    if (onAddTask) {
      await onAddTask(newTaskTitle, new Date().toISOString(), newTaskCategory);
    } else {
      await addDoc(collection(db, 'tasks'), {
        userId: user.uid,
        title: newTaskTitle,
        completed: false,
        date: new Date().toISOString(),
        category: newTaskCategory || null
      });
    }
    setNewTaskTitle('');
    setNewTaskCategory('');
  };

  const pending = tasks.filter((t:any) => !t.completed);
  const completed = tasks.filter((t:any) => t.completed);

  return (
    <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="space-y-6 pt-4 text-left">
      <h2 className="text-2xl font-bold text-slate-800">আমার কাজ</h2>
      <form onSubmit={addTask} className="space-y-3">
        <div className="relative">
          <input type="text" placeholder="নতুন কাজ যোগ করুন..." value={newTaskTitle} onChange={(e) => setNewTaskTitle(e.target.value)} className="w-full bg-white border border-slate-200 rounded-2xl py-4 pl-5 pr-16 text-sm font-medium focus:outline-none focus:border-red-400 shadow-sm" />
          <button type="submit" className="absolute right-2 top-2 bottom-2 bg-red-600 text-white w-12 rounded-xl flex items-center justify-center shadow-sm shadow-red-200"><Plus size={20} /></button>
        </div>
        <div className="flex flex-wrap gap-2">
          {['Homework', 'Project', 'Exam'].map(cat => (
            <button type="button" key={cat} onClick={() => setNewTaskCategory(cat === newTaskCategory ? '' : cat)} className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all border ${newTaskCategory === cat ? 'bg-red-50 text-red-600 border-red-200' : 'bg-white text-slate-500 border-slate-200 hover:bg-slate-50'}`}>
              {cat}
            </button>
          ))}
        </div>
      </form>
      <div className="space-y-6">
        <div>
          <h3 className="text-sm font-bold text-slate-400 mb-3 uppercase tracking-wider">করতে হবে</h3>
          <div className="space-y-3">{pending.map((t: any) => <TaskCard key={t.id} task={t} toggleTask={toggleTask} setSelectedTask={setSelectedTask} />)}</div>
        </div>
        {completed.length > 0 && (
          <div>
            <h3 className="text-sm font-bold text-slate-400 mb-3 uppercase tracking-wider">সম্পন্ন</h3>
            <div className="space-y-3 opacity-60">{completed.map((t: any) => <TaskCard key={t.id} task={t} toggleTask={toggleTask} setSelectedTask={setSelectedTask} />)}</div>
          </div>
        )}
      </div>
    </motion.div>
  );
}

function TaskCard({ task, toggleTask, setSelectedTask }: any) {
  return (
    <div className={`bg-white p-4 rounded-2xl shadow-sm border flex items-center gap-4 transition-all hover:shadow-md cursor-pointer ${task.completed ? 'border-slate-100 bg-slate-50 opacity-70' : 'border-slate-200'}`} onClick={() => setSelectedTask && setSelectedTask(task)}>
      <button onClick={(e) => { e.stopPropagation(); toggleTask(task.id); }} className={`w-7 h-7 flex-shrink-0 rounded-full flex items-center justify-center border-2 ${task.completed ? 'bg-red-500 border-red-500 text-white' : 'border-slate-300 text-transparent'}`}>
        <CheckSquare size={16} className={task.completed ? 'opacity-100' : 'opacity-0'} />
      </button>
      <div className="flex-1 min-w-0 pointer-events-none flex items-center justify-between">
        <div className="flex flex-col gap-1 overflow-hidden">
          <p className={`text-sm font-semibold truncate ${task.completed ? 'line-through text-slate-400' : 'text-slate-700'}`}>{task.title}</p>
          {task.category && <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-100 text-slate-500 w-fit leading-tight">{task.category}</span>}
        </div>
        {task.reminderTime && !task.completed && <Bell size={14} className="text-red-400 animate-pulse ml-2 shrink-0" />}
      </div>
    </div>
  );
}

function ProgressView({ tasks, toggleTask, setSelectedTask, user, onAddTask }: any) {
  const total = tasks.length;
  const completed = tasks.filter((t:any) => t.completed).length;
  const pending = total - completed;
  const percentage = total === 0 ? 0 : Math.round((completed / total) * 100);

  return (
    <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="space-y-6 pt-4 text-left">
      <h2 className="text-2xl font-bold text-slate-800">আমার প্রগতি</h2>
      <div className="bg-white p-10 rounded-3xl shadow-sm border border-slate-100 flex flex-col items-center justify-center">
        <div className="relative w-40 h-40 flex items-center justify-center">
          <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
            <path className="text-slate-100" strokeWidth="3" stroke="currentColor" fill="none" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" />
            <path className="text-red-600 transition-all duration-1000 ease-out" strokeDasharray={`${percentage}, 100`} strokeWidth="3" strokeLinecap="round" stroke="currentColor" fill="none" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" />
          </svg>
          <div className="absolute text-center">
            <span className="text-4xl font-bold text-slate-800">{percentage}%</span>
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1">সম্পন্ন</p>
          </div>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="bg-red-50/50 p-6 rounded-[1.5rem] border border-red-100"><CheckSquare className="text-red-600 mb-3" size={28} /><h4 className="text-3xl font-bold text-slate-800">{completed}</h4><p className="text-xs text-red-600 font-semibold">সম্পন্ন কাজ</p></div>
        <div className="bg-orange-50/50 p-6 rounded-[1.5rem] border border-orange-100"><Clock className="text-orange-600 mb-3" size={28} /><h4 className="text-3xl font-bold text-slate-800">{pending}</h4><p className="text-xs text-orange-600 font-semibold">বাকি কাজ</p></div>
      </div>
      <StudyCalendar tasks={tasks} toggleTask={toggleTask} setSelectedTask={setSelectedTask} user={user} onAddTask={onAddTask} />
    </motion.div>
  );
}

function StudyCalendar({ tasks, toggleTask, setSelectedTask, user, onAddTask }: any) {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [showAddForm, setShowAddForm] = useState(false);
  const [newTaskTitle, setNewTaskTitle] = useState('');

  const nextMonth = () => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
  const prevMonth = () => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));

  const daysInMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0).getDate();
  const firstDayOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1).getDay();

  const isSameDay = (d1: Date, d2: Date) => d1.getFullYear() === d2.getFullYear() && d1.getMonth() === d2.getMonth() && d1.getDate() === d2.getDate();

  const getDayActivities = (date: Date) => {
    const dayTasks = tasks.filter((t: any) => isSameDay(new Date(t.date), date));
    return { tasks: dayTasks };
  };
  
  const selectedDayActivity = getDayActivities(selectedDate);
  const calculateStreak = () => {
    let streak = 0; 
    let check = new Date(); 
    check.setHours(0,0,0,0);
    
    while (true) {
      const act = getDayActivities(check);
      if (act.tasks.length > 0) { 
        streak++; 
        check.setDate(check.getDate() - 1); 
      }
      else { 
        if (streak === 0 && isSameDay(check, new Date())) { 
          check.setDate(check.getDate() - 1); 
        } else break; 
      }
    }
    return streak;
  };

  const currentMonthActivities = tasks.filter((t: any) => {
    const d = new Date(t.date);
    return d.getMonth() === currentDate.getMonth() && d.getFullYear() === currentDate.getFullYear();
  }).length;

  const monthBN = ["জানুয়ারি", "ফেব্রুয়ারি", "মার্চ", "এপ্রিল", "মে", "জুন", "জুলাই", "আগস্ট", "সেপ্টেম্বর", "অক্টোবর", "নভেম্বর", "ডিসেম্বর"];

  return (
    <div className="bg-white rounded-3xl p-5 md:p-6 shadow-sm border border-slate-100 mt-6 text-left">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
            <CalendarIcon size={20} className="text-indigo-600" /> স্টাডি ক্যালেন্ডার
          </h3>
          <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-0.5">অ্যাক্টিভিটি ট্র্যাকার</p>
        </div>
        <div className="flex gap-2">
          <div className="bg-orange-50 text-orange-700 px-3 py-1.5 rounded-xl text-[10px] font-bold border border-orange-100 flex items-center gap-1.5 shadow-sm shadow-orange-100/50">
            <TrendingUp size={12} /> স্ট্রিক: {calculateStreak()}
          </div>
          <div className="bg-indigo-50 text-indigo-700 px-3 py-1.5 rounded-xl text-[10px] font-bold border border-indigo-100 flex items-center gap-1.5 shadow-sm shadow-indigo-100/50">
            <BookOpen size={12} /> {currentMonthActivities} একটিভিটি
          </div>
        </div>
      </div>

      <div className="flex flex-col md:flex-row gap-8">
        <div className="flex-1 min-w-[280px]">
          <div className="flex justify-between items-center mb-4 px-1">
            <button onClick={prevMonth} className="p-1.5 hover:bg-slate-100 rounded-full transition-colors text-slate-400 hover:text-indigo-600"><ChevronLeft size={18} /></button>
            <span className="font-bold text-sm text-slate-800 tracking-tight">{monthBN[currentDate.getMonth()]} {currentDate.getFullYear()}</span>
            <button onClick={nextMonth} className="p-1.5 hover:bg-slate-100 rounded-full transition-colors text-slate-400 hover:text-indigo-600"><ChevronRight size={18} /></button>
          </div>
          
          <div className="grid grid-cols-7 gap-1 text-center mb-2">
            {["র", "সো", "ম", "বু", "বৃ", "শু", "শ"].map(day => (
              <div key={day} className="text-[9px] font-black text-slate-300 uppercase tracking-widest">{day}</div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1.5">
            {Array.from({ length: firstDayOfMonth }).map((_, i) => <div key={i} />)}
            {Array.from({ length: daysInMonth }).map((_, i) => {
              const date = new Date(currentDate.getFullYear(), currentDate.getMonth(), i + 1);
              const active = getDayActivities(date);
              const isSel = isSameDay(date, selectedDate);
              const isToday = isSameDay(date, new Date());

              return (
                <button 
                  key={i} 
                  onClick={() => setSelectedDate(date)} 
                  className={`relative aspect-square flex flex-col items-center justify-center rounded-xl text-xs transition-all border
                    ${isSel ? 'bg-indigo-600 border-indigo-600 text-white font-bold shadow-md shadow-indigo-100' : 
                      isToday ? 'bg-white border-indigo-200 text-indigo-600 font-bold' : 
                      'bg-transparent border-transparent text-slate-600 hover:bg-slate-50 hover:border-slate-100'}`}
                >
                  {i + 1}
                  <div className="absolute bottom-1 flex gap-0.5">
                    {(active.tasks.length > 0) && <div className={`w-1 h-1 rounded-full ${isSel ? 'bg-white' : 'bg-red-400'}`} />}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="w-full md:w-72 flex flex-col">
          <div className="bg-slate-50/50 rounded-[1.5rem] p-5 border border-slate-100 flex-1 flex flex-col min-h-[300px]">
            <div className="flex justify-between items-center mb-5">
              <div>
                <h4 className="font-bold text-slate-800 text-sm tracking-tight">{selectedDate.toLocaleDateString('bn-BD', { day: 'numeric', month: 'long' })}</h4>
                <p className="text-[10px] font-black text-indigo-500/60 uppercase tracking-[0.2em] mt-0.5">এক্টিভিটি লগ</p>
              </div>
              <button 
                onClick={() => setShowAddForm(!showAddForm)} 
                className="w-9 h-9 bg-white rounded-full shadow-sm text-indigo-600 flex items-center justify-center transition-all border border-slate-100 hover:border-indigo-200 hover:scale-105 active:scale-95"
              >
                {showAddForm ? <X size={18} /> : <Plus size={18} />}
              </button>
            </div>

            <AnimatePresence>
              {showAddForm && (
                <motion.form 
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  onSubmit={async (e) => { 
                    e.preventDefault(); 
                    if (!newTaskTitle.trim()) return; 
                    if (onAddTask) {
                      await onAddTask(newTaskTitle, selectedDate.toISOString());
                    } else {
                      await addDoc(collection(db, 'tasks'), {
                          userId: user.uid,
                          title: newTaskTitle,
                          completed: false,
                          date: selectedDate.toISOString()
                      });
                    }
                    setNewTaskTitle(''); 
                    setShowAddForm(false); 
                  }} 
                  className="mb-6 flex gap-2 overflow-hidden"
                >
                  <input 
                    type="text" 
                    value={newTaskTitle} 
                    onChange={e => setNewTaskTitle(e.target.value)} 
                    placeholder="নতুুন কি করবেন?" 
                    className="flex-1 text-xs p-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-100 bg-white transition-all" 
                    autoFocus
                  />
                  <button type="submit" className="bg-indigo-600 text-white px-4 rounded-xl text-xs font-bold hover:bg-indigo-700 transition-colors shadow-sm shadow-indigo-200">যোগ</button>
                </motion.form>
              )}
            </AnimatePresence>

            <div className="space-y-4 overflow-y-auto max-h-[350px] pr-2 custom-scrollbar flex-1">
              {selectedDayActivity.tasks.length > 0 && (
                <div className="space-y-2">
                  <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest pl-1">কাজসমূহ</p>
                  {selectedDayActivity.tasks.map((t: any) => (
                    <div key={t.id} className="bg-white p-3 rounded-xl border border-slate-100 text-xs font-bold flex items-center gap-3 cursor-pointer shadow-sm hover:border-indigo-100 hover:shadow-md transition-all group" onClick={() => setSelectedTask(t)}>
                      <div className={`w-2 h-2 rounded-full shrink-0 ${t.completed ? 'bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.4)]' : 'bg-slate-200'}`} />
                      <span className={`truncate flex-1 ${t.completed ? 'text-slate-400 line-through' : 'text-slate-700'}`}>{t.title}</span>
                      <ChevronRight size={14} className="text-slate-300 opacity-0 group-hover:opacity-100 transition-all transform group-hover:translate-x-1" />
                    </div>
                  ))}
                </div>
              )}
              {(selectedDayActivity.tasks.length === 0) && (
                <div className="h-full flex flex-col items-center justify-center py-12 opacity-30">
                   <CalendarIcon size={40} className="text-slate-300 mb-2" />
                   <p className="text-center text-slate-400 text-[10px] font-black uppercase tracking-widest">খালি</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
