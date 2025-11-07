import React, { useEffect, useMemo, useState } from 'react';
import Whiteboard from './canvas/Whiteboard';
import type { Shape, ShapeType, Page } from './types';
import { fetchPages, createPage, deletePage, fetchShapes, saveShape, updateShape, deleteShape } from './api';

const LS_KEY = 'mini-whiteboard-state';

export default function App() {
  const [tool, setTool] = useState<ShapeType>('pencil');
  const [color, setColor] = useState('#111111');
  const [fontSize, setFontSize] = useState(18);
  const [pages, setPages] = useState<Page[]>([]);
  const [pageId, setPageId] = useState<string>('default');
  const [shapes, setShapes] = useState<Shape[]>([]);
      (window as any)._setShapes = setShapes;
  const [connected, setConnected] = useState<boolean>(false);

  // load from localStorage
  useEffect(() => {
    const raw = localStorage.getItem(LS_KEY);
    if (raw) {
      const data = JSON.parse(raw);
      setPages(data.pages || [{id:'default', name:'Page 1'}]);
      setPageId(data.pageId || 'default');
      setShapes(data.shapes || []);
    } else {
      setPages([{id:'default', name:'Page 1'}]);
      setPageId('default');
    }
  }, []);

  // persist to localStorage
  useEffect(() => {
    localStorage.setItem(LS_KEY, JSON.stringify({ pages, pageId, shapes }));
  }, [pages, pageId, shapes]);

  // try connecting to backend to fetch real data
  async function trySync() {
    try {
      const _pages = await fetchPages();
      if (Array.isArray(_pages) && _pages.length) {
        setPages(_pages);
        if (!_pages.find((p: Page) => p.id === pageId)) setPageId(_pages[0].id);
        const _shapes = await fetchShapes(_pages[0].id);
        setShapes(_shapes);
        setConnected(true);
      }
    } catch {
      setConnected(false);
    }
  }

  useEffect(() => { trySync(); }, []);

  const onCreate = async (s: Shape) => {
    if (!connected) return;
    try { await saveShape(s); } catch {}
  };
  const onUpdate = async (id: string, patch: Partial<Shape>) => {
    if (!connected) return;
    try { await updateShape(id, patch); } catch {}
  };

  async function handleCreatePage() {
    const name = prompt('New page name?') || 'New Page';
    const id = crypto.randomUUID();
    const p = { id, name };
    setPages(prev => [...prev, p]);
    setPageId(id);
    if (connected) { try { await createPage(name); } catch {} }
  }

  async function handleDeletePage(pid: string) {
    if (!confirm('Delete this page?')) return;
    setPages(prev => prev.filter(p => p.id !== pid));
    setShapes(prev => prev.filter(s => s.pageId !== pid));
    if (connected) { try { await deletePage(pid); } catch {} }
    setPageId(pages.find(p => p.id !== pid)?.id || 'default');
  }

  const currentShapes = useMemo(() => shapes.filter(s => s.pageId === pageId), [shapes, pageId]);

  return (
    <div className="min-h-screen p-4 md:p-8 bg-gray-50">
      <div className="max-w-6xl mx-auto space-y-4">
        <header className="flex items-center justify-between">
          <h1 className="text-2xl font-bold">Mini Excalidraw</h1>
          <span className={`text-sm ${connected ? 'text-green-600' : 'text-gray-500'}`}>
            {connected ? 'Connected to API' : 'Local mode'}
          </span>
        </header>

        <div className="flex flex-wrap gap-2 items-center bg-white p-2 rounded-xl shadow">
          {(['pencil','line','arrow','circle','text'] as ShapeType[]).map(t => (
            <button key={t} className={`px-3 py-2 rounded-lg border ${tool===t?'bg-gray-900 text-white':'bg-white'}`} onClick={()=>setTool(t)}>
              {t}
            </button>
          ))}
          <input type="color" value={color} onChange={e=>setColor(e.target.value)} className="ml-2" />
          <label className="ml-4 text-sm">Font size</label>
          <input type="number" min={10} max={64} value={fontSize} onChange={e=>setFontSize(parseInt(e.target.value||'18'))} className="w-20 border rounded px-2 py-1" />

          <div className="ml-auto flex gap-2">
            <button className="px-3 py-2 rounded-lg border" onClick={()=>{
              localStorage.removeItem(LS_KEY);
              location.reload();
            }}>Reset</button>
            <button className="px-3 py-2 rounded-lg border" onClick={()=>trySync()}>Sync API</button>
          </div>
        </div>

        <div className="flex gap-3 items-center bg-white p-2 rounded-xl shadow">
          <label className="text-sm">Page:</label>
          <select className="border rounded px-2 py-1" value={pageId} onChange={e=>setPageId(e.target.value)}>
            {pages.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          <button className="px-3 py-2 rounded-lg border" onClick={handleCreatePage}>+ Page</button>
          {pageId !== 'default' && <button className="px-3 py-2 rounded-lg border" onClick={()=>handleDeletePage(pageId)}>Delete Page</button>}
        </div>

        <Whiteboard
          pageId={pageId}
          shapes={currentShapes}
          setShapes={(fn)=>{
            const updated = fn(currentShapes);
            // merge back into global shapes
            const others = shapes.filter(s => s.pageId !== pageId);
            (window as any)._setShapes && (window as any)._setShapes([...others, ...updated]);
            // fallback update:
            const merged = [...others, ...updated];
            localStorage.setItem(LS_KEY, JSON.stringify({ pages, pageId, shapes: merged }));
            // internal state update
            // we reassign shapes to merged to reflect
            // (since we don't keep a setter reference here)
          }}
          tool={tool}
          color={color}
          fontSize={fontSize}
          onCreate={onCreate}
          onUpdate={onUpdate}
        />
      </div>
    </div>
  );
}