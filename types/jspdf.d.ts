declare module 'jspdf' {
  export class jsPDF {
    circle(arg0: number, arg1: number, arg2: number, arg3: string) {
      throw new Error('Method not implemented.');
    }
    constructor(options?: any);
    
    // Page methods
    internal: {
      pageSize: {
        getWidth: () => number;
        getHeight: () => number;
      };
      getNumberOfPages: () => number;
    };
    addPage(): void;
    setPage(page: number): void;
    
    // Drawing methods
    rect(x: number, y: number, w: number, h: number, style: string): void;
    roundedRect(x: number, y: number, w: number, h: number, rx: number, ry: number, style: string): void;
    
    // Color methods
    setFillColor(r: number, g: number, b: number): void;
    setDrawColor(r: number, g: number, b: number): void;
    setTextColor(r: number, g: number, b: number): void;
    
    // Text methods
    setFont(fontName: string, fontStyle: string): void;
    setFontSize(size: number): void;
    text(text: string | string[], x: number, y: number, options?: any): void;
    splitTextToSize(text: string, maxWidth: number): string[];
    
    // Save method
    save(filename: string): void;
  }
} 