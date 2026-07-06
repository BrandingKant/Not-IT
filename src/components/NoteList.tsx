import { useState, useEffect, MouseEvent } from 'react';
import { 
  collection, 
  query, 
  where, 
  orderBy, 
  onSnapshot, 
  doc, 
  deleteDoc, 
  updateDoc, 
  addDoc, 
  Timestamp 
} from 'firebase/firestore';
import { db } from '../firebase';
import { Note, Team, UserSession } from '../types';
import { Search, Pin, PinOff, Trash2, Calendar, Edit3, Tag, Plus, Check, Filter } from 'lucide-react';

interface NoteListProps {
  user: UserSession;
  activeTeam: Team;
  onSelectNote: (note: Note) => void;
  activeNoteId: string | null;
}

const CATEGORIES = ['All', 'General', 'Tasks', 'Meeting', 'Ideas'];
const COLORS = [
  { name: 'Default', value: 'border-orange-100 bg-white text-amber-950' },
  { name: 'Orange Accent', value: 'border-orange-300 bg-orange-50/50 text-orange-950' },
  { name: 'Amber Accent', value: 'border-amber-300 bg-amber-50/50 text-amber-950' },
  { name: 'Yellow Accent', value: 'border-yellow-300 bg-yellow-50/50 text-yellow-950' },
  { name: 'Brown Accent', value: 'border-stone-300 bg-stone-50/50 text-stone-950' },
  { name: 'Sage Accent', value: 'border-emerald-200 bg-emerald-50/30 text-emerald-950' }
];

const mapColorClass = (cls: string) => {
  if (!cls) return 'border-orange-100 bg-white text-amber-950';
  if (cls.includes('cyan')) return 'border-orange-300 bg-orange-50/50 text-orange-950';
  if (cls.includes('pink')) return 'border-amber-300 bg-amber-50/50 text-amber-950';
  if (cls.includes('emerald') || cls.includes('green')) return 'border-emerald-200 bg-emerald-50/30 text-emerald-950';
  if (cls.includes('amber') || cls.includes('yellow')) return 'border-yellow-300 bg-yellow-50/50 text-yellow-950';
  if (cls.includes('purple')) return 'border-orange-200 bg-orange-50/20 text-orange-950';
  if (cls.includes('stone') || cls.includes('white/10')) return 'border-orange-100 bg-white text-amber-950';
  return cls;
};

