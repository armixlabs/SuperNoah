// Build the optional, portable edition with Node.js. The game itself needs no build.
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const html = read('index.html')
  .replace('</head>', () => '<!--\n' + read('LICENSE') + '\n-->\n</head>')
  .replace(/<link rel="stylesheet" href="(css\/[\w.-]+)">/g, (_, file) =>
    '<style>\n' + read(file) + '\n</style>')
  .replace(/<script src="(js\/[\w.-]+)"><\/script>/g, (_, file) =>
    '<script>\n' + read(file).replace(/<\/script/gi, '<\\/script') + '\n</script>');
if (/<script src=|<link rel="stylesheet"/.test(html)) throw new Error('Unvollständige Offline-Datei');
fs.mkdirSync(path.join(root, 'dist'), {recursive: true});
fs.writeFileSync(path.join(root, 'dist', 'Super-Noah-2.1.html'), html);
