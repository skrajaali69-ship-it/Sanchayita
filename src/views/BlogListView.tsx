import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { db, collection, query, orderBy, onSnapshot, doc } from '../lib/firebase';
import { BookOpen, Calendar, User, ArrowLeft, Tags } from 'lucide-react';
import Markdown from 'react-markdown';
import rehypeRaw from 'rehype-raw';

function HtmlContent({ content }: { content: string }) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (containerRef.current) {
      // Find all script tags injected via innerHTML and re-create them so they execute
      const scripts = containerRef.current.querySelectorAll('script');
      scripts.forEach(oldScript => {
        const newScript = document.createElement('script');
        Array.from(oldScript.attributes).forEach(attr => {
          newScript.setAttribute(attr.name, attr.value);
        });
        newScript.appendChild(document.createTextNode(oldScript.innerHTML));
        oldScript.parentNode?.replaceChild(newScript, oldScript);
      });
    }
  }, [content]);

  // If content contains standard HTML tags, render as HTML, else as Markdown
  const isHtml = /<[a-z][\s\S]*>/i.test(content);

  if (isHtml) {
    return <div ref={containerRef} dangerouslySetInnerHTML={{ __html: content }} className="prose prose-slate max-w-none text-slate-800" />;
  }

  return (
    <div className="prose prose-slate max-w-none text-slate-800">
      <Markdown rehypePlugins={[rehypeRaw]}>{content}</Markdown>
    </div>
  );
}

