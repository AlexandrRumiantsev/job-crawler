const v = require('pdfmake/build/vfs_fonts');
console.log('keys:', Object.keys(v).slice(0, 6));
console.log('has Roboto-Medium:', !!v['Roboto-Medium.ttf']);
console.log('has Roboto-Regular:', !!v['Roboto-Regular.ttf']);
console.log('vfs keys (если vfs.vfs):', v.vfs ? Object.keys(v.vfs).slice(0,6) : 'no vfs.vfs');