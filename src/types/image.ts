export type ImageType = 'jpg' | 'png';

/** Bytes ready for pdf-lib to embed. pageWidth/pageHeight are used by the 'exact' page mode. */
export interface NormalizedImage {
  buffer: ArrayBuffer;
  type: ImageType;
  pageWidth?: number;
  pageHeight?: number;
}
