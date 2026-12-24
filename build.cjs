// Run with Node.js from the project directory to refresh the standalone page.
const { readFileSync, writeFileSync, statSync } = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const project = __dirname;
const filename = path.join(project, "elephant.html");
const read = file => readFileSync(file, 'utf8');
const asset = name => read(path.join(project, 'vendor', name));
const imports = Object.create(null);
function embed(id, source) {
  imports[id] = 'data:text/javascript;charset=utf-8;base64,' + Buffer.from(source).toString('base64');
}
embed('three', asset('three.module.min.js'));
embed('three/addons/controls/OrbitControls.js', asset('OrbitControls.js'));

// A data URL has no base directory. Rewrite each project's relative imports
// to stable bare names, then let the native module loader share dependencies.
function include(file) {
  const id = 'elephant/' + file;
  if (Object.hasOwn(imports, id)) return id;
  assert(file.startsWith('js/'), 'Unexpected source path ' + file);
  imports[id] = null;
  const source = read(path.join(project, file));
  const rewritten = source.replace(/(\b(?:from|import)\s*(?:\(\s*)?)(['"])([^'"\r\n]+)\2/g,
    (_, prefix, quote, name) => {
      const dep = name.startsWith('.') ? include(path.posix.join(path.posix.dirname(file), name)) : name;
      assert(Object.hasOwn(imports, dep), 'Unbundled module ' + name + ' in ' + file);
      return prefix + quote + dep + quote;
    });
  embed(id, rewritten);
  return id;
}
const entry = include('js/main.js');
let html = read(path.join(project, 'index.html'));
const links = /<link rel="stylesheet" href="\.\/vendor\/Baloo\.css">/;
const preload = /<script\s+type=["']importmap["']\s*>[\s\S]*?<\/script>/i;
const launch = /<script type="module" id="source-entry">[\s\S]*?<\/script>/;
assert(preload.test(html) && launch.test(html), 'Could not find the application import map or entry point');
const license = 'Three.js 0.170.0\n' + asset('LICENSE') + '\nBaloo Bhaijaan 2\n' + asset('Baloo-OFL.txt');
html = html.replace(links, '')
  .replace(/<script id="file-launcher">[\s\S]*?<\/script>/, '')
  .replace('<style>', () => '<style>\n' + asset('Baloo.css') + '\n')
  .replace(preload, () => '<script type="importmap">' + JSON.stringify({ imports }) + '</script>')
  .replace(launch, () => '<script type="module">import "' + entry + '";</script>')
  .replace('</body>', () => '<script type="text/plain" id="third-party-licenses">\n' + license + '\n</script>\n</body>');
assert(!/<(?:script|link|img)\b[^>]*\s(?:src|href)=["']https?:|url\(["']?https?:/i.test(html), 'Unexpected remote asset');
writeFileSync(filename, html);
console.log(path.resolve(filename), statSync(filename).size, 'bytes:', Object.keys(imports).join(', '));
