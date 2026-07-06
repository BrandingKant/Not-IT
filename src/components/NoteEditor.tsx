import { useState, useEffect, useRef, ChangeEvent } from 'react';
import { doc, updateDoc, Timestamp, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase';
import { Note, UserSession } from '../types';
import { Save, Tag, Eye, Edit2, Palette, Users, Clock, Terminal } from 'lucide-react';

interface NoteEditorProps {
  user: UserSession;
  noteId: string;
  onClose: () => void;
}

const CATEGORIES = ['General', 'Tasks', 'Meeting', 'Ideas'];

const COLORS = [
  { name: 'Default', value: 'border-orange-100 bg-white text-amber-950' },
  { name: 'Orange Accent', value: 'border-orange-300 bg-orange-50/50 text-orange-950' },
  { name: 'Amber Accent', value: 'border-amber-300 bg-amber-50/50 text-amber-950' },
  { name: 'Yellow Accent', value: 'border-yellow-300 bg-yellow-50/50 text-yellow-950' },
  { name: 'Brown Accent', value: 'border-stone-300 bg-stone-50/50 text-stone-950' },
  { name: 'Sage Accent', value: 'border-emerald-200 bg-emerald-50/30 text-emerald-950' }
];

export default function NoteEditor({ user, noteId, onClose }: NoteEditorProps) {
  const [note, setNote] = useState<Note | null>(null);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState('General');
  const [color, setColor] = useState(COLORS[0].value);
  const [viewMode, setViewMode] = useState<'write' | 'preview'>('write');
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');

  // To prevent remote listener from overwriting local typing state
  const isLocalEditing = useRef(false);
  const localEditingTimeoutRef = useRef<any>(null);
  const debounceSaveTimeoutRef = useRef<any>(null);

  const userIdentifierName = user.displayName || user.email || user.phoneNumber || 'Anonymous';

  // 1. Listen to active note updates in real-time
  useEffect(() => {
    if (!noteId) return;

    const noteRef = doc(db, 'notes', noteId);
    const unsubscribe = onSnapshot(noteRef, (docSnap) => {
      if (docSnap.exists()) {
        const remoteData = { id: docSnap.id, ...docSnap.data() } as Note;
        
        // Only update states if user is not actively typing locally, or if this is the first load
        if (!isLocalEditing.current || !note) {
          setNote(remoteData);
          setTitle(remoteData.title);
          setContent(remoteData.content);
          setCategory(remoteData.category || 'General');
          setColor(remoteData.color || COLORS[0].value);
        } else {
          // If editing locally, only update remote-derived read-only attributes
          setNote((prev) => prev ? { 
            ...prev, 
            updatedAt: remoteData.updatedAt, 
            lastEditedBy: remoteData.lastEditedBy,
            lastEditedById: remoteData.lastEditedById,
            isPinned: remoteData.isPinned
          } : remoteData);
        }
      }
    }, (err) => {
      console.error("Error subscribing to note:", err);
      setSaveStatus('error');
    });

    return () => {
      unsubscribe();
      if (debounceSaveTimeoutRef.current) clearTimeout(debounceSaveTimeoutRef.current);
      if (localEditingTimeoutRef.current) clearTimeout(localEditingTimeoutRef.current);
    };
  }, [noteId]);

  // Set typing activity flag
  const setLocalTypingFlag = () => {
    isLocalEditing.current = true;
    
    if (localEditingTimeoutRef.current) clearTimeout(localEditingTimeoutRef.current);
    
    localEditingTimeoutRef.current = setTimeout(() => {
      isLocalEditing.current = false;
    }, 2000); // 2 seconds of inactivity means typing stopped
  };

  // 2. Debounced save to Firestore
  const triggerDebouncedSave = (updatedFields: Partial<Note>) => {
    setSaveStatus('saving');
    
    if (debounceSaveTimeoutRef.current) clearTimeout(debounceSaveTimeoutRef.current);

    debounceSaveTimeoutRef.current = setTimeout(async () => {
      try {
        const noteRef = doc(db, 'notes', noteId);
        await updateDoc(noteRef, {
          ...updatedFields,
          updatedAt: Timestamp.now(),
          lastEditedBy: userIdentifierName,
          lastEditedById: user.uid
        });
        setSaveStatus('saved');
        setTimeout(() => setSaveStatus('idle'), 2000);
      } catch (err) {
        console.error("Error saving note:", err);
        setSaveStatus('error');
      }
    }, 500); // Debounce delay 500ms
  };

  // Handlers for inputs
  const handleTitleChange = (e: ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setTitle(val);
    setLocalTypingFlag();
    triggerDebouncedSave({ title: val });
  };

  const handleContentChange = (e: ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value;
    setContent(val);
    setLocalTypingFlag();
    triggerDebouncedSave({ content: val });
  };

  const handleCategoryChange = (val: string) => {
    setCategory(val);
    triggerDebouncedSave({ category: val });
  };

  const handleColorChange = (val: string) => {
    setColor(val);
    triggerDebouncedSave({ color: val });
  };

  // Simple renderer for rich/markdown text preview
  const renderMarkdownPreview = (text: string) => {
    if (!text) {
      return <p className="text-amber-850/60 italic font-mono text-xs">Nothing is written yet...</p>;
    }

    // Split text into lines
    const lines = text.split('\n');
    return (
      <div className="space-y-3 font-sans text-sm leading-relaxed text-amber-950">
        {lines.map((line, idx) => {
          // Headers
          if (line.startsWith('# ')) {
            return <h1 key={idx} className="text-xl font-bold text-amber-950 border-b border-orange-100 pb-1 mt-4">{line.slice(2)}</h1>;
          }
          if (line.startsWith('## ')) {
            return <h2 key={idx} className="text-lg font-bold text-amber-950 mt-3">{line.slice(3)}</h2>;
          }
          if (line.startsWith('### ')) {
            return <h3 key={idx} className="text-base font-bold text-amber-900 mt-2.5">{line.slice(4)}</h3>;
          }
          // Lists
          if (line.startsWith('- ') || line.startsWith('* ')) {
            return (
              <ul key={idx} className="list-disc pl-5 my-1 text-amber-900">
                <li>{line.slice(2)}</li>
              </ul>
            );
          }
          if (line.match(/^\d+\.\s/)) {
            const cleanLine = line.replace(/^\d+\.\s/, '');
            return (
              <ol key={idx} className="list-decimal pl-5 my-1 text-amber-900">
                <li>{cleanLine}</li>
              </ol>
            );
          }
          // Quotes
          if (line.startsWith('> ')) {
            return (
              <blockquote key={idx} className="border-l-2 border-orange-500 bg-orange-50/50 px-3.5 py-1.5 italic text-amber-900/80 rounded-r my-2 font-mono text-xs">
                {line.slice(2)}
              </blockquote>
            );
          }
          // Separator
          if (line === '---') {
            return <hr key={idx} className="border-orange-100 my-4" />;
          }
          // Default Paragraph
          return <p key={idx} className="min-h-[1.25rem]">{line}</p>;
        })}
      </div>
    );
  };

  if (!note) {
    return (
      <div className="text-center py-12 border border-orange-100 rounded-3xl bg-white shadow-sm">
        <div className="w-8 h-8 border-4 border-orange-500 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
        <p className="text-xs text-amber-800 font-mono">Syncing telemetry...</p>
      </div>
    );
  }

  return (
    <div className="rounded-3xl bg-white border border-orange-100 overflow-hidden shadow-sm flex flex-col h-[600px] relative">
      
      {/* Editor Header */}
      <div className="p-4 border-b border-orange-100 bg-[#FAF7F2] flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-2">
          <Terminal className="w-4 h-4 text-orange-500 animate-pulse" />
          <span className="text-[10px] font-mono uppercase tracking-widest text-amber-800/80">
            Realtime Console // {saveStatus === 'saving' ? 'UPLOADING...' : saveStatus === 'saved' ? 'SYNCED // OK' : 'STREAM_LIVE'}
          </span>
          <span className={`w-1.5 h-1.5 rounded-full ${
            saveStatus === 'saving' ? 'bg-orange-500 animate-ping' : 'bg-emerald-500 animate-pulse'
          }`} />
        </div>

        {/* View togglers and close buttons */}
        <div className="flex items-center gap-2">
          {/* Write / Preview Tab */}
          <div className="flex bg-[#FAF7F2] p-1 rounded-lg border border-orange-100 text-[10px] font-semibold">
            <button
              onClick={() => setViewMode('write')}
              className={`flex items-center gap-1 px-2.5 py-1 rounded transition-all cursor-pointer ${
                viewMode === 'write' ? 'bg-orange-500 text-white font-bold' : 'text-amber-900/60 hover:text-amber-950'
              }`}
            >
              <Edit2 className="w-3 h-3" />
              <span>Write</span>
            </button>
            <button
              onClick={() => setViewMode('preview')}
              className={`flex items-center gap-1 px-2.5 py-1 rounded transition-all cursor-pointer ${
                viewMode === 'preview' ? 'bg-orange-500 text-white font-bold' : 'text-amber-900/60 hover:text-amber-950'
              }`}
            >
              <Eye className="w-3 h-3" />
              <span>Preview</span>
            </button>
          </div>

          <button
            onClick={onClose}
            className="text-xs px-3 py-1.5 rounded-lg border border-orange-100 bg-white hover:bg-orange-50 text-amber-950 font-mono transition-all cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>

      {/* Editor Controls (Category, Color, Active Metadata) */}
      <div className="p-3 bg-white border-b border-orange-100 flex flex-wrap gap-4 items-center justify-between shrink-0">
        
        {/* Category selector */}
        <div className="flex items-center gap-1.5">
          <Tag className="w-3.5 h-3.5 text-amber-800/60" />
          <select
            value={category}
            onChange={(e) => handleCategoryChange(e.target.value)}
            className="bg-[#FAF7F2] border border-orange-100 rounded px-2.5 py-1 text-xs text-amber-950 focus:outline-none focus:ring-1 focus:ring-orange-500 font-mono"
          >
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>
        </div>

        {/* Color picker */}
        <div className="flex items-center gap-2">
          <Palette className="w-3.5 h-3.5 text-amber-800/60" />
          <div className="flex items-center gap-1">
            {COLORS.map((c) => (
              <button
                key={c.name}
                onClick={() => handleColorChange(c.value)}
                className={`w-4.5 h-4.5 rounded-full border border-orange-100 transition-all cursor-pointer ${
                  c.value.split(' ')[0]
                } ${color === c.value ? 'ring-2 ring-orange-500 ring-offset-2 ring-offset-white scale-110' : 'opacity-80 hover:opacity-100'}`}
                title={c.name}
              />
            ))}
          </div>
        </div>

        {/* Sync telemetry */}
        <div className="flex items-center gap-1.5 text-[10px] font-mono text-amber-800/60">
          <Users className="w-3 h-3 text-orange-500" />
          <span>Last edit:</span>
          <span className="text-amber-950 truncate max-w-[120px] font-semibold">{note.lastEditedBy}</span>
        </div>
      </div>

      {/* Editor Main Canvas */}
      <div className="flex-1 overflow-y-auto p-4 flex flex-col min-h-0">
        {viewMode === 'write' ? (
          <div className="flex-1 flex flex-col space-y-4">
            {/* Title field */}
            <input
              type="text"
              placeholder="Give your collaborative note a clear title..."
              value={title}
              onChange={handleTitleChange}
              className="w-full bg-transparent text-lg font-bold text-amber-950 placeholder-amber-800/30 focus:outline-none border-b border-transparent focus:border-orange-100/80 pb-1 font-sans tracking-tight"
            />
            
            {/* Rich input area */}
            <textarea
              placeholder="Write anything in real time... Markdown supported (Headers with #, bullet points with -, blockquotes with >)"
              value={content}
              onChange={handleContentChange}
              className="w-full flex-1 bg-transparent resize-none focus:outline-none text-amber-950 placeholder-amber-850/40 text-xs font-mono leading-relaxed min-h-[300px]"
            />
          </div>
        ) : (
          /* Preview Mode Canvas */
          <div className="flex-1">
            <h1 className="text-lg font-extrabold tracking-tight text-amber-950 mb-2 font-sans border-b border-orange-100 pb-1.5">
              {title || <span className="text-amber-800/40 italic">Untitled Collaboration Note</span>}
            </h1>
            <div className="py-2">
              {renderMarkdownPreview(content)}
            </div>
          </div>
        )}
      </div>

      {/* Bottom Status Ticker */}
      <div className="px-4 py-2 bg-[#FAF7F2] border-t border-orange-100 flex items-center justify-between text-[9px] text-amber-800/60 font-mono shrink-0">
        <div className="flex items-center gap-1">
          <Clock className="w-2.5 h-2.5" />
          <span>ESTABLISHED: {note.createdAt ? new Date(note.createdAt.seconds * 1000).toLocaleDateString() : 'Active session'}</span>
        </div>
        <div>
          <span>WORKSPACE SECURE NODE ID: {noteId.slice(0, 8).toUpperCase()}</span>
        </div>
      </div>

    </div>
  );
}
