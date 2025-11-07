import React, { useEffect, useRef, useState } from 'react';
import type { Shape, ShapeType, LineShape, CircleShape, PencilShape, TextShape } from '../types';

interface Props {
  pageId: string;
  shapes: Shape[];
  setShapes: (fn: (prev: Shape[]) => Shape[]) => void;
  tool: ShapeType;
  color: string;
  fontSize: number;
  onCreate?: (s: Shape) => void;
  onUpdate?: (id: string, patch: Partial<Shape>) => void;
}

const Whiteboard: React.FC<Props> = ({ pageId, shapes, setShapes, tool, color, fontSize, onCreate, onUpdate }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [draft, setDraft] = useState<Shape | null>(null);
  const [mouse, setMouse] = useState({x:0,y:0});

  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    const ctx = c.getContext('2d')!;
    ctx.clearRect(0, 0, c.width, c.height);

    for (const s of shapes) drawShape(ctx, s);
    if (draft) drawShape(ctx, draft, true);

    // selection highlight
    if (selectedId) {
      const s = shapes.find(s => s.id === selectedId);
      if (s) drawSelection(ctx, s);
    }
  }, [shapes, draft, selectedId]);

  function drawSelection(ctx: CanvasRenderingContext2D, s: Shape) {
    ctx.save();
    ctx.strokeStyle = '#4F46E5';
    ctx.setLineDash([6,4]);
    if (s.type === 'line' || s.type === 'arrow') {
      const L = s as LineShape;
      const x = Math.min(L.x, L.x2), y = Math.min(L.y, L.y2);
      const w = Math.abs(L.x2 - L.x), h = Math.abs(L.y2 - L.y);
      ctx.strokeRect(x-6, y-6, w+12, h+12);
    } else if (s.type === 'circle') {
      const C = s as CircleShape;
      ctx.strokeRect(C.x - C.radius - 6, C.y - C.radius - 6, C.radius*2 + 12, C.radius*2 + 12);
    } else if (s.type === 'pencil') {
      const P = s as PencilShape;
      const xs = P.points.map(p=>p.x), ys = P.points.map(p=>p.y);
      const x = Math.min(...xs), y = Math.min(...ys), w = Math.max(...xs)-x, h = Math.max(...ys)-y;
      ctx.strokeRect(x-6, y-6, w+12, h+12);
    } else if (s.type === 'text') {
      const T = s as TextShape;
      ctx.strokeRect(T.x-6, T.y-20, (T.content.length * (T.fontSize || 16))/1.8 + 12, (T.fontSize || 16) + 12);
    }
    ctx.restore();
  }

  function drawShape(ctx: CanvasRenderingContext2D, s: Shape, isDraft=false) {
    ctx.save();
    ctx.strokeStyle = s.color || '#111';
    ctx.fillStyle = s.color || '#111';
    ctx.lineWidth = (s as any).strokeWidth || 2;
    if (s.type === 'pencil') {
      const P = s as PencilShape;
      if (P.points.length < 2) return;
      ctx.beginPath();
      ctx.moveTo(P.points[0].x, P.points[0].y);
      for (let i=1;i<P.points.length;i++) ctx.lineTo(P.points[i].x, P.points[i].y);
      ctx.stroke();
    } else if (s.type === 'line' || s.type === 'arrow') {
      const L = s as LineShape;
      ctx.beginPath();
      ctx.moveTo(L.x, L.y);
      ctx.lineTo(L.x2, L.y2);
      ctx.stroke();
      if (s.type === 'arrow') {
        const angle = Math.atan2(L.y2 - L.y, L.x2 - L.x);
        const size = 10;
        ctx.beginPath();
        ctx.moveTo(L.x2, L.y2);
        ctx.lineTo(L.x2 - size*Math.cos(angle - Math.PI/6), L.y2 - size*Math.sin(angle - Math.PI/6));
        ctx.lineTo(L.x2 - size*Math.cos(angle + Math.PI/6), L.y2 - size*Math.sin(angle + Math.PI/6));
        ctx.closePath();
        ctx.fill();
      }
    } else if (s.type === 'circle') {
      const C = s as CircleShape;
      ctx.beginPath();
      ctx.arc(C.x, C.y, C.radius, 0, Math.PI*2);
      ctx.stroke();
    } else if (s.type === 'text') {
      const T = s as TextShape;
      ctx.font = `${T.fontSize || 16}px ${T.fontFamily || 'Arial'}`;
      ctx.fillText(T.content, T.x, T.y);
    }
    ctx.restore();
  }

  function handleMouseDown(e: React.MouseEvent<HTMLCanvasElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left, y = e.clientY - rect.top;
    setMouse({x,y});

    // hit test existing shapes (simple bounding heuristics)
    for (let i = shapes.length - 1; i >= 0; i--) {
      const s = shapes[i];
      if (isHit(s, x, y)) { setSelectedId(s.id); setIsDrawing(false); return; }
    }
    setSelectedId(null);

    const id = `s_${Date.now()}`;
    if (tool === 'pencil') {
      const p: PencilShape = { id, type: 'pencil', x, y, points: [{x,y}], color, pageId };
      setDraft(p);
      setIsDrawing(true);
    } else if (tool === 'line' || tool === 'arrow') {
      const l: LineShape = { id, type: tool, x, y, x2: x, y2: y, color, pageId };
      setDraft(l);
      setIsDrawing(true);
    } else if (tool === 'circle') {
      const c: CircleShape = { id, type: 'circle', x, y, radius: 1, color, pageId };
      setDraft(c);
      setIsDrawing(true);
    } else if (tool === 'text') {
      const content = prompt('Enter text:') || 'Text';
      const t: TextShape = { id, type: 'text', x, y, content, color, pageId, fontSize };
      setShapes(prev => [...prev, t]);
      onCreate && onCreate(t);
    }
  }

  function handleMouseMove(e: React.MouseEvent<HTMLCanvasElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left, y = e.clientY - rect.top;
    if (isDrawing && draft) {
      if (draft.type === 'pencil') {
        const P = draft as PencilShape;
        setDraft({ ...P, points: [...P.points, {x,y}] });
      } else if (draft.type === 'line' || draft.type === 'arrow') {
        const L = draft as LineShape;
        setDraft({ ...L, x2: x, y2: y });
      } else if (draft.type === 'circle') {
        const C = draft as CircleShape;
        const r = Math.hypot(x - C.x, y - C.y);
        setDraft({ ...C, radius: r });
      }
    } else if (selectedId) { // dragging
      const dx = x - mouse.x, dy = y - mouse.y;
      setMouse({x, y});
      setShapes(prev => prev.map(s => s.id === selectedId ? { ...s, x: s.x + dx, y: s.y + dy } as Shape : s));
      onUpdate && onUpdate(selectedId, {});
    }
  }

  function handleMouseUp() {
    if (isDrawing && draft) {
      setShapes(prev => [...prev, draft]);
      onCreate && onCreate(draft);
    }
    setIsDrawing(false);
    setDraft(null);
  }

  function isHit(s: Shape, x: number, y: number) {
    if (s.type === 'circle') {
      const C = s as CircleShape;
      return Math.hypot(x - C.x, y - C.y) <= C.radius + 6;
    } else if (s.type === 'line' || s.type === 'arrow') {
      const L = s as LineShape;
      // distance from point to segment
      const dx = L.x2 - L.x, dy = L.y2 - L.y;
      const len2 = dx*dx + dy*dy || 1;
      let t = ((x - L.x)*dx + (y - L.y)*dy) / len2;
      t = Math.max(0, Math.min(1, t));
      const px = L.x + t*dx, py = L.y + t*dy;
      return Math.hypot(x - px, y - py) < 8;
    } else if (s.type === 'pencil') {
      const P = s as PencilShape;
      for (let i=1;i<P.points.length;i++) {
        const ax = P.points[i-1].x, ay = P.points[i-1].y;
        const bx = P.points[i].x, by = P.points[i].y;
        const dx = bx - ax, dy = by - ay;
        const len2 = dx*dx + dy*dy || 1;
        let t = ((x - ax)*dx + (y - ay)*dy) / len2;
        t = Math.max(0, Math.min(1, t));
        const px = ax + t*dx, py = ay + t*dy;
        if (Math.hypot(x - px, y - py) < 6) return true;
      }
      return false;
    } else if (s.type === 'text') {
      const T = s as TextShape;
      const w = (T.fontSize || 16) * (T.content.length/1.8);
      const h = (T.fontSize || 16);
      return x >= T.x && x <= T.x + w && y <= T.y && y >= T.y - h;
    }
    return false;
  }

  return (
    <canvas
      ref={canvasRef}
      width={1200}
      height={600}
      className="bg-white rounded-2xl shadow border"
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
    />
  );
};

export default Whiteboard;