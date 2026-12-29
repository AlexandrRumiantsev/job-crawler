const pm = require('pdfmake');
const vfs = require('pdfmake/build/vfs_fonts');
console.log('createPdf.length:', pm.createPdf.length);
console.log('createPdf.toString:', pm.createPdf.toString().slice(0, 300));
const vfs2 = require('pdfmake/build/vfs_fonts');
// попытка 2-го аргумента — не через tsc, в рантайме
try {
  const doc = pm.createPdf({ content: [{ text: 'x' }] }, undefined, undefined, vfs2);
  console.log('2nd-arg call: ok, doc:', typeof doc);
} catch (e) {
  console.log('2nd-arg call threw:', e.message);
}
// попытка vfs как 2-й аргумент напрямую
try {
  const doc2 = pm.createPdf({ content: [{ text: 'x' }] }, vfs2);
  console.log('vfs-as-2nd: ok, doc:', typeof doc2);
} catch (e) {
  console.log('vfs-as-2nd threw:', e.message);
}