import { useEditor, EditorContent } from '@tiptap/react'
import { BubbleMenu } from '@tiptap/react/menus'
import StarterKit from '@tiptap/starter-kit'
import Underline from '@tiptap/extension-underline'
import { Color } from '@tiptap/extension-color'
import { TextStyle } from '@tiptap/extension-text-style'
import TextAlign from '@tiptap/extension-text-align'
import Highlight from '@tiptap/extension-highlight'
import Image from '@tiptap/extension-image'
import { 
  Bold, Italic, Underline as UnderlineIcon, Strikethrough,
  Heading1, Heading2, Heading3, 
  Quote, List, ListOrdered,
  Undo, Redo, Highlighter, Eraser,
  AlignLeft, AlignCenter, AlignRight, AlignJustify,
  Image as ImageIcon
} from 'lucide-react'

// Map out Resizable Image
const ResizableImage = Image.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      width: {
        default: '100%',
        renderHTML: (attributes) => ({ 'data-width': attributes.width }),
      },
      align: {
        default: 'center',
        renderHTML: (attributes) => ({ 'data-align': attributes.align }),
      }
    }
  },
  renderHTML({ HTMLAttributes }) {
    const width = HTMLAttributes['data-width'] || '100%';
    const align = HTMLAttributes['data-align'] || 'center';
    
    let style = `width: ${width}; max-width: 100%; height: auto; border-radius: 8px;`;
    
    if (align === 'left') {
      style += ' float: left; margin-right: 1.5rem; margin-bottom: 1rem;';
    } else if (align === 'right') {
      style += ' float: right; margin-left: 1.5rem; margin-bottom: 1rem;';
    } else {
      style += ' display: block; margin-left: auto; margin-right: auto; margin-bottom: 1rem;';
    }
    
    return ['img', { ...HTMLAttributes, style }];
  }
})