export function BlogListView({ isGuestMode }: { isGuestMode: boolean }) {
  const [blogs, setBlogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeBlog, setActiveBlog] = useState<any | null>(null);
  const [activeCategory, setActiveCategory] = useState<string>('সব');
  const [marqueeText, setMarqueeText] = useState<string | null>(null);

  useEffect(() => {
    if (isGuestMode) {
      setBlogs([
        {
          id: '1',
          title: 'নতুন শিক্ষার্থীদের জন্য দিকনির্দেশনা',
          content: 'বিশ্ববিদ্যালয় জীবনে পদার্পণ করা একটি দারুণ অভিজ্ঞতা। আপনার প্রস্তুতি হতে হবে সঠিক এবং সুশৃঙ্খল... \n\n**কীভাবে শুরু করবেন**\nআপনার পড়ার রুটিন ঠিক করুন, প্রতিটি বিষয়ের উপর ফোকাস দিন।',
          authorName: 'সঞ্চয়িতা অ্যাডমিন',
          tag: 'প্রস্তুতি',
          createdAt: new Date().toISOString()
        }
      ]);
      setMarqueeText('স্বাগতম সঞ্চয়িতা ব্লগে!');
      setLoading(false);
      return;
    }

    const q = query(collection(db, 'blogs'), orderBy('createdAt', 'desc'));
    const unsubscribeBlogs = onSnapshot(q, (snapshot) => {
      const blogsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setBlogs(blogsData);
      setLoading(false);
    });

    const unsubscribeSettings = onSnapshot(doc(db, 'settings', 'marquee'), (docSnapshot) => {
      if (docSnapshot.exists()) {
        setMarqueeText(docSnapshot.data().text || null);
      } else {
        setMarqueeText(null);
      }
    }, (error) => {
      console.error('Error fetching marquee:', error);
    });

    return () => {
      unsubscribeBlogs();
      unsubscribeSettings();
    };
  }, [isGuestMode]);

  if (loading) {
    return (
      <div className="flex justify-center items-center py-20">
        <div className="w-8 h-8 border-4 border-indigo-100 border-t-indigo-600 rounded-full animate-spin"></div>
      </div>
    );
  }

  const newestBlog = blogs[0];
  
  const categories = ['সব', ...Array.from(new Set(blogs.map(b => b.tag || 'সাধারণ')))];
  
  const filteredBlogs = activeCategory === 'সব' 
    ? blogs 
    : blogs.filter(b => (b.tag || 'সাধারণ') === activeCategory);


  return (
    <div className="relative">
      <AnimatePresence mode="wait">
        {!activeBlog ? (
          <motion.div
            key="list"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.98 }}
            transition={{ duration: 0.3 }}
            className="space-y-8"
          >
            <header className="mb-2">
              <h2 className="text-2xl md:text-3xl font-black tracking-tight text-slate-800 mb-2">সঞ্চয়িতা ব্লগ</h2>
              <p className="text-slate-500 font-medium text-sm md:text-base">জ্ঞান, গল্প ও প্রস্তুতির আড্ডা — পড়ুন নতুন সব আর্টিকেল</p>
            </header>

            {(marqueeText || newestBlog) && (
              <div 
                className={`overflow-hidden bg-indigo-600 hover:bg-indigo-700 transition-colors rounded-full py-2.5 px-4 flex items-center shadow-md text-white group ${!marqueeText ? 'cursor-pointer' : ''}`}
                onClick={() => {
                  if (!marqueeText && newestBlog) {
                    setActiveBlog(newestBlog);
                  }
                }}
              >
                <div className="mr-3 font-black text-[10px] md:text-xs uppercase tracking-widest bg-white/20 px-2 py-0.5 rounded backdrop-blur whitespace-nowrap z-10 shrink-0 border border-white/10 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-red-400 animate-pulse"></span>
                  আপডেট
                </div>
                <div className="flex-1 overflow-hidden relative fade-edges">
                  <motion.div
                    animate={{ x: ['100%', '-100%'] }}
                    transition={{ repeat: Infinity, duration: 20, ease: "linear" }}
                    className="whitespace-nowrap font-medium text-sm group-hover:text-indigo-100"
                  >
                    🔥 {marqueeText || `${newestBlog.title} — প্রকাশ করেছেন ${newestBlog.authorName || 'অ্যাডমিন'}`}
                  </motion.div>
                </div>
              </div>
            )}

            <div className="flex gap-2 overflow-x-auto pb-2 hide-scrollbar">
              {categories.map(category => (
                <button
                  key={category}
                  onClick={() => setActiveCategory(category)}
                  className={`px-4 py-2 rounded-full text-sm font-bold whitespace-nowrap transition-all ${
                    activeCategory === category 
                      ? 'bg-slate-800 text-white shadow-md' 
                      : 'bg-white text-slate-500 border border-slate-200 hover:border-slate-300 hover:text-slate-800'
                  }`}
                >
                  {category as string}
                </button>
              ))}
            </div>

            {filteredBlogs.length === 0 ? (
              <div className="bg-white p-12 py-20 rounded-[2rem] border border-slate-100 shadow-sm text-center">
                <BookOpen size={48} className="mx-auto mb-4 text-slate-200" />
                <h3 className="text-xl font-bold text-slate-800 mb-2">কোনো ব্লগ পাওয়া যায়নি</h3>
                <p className="text-slate-500">শীঘ্রই নতুন লেখা প্রকাশিত হবে।</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredBlogs.map(blog => (
                  <div 
                    key={blog.id} 
                    onClick={() => setActiveBlog(blog)}
                    className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm hover:shadow-2xl hover:-translate-y-1.5 transition-all duration-300 cursor-pointer group flex flex-col h-full relative z-0 overflow-hidden"
                  >
                    <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-50/50 rounded-bl-full -z-10 group-hover:bg-indigo-100/50 transition-colors"></div>
                    <div className="mb-4 flex items-center gap-3">
                        <span className="bg-indigo-50 text-indigo-600 px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-widest flex items-center gap-1.5 w-fit group-hover:bg-indigo-600 group-hover:text-white transition-colors">
                            <Tags size={12}/> {blog.tag || 'সাধারণ'}
                        </span>
                        <span className="text-xs text-slate-400 font-medium">
                            {new Date(blog.createdAt).toLocaleDateString('bn-BD', { month: 'short', day: 'numeric' })}
                        </span>
                    </div>
                    <h3 className="text-xl font-bold text-slate-800 mb-3 leading-tight group-hover:text-indigo-600 transition-colors line-clamp-3">{blog.title}</h3>
                    
                    <p className="text-sm text-slate-500 line-clamp-3 mb-6 flex-grow">
                      {blog.content.replace(/<[^>]*>?/gm, '').substring(0, 150)}...
                    </p>

                    <div className="mt-auto pt-5 border-t border-slate-50 flex items-center justify-between">
                        <div className="flex items-center gap-2 text-xs font-bold text-slate-500 uppercase tracking-widest">
                            <span className="w-6 h-6 rounded-full bg-slate-100 flex items-center justify-center text-slate-600">{blog.authorName?.charAt(0) || 'A'}</span>
                            <span className="truncate max-w-[100px]">{blog.authorName || 'অ্যাডমিন'}</span>
                        </div>
                        <span className="text-indigo-600 font-bold text-xs flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-all translate-x-2 group-hover:translate-x-0">
                           পড়ুন <ArrowLeft className="w-3 h-3 rotate-180" />
                        </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </motion.div>
        ) : (
          <motion.div
            key="full-view"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.3 }}
            className="pb-20"
          >
            <button 
                onClick={() => setActiveBlog(null)}
                className="flex items-center gap-2 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 px-4 py-2 rounded-xl transition-all font-bold text-sm mb-6 w-fit"
            >
                <ArrowLeft size={16} /> ফিরে যান
            </button>

            <article className="text-left pt-2 pb-12">
              <div className="max-w-3xl mx-auto">
                <div className="mb-10 text-left">
                    <span className="bg-indigo-50 text-indigo-600 px-3 py-1.5 rounded-lg text-xs font-black uppercase tracking-widest mb-4 inline-block">
                        {activeBlog.tag || 'সাধারণ'}
                    </span>
                    <h1 className="text-3xl md:text-4xl lg:text-5xl font-black text-slate-800 leading-tight mb-6">{activeBlog.title}</h1>
                    <div className="flex flex-wrap items-center gap-4 text-sm font-medium text-slate-500">
                      <div className="flex items-center gap-1.5">
                        <User size={16} className="text-indigo-400" />
                        <span>{activeBlog.authorName || 'অ্যাডমিন'}</span>
                      </div>
                      <div className="w-1.5 h-1.5 rounded-full bg-slate-300"></div>
                      <div className="flex items-center gap-1.5">
                        <Calendar size={16} className="text-indigo-400" />
                        <span>{new Date(activeBlog.createdAt).toLocaleDateString('bn-BD', { year: 'numeric', month: 'long', day: 'numeric' })}</span>
                      </div>
                    </div>
                </div>

                <HtmlContent content={activeBlog.content} />
              </div>
            </article>
          </motion.div>
        )}
      </AnimatePresence>

      <style>{`
        .fade-edges {
            mask-image: linear-gradient(to right, transparent, black 10%, black 90%, transparent);
            -webkit-mask-image: linear-gradient(to right, transparent, black 10%, black 90%, transparent);
        }
      `}</style>
    </div>
  );
}
