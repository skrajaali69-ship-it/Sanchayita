import { useState } from 'react';
import { auth, signInWithGoogle, db, setDoc, doc, getDoc, serverTimestamp } from '../lib/firebase';
import { signInWithEmailAndPassword, createUserWithEmailAndPassword } from 'firebase/auth';
import { LogIn, Mail, Lock, User as UserIcon } from 'lucide-react';
import { motion } from 'motion/react';

export function Auth({ onGuestAccess }: { onGuestAccess?: () => void }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLogin, setIsLogin] = useState(true);
  const [role, setRole] = useState<'student' | 'admin'>('student');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const determineRole = (userEmail: string | null) => {
    return userEmail === 'skrajaalimailbox@gmail.com' ? 'admin' : 'student';
  };

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading) return;
    setIsLoading(true);
    setError('');
    
    const expectedRole = determineRole(email);
    if (role === 'admin' && expectedRole !== 'admin') {
      setIsLoading(false);
      setError('শুধুমাত্র অনুমোদিত ইমেইল (skrajaalimailbox@gmail.com) অ্যাডমিন হিসেবে লগইন করতে পারবে।');
      return;
    }

    try {
      if (isLogin) {
        await signInWithEmailAndPassword(auth, email, password);
      } else {
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        // Create user profile in Firestore
        await setDoc(doc(db, 'users', userCredential.user.uid), {
          uid: userCredential.user.uid,
          email: userCredential.user.email,
          role: expectedRole,
          studyScore: 0,
          createdAt: serverTimestamp()
        });
      }
    } catch (err: any) {
      if (err.message.includes('Pending promise was never set')) {
        setError('অ্যাকাউন্টে প্রবেশের তালিকায় সমস্যা হয়েছে। দয়া করে পেজটি রিফ্রেশ দিন এবং আবার চেষ্টা করুন।');
      } else {
        setError(err.message);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    if (isLoading) return;
    setIsLoading(true);
    setError('');
    try {
      const result = await signInWithGoogle();
      const expectedRole = determineRole(result.user.email);
      
      if (role === 'admin' && expectedRole !== 'admin') {
        await auth.signOut();
        throw new Error('শুধুমাত্র অনুমোদিত ইমেইল (skrajaalimailbox@gmail.com) অ্যাডমিন হিসেবে লগইন করতে পারবে।');
      }

      const userDoc = await getDoc(doc(db, 'users', result.user.uid));
      if (!userDoc.exists()) {
        await setDoc(doc(db, 'users', result.user.uid), {
          uid: result.user.uid,
          email: result.user.email,
          displayName: result.user.displayName,
          role: expectedRole,
          studyScore: 0,
          createdAt: serverTimestamp()
        });
      } else {
        // Enforce role dynamically if they login again just in case
        const currentData = userDoc.data();
        if (currentData.role !== expectedRole) {
           await setDoc(doc(db, 'users', result.user.uid), { role: expectedRole }, { merge: true });
        }
      }
    } catch (err: any) {
      if (err.message.includes('Pending promise was never set')) {
         setError('গুগল সাইন-ইন তালিকায় সমস্যা হয়েছে। দয়া করে পেজটি রিফ্রেশ দিন।');
      } else {
         setError(err.message);
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#fafaf9] p-4 font-sans">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md bg-white rounded-[2.5rem] shadow-xl shadow-slate-200/50 p-8 border border-slate-100"
      >
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-red-50 text-red-600 rounded-3xl flex items-center justify-center mx-auto mb-4 border border-red-100">
            <LogIn size={32} />
          </div>
          <h1 className="text-2xl font-black text-slate-800 tracking-tight">সঞ্চয়িতা</h1>
          <p className="text-sm text-slate-500 font-medium mt-1">আপনার পড়ালেখার স্মার্ট ডায়েরি</p>
        </div>

        <form onSubmit={handleAuth} className="space-y-4">
          <div className="flex bg-slate-50 p-1 rounded-2xl border border-slate-100 mb-4">
            <button
              type="button"
              onClick={() => setRole('student')}
              className={`flex-1 py-2 rounded-xl text-sm font-bold transition-all ${role === 'student' ? 'bg-white shadow-sm text-red-600' : 'text-slate-500 hover:text-slate-700'}`}
            >
              স্টুডেন্ট
            </button>
            <button
              type="button"
              onClick={() => setRole('admin')}
              className={`flex-1 py-2 rounded-xl text-sm font-bold transition-all ${role === 'admin' ? 'bg-white shadow-sm text-red-600' : 'text-slate-500 hover:text-slate-700'}`}
            >
              অ্যাডমিন
            </button>
          </div>

          <div className="relative">
            <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input 
              type="email" 
              placeholder="ইমেইল" 
              value={email}
              onChange={e => setEmail(e.target.value)}
              disabled={isLoading}
              className="w-full bg-slate-50 border border-slate-100 rounded-2xl py-3.5 pl-12 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-red-100 transition-all font-medium disabled:opacity-50"
              required
            />
          </div>
          <div className="relative">
            <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input 
              type="password" 
              placeholder="পাসওয়ার্ড" 
              value={password}
              onChange={e => setPassword(e.target.value)}
              disabled={isLoading}
              className="w-full bg-slate-50 border border-slate-100 rounded-2xl py-3.5 pl-12 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-red-100 transition-all font-medium disabled:opacity-50"
              required
            />
          </div>
          
          {error && <p className="text-xs text-red-500 font-bold px-1">{error}</p>}

          <button 
            type="submit" 
            disabled={isLoading}
            className="w-full bg-red-600 text-white rounded-2xl py-4 font-black transition-all hover:bg-red-700 shadow-lg shadow-red-200 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isLoading ? 'প্রসেসিং হচ্ছে...' : (isLogin ? 'লগইন করুন' : 'সাইন আপ করুন')}
          </button>
        </form>

        <div className="relative my-8">
          <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-slate-100"></div></div>
          <div className="relative flex justify-center text-xs uppercase"><span className="bg-white px-4 text-slate-400 font-bold">অথবা</span></div>
        </div>

        <button 
          onClick={handleGoogleSignIn}
          disabled={isLoading}
          className="w-full bg-white border border-slate-200 text-slate-700 rounded-2xl py-3.5 font-bold flex items-center justify-center gap-3 transition-all hover:bg-slate-50 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isLoading ? (
            <div className="w-5 h-5 border-2 border-slate-200 border-t-slate-800 rounded-full animate-spin"></div>
          ) : (
            <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" className="w-5 h-5" alt="Google" />
          )}
          গুগল দিয়ে প্রবেশ করুন
        </button>

        {onGuestAccess && (
          <button 
            type="button"
            onClick={onGuestAccess}
            className="w-full mt-3 bg-red-50 text-red-700 hover:bg-red-100 placeholder:text-red-400 rounded-2xl py-3.5 font-bold flex items-center justify-center gap-2 transition-all active:scale-[0.98] cursor-pointer"
          >
            লগইন ছাড়াই ভিজিটর হিসেবে প্রবেশ করুন 🌟
          </button>
        )}

        <p className="text-center mt-8 text-sm font-medium text-slate-500">
          {isLogin ? 'অ্যাকাউন্ট নেই?' : 'ইতোমধ্যেই অ্যাকাউন্ট আছে?'} 
          <button 
            onClick={() => setIsLogin(!isLogin)}
            className="ml-2 text-red-600 font-bold hover:underline"
          >
            {isLogin ? 'সাইন আপ' : 'লগইন'}
          </button>
        </p>
      </motion.div>
    </div>
  );
}