export function RichTextEditor({ content, onChange }: { content: string, onChange: (content: string) => void }) {
  const editor = useEditor({
    extensions: [
      StarterKit,
      Underline,
      TextStyle,
      Color,
      Highlight,
      ResizableImage,
      TextAlign.configure({
        types: ['heading', 'paragraph'],
      }),
    ],
    content,
    onUpdate: ({ editor }) => {
      onChange(editor.getHTML())
    },
    editorProps: {
      attributes: {
        class: 'prose prose-slate max-w-none w-full focus:outline-none min-h-[500px] text-[17px] text-slate-700 leading-[1.8] font-medium break-words',
      },
    },
  })

  if (!editor) {
    return null
  }

  const addImage = () => {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = 'image/*'
    input.onchange = (event) => {
      const file = (event.target as HTMLInputElement).files?.[0]
      if (file) {
        const reader = new FileReader()
        reader.onload = (e) => {
          const url = e.target?.result as string
          editor.chain().focus().setImage({ src: url }).run()
        }
        reader.readAsDataURL(file)
      }
    }
    input.click()
  }

  return (
    <div className="flex flex-col h-full w-full">
      <div className="border border-indigo-100 flex flex-wrap gap-1.5 items-center bg-white/80 backdrop-blur-md sticky top-0 z-20 p-2.5 rounded-2xl shadow-sm mb-4">
        {editor && (
          <BubbleMenu 
            className="flex items-center bg-white shadow-xl shadow-slate-200/50 border border-slate-200 rounded-xl overflow-hidden p-1.5 gap-1.5 z-50 backdrop-blur-sm" 
            editor={editor} 
            shouldShow={({ editor }) => editor.isActive('image')}
          >
            <div className="flex gap-1 border-r border-slate-200 pr-1.5 mr-1.5">
              <button
                onClick={() => editor.chain().focus().updateAttributes('image', { align: 'left' }).run()}
                className={`p-1.5 rounded-lg transition-colors ${editor.getAttributes('image').align === 'left' ? 'bg-indigo-100 text-indigo-700' : 'hover:bg-slate-100 text-slate-600'}`}
                title="Float Left"
              >
                <AlignLeft size={16} />
              </button>
              <button
                onClick={() => editor.chain().focus().updateAttributes('image', { align: 'center' }).run()}
                className={`p-1.5 rounded-lg transition-colors ${editor.getAttributes('image').align === 'center' || !editor.getAttributes('image').align ? 'bg-indigo-100 text-indigo-700' : 'hover:bg-slate-100 text-slate-600'}`}
                title="Align Center"
              >
                <AlignCenter size={16} />
              </button>
              <button
                onClick={() => editor.chain().focus().updateAttributes('image', { align: 'right' }).run()}
                className={`p-1.5 rounded-lg transition-colors ${editor.getAttributes('image').align === 'right' ? 'bg-indigo-100 text-indigo-700' : 'hover:bg-slate-100 text-slate-600'}`}
                title="Float Right"
              >
                <AlignRight size={16} />
              </button>
            </div>
            <button
              onClick={() => editor.chain().focus().updateAttributes('image', { width: '25%' }).run()}
              className={`px-3 py-1.5 text-xs rounded-lg font-semibold transition-colors ${editor.getAttributes('image').width === '25%' ? 'bg-indigo-100 text-indigo-700' : 'hover:bg-slate-100 text-slate-600'}`}
            >
              ছোট (25%)
            </button>
            <button
              onClick={() => editor.chain().focus().updateAttributes('image', { width: '50%' }).run()}
              className={`px-3 py-1.5 text-xs rounded-lg font-semibold transition-colors ${editor.getAttributes('image').width === '50%' ? 'bg-indigo-100 text-indigo-700' : 'hover:bg-slate-100 text-slate-600'}`}
            >
              মাঝারি (50%)
            </button>
            <button
              onClick={() => editor.chain().focus().updateAttributes('image', { width: '100%' }).run()}
              className={`px-3 py-1.5 text-xs rounded-lg font-semibold transition-colors ${editor.getAttributes('image').width === '100%' || !editor.getAttributes('image').width ? 'bg-indigo-100 text-indigo-700' : 'hover:bg-slate-100 text-slate-600'}`}
            >
              পূর্ণ (100%)
            </button>
          </BubbleMenu>
        )}
        <button
          type="button"
          onClick={() => editor.chain().focus().undo().run()}
          disabled={!editor.can().undo()}
          className="p-1.5 rounded-lg hover:bg-slate-100 transition-colors text-slate-500 disabled:opacity-30 disabled:hover:bg-transparent"
          title="Undo"
        >
          <Undo size={18} />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().redo().run()}
          disabled={!editor.can().redo()}
          className="p-1.5 rounded-lg hover:bg-slate-100 transition-colors text-slate-500 disabled:opacity-30 disabled:hover:bg-transparent"
          title="Redo"
        >
          <Redo size={18} />
        </button>

        <div className="w-px h-6 bg-slate-200 mx-1"></div>

        <button
          type="button"
          onClick={() => editor.chain().focus().toggleBold().run()}
          className={`p-1.5 rounded-lg hover:bg-slate-100 transition-colors ${editor.isActive('bold') ? 'bg-indigo-100 text-indigo-700' : 'text-slate-600'}`}
          title="Bold"
        >
          <Bold size={18} />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleItalic().run()}
          className={`p-1.5 rounded-lg hover:bg-slate-100 transition-colors ${editor.isActive('italic') ? 'bg-indigo-100 text-indigo-700' : 'text-slate-600'}`}
          title="Italic"
        >
          <Italic size={18} />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleUnderline().run()}
          className={`p-1.5 rounded-lg hover:bg-slate-100 transition-colors ${editor.isActive('underline') ? 'bg-indigo-100 text-indigo-700' : 'text-slate-600'}`}
          title="Underline"
        >
          <UnderlineIcon size={18} />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleStrike().run()}
          className={`p-1.5 rounded-lg hover:bg-slate-100 transition-colors ${editor.isActive('strike') ? 'bg-indigo-100 text-indigo-700' : 'text-slate-600'}`}
          title="Strikethrough"
        >
          <Strikethrough size={18} />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleHighlight().run()}
          className={`p-1.5 rounded-lg hover:bg-slate-100 transition-colors ${editor.isActive('highlight') ? 'bg-yellow-100 text-yellow-700' : 'text-slate-600'}`}
          title="Highlight"
        >
          <Highlighter size={18} />
        </button>

        <div className="w-px h-6 bg-slate-200 mx-1"></div>

        <button
          type="button"
          onClick={() => editor.chain().focus().setTextAlign('left').run()}
          className={`p-1.5 rounded-lg hover:bg-slate-100 transition-colors ${editor.isActive({ textAlign: 'left' }) ? 'bg-indigo-100 text-indigo-700' : 'text-slate-600'}`}
          title="Align Left"
        >
          <AlignLeft size={18} />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().setTextAlign('center').run()}
          className={`p-1.5 rounded-lg hover:bg-slate-100 transition-colors ${editor.isActive({ textAlign: 'center' }) ? 'bg-indigo-100 text-indigo-700' : 'text-slate-600'}`}
          title="Align Center"
        >
          <AlignCenter size={18} />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().setTextAlign('right').run()}
          className={`p-1.5 rounded-lg hover:bg-slate-100 transition-colors ${editor.isActive({ textAlign: 'right' }) ? 'bg-indigo-100 text-indigo-700' : 'text-slate-600'}`}
          title="Align Right"
        >
          <AlignRight size={18} />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().setTextAlign('justify').run()}
          className={`p-1.5 rounded-lg hover:bg-slate-100 transition-colors ${editor.isActive({ textAlign: 'justify' }) ? 'bg-indigo-100 text-indigo-700' : 'text-slate-600'}`}
          title="Justify"
        >
          <AlignJustify size={18} />
        </button>

        <div className="w-px h-6 bg-slate-200 mx-1"></div>

        <button
          type="button"
          onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
          className={`p-1.5 rounded-lg hover:bg-slate-100 transition-colors ${editor.isActive('heading', { level: 1 }) ? 'bg-indigo-100 text-indigo-700' : 'text-slate-600'}`}
          title="Heading 1"
        >
          <Heading1 size={18} />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
          className={`p-1.5 rounded-lg hover:bg-slate-100 transition-colors ${editor.isActive('heading', { level: 2 }) ? 'bg-indigo-100 text-indigo-700' : 'text-slate-600'}`}
          title="Heading 2"
        >
          <Heading2 size={18} />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
          className={`p-1.5 rounded-lg hover:bg-slate-100 transition-colors ${editor.isActive('heading', { level: 3 }) ? 'bg-indigo-100 text-indigo-700' : 'text-slate-600'}`}
          title="Heading 3"
        >
          <Heading3 size={18} />
        </button>

        <div className="w-px h-6 bg-slate-200 mx-1"></div>

        <button
          type="button"
          onClick={() => editor.chain().focus().toggleBulletList().run()}
          className={`p-1.5 rounded-lg hover:bg-slate-100 transition-colors ${editor.isActive('bulletList') ? 'bg-indigo-100 text-indigo-700' : 'text-slate-600'}`}
          title="Bullet List"
        >
          <List size={18} />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
          className={`p-1.5 rounded-lg hover:bg-slate-100 transition-colors ${editor.isActive('orderedList') ? 'bg-indigo-100 text-indigo-700' : 'text-slate-600'}`}
          title="Ordered List"
        >
          <ListOrdered size={18} />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleBlockquote().run()}
          className={`p-1.5 rounded-lg hover:bg-slate-100 transition-colors ${editor.isActive('blockquote') ? 'bg-indigo-100 text-indigo-700' : 'text-slate-600'}`}
          title="Blockquote"
        >
          <Quote size={18} />
        </button>

        <div className="w-px h-6 bg-slate-200 mx-1"></div>
        
        <button
          type="button"
          onClick={addImage}
          className="p-1.5 rounded-lg hover:bg-slate-100 transition-colors text-slate-600"
          title="Insert Image"
        >
          <ImageIcon size={18} />
        </button>

        <div className="w-px h-6 bg-slate-200 mx-1"></div>

        <button
          type="button"
          onClick={() => editor.chain().focus().setColor('#ef4444').run()}
          className={`w-6 h-6 rounded-full bg-red-500 hover:scale-110 shadow-sm transition-transform ${editor.isActive('textStyle', { color: '#ef4444' }) ? 'ring-2 ring-offset-1 ring-red-500' : ''}`}
          title="Text Red"
        />
        <button
          type="button"
          onClick={() => editor.chain().focus().setColor('#3b82f6').run()}
          className={`w-6 h-6 rounded-full bg-blue-500 hover:scale-110 shadow-sm transition-transform ${editor.isActive('textStyle', { color: '#3b82f6' }) ? 'ring-2 ring-offset-1 ring-blue-500' : ''}`}
          title="Text Blue"
        />
        <button
          type="button"
          onClick={() => editor.chain().focus().setColor('#22c55e').run()}
          className={`w-6 h-6 rounded-full bg-green-500 hover:scale-110 shadow-sm transition-transform ${editor.isActive('textStyle', { color: '#22c55e' }) ? 'ring-2 ring-offset-1 ring-green-500' : ''}`}
          title="Text Green"
        />
        <button
          type="button"
          onClick={() => editor.chain().focus().unsetColor().run()}
          className={`w-6 h-6 rounded-full bg-slate-800 hover:scale-110 shadow-sm transition-transform flex items-center justify-center text-white text-[10px] font-bold`}
          title="Clear Color"
        >
          A
        </button>
        
        <div className="w-px h-6 bg-slate-200 mx-1"></div>
        
        <button
          type="button"
          onClick={() => editor.chain().focus().clearNodes().unsetAllMarks().run()}
          className="p-1.5 rounded-lg hover:bg-slate-100 transition-colors text-slate-500 hover:text-red-600 ml-auto"
          title="Clear All Formatting"
        >
          <Eraser size={18} />
        </button>
      </div>
      <EditorContent editor={editor} className="cursor-text" />
    </div>
  )
}

