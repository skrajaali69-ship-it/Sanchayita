import { useState } from 'react';
import { motion } from 'motion/react';
import { BookOpen, Trash2, Clock, Download } from 'lucide-react';
import { RichTextEditor } from '../RichTextEditor';
import { db, collection, addDoc, updateDoc, deleteDoc, doc } from '../lib/firebase';
// @ts-ignore
import html2pdf from 'html2pdf.js';

const NOTE_TEMPLATES = [
  { id: 'none', label: 'সাদা', bg: 'bg-white', border: 'border-slate-200', text: 'text-slate-800' },
  { id: 'blue', label: 'নীল', bg: 'bg-blue-50', border: 'border-blue-100', text: 'text-blue-900' },
  { id: 'green', label: 'সবুজ', bg: 'bg-emerald-50', border: 'border-emerald-100', text: 'text-emerald-900' },
  { id: 'sand', label: 'স্যান্ড', bg: 'bg-orange-50', border: 'border-orange-100', text: 'text-orange-900' },
  { id: 'lavender', label: 'ল্যাভেন্ডার', bg: 'bg-indigo-50', border: 'border-indigo-100', text: 'text-indigo-900' },
  { id: 'pink', label: 'গোলাপী', bg: 'bg-rose-50', border: 'border-rose-100', text: 'text-rose-900' },
];