export default function NoteList({ user, activeTeam, onSelectNote, activeNoteId }: NoteListProps) {
  const [notes, setNotes] = useState<Note[]>([]);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [loading, setLoading] = useState(true);

  // User identifiers
  const userIdentifierName = user.displayName || user.email || user.phoneNumber || 'Anonymous';

  // Listen to the team's notes
  useEffect(() => {
    if (!activeTeam?.id) return;

    setLoading(true);
    // Sort by pinned status (descending) then updatedAt (descending)
    const q = query(
      collection(db, 'notes'),
      where('teamId', '==', activeTeam.id)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const fetchedNotes: Note[] = [];
      snapshot.forEach((doc) => {
        fetchedNotes.push({ id: doc.id, ...doc.data() } as Note);
      });

      // Since we can't do multi-field compound sorting without compound Firestore indexes,
      // we'll fetch and do the sorting in-memory safely to prevent the user from having to set up custom indexes!
      const sortedNotes = fetchedNotes.sort((a, b) => {
        // First sort by pinned status
        if (a.isPinned && !b.isPinned) return -1;
        if (!a.isPinned && b.isPinned) return 1;
        
        // Then sort by updatedAt timestamp
        const aTime = a.updatedAt?.seconds || 0;
        const bTime = b.updatedAt?.seconds || 0;
        return bTime - aTime;
      });

      setNotes(sortedNotes);
      setLoading(false);
    }, (err) => {
      console.error("Error listening to notes:", err);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [activeTeam.id]);

  // Handle creating a blank new note
  const handleCreateNote = async () => {
    try {
      const newNoteData = {
        title: 'Untitled Collaboration Note',
        content: '',
        category: 'General',
        color: 'border-orange-100 bg-white text-amber-950',
        teamId: activeTeam.id,
        createdAt: Timestamp.now(),
        updatedAt: Timestamp.now(),
        lastEditedBy: userIdentifierName,
        lastEditedById: user.uid,
        ownerId: user.uid,
        ownerName: userIdentifierName,
        isPinned: false
      };

      const docRef = await addDoc(collection(db, 'notes'), newNoteData);
      const note = { id: docRef.id, ...newNoteData } as Note;
      onSelectNote(note);
    } catch (err) {
      console.error("Error creating note:", err);
    }
  };

  // Toggle Pinned Status
  const togglePin = async (e: MouseEvent, note: Note) => {
    e.stopPropagation();
    try {
      const noteRef = doc(db, 'notes', note.id);
      await updateDoc(noteRef, {
        isPinned: !note.isPinned,
        updatedAt: Timestamp.now(),
        lastEditedBy: userIdentifierName,
        lastEditedById: user.uid
      });
    } catch (err) {
      console.error("Error toggling pin:", err);
    }
  };

  // Delete a note
  const handleDeleteNote = async (e: MouseEvent, noteId: string) => {
    e.stopPropagation();
    if (!confirm('Are you sure you want to permanently delete this shared note? This cannot be undone.')) {
      return;
    }

    try {
      await deleteDoc(doc(db, 'notes', noteId));
    } catch (err) {
      console.error("Error deleting note:", err);
    }
  };

  // Filter notes in memory
  const filteredNotes = notes.filter((note) => {
    const matchesSearch = 
      note.title.toLowerCase().includes(search.toLowerCase()) || 
      note.content.toLowerCase().includes(search.toLowerCase());
    const matchesCategory = selectedCategory === 'All' || note.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  // Helper to format date
  const formatDate = (timestamp: any) => {
    if (!timestamp) return 'Just now';
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <div className="space-y-4">
      {/* Search & New Note Controls */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-amber-900/60" />
          <input
            type="text"
            placeholder="Search team notes..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-orange-200/60 bg-white text-amber-950 text-xs focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all font-mono"
          />
        </div>

        <button
          onClick={handleCreateNote}
          className="flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-bold text-xs transition-all duration-300 shadow-sm cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>New Note</span>
        </button>
      </div>

      {/* Category Tags */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1.5 scrollbar-thin scrollbar-thumb-orange-100">
        <div className="text-amber-800/80 font-mono text-[10px] uppercase tracking-wider mr-1.5 flex items-center gap-1 shrink-0">
          <Filter className="w-3 h-3 text-orange-500" />
          <span>Filter:</span>
        </div>
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            onClick={() => setSelectedCategory(cat)}
            className={`text-[11px] px-3 py-1 rounded-lg border font-mono transition-all shrink-0 cursor-pointer ${
              selectedCategory === cat
                ? 'bg-orange-50 border-orange-200/80 text-orange-700 font-semibold shadow-2xs'
                : 'bg-white border-orange-100 text-amber-800 hover:bg-orange-50/50 hover:text-amber-950'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Grid of Notes */}
      {loading ? (
        <div className="text-center py-12 border border-orange-100 rounded-3xl bg-white">
          <div className="w-8 h-8 border-4 border-orange-500 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
          <p className="text-xs text-amber-800 font-mono">Loading team catalog...</p>
        </div>
      ) : filteredNotes.length === 0 ? (
        <div className="text-center py-12 border border-orange-100 rounded-3xl bg-white space-y-2">
          <p className="text-sm font-semibold text-amber-950 font-sans">No Notes Found</p>
          <p className="text-xs text-amber-800/80 max-w-xs mx-auto font-mono">
            {search || selectedCategory !== 'All' 
              ? 'No notes match your filter or search query. Reset filter above.' 
              : 'Create your very first team note by clicking "New Note" above.'}
          </p>
          {!search && selectedCategory === 'All' && (
            <button
              onClick={handleCreateNote}
              className="mt-2 text-xs text-orange-600 hover:text-orange-700 font-mono underline"
            >
              Start Collaboration now
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredNotes.map((note) => {
            const isActive = activeNoteId === note.id;

            return (
              <div
                key={note.id}
                onClick={() => onSelectNote(note)}
                className={`relative border-l-4 p-4 rounded-2xl flex flex-col justify-between h-44 cursor-pointer hover:translate-y-[-2px] transition-all duration-300 shadow-sm ${mapColorClass(note.color)} ${
                  isActive 
                    ? 'ring-2 ring-orange-500/40 scale-[1.01] border-r border-t border-b border-orange-200' 
                    : 'border border-orange-100'
                }`}
              >
                {/* Header: Pin and Delete */}
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-1.5 overflow-hidden">
                    <span className="text-[9px] font-mono uppercase bg-[#FAF7F2] border border-orange-100 text-amber-900/80 px-1.5 py-0.5 rounded shrink-0 font-medium">
                      {note.category}
                    </span>
                    {note.isPinned && (
                      <span className="text-[9px] font-mono text-orange-600 flex items-center gap-0.5 bg-orange-50 px-1.5 py-0.5 rounded border border-orange-100">
                        <Pin className="w-2.5 h-2.5 shrink-0 text-orange-500" />
                        <span>Pinned</span>
                      </span>
                    )}
                  </div>
                  
                  <div className="flex items-center gap-1 shrink-0 opacity-80 hover:opacity-100">
                    <button
                      onClick={(e) => togglePin(e, note)}
                      className="p-1 rounded bg-[#FAF7F2] border border-orange-100 hover:bg-orange-50 text-amber-900 transition-all cursor-pointer"
                      title={note.isPinned ? 'Unpin Note' : 'Pin Note'}
                    >
                      {note.isPinned ? <PinOff className="w-3.5 h-3.5" /> : <Pin className="w-3.5 h-3.5" />}
                    </button>
                    <button
                      onClick={(e) => handleDeleteNote(e, note.id)}
                      className="p-1 rounded bg-[#FAF7F2] border border-orange-100 hover:bg-orange-50 text-amber-900 hover:text-red-600 transition-all cursor-pointer"
                      title="Delete Note"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Content Area */}
                <div className="flex-1 my-2.5 overflow-hidden">
                  <h3 className="font-semibold text-sm text-amber-950 tracking-tight line-clamp-1 mb-1 font-sans">
                    {note.title || 'Untitled Note'}
                  </h3>
                  <p className="text-amber-900/80 text-xs font-mono line-clamp-3 leading-relaxed whitespace-pre-wrap">
                    {note.content || 'Empty note content...'}
                  </p>
                </div>

                {/* Footer Meta */}
                <div className="pt-2 border-t border-orange-100/60 flex items-center justify-between gap-2 text-[10px] text-amber-800/80 font-mono">
                  <div className="flex items-center gap-1 truncate max-w-[60%]">
                    <Edit3 className="w-3 h-3 text-orange-500 shrink-0" />
                    <span className="truncate">{note.lastEditedBy}</span>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <Calendar className="w-3 h-3 text-amber-800/50" />
                    <span>{formatDate(note.updatedAt)}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
