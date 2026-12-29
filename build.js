// node build.js         → dist/index.html, the whole page in one file that needs nothing else
//                         dist/web, the page as it is published: it fetches recordings and painted titles when they are first needed
// node build.js --test  → dist/test.html, the same page unminified, with its insides on window.T for the tools
const fs = require('fs'), path = require('path'), { createHash } = require('crypto'), { transformSync } = require('esbuild')
const at = (...p) => path.join(__dirname, ...p), read = (...p) => fs.readFileSync(at(...p), 'utf8'), test = process.argv.includes('--test')
const LIMIT = 4194304 // the page is also published as an Amp artifact, which may not be larger than 4 MB

const image = (f) => `data:image/${path.extname(f).slice(1)};base64,` + fs.readFileSync(at('art', f)).toString('base64')
const titles = Object.fromEntries(fs.readdirSync(at('art')).filter((f) => f.startsWith('title-')).map((f) => [f.slice(6, -5), image(f)]))

// Sound: one MP3 strip per instrument, and a list of where each note sits in it. The strips travel as printable text,
// 13 or 14 bits in two characters (basE91, but with all 94 that a page can hold as they are), a tenth smaller than base64.
const players = fs.readdirSync(at('sound')).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5))
const takes = Object.fromEntries(players.map((id) => [id, { z: JSON.parse(read('sound', id + '.json')).z.map(({ n, ...z }) => z) }]))
const ABC = Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i)).filter((c) => c !== '<').join('')
function ascii(bytes) {
	let b = 0, n = 0; const out = []
	for (const x of bytes) {
		b |= x << n; n += 8
		if (n > 13) { let v = b & 8191; if (v > 643) { b >>= 13; n -= 13 } else { v = b & 16383; b >>= 14; n -= 14 } out.push(ABC[v % 94], ABC[(v / 94) | 0]) }
	}
	if (n) { out.push(ABC[b % 94]); if (n > 7 || b > 93) out.push(ABC[(b / 94) | 0]) }
	return out.join('')
}
const strip = (id) => fs.readFileSync(at('sound', id + '.mp3'))
const strips = () => players.map((id) => `<script type="text/plain" id="rec-${id}">${ascii(strip(id))}</script>`).join('\n')
// Files beside the published page. A changed file gets a new name, so a browser never mixes an old one with a new page.
const beside = (dir, f) => { const bytes = fs.readFileSync(at(dir, f)), { name, ext } = path.parse(f); return { bytes, url: `${dir}/${name}-${createHash('sha256').update(bytes).digest('hex').slice(0, 8)}${ext}` } }

// Shader text loses its comments and spaces here; everything else goes through esbuild.
const glsl = (t) => t.replace(/`[^`]*`/g, (l) => (l.includes('void main') || l.includes('uHi') || l.includes('vec4 ') ? l.replace(/\/\/[^\n]*/g, '').replace(/\n\s*/g, '\n').replace(/ *([*\/=<>,;(){}?:&|]) */g, '$1') : l))
const parts = ['core', 'feel', 'songs', 'synth', 'sid', 'audio', 'starts', 'versions', 'play', 'worlds', 'gl', 'draw', 'app']
const js = `const TITLES=${JSON.stringify(titles)}\nconst TAKES=${JSON.stringify(takes)}\n\n` + parts.map((p) => (!test && /gl|worlds/.test(p) ? glsl(read('src', p + '.js')) : read('src', p + '.js'))).join('\n')
const hook = test ? '\n' + read('tools', 'hook.js') : ''
const whole = `'use strict';(()=>{\n${js}${hook}\n})()`, minify = (text, loader) => (test ? text : transformSync(text, { minify: true, loader, target: loader === 'js' ? 'es2022' : undefined }).code.trim())

const html = read('src', 'page.html')
	.replace('/*STYLE*/', () => minify(read('src', 'style.css').replace('/*PLAYERS*/', 'PLAYERS'), 'css').replace('PLAYERS', () => image('players.avif')))
	.replace('/*SCRIPT*/', () => minify(whole, 'js'))
new Function(js) // stops the build on a syntax error or a clashing name
function write(out, page) {
	const size = Buffer.byteLength(page); fs.writeFileSync(out, page)
	console.log(path.relative(process.cwd(), out), (size / 1024).toFixed(0) + ' KB', test || size <= LIMIT ? '' : 'larger than an Amp artifact may be')
}
fs.mkdirSync(at('dist'), { recursive: true }); write(at('dist', test ? 'test.html' : 'index.html'), html.replace('<!--STRIPS-->', strips))
if (!test) { // the opening song's title stays in the page, so it is there from the start
	const web = at('dist', 'web'), sounds = players.map((id) => [id, beside('sound', id + '.mp3')]), words = Object.keys(titles).filter((id) => id !== 'ode').map((id) => [id, beside('art', `title-${id}.avif`)])
	fs.rmSync(web, { recursive: true, force: true }); for (const dir of ['sound', 'art']) fs.mkdirSync(path.join(web, dir), { recursive: true })
	for (const [, { url, bytes }] of [...sounds, ...words]) fs.writeFileSync(path.join(web, url), bytes)
	write(path.join(web, 'index.html'), words.reduce((page, [id, { url }]) => page.replaceAll(titles[id], url), html).replace('<!--STRIPS-->', sounds.map(([id, { url }]) => `<script type="text/plain" id="rec-${id}" src="${url}"></script>`).join('\n')))
}
