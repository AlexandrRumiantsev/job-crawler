declare module 'pdfmake' {
  interface PrinterInstance {
    createPdfKitDocument(docDefinition: any): any;
  }
  const pdfMake: new (fonts: any) => PrinterInstance;
  export = pdfMake;
}

declare module 'pdfmake/build/vfs_fonts' {
  const vfs: Record<string, string>;
  export = vfs;
}