export type ShapeType = 'pencil' | 'line' | 'circle' | 'arrow' | 'text';

export interface BaseShape {
  id: string;
  type: ShapeType | 'rectangle' | 'square';
  x: number;
  y: number;
  rotation?: number;
  color?: string;
  pageId: string;
}

export interface PencilShape extends BaseShape {
  type: 'pencil';
  points: { x: number; y: number }[];
  strokeWidth?: number;
}

export interface LineShape extends BaseShape {
  type: 'line' | 'arrow';
  x2: number;
  y2: number;
  strokeWidth?: number;
}

export interface CircleShape extends BaseShape {
  type: 'circle';
  radius: number;
  strokeWidth?: number;
  fill?: string;
}

export interface TextShape extends BaseShape {
  type: 'text';
  content: string;
  fontSize?: number;
  fontFamily?: string;
}

export type Shape = PencilShape | LineShape | CircleShape | TextShape;

export interface Page {
  id: string;
  name: string;
}