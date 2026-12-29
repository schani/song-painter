// node tools/pictures.js [name…]: takes the pictures in docs/, or only the named ones.
// Needs `node build.js --test`, Playwright (npm install --no-save playwright), and ffmpeg for the moving one. CHROME may point to a browser of your own.
// The page plays on a made-up clock, one picture at a time, so a slow machine can still show every song at full quality.
const { chromium, devices } = require('playwright'), { execFileSync, spawn } = require('child_process'), path = require('path'), fs = require('fs')
const docs = path.join(__dirname, '..', 'docs'), page = 'file://' + path.join(__dirname, '..', 'dist', 'test.html'), only = process.argv.slice(2), wanted = (n) => !only.length || only.includes(n)
const SONGS = { ode: 'Orchestra', star: 'Toy shop', green: 'Royal court', elise: 'Music box', ave: 'Cathedral', king: 'Boss fight', jingle: 'Sleigh ride', danube: 'Vienna ballroom', market: 'Market day', auld: 'Fireworks', sakura: 'Petal rain', lawrence: 'Music box and piano' }
const FILM = [['star', 'Toy shop', 16], ['king', 'Creeping in', 20], ['ave', 'Cathedral', 24], ['danube', 'Vienna ballroom', 40], ['auld', 'Fireworks', 38]], FPS = 12, SECONDS = 1.75

const clock = () => { // runs inside the page
	window.film = {
		now: 1e6,
		start(tune, name, beat, playing = true) {
			this.now += 9e3; T.rig({ playing: false, g: null }); T.startVersion(T.STARTS.find((d) => (d.tune || 'ode') === tune && d.name === name))
			const beats = 60 / T.song.bpm; const due = (t) => T.pulseAt(T.pulse, t) * beats; this.ctx = { currentTime: due(beat), outputLatency: 0, state: 'running' }
			this.list = T.strokes.flatMap((st) => st.notes.map((n) => ({ st, n, time: due(n.st), dur: due(n.end) - due(n.st) }))).sort((a, b) => a.time - b.time).filter((f) => f.time >= this.ctx.currentTime)
			if (playing) T.rig({ g: { ctx: this.ctx, out: { gain: { setTargetAtTime() {} } }, bus: { gain: {} }, voices: new Set() }, playing: true, marks: [{ beat: 0, time: 0, pulse: T.pulse }], flashes: [], last: this.now })
			T.showPlay(); document.getElementById('coach').classList.add('gone')
		},
		step(dt) { this.ctx.currentTime += dt; const due = []; while (this.list[0]?.time <= this.ctx.currentTime) due.push(this.list.shift()); T.rig({ flashes: [...T.flashes, ...due] }); T.step((this.now += dt * 1000)) }
	}
	T.shut(); performance.now = () => film.now; T.quality = 1
}
async function play(p, tune, name, beat = 20, steps = 12) { // one step per call, so the pictures do not pile up faster than they are painted
	await p.evaluate(([tune, name, beat]) => film.start(tune, name, beat), [tune, name, beat]); for (let i = 0; i < steps; i++) await p.evaluate(() => { film.step(1 / 12); document.querySelector('canvas#paint').getContext('2d')?.getImageData(0, 0, 1, 1) })
}
const shrink = (png, name, width) => { const out = path.join(docs, name + '.jpg'); execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', png, '-vf', `scale=${width}:-2:flags=lanczos`, '-q:v', '3', out]); fs.unlinkSync(png); console.log(name, (fs.statSync(out).size / 1024).toFixed(0) + ' KB') }

;(async () => {
	fs.mkdirSync(docs, { recursive: true })
	const browser = await chromium.launch({ executablePath: process.env.CHROME }), tmp = path.join(docs, 'tmp.png')
	const open = async (options) => { const p = await (await browser.newContext({ viewport: { width: 1200, height: 760 }, deviceScaleFactor: 2, colorScheme: 'dark', ...options })).newPage(); p.setDefaultTimeout(300000); p.on('pageerror', (e) => { throw e }); await p.goto(page); await p.waitForTimeout(1500); return p }
	const shot = async (p, name, width, clip) => { await p.screenshot({ path: tmp, clip }); shrink(tmp, name, width) }

	const p = await open({}); await p.evaluate(clock)
	const stage = await p.evaluate(() => { const r = document.getElementById('stage').getBoundingClientRect(); return { x: 0, y: r.y, width: r.width, height: r.height } })
	for (const [tune, name] of Object.entries(SONGS)) if (wanted('song-' + tune)) { await play(p, tune, name); await shot(p, 'song-' + tune, 1200, stage) }
	if (wanted('page')) { await play(p, 'ave', 'By candlelight', 40); await shot(p, 'page', 1800) }
	if (wanted('film')) {
		const small = await open({ deviceScaleFactor: 1 }); await small.evaluate(clock)
		const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', String(FPS), '-i', '-', '-vf', 'scale=800:-2:flags=lanczos', '-c:v', 'libwebp_anim', '-quality', '40', '-compression_level', '6', '-loop', '0', path.join(docs, 'film.webp')], { stdio: ['pipe', 'inherit', 'inherit'] })
		for (const [tune, name, beat] of FILM) { await play(small, tune, name, beat); for (let i = 0; i < FPS * SECONDS; i++) { await small.evaluate((d) => film.step(d), 1 / FPS); ff.stdin.write(await small.screenshot({ type: 'jpeg', quality: 95, clip: { x: 0, y: 0, width: 1200, height: 572 } })) } }
		ff.stdin.end(); await new Promise((done) => ff.on('close', done)); console.log('film', (fs.statSync(path.join(docs, 'film.webp')).size / 1024).toFixed(0) + ' KB')
	}
	for (const [name, button, tune] of [['songs', '#songs', 'ode'], ['versions', '#versions', 'king']]) if (wanted(name)) { // the panels paint their pictures on the real clock
		const q = await open({}); await q.evaluate(([tune, button]) => { T.quality = 0.4; T.startVersion(T.STARTS.find((d) => (d.tune || 'ode') === tune)); document.querySelector(button).click() }, [tune, button]); await q.waitForTimeout(15000); await shot(q, name, 1600)
	}
	if (wanted('day')) { const q = await open({ colorScheme: 'light' }); await q.evaluate(clock); await play(q, 'elise', 'Tango', 40); await shot(q, 'day', 1600) }
	if (wanted('phone')) { const { defaultBrowserType, ...phone } = devices['iPhone 14'], q = await open({ ...phone, colorScheme: 'dark' }); await q.evaluate(clock); await play(q, 'sakura', 'Koto garden', 20); await shot(q, 'phone', 780) }
	await browser.close()
})().catch((e) => { console.error(e); process.exit(1) })
