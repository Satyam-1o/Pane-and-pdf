import { useEffect, useState } from 'react';
import PdfPage from './PdfPage';
import { usePdfDocument } from '../hooks/usePdfDocument';
import { getDocumentBlob } from '../services/storage/storageService';

export interface DocThumbProps {
  id: string;
}

/** First-page preview of a stored document. */
export default function DocThumb({ id }: DocThumbProps) {
  const [blob, setBlob] = useState<Blob | null>(null);
  useEffect(() => {
    let dead = false;
    getDocumentBlob(id)
      .then((b) => {
        if (!dead) setBlob(b);
      })
      .catch(() => {
        // missing previews are simply left blank
      });
    return () => {
      dead = true;
    };
  }, [id]);
  const { pdf } = usePdfDocument(blob);
  return (
    <div className="flex h-40 items-start justify-center overflow-hidden rounded-ui border border-line bg-white">
      {pdf && <PdfPage pdf={pdf} pageNumber={1} scale={0.3} eager />}
    </div>
  );
}
