// The promises the page makes about its music, for every song, every ready-made version and a few hundred shuffles.
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path')
const source = ['core', 'feel', 'songs', 'synth', 'starts', 'versions'].map((f) => fs.readFileSync(path.join(__dirname, '..', 'src', f + '.js'), 'utf8')).join('\n')
const { SONGS, STARTS, INSTRUMENTS, KITS, REACH, readBar, makeSong, compile, drawStart, lanesOf, grind, compose, breathe, pulseAt, beatAt } = new Function(source + ';return { SONGS, STARTS, INSTRUMENTS, KITS, REACH, readBar, makeSong, compile, drawStart, lanesOf, grind, compose, breathe, pulseAt, beatAt }')()
const tuneOf = (d) => d.tune || 'ode', drawn = STARTS.map((d, i) => ({ d, i })).filter(({ d }) => d.art.length)

// The share of notes beyond a player's comfortable reach (in all, and in the worst part), beats without the tune, beats without the Tune brush itself, and beats where two parts grind against each other, per 64.
// Reach is a soft limit: a recording stretched a little further still plays, it only sounds less real.
function check(strokes, song) {
	const G = makeSong(song), heard = new Uint8Array(G.T), plain = new Uint8Array(G.T), parts = strokes.map((s) => ({ s, notes: compile(s, G) })); let far = 0, all = 0, worst = 0, clash = 0
	for (const { s, notes } of parts) {
		assert.ok(notes.length, `${s.b} by ${s.i} is silent`)
		if (s.b !== 'drums') { const n = notes.filter((n) => n.m + song.key < REACH[s.i][0] || n.m + song.key > REACH[s.i][1]).length; all += notes.length; far += n; worst = Math.max(worst, n / notes.length) }
		if (['tune', 'fancy', 'free'].includes(s.b)) for (const L of lanesOf(s, G)) { heard.fill(1, L.t0, L.t1); if (s.b === 'tune') plain.fill(1, L.t0, L.t1) }
	}
	const pitched = parts.filter(({ s }) => s.b !== 'drums')
	pitched.forEach((a, j) => pitched.slice(0, j).forEach((b) => (clash += grind(a.notes, b.notes, G))))
	return { far: far / all, worst, untuned: plain.filter((x) => !x).length, rest: Math.max(...heard.join('').split('1').map((r) => r.length)) / G.bar, ends: heard[G.T - 1], clash: (clash / G.T) * 64 }
}

test('every song fills sixteen bars and has a word for every note it sings', () => {
	for (const s of SONGS) {
		const bars = s.tune.split('|'); assert.equal(bars.length, 16, s.name)
		bars.forEach((b, i) => { // a last note may ring into the next bar, which then begins with as many beats of z
			const over = (bars[i + 1] || '').split(' ').filter((x) => x === 'z').length; assert.ok(Math.abs(readBar(b, 0, []) - s.of * 2 - over) < 0.001, `${s.name}, bar ${i + 1}`)
		})
		if (s.words) assert.equal(s.words.split(' ').length, s.notes.length, s.name)
		if (s.chords) assert.ok([32, 64].includes(s.chords.split(' ').length), s.name)
	}
})

test('every ready-made version can be played, never rests from the tune for more than four bars, ends with it and hardly clashes', () => {
	const known = new Set([...INSTRUMENTS, ...KITS].map((x) => x.id))
	for (const { d, i } of drawn) {
		for (const [, player] of d.art) assert.ok(known.has(player), `${d.name}: nobody is called ${player}`)
		const r = check(drawStart(d, 40 + i), { ...d, tune: tuneOf(d), key: d.key || 0 })
		assert.ok(r.ends && r.rest <= 4, `${d.name}: ${r.rest} bars without the tune${r.ends ? '' : ', and none at the end'}`); assert.ok(r.worst < 0.5, `${d.name}: ${(r.worst * 100).toFixed(0)}% of one part is out of reach`); assert.ok(r.clash < 16, `${d.name}: ${r.clash.toFixed(1)} beats of clash`)
	}
})

