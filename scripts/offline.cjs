// Build the optional, portable edition with Node.js. The game itself needs no build.
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const pack = file => read(file).replace(/<\/script/gi, '<\\/script');
const html = read('index.html')
  .replace('</head>', () => '<!--\n' + read('LICENSE') + '\n-->\n</head>')
  .replace(/<link rel="stylesheet" href="(css\/[\w.-]+)">/g, (_, file) =>
    '<style>\n' + read(file) + '\n</style>')
  .replace(/<script src="(js\/[\w.-]+)"><\/script>/g, (_, file) =>
    '<script>\n' + pack(file) + '\n</script>')
  // three.js liegt als Text bei und wird erst gestartet, wenn jemand 3D einschaltet
  .replace('<script>', () => '<script type="text/plain" id="three-src">\n' + pack('js/three.min.js') + '\n</script>\n<script>');
if (/<script src=|<link rel="stylesheet"/.test(html)) throw new Error('Unvollständige Offline-Datei');
fs.mkdirSync(path.join(root, 'dist'), {recursive: true});
fs.writeFileSync(path.join(root, 'dist', 'Super-Noah-3.0.html'), html);
