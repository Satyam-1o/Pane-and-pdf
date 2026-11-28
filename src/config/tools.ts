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

export interface ToolEntry {
  to: string;
  title: string;
  desc: string;
  icon: LucideIcon;
}

// Single source for the Home tiles and the "Tools" menu. Routes live in src/App.tsx.
export const TOOLS: ToolEntry[] = [
  {
    to: '/write',
    title: 'Text to PDF',
    desc: 'Write plain text with simple headings, then export a PDF.',
    icon: FilePlus2,
  },
  {
    to: '/word-to-pdf',
    title: 'Word to PDF',
    desc: 'Convert a .docx file into a PDF.',
    icon: FileText,
  },
  {
    to: '/pdf-to-word',
    title: 'PDF to Word',
    desc: 'Extract text into an editable Word file.',
    icon: FileType,
  },
  {
    to: '/annotate',
    title: 'Annotate',
    desc: 'Add text, highlights and drawings you can keep editing.',
    icon: Pencil,
  },
  {
    to: '/merge-split',
    title: 'Merge PDFs',
    desc: 'Combine files in the order you choose.',
    icon: Layers,
  },
  {
    to: '/merge-split?tab=split',
    title: 'Split a PDF',
    desc: 'One file per page, or by page ranges.',
    icon: Scissors,
  },
  {
    to: '/organize',
    title: 'Organize pages',
    desc: 'Reorder, rotate, delete and duplicate.',
    icon: LayoutGrid,
  },
  {
    to: '/compress',
    title: 'Compress',
    desc: 'Make a smaller copy and keep the original.',
    icon: Minimize2,
  },
  {
    to: '/images-to-pdf',
    title: 'Images to PDF',
    desc: 'Turn photos and scans into one document.',
    icon: ImagePlus,
  },
  {
    to: '/pdf-to-images',
    title: 'PDF to images',
    desc: 'Save every page as PNG or JPG.',
    icon: Image,
  },
  {
    to: '/library',
    title: 'Open library',
    desc: 'Everything you have saved in this browser.',
    icon: FolderOpen,
  },
];