test('every song has several versions, and exactly one for the 8-bit player alone', () => {
	for (const s of SONGS) {
		const own = drawn.filter(({ d }) => tuneOf(d) === s.id); assert.ok(own.length >= 6, s.name)
		assert.equal(own.filter(({ d }) => d.art.every((a) => a[1] === 'chip' || a[1] === 'sid')).length, 1, s.name)
	}
})

test('Shuffle keeps the song, plays its Tune from the first bar to the last and changes everything else, within reach of its players', () => {
	for (const s of SONGS) {
		let now = { tune: s.id, mood: 'sunny', beat: 'straight', bpm: 126, key: 0 }
		for (let k = 0; k < 40; k++) {
			const v = compose(k * 7919 + 1, now), r = check(v.strokes, v)
			assert.equal(v.tune, s.id); assert.notEqual(v.mood, now.mood); assert.notEqual(v.key, now.key)
			assert.equal(r.untuned, 0, `${s.name}, shuffle ${k}: beats without the Tune brush`); assert.ok(r.far < 0.1, `${s.name}, shuffle ${k}: ${(r.far * 100).toFixed(0)}% of the notes out of reach`); assert.ok(r.clash < 10, `${s.name}, shuffle ${k}: ${r.clash.toFixed(1)}`)
			now = v
		}
	}
})

test('the players bend the beat a little and agree on it: slower into the end of a line, back in tempo with the next, and steady as soon as somebody drums', () => {
	const uneven = (pulse, G) => { const beats = Array.from({ length: G.T }, (_, t) => pulseAt(pulse, t + 1) - pulseAt(pulse, t)), usual = [...beats].sort((a, b) => a - b)[G.T >> 1]; return beats.map((b) => b / usual) }
	for (const { d, i } of drawn) for (const round of [0, 1]) {
		const G = makeSong({ ...d, tune: tuneOf(d) }), strokes = drawStart(d, 40 + i).map((s) => ({ ...s, lanes: lanesOf(s, G) })), pulse = breathe(G, strokes, d.bpm, round), name = `${tuneOf(d)}, ${d.name}`
		for (let t = 0, was = -1; t <= G.T; t += 0.37) { const p = pulseAt(pulse, t); assert.ok(p > was, `${name}: time stands still at beat ${t}`); was = p; assert.ok(Math.abs(beatAt(pulse, p) - t) < 1e-6, `${name}: the playhead is lost at beat ${t}`) }
		assert.ok(Math.abs(pulseAt(pulse, G.T) / G.T - 1) < 0.001, `${name}: not the tempo it says`)
		const beats = uneven(pulse, G), most = Math.max(...beats); assert.ok(most < 1.25, `${name}: a beat stretched to ${most.toFixed(2)}`)
		if (strokes.some((s) => s.b === 'drums' && s.i !== 'orchestra') && !G.score.rush) assert.ok(most < 1.04, `${name}: leaves its drummer behind (${most.toFixed(2)})`)
	}
	for (const s of SONGS) {
		const G = makeSong({ tune: s.id, mood: s.home, beat: s.of === 3 ? 'waltz' : 'straight' }), end = G.breaks[3].over, pulse = breathe(G, [], 80), span = (a, b) => pulseAt(pulse, b) - pulseAt(pulse, a)
		const before = span(end - G.bar - G.bpc, end - G.bar), last = span(end - G.bpc, end) / before, next = span(end, end + G.bpc) / before // half bars: the last of the second line and the first of the third, against one a bar before the end
		assert.ok(last > 1.05 && last < 1.2, `${s.name}: the end of a line takes ${last.toFixed(2)}`); assert.ok(next < 1.05, `${s.name}: the next line drags (${next.toFixed(2)})`)
	}
})