export function NotesView({ notes, user, profile, onSaveNote, onDeleteNote }: any) {
  const [viewState, setViewState] = useState<'list' | 'add' | 'edit'>('list');
  const [activeNote, setActiveNote] = useState<any>(null);
  const [bgTemplate, setBgTemplate] = useState('none');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');

  const currentTemplate = NOTE_TEMPLATES.find(t => t.id === bgTemplate) || NOTE_TEMPLATES[0];

  const handleAddNew = () => { setActiveNote(null); setTitle(''); setContent(''); setBgTemplate('none'); setViewState('add'); };
  const handleEdit = (note: any) => { setActiveNote(note); setTitle(note.title); setContent(note.content); setBgTemplate(note.bgTemplate || 'none'); setViewState('edit'); };

  const saveNote = async () => {
    if (!title.trim() && !content.trim()) return;
    if (onSaveNote) {
      await onSaveNote(viewState === 'add' ? null : activeNote.id, { title, content, bgTemplate });
    } else {
      if (viewState === 'add') {
        await addDoc(collection(db, 'notes'), {
          userId: user.uid,
          title,
          content,
          bgTemplate,
          date: new Date().toISOString()
        });
      } else {
        await updateDoc(doc(db, 'notes', activeNote.id), { title, content, bgTemplate });
      }
    }
    setViewState('list');
  };

  const handleDownload = () => {
    const element = document.createElement('div');
    element.innerHTML = `
      <div class="pdf-container">
        ${title ? `<h1 class="pdf-title">${title}</h1>` : ''}
        <div class="pdf-content">${content}</div>
      </div>
    `;

    const style = document.createElement('style');
    style.innerHTML = `
      .pdf-container {
        font-family: 'Hind Siliguri', system-ui, sans-serif;
        color: #1e293b;
        line-height: 1.7;
        font-size: 15px;
        padding: 5px;
        text-align: justify;
      }
      .pdf-title {
        font-size: 28px;
        color: #0f172a;
        font-weight: 800;
        margin-bottom: 20px;
        padding-bottom: 12px;
        border-bottom: 2px solid #e2e8f0;
        text-align: left;
      }
      .pdf-content h1, .pdf-content h2, .pdf-content h3 {
        color: #0f172a;
        font-weight: 700;
        margin-top: 1.8em;
        margin-bottom: 0.8em;
        break-inside: avoid;
        page-break-inside: avoid;
        break-after: avoid;
        page-break-after: avoid;
        text-align: left;
      }
      .pdf-content h1 { font-size: 22px; }
      .pdf-content h2 { font-size: 20px; }
      .pdf-content h3 { font-size: 18px; }
      .pdf-content p {
        margin-bottom: 1.2em;
        text-align: left;
        break-inside: avoid;
        page-break-inside: avoid;
      }
      .pdf-content img {
        max-width: 100%;
        height: auto;
        border-radius: 8px;
        margin: 16px 0;
        break-inside: avoid;
        page-break-inside: avoid;
      }
      .pdf-content table {
        width: 100%;
        border-collapse: collapse;
        margin: 16px 0;
        font-size: 14px;
        break-inside: avoid;
        page-break-inside: avoid;
      }
      .pdf-content tr {
        break-inside: avoid;
        page-break-inside: avoid;
      }
      .pdf-content th, .pdf-content td {
        border: 1.5px solid #cbd5e1;
        padding: 12px 14px;
        text-align: left;
      }
      .pdf-content th {
        background-color: #f1f5f9;
        font-weight: 700;
        color: #0f172a;
      }
      .pdf-content blockquote {
        border-left: 4px solid #4f46e5;
        margin: 1.5em 0;
        padding: 16px 20px;
        background-color: #f8fafc;
        color: #334155;
        border-radius: 0 8px 8px 0;
        break-inside: avoid;
        page-break-inside: avoid;
      }
      .pdf-content pre {
        background: #f8fafc;
        padding: 16px;
        border-radius: 8px;
        border: 1px solid #e2e8f0;
        overflow-x: hidden;
        white-space: pre-wrap;
        word-wrap: break-word;
        break-inside: avoid;
        page-break-inside: avoid;
      }
      .pdf-content code {
        font-family: monospace;
        background: #f1f5f9;
        padding: 2px 6px;
        border-radius: 4px;
        color: #334155;
      }
      .pdf-content ul, .pdf-content ol {
        margin-bottom: 1.2em;
        padding-left: 24px;
        text-align: left;
      }
      .pdf-content li {
        margin-bottom: 0.5em;
        break-inside: avoid;
        page-break-inside: avoid;
      }
      .pdf-content strong {
        font-weight: 700;
        color: #0f172a;
      }
      .pdf-content {
        word-break: break-word;
        overflow-wrap: break-word;
      }
    `;
    element.appendChild(style);

    const opt = {
      margin:       20,
      filename:     `${title || 'note'}.pdf`,
      image:        { type: 'jpeg' as const, quality: 0.98 },
      html2canvas:  { scale: 2, useCORS: true, windowWidth: 800 },
      jsPDF:        { unit: 'mm', format: 'a4', orientation: 'portrait' as const },
      pagebreak:    { mode: 'css', avoid: ['p', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'li', 'blockquote', 'img', 'table', 'tr'] }
    };

    html2pdf()
      .set(opt)
      .from(element)
      .toPdf()
      .get('pdf')
      .then((pdf: any) => {
        const totalPages = pdf.internal.getNumberOfPages();
        for (let i = 1; i <= totalPages; i++) {
          pdf.setPage(i);
          // Draw elegant double border around the page
          pdf.setDrawColor(160, 180, 220); // Light blue border
          
          // Outer border
          pdf.setLineWidth(0.5);
          pdf.rect(10, 10, 190, 277);
          
          // Inner border
          pdf.setLineWidth(0.15);
          pdf.rect(11.5, 11.5, 187, 274);
        }
      })
      // @ts-ignore
      .save();
  };

  const deleteNote = async (id: string) => {
    if (onDeleteNote) {
      await onDeleteNote(id);
    } else {
      await deleteDoc(doc(db, 'notes', id));
    }
  };

  if (viewState === 'add' || viewState === 'edit') return (
    <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="space-y-4 pt-4 flex flex-col h-full absolute inset-0 md:static z-50 bg-[#fafaf9] px-4 md:px-0 text-left">
      <div className="flex flex-col md:flex-row md:items-center justify-between bg-white p-4 rounded-2xl shadow-sm border border-slate-200 gap-4">
        <h2 className="text-xl font-bold text-slate-800">{viewState === 'add' ? 'নতুন নোট' : 'নোট এডিট'}</h2>
        
        <div className="flex items-center gap-2 overflow-x-auto pb-1 md:pb-0 hide-scrollbar">
          <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest mr-1 shrink-0">থিম:</span>
          {NOTE_TEMPLATES.map(t => (
            <button 
              key={t.id} 
              onClick={() => setBgTemplate(t.id)}
              className={`w-8 h-8 rounded-full border-2 transition-all shrink-0 ${t.bg} ${bgTemplate === t.id ? 'border-red-500 scale-110 shadow-md' : 'border-slate-100 hover:border-slate-300'}`}
              title={t.label}
            />
          ))}
        </div>

        <div className="flex gap-2 shrink-0 self-end md:self-auto items-center">
            <button onClick={handleDownload} className="p-2 text-indigo-600 bg-indigo-50 rounded-xl hover:bg-indigo-100 transition-colors mr-2 flex items-center justify-center" title="ডাউনলোড (PDF)">
              <Download size={18} />
            </button>
            <button onClick={() => setViewState('list')} className="px-4 py-2 text-slate-500 text-sm font-bold bg-slate-50 rounded-xl hover:bg-slate-100 transition-colors">বাতিল</button>
            <button onClick={saveNote} className="bg-red-600 text-white px-6 py-2 rounded-xl text-sm font-black shadow-lg shadow-red-200 active:scale-95 transition-all">সংরক্ষণ করুন</button>
        </div>
      </div>

      <div className={`flex-1 overflow-y-auto p-8 rounded-3xl border shadow-inner transition-colors duration-500 ${currentTemplate.bg} ${currentTemplate.border}`}>
        <input 
          type="text" 
          placeholder="শিরোনাম..." 
          value={title} 
          onChange={e => setTitle(e.target.value)} 
          className={`w-full text-3xl font-black mb-6 focus:outline-none bg-transparent placeholder:text-slate-300 ${currentTemplate.text}`} 
        />
        <div className="prose prose-slate max-w-none">
          <RichTextEditor content={content} onChange={setContent} />
        </div>
      </div>
    </motion.div>
  );

  return (
    <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="space-y-6 pt-4 text-left">
      <div className="flex justify-between items-center"><h2 className="text-2xl font-bold text-slate-800">আমার নোট</h2><button onClick={handleAddNew} className="bg-red-600 text-white shadow-lg shadow-red-200 px-6 py-2.5 rounded-2xl text-xs font-black transition-all hover:bg-red-700 active:scale-95">নতুন নোট</button></div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 xxl:grid-cols-5 gap-6">
        {notes.length === 0 ? (
          <div className="col-span-full py-20 bg-white rounded-3xl border-2 border-dashed border-slate-100 flex flex-col items-center justify-center opacity-40">
            <BookOpen size={48} className="text-slate-300 mb-4" />
            <p className="font-bold text-slate-400">এখনো কোনো নোট যোগ করা হয়নি</p>
          </div>
        ) : (
          notes.map((n: any) => {
            const template = NOTE_TEMPLATES.find(t => t.id === n.bgTemplate) || NOTE_TEMPLATES[0];
            return (
              <div 
                key={n.id} 
                onClick={() => handleEdit(n)} 
                className={`p-6 rounded-[2rem] border transition-all cursor-pointer group shadow-sm hover:shadow-xl hover:-translate-y-1 ${template.bg} ${template.border}`}
              >
                <div className="flex justify-between items-start mb-3">
                  <h3 className={`font-black text-lg leading-tight truncate flex-1 pr-4 ${template.text}`}>{n.title}</h3>
                  <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button onClick={(e) => { e.stopPropagation(); deleteNote(n.id) }} className="p-2 bg-white/50 backdrop-blur-sm rounded-xl text-red-500 hover:bg-white transition-colors" title="মুছুন"><Trash2 size={16} /></button>
                  </div>
                </div>
                <p className={`text-sm line-clamp-3 mb-4 font-medium opacity-70 leading-relaxed`} dangerouslySetInnerHTML={{ __html: n.content }} />
                <div className="pt-4 border-t border-black/5 flex justify-between items-center text-[10px] font-black uppercase tracking-widest opacity-40">
                  <span>{new Date(n.date).toLocaleDateString('bn-BD', { day: 'numeric', month: 'long' })}</span>
                  <span className="flex items-center gap-1.5"><Clock size={12} /> {new Date(n.date).toLocaleTimeString('bn-BD', { hour: '2-digit', minute: '2-digit' })}</span>
                </div>
              </div>
            );
          })
        )}
      </div>
    </motion.div>
  );
}
