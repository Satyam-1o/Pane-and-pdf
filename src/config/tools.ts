import {
  FolderOpen,
  ImagePlus,
  Image,
  Layers,
  LayoutGrid,
  Minimize2,
  Pencil,
  Scissors,
  FilePlus2,
  FileText,
  FileType,
  type LucideIcon,
} from 'lucide-react';

export type ToolAccent = 'blue' | 'orange' | 'violet' | 'yellow' | 'pink' | 'cyan' | 'lime';

export type ToolPreviewKind =
  | 'write'
  | 'word'
  | 'pdf-word'
  | 'annotate'
  | 'merge'
  | 'split'
  | 'organize'
  | 'compress'
  | 'images'
  | 'pdf-images'
  | 'library';

export interface ToolEntry {
  to: string;
  title: string;
  desc: string;
  icon: LucideIcon;
  category: string;
  accent: ToolAccent;
  preview: ToolPreviewKind;
  tags: string[];
}

// Single source for the Home tiles and the "Tools" menu. Routes live in src/App.tsx.
export const TOOLS: ToolEntry[] = [
  {
    to: '/write',
    title: 'Text to PDF',
    desc: 'Write plain text with simple headings, then export a PDF.',
    icon: FilePlus2,
    category: 'Write',
    accent: 'blue',
    preview: 'write',
    tags: ['TXT', 'LIVE PREVIEW'],
  },
  {
    to: '/word-to-pdf',
    title: 'Word to PDF',
    desc: 'Convert a .docx file into a PDF.',
    icon: FileText,
    category: 'Convert',
    accent: 'orange',
    preview: 'word',
    tags: ['DOCX', 'PDF'],
  },
  {
    to: '/pdf-to-word',
    title: 'PDF to Word',
    desc: 'Extract text into an editable Word file.',
    icon: FileType,
    category: 'Convert',
    accent: 'violet',
    preview: 'pdf-word',
    tags: ['PDF', 'DOCX'],
  },
  {
    to: '/annotate',
    title: 'Annotate',
    desc: 'Add text, highlights and drawings you can keep editing.',
    icon: Pencil,
    category: 'Edit',
    accent: 'pink',
    preview: 'annotate',
    tags: ['TEXT', 'DRAW'],
  },
  {
    to: '/merge-split',
    title: 'Merge PDFs',
    desc: 'Combine files in the order you choose.',
    icon: Layers,
    category: 'Organize',
    accent: 'yellow',
    preview: 'merge',
    tags: ['COMBINE', 'ORDER'],
  },
  {
    to: '/merge-split?tab=split',
    title: 'Split a PDF',
    desc: 'One file per page, or by page ranges.',
    icon: Scissors,
    category: 'Organize',
    accent: 'cyan',
    preview: 'split',
    tags: ['RANGES', 'PAGES'],
  },
  {
    to: '/organize',
    title: 'Organize pages',
    desc: 'Reorder, rotate, delete and duplicate.',
    icon: LayoutGrid,
    category: 'Organize',
    accent: 'lime',
    preview: 'organize',
    tags: ['ROTATE', 'REORDER'],
  },
  {
    to: '/compress',
    title: 'Compress',
    desc: 'Make a smaller copy and keep the original.',
    icon: Minimize2,
    category: 'Optimize',
    accent: 'orange',
    preview: 'compress',
    tags: ['SIZE', 'QUALITY'],
  },
  {
    to: '/images-to-pdf',
    title: 'Images to PDF',
    desc: 'Turn photos and scans into one document.',
    icon: ImagePlus,
    category: 'Create',
    accent: 'blue',
    preview: 'images',
    tags: ['PNG', 'JPG'],
  },
  {
    to: '/pdf-to-images',
    title: 'PDF to images',
    desc: 'Save every page as PNG or JPG.',
    icon: Image,
    category: 'Export',
    accent: 'violet',
    preview: 'pdf-images',
    tags: ['PNG', 'JPG'],
  },
  {
    to: '/library',
    title: 'Open library',
    desc: 'Everything you have saved in this browser.',
    icon: FolderOpen,
    category: 'Library',
    accent: 'lime',
    preview: 'library',
    tags: ['LOCAL', 'VERSIONS'],
  },
];
