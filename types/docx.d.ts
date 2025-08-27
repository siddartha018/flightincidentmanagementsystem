declare module 'docx' {
  export class Document {
    sections: any;
    constructor(options: any);
  }
  
  export class Paragraph {
    constructor(options: any);
  }
  
  export class TextRun {
    constructor(options: any);
  }
  
  export enum HeadingLevel {
    HEADING_1 = 'Heading1',
    HEADING_2 = 'Heading2',
    HEADING_3 = 'Heading3',
    HEADING_4 = 'Heading4',
    HEADING_5 = 'Heading5',
    HEADING_6 = 'Heading6',
  }
  
  export enum AlignmentType {
    CENTER = 'center',
    LEFT = 'left',
    RIGHT = 'right',
    JUSTIFIED = 'justified',
  }
  
  export class Packer {
    static toBlob(document: Document): Promise<Blob>;
    static toBuffer(document: Document): Promise<Buffer>;
  }
} 