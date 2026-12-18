"""Build a self-contained Yew battle frame, using only Python's stdlib.

Use gamepack().replace('__YEW_MODE__', validated_mode_id) as iframe.srcdoc.
All source files are read-only. Gameplay stays in game/src/engine.
"""
import base64
import json
import posixpath
import re
from pathlib import Path


def _once(text, old, new):
    if text.count(old) != 1:
        raise ValueError(f'Expected exactly one Yew source fragment: {old!r}')
    return text.replace(old, new, 1)


def _battle_ui(src):
    src = _once(src, '  const q = new URLSearchParams(location.search);\n'
                     "  if (q.get('mode') && DATA.MODES[q.get('mode')]) startMode(q.get('mode'));\n"
                     '  else showTitle();',
                     """  const mode = '__YEW_MODE__';
  if (!Object.prototype.hasOwnProperty.call(DATA.MODES, mode)) return showTitle();
  await startMode(mode);""")
    first = src.index('function showTitle()')
    last = src.index('async function startMode(id)', first)
    src = src[:first] + """function leave(screen, mode = G?.modeId) {
  if (view.screen === 'leaving') return;
  view.screen = 'leaving';
  window.parent.postMessage({type: 'yew-exit', screen, mode: mode || ''}, '*');
}
function showTitle() { leave('title'); }
function showMap(selected) { leave('map', selected); }

""" + src[last:]
    src = src.replace("'yew:' + k", "'yew:study:' + k")
    src = _once(src, 'src="assets/art/${esc(c.image)}"', 'src="${asset(\'assets/art/\' + c.image)}"')
    return src


def _renderer(src):
    src = _once(src, 'im.src = base + src;', 'im.src = asset(base + src);')
    src = _once(src, 'im.src = path;', 'im.src = asset(path);')
    # The approved archer has a plain unmarked jacket. Keep other units intact.
    return _once(src, "(name === 'billman-back' || name === 'archer-back')", "name === 'billman-back'")


# Only the import/export forms used in the Yew sources. Export getters are
# installed before imports to retain the game/systems/advisor function cycle.
_IMPORT = re.compile(r"^import (.+?) from ['\"](.+?)['\"];[ \t]*$", re.M)
_DECL = re.compile(r"^export ((?:async )?(?:class|const|function) (\w+))", re.M)
_EXTRA = re.compile(r"^export \{ (\w+) \};", re.M)
_DEFAULT = re.compile(r"^export default (\w+);", re.M)


def _module(src, path):
    deps = []
    exports = {m[2]: m[2] for m in _DECL.finditer(src)}
    exports.update({name: name for name in _EXTRA.findall(src)})
    for name in _DEFAULT.findall(src):
        exports['default'] = name
    src = _DECL.sub(r'\1', src)
    src = _DEFAULT.sub('', _EXTRA.sub('', src))

    def link(match):
        names, spec = match.groups()
        other = posixpath.normpath(posixpath.join(posixpath.dirname(path), spec))
        if not other.startswith(('data/', 'src/')):
            raise ValueError(f'Unsupported dependency {other} in {path}')
        deps.append(other)
        if names.startswith('* as '):
            lhs = names[5:]
        elif names.startswith('{'):
            lhs = names.replace(' as ', ': ')
        else:
            lhs = '{ default: ' + names + ' }'
        return 'const ' + lhs + ' = loadModule(' + json.dumps(other) + ');'

    src = _IMPORT.sub(link, src)
    if re.search(r'^(?:import|export)\b', src, re.M):
        raise ValueError(f'Unhandled module syntax in {path}')
    expose = ''.join(f"Object.defineProperty(out, '{key}', {{enumerable:true,get:()=>{name}}});\n"
                     for key, name in exports.items())
    return json.dumps(path) + ': function(out, loadModule){\n' + expose + src + '\n}', deps


def gamepack():
    """Return the offline iframe document. Caller owns the title and campaign."""
    here = Path(__file__).resolve().parent
    root = next((p for p in [here.parent / 'game', here.parents[2] / 'game']
                 if (p / 'src/main.js').is_file()), None)
    if root is None:
        raise FileNotFoundError('Expected game/ beside the build folder or at the repository root')
    read = lambda name: (root / name).read_text(encoding='utf-8')
    mimes = {'.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp',
             '.svg': 'image/svg+xml', '.woff2': 'font/woff2'}

    def url(path):
        p = root / path
        return 'data:' + mimes[p.suffix] + ';base64,' + base64.b64encode(p.read_bytes()).decode('ascii')

    css = read('css/yew.css')
    # Do not load the old title even as the blurred background behind the field.
    css = _once(css, ',url(../assets/art/title.jpg) center 55%/cover', ',#161815')
    props = {}

    def css_url(match):
        path = match[1]
        if path.endswith('.woff2'):
            return 'url(' + url(path) + ')'
        props.setdefault(path, '--study-art-' + str(len(props)))
        return 'var(' + props[path] + ')'

    css = re.sub(r'url\(\.\./(assets/[^)]+)\)', css_url, css)
    assets = set(props)
    modules = {}
    pending = ['src/main.js']
    while pending:
        path = pending.pop()
        if path in modules:
            continue
        src = read(path)
        if path == 'src/main.js':
            src = _battle_ui(src)
        elif path == 'src/render/canvas.js':
            members = re.search(r'const SPRITES = \[(.*?)\];', src, re.S)[1]
            assets.update('assets/sprites/' + s + '.png' for s in re.findall(r"'([\w-]+)'", members))
            src = _renderer(src)
        elif path == 'data/history.js':
            assets.update('assets/art/' + s for s in re.findall(r"image: '([\w.-]+)'", src))
        assets.update(re.findall(r"'(assets/art/[\w.-]+)'", src))
        modules[path], dependencies = _module(src, path)
        pending.extend(dependencies)

    images = {path: url(path) for path in sorted(assets)}
    script = """(() => {
'use strict';
const bundledImages = """ + json.dumps(images, separators=(',', ':')) + """;
function asset(path) {
  if (!bundledImages[path]) throw new Error('Missing local painting: ' + path);
  return bundledImages[path];
}
for (const [path, property] of Object.entries(""" + json.dumps(props) + """)) {
  document.documentElement.style.setProperty(property, 'url(' + asset(path) + ')');
}
const modules = {
""" + ',\n'.join(modules.values()) + """
};
const cache = Object.create(null);
function loadModule(path) {
  if (cache[path]) return cache[path];
  const out = cache[path] = Object.create(null);
  modules[path](out, loadModule);
  return out;
}
loadModule('src/main.js');
})();"""
    if '</script' in script.lower() or script.count('__YEW_MODE__') != 1:
        raise ValueError('Unsafe or incomplete inline battle payload')
    page = _once(read('index.html'), '<link rel="stylesheet" href="css/yew.css">',
                 '<style>' + css + '</style>')
    return _once(page, '<script type="module" src="src/main.js"></script>',
                 '<script>\n' + script + '\n</script>')
