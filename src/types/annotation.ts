// Editable annotation model shared by the UI, the worker RPC and the tests.
// Coordinates are normalised 0..1 from the TOP-LEFT of the displayed page.

export type FontFamily = 'sans' | 'serif' | 'mono';
export type Align = 'left' | 'center' | 'right';
export type Point2D = [number, number];

interface ItemBase {
  id: number;
  page: number;
  color: string;
}

interface TextFields {
  text: string;
  size: number;
  family: FontFamily;
  bold: boolean;
  italic: boolean;
  underline?: boolean;
  strike?: boolean;
}

interface BoxFields {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface TextAnnotation extends ItemBase, TextFields {
  type: 'text';
  x: number;
  y: number;
  align?: Align;
}

export interface EditAnnotation extends ItemBase, TextFields, BoxFields {
  type: 'edit';
  runKey: string;
  orig: string;
  by: number; // baseline, normalised from the top
  bg: string; // colour of the patch hiding the original text
  align: Align;
}

export interface HighlightAnnotation extends ItemBase, BoxFields {
  type: 'highlight';
}

export interface RectAnnotation extends ItemBase, BoxFields {
  type: 'rect';
}

export interface InkAnnotation extends ItemBase {
  type: 'ink';
  points: Point2D[];
}

export type AnnotationItem =
  TextAnnotation | EditAnnotation | HighlightAnnotation | RectAnnotation | InkAnnotation;

/** Versioned on-disk shape so old saved annotations can be migrated later. */
export interface AnnotationStore {
  version: 1;
  items: AnnotationItem[];
}
