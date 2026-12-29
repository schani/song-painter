// ---- painting ----
const seedFor = (u, p) => 1 + Math.floor(hash(Math.floor(u), Math.floor(p / 6), 3) * 9999)
const under = (u, p) => inOrder().reverse().find((st) => st.lanes.some((L) => { const t = u * G.bpc; return t >= L.t0 && t <= L.t1 && Math.abs(p - L.c(t)) <= L.w(t) + 1 }))
function begin(u, p) {
	choose(null); remember()
	painting = { b: cur, ...brush[cur], seed: seedFor(u, p), pts: [[u, p]] }
	extend(u, p)
}
function extend(u, p) {
	const P = painting.pts, e = P[P.length - 1]
	if (P.length > 1 && Math.abs(e[0] - u) < 0.03 && Math.abs(e[1] - p) < 0.4) return
	P.push([u, p])
	const had = new Set((painting.notes || []).map((n) => n.key))
	prepare(painting, performance.now()); painting.live = 0
	audition(painting, painting.notes.filter((n) => !had.has(n.key)).sort((a, b) => Math.abs(a.t / G.bpc - u) - Math.abs(b.t / G.bpc - u)).slice(0, 4).sort((a, b) => a.t - b.t))
	need()
}
function finish() {
	const st = painting; painting = null
	if (!st || !st.notes) return
	st.live = performance.now() + 320; strokes.push(st); touched = true
	markLead(); warm(); fixLoop(); choose(st); visit(st); dirty(); save(); coach(true)
	say(`${byId[st.b].name} painted, bars ${Math.floor(st.lanes[0].t0 / G.bar) + 1} to ${Math.ceil(st.lanes[st.lanes.length - 1].t1 / G.bar)}`)
}
// The eraser silences a stroke where it rubs, and leaves the rest in place.
function rub(x, y, r) {
	const q = at(x, y, r), reach = 14 / geo.ppc, tall = 14 / geo.pps
	let hit = false
	strokes = strokes.flatMap((st) => {
		const w = SIZES[st.z], touch = (a) => Math.abs(a[0] - q.u) < reach && Math.abs(a[1] - q.p) < w + tall
		let dense = [st.pts[0]]
		for (let i = 1; i < st.pts.length; i++) { const a = st.pts[i - 1], b = st.pts[i], n = Math.ceil(Math.abs(b[0] - a[0]) / 0.12) || 1; for (let j = 1; j <= n; j++) dense.push([a[0] + ((b[0] - a[0]) * j) / n, a[1] + ((b[1] - a[1]) * j) / n]) }
		if (!dense.some(touch)) return [st]
		hit = true
		const parts = [[]]
		for (const a of dense) if (touch(a)) { if (parts[parts.length - 1].length) parts.push([]) } else parts[parts.length - 1].push(a)
		return parts.filter((p) => { const u = p.map((a) => a[0]); return p.length > 1 && Math.max(...u) - Math.min(...u) > 0.35 }).map((pts) => prepare({ b: st.b, i: st.i, s: st.s, z: st.z, seed: st.seed, pts }))
	})
	if (hit) { markLead(); fixLoop(); dirty() }
	return hit
}

let press = null
canvas.addEventListener('pointerdown', (e) => {
	if (e.button) return
	wake(); keys = null; canvas.setPointerCapture(e.pointerId); toggle()
	const x = e.offsetX, y = e.offsetY, q = at(x, y); stirred = null; stir(x, y)
	press = { x, y, r: q.r, u: q.u, p: q.p, on: cur === 'erase' ? null : under(q.u, q.p), moved: false, ruler: onRuler(y, q.r) }
	hover = null
	if (press.ruler) return
	if (cur === 'erase') { remember(); choose(null); press.rubbed = rub(x, y, q.r) }
	else if (!press.on) begin(q.u, q.p)
})
canvas.addEventListener('pointermove', (e) => {
	const list = e.getCoalescedEvents?.() || [], all = list.length ? list : [e]
	if (!press) {
		if (e.pointerType === 'touch') return
		stir(e.offsetX, e.offsetY)
		const q = at(e.offsetX, e.offsetY), ruler = onRuler(e.offsetY, q.r)
		const over = under(q.u, q.p); canvas.style.cursor = ruler ? 'pointer' : cur === 'erase' ? 'none' : over ? 'pointer' : 'crosshair'
		hover = ruler ? null : { x: e.offsetX, y: e.offsetY, ...q, over }; need(); return
	}
	if (press.ruler) return
	if (!press.moved && Math.hypot(e.offsetX - press.x, e.offsetY - press.y) < 5) return
	if (!press.moved) { press.moved = true; if (cur !== 'erase' && !painting) begin(press.u, press.p) }
	const box = canvas.getBoundingClientRect(); stir(e.offsetX, e.offsetY, true)
	for (const m of all) {
		const x = m.clientX - box.left, y = m.clientY - box.top
		if (cur === 'erase') press.rubbed = rub(x, y, press.r) || press.rubbed
		else { const q = at(x, y, press.r), P = painting.pts, last = P[P.length - 1]; if (m === all[all.length - 1]) extend(q.u, q.p); else if (Math.abs(last[0] - q.u) > 0.03 || Math.abs(last[1] - q.p) > 0.4) P.push([q.u, q.p]) }
	}
})
const lift = (e) => {
	if (!press) return
	const p = press; press = null
	if (p.ruler) { const bar = Math.floor((p.u * G.bpc) / G.bar) * G.bar; if (playing) { jumpTo = bar; if (bar < loop[0] || bar >= loop[1]) jumpTo = clamp(bar, loop[0], loop[1] - G.bar) } else head = bar; dirty(); return }
	if (cur === 'erase') { if (!p.rubbed) forget(); else save(); return }
	if (painting) finish()
	else if (p.on) choose(p.on === chosen ? null : p.on)
}
canvas.addEventListener('pointerup', lift)
canvas.addEventListener('pointercancel', lift)
canvas.addEventListener('pointerleave', () => { stirred = null; if (!press) { hover = null; need() } })
const forget = () => { history.pop(); $('undo').disabled = !history.length }

// ---- controls ----
function choose(st) {
	chosen = st
	if (st) { cur = st.b; Object.assign(brush[cur], { i: st.i, s: st.s, z: st.z }) }
	showBrush(); placePill(); need()
}
function placePill() {
	const p = $('pill'); p.hidden = !chosen; if (!chosen || !geo) return
	const L = chosen.lanes[0], u = L.t0 / G.bpc, r = rowOf(u), w = p.offsetWidth, h = p.offsetHeight
	let top = Infinity, low = -Infinity
	for (const q of chosen.pts) if (rowOf(q[0]) === r) { top = Math.min(top, Y(q[1] + SIZES[chosen.z], r)); low = Math.max(low, Y(q[1] - SIZES[chosen.z], r)) }
	let y = top - h - 8; if (y < 4) y = low + 8; if (y + h > H - 4) y = H - h - 4
	p.style.left = clamp(X(u, r), 6, Math.max(6, W - w - 6)) + 'px'; p.style.top = y + 'px'
}
// Style, player and size act on the chosen stroke, and on the brush for the next one.
function tweak(change) {
	Object.assign(brush[cur], change); hover = null; if (change.i) load(change.i)
	if (chosen) { remember(); Object.assign(chosen, change); recompile([chosen]); fixLoop(); placePill(); visit(chosen); save() }
	else if (change.i) audible({ ...brush[cur], b: cur })
	showBrush()
}
function audible(st) { // a taste of an instrument
	if (playing || tuning) return
	wake(); if (!ready(st.i)) return void load(st.i).then(() => { if (cur === st.b && brush[cur].i === st.i) audible(st) })
	const t = g.ctx.currentTime + 0.05, y = byId[st.b].y, taste = { ...st, id: -2, seed: 1 }
	if (KIT[st.i]) ['K', 'H', 'S', 'H'].forEach((r, k) => sound(g, taste, { r, p: 45, v: 0.8, t: k }, t + k * 0.16, 0.2))
	else [4, 4, 5, 7].forEach((d, k) => sound(g, taste, { m: TONIC + d + Math.round((y - 66) / 12) * 12, v: 0.75, t: k, arp: st.b === 'chords' ? [0, 4, 7] : [0] }, t + k * 0.26, k === 3 ? 0.7 : 0.25, song.key))
}
function setSong(change) {
	remember(); const bpc = G.bpc
	if (change.beat && playing) { // same place in the piece, new metre
		pause(); Object.assign(song, change); G = makeSong(song); head = Math.floor(head / bpc / 2) * G.bar; ghost = null; recompile(); fixLoop(); play()
	} else {
		Object.assign(song, change); G = makeSong(song); if (change.beat) head = Math.floor(head / bpc / 2) * G.bar
		ghost = null; recompile(); fixLoop(); if (!playing && !startedByHand) play(loop[0])
	}
	showSong(); placePill(); save()
}
function paintIn() {
	const now = performance.now()
	strokes.forEach((s, i) => { const [a, b] = [s.pts[0][0], s.pts[s.pts.length - 1][0]].map((u) => u * G.bpc); s.from = now + 70 * i; s.live = s.from + GROW + 300; for (const n of s.notes) n.born = s.from + GROW * 0.8 * clamp((n.t - a) / (b - a || 1), 0, 1) })
}
function start(def, list = drawStart(def, 40 + STARTS.indexOf(def))) {
	remember(); const was = playing; if (was) pause()
	if (list.length) { Object.assign(song, { tune: def.tune || 'ode', mood: def.mood, beat: def.beat, bpm: def.bpm, key: def.key || 0 }); G = makeSong(song) }
	strokes = list; choose(null); ghost = null; recompile(); if (!still.matches) paintIn(); head = 0; fixLoop(); showSong(); save(); coach(!!list.length)
	if (list.length) { startedByHand = false; play(loop[0]) } else blank()
}
function blank() { startedByHand = false; $('coach').textContent = 'Paint anywhere.'; $('coach').classList.remove('gone') }
function coach(gone) { if (gone) $('coach').classList.add('gone') }
let sayTimer = 0
const say = (s) => { clearTimeout(sayTimer); sayTimer = setTimeout(() => ($('say').textContent = s), 300) }

const pressed = (el, id) => {
	for (const b of el.children) { b.setAttribute('aria-pressed', String(b.dataset.id === String(id))); if (b.dataset.id !== String(id) || el.scrollWidth <= el.clientWidth) continue
		const x = b.offsetLeft - el.offsetLeft - el.scrollLeft; if (x < 0 || x + b.offsetWidth > el.clientWidth) el.scrollLeft += x - (el.clientWidth - b.offsetWidth) / 2 } // on a phone, bring the choice into view
}
function buttons(el, items, pick, art) { // a row of choices, each with its picture when it has one
	el.replaceChildren(...items.map((it, k) => { const b = document.createElement('button'), a = art?.(it, k); if (a) { a.setAttribute('aria-hidden', 'true'); b.append(a) } b.append(it.name); b.dataset.id = it.id; b.onclick = () => pick(it); return b }))
}
let shownFor = ''
function showBrush() {
	document.body.style.setProperty('--now', `var(--${cur})`)
	pressed($('brushes'), cur)
	const erasing = cur === 'erase', def = byId[cur]
	$('hint').replaceChildren(Object.assign(document.createElement('b'), { textContent: erasing ? 'Eraser. ' : def.name + '. ' }), erasing ? 'Rub out part of a stroke. The rest keeps playing.' : def.hint)
	$('options').inert = erasing
	if (erasing) return
	if (shownFor !== cur) { shownFor = cur; buttons($('styles'), def.styles.map((name, id) => ({ name, id })), (it) => tweak({ s: it.id })) }
	$('insts').classList.toggle('off', cur === 'drums'); $('kits').classList.toggle('off', cur !== 'drums')
	const { i, s, z } = brush[cur]; pressed($('styles'), s); pressed($('insts'), i); pressed($('kits'), i); pressed($('sizes'), z)
}
let shownSong = ''
function showSong() {
	pressed($('moods'), song.mood); pressed($('beats'), song.beat); $('speed').value = song.bpm; $('pitch').value = song.key; $('speedtext').textContent = song.bpm; $('pitchtext').textContent = (song.key > 0 ? '+' : song.key < 0 ? '\u2212' : '') + Math.abs(song.key)
	$('speed').setAttribute('aria-valuetext', song.bpm + ' beats a minute'); $('pitch').setAttribute('aria-valuetext', song.key + ' semitones')
	const s = skyOf(song.tune, song.mood); document.body.style.setProperty('--tint', css(s.uHi)); document.body.style.setProperty('--tint2', css(s.uLo))
	if (shownSong === song.tune) return
	const change = shownSong; shownSong = song.tune; hung = false; toggle()
	$('title').src = TITLES[song.tune]; $('title').alt = G.score.name; document.title = G.score.name + ', painted'
	if (change) { layout(); moodPictures() }
}
function showPlay() { $('play').classList.toggle('tuning', !!tuning); $('play').setAttribute('aria-pressed', String(playing)); $('playtext').textContent = playing ? 'Pause' : tuning ? 'Tuning up' : 'Play'; $('playicon').setAttribute('d', playing ? 'M4.500 3h2v10h-2zM9.500 3h2v10h-2z' : 'M4.500 2.500v11l9-5.500z') }
function toggle(button, on) { // one panel open at a time
	for (const [b, show] of [['songtoggle', (x) => $('song').classList.toggle('open', x)], ['versions', (x) => { $('gallery').hidden = !x; if (x) hang() }], ['songs', (x) => { $('book').hidden = !x; if (x) shelve() }]]) { const x = b === button && on; show(x); $(b).setAttribute('aria-expanded', String(x)) }
}

// ---- small pictures, painted with the same oils ----
const SWATCHES = {
	tune: [[12, 24, 15], [29, 24, 15], [46, 18, 15], [63, 13, 15]], fancy: [[11, 23, 15], [30, 19, 0], [39, 24, 0], [48, 14, 0], [60, 16, 17]], shadow: [[12, 26, 18], [34, 20, 18], [56, 14, 20]], partner: [[10, 16, 21], [33, 23, 21], [56, 15, 22]],
	free: [[11, 28, 12], [25, 21, 12], [39, 15, 12], [52, 12, 12], [66, 17, 13]], chords: [[12, 12, 30], [12, 19, 30], [12, 26, 30], [46, 10, 30], [46, 17, 30], [46, 24, 30]], ripple: [[11, 27, 7], [22, 20, 7], [33, 13, 7], [44, 10, 7], [55, 16, 7], [66, 23, 7]], runs: [[12, 28, 7], [23, 24, 7], [34, 20, 7], [45, 16, 7], [56, 13, 7], [67, 10, 7]],
	bass: [[12, 23, 28], [47, 17, 28]], drums: [[14, 24, 0, 'K'], [29, 22, 0, 'S'], [44, 21, 0, 'K'], [57, 20, 0, 'S'], [70, 16, 0, 'C']]
}
const plate = (w, h) => grid(w, h, 1, 0, 0, 0, 0, 0)
function pictures() {
	for (const b of $('brushes').children) {
		const id = b.dataset.id
		later(b.firstChild, (c) => picture(c, 88, 38, plate(88, 38), null, (v) => {
			if (id === 'erase') { const look = { c1: [0.42, 0.44, 0.52], c2: [0.75, 0.76, 0.8], load: 0.95 }; v.stroke('base', [[13, 23], [26, 20]], 13, 0.7, { ...look, seed: 5 }, [0, 0, 88, 38]); v.stroke('base', [[62, 17], [75, 16]], 13, 0.7, { ...look, seed: 9 }, [0, 0, 88, 38]); return [] }
			const oil = OILS[id], m = [], pal = [...mix(oil.c2, oil.pale, 0.9), 1, ...oil.bed, 1.4]
			v.stroke('base', Array.from({ length: 14 }, (_, i) => [12 + i * 4.9, 21 - i * 0.35 + 1.6 * Math.sin(i * 0.7)]), id === 'drums' || id === 'chords' ? 16 : 13.5, 0.75, { ...oil, seed: id.length * 7 + 3 }, [0, 0, 88, 38])
			for (const [x, y, w, r] of SWATCHES[id]) { const [a, d, e, f, k] = shapeOf(id, { v: 0.8, r, deco: !w }, { x, y, w: w || 6 }, id === 'drums' ? 8 : 6.5); m.push(a, d, e, f, 0, k, 1, 0, ...pal) }
			return m
		}, (k) => { k.lineCap = 'round'; k.lineWidth = 20; k.strokeStyle = C[id] || C.muted; k.beginPath(); k.moveTo(16, 22); k.lineTo(72, 17); k.stroke() }))
	}
	const oil = OILS.tune
	later($('play').querySelector('canvas'), (c) => picture(c, 58, 58, plate(58, 58), null, (v) => (v.stroke('base', Array.from({ length: 60 }, (_, i) => { const a = i * 0.23, r = i * 0.27; return [29 + r * Math.cos(a), 29 + r * Math.sin(a)] }), 11.5, 1, { ...oil, seed: 4 }, [0, 0, 58, 58]), []), (k) => { k.fillStyle = '#c92a0e'; k.beginPath(); k.arc(29, 29, 26, 0, TAU); k.fill() }))
	moodPictures(); hung = shelved = false; if (!$('gallery').hidden) hang(); if (!$('book').hidden) shelve()
}
const moodPictures = () => { for (const b of $('moods').children) later(b.firstChild, (c) => picture(c, 45, 27, { ...grid(45, 27, 1, 0, 0, 0, 0, 0), ppc: 9 }, b.dataset.id)) }
const sheet = (w, h) => Object.assign(document.createElement('canvas'), { width: w * 2, height: h * 2 })
let hung = false, shelved = false
const eightBit = (def) => def.art.every((a) => a[1] === 'chip' || a[1] === 'sid')
const mine = (def) => (def.tune || 'ode') === song.tune || !def.art.length
function hang() { // the gallery: every version of this song, painted small, a few at a time so the page never stalls
	if (hung) return; hung = true
	const late = (d) => (!d.art.length ? 2 : eightBit(d) ? 1 : 0), list = STARTS.filter(mine).sort((a, b) => late(a) - late(b)) // the 8-bit version, then the empty page, close every list
	buttons($('shelf'), list.map((s) => ({ name: s.name + (late(s) === 1 ? ' (8-bit)' : ''), id: STARTS.indexOf(s) })), (s) => { toggle(); start(STARTS[s.id]) }, () => sheet(220, 88))
	list.forEach((def, k) => later($('shelf').children[k].firstChild, (c) => {
		if ($('gallery').hidden) { hung = false; return }
		const keep = G; if (def.art.length) G = makeSong(def)
		picture(c, 220, 88, grid(220, 88, 1, 0, 5, 0, 0, 5), def.mood || song.mood, ordered(drawStart(def, 40 + STARTS.indexOf(def)).map((s) => prepare(s)))); G = keep
	}))
}
function shelve() { // the song book: every song in front of its own world
	if (shelved) return pressed($('songlist'), song.tune); shelved = true
	buttons($('songlist'), [...SONGS.map((s) => ({ id: s.id, name: s.by })), { id: 'any', name: 'Any song, shuffled' }], (it) => { toggle(); if (it.id !== 'any') return start(STARTS.find((d) => (d.tune || 'ode') === it.id)); const v = compose(Math.floor(Math.random() * 1e9), { ...song, tune: any(Math.random, SONGS.filter((s) => s.id !== song.tune)).id }); start(v, v.strokes) }, ({ id }) => {
		const a = document.createElement('span'); a.append(sheet(240, 96)); a.className = 'cover'
		if (id === 'any') a.append(Object.assign(document.createElement('b'), { textContent: 'Surprise me' })); else a.append(Object.assign(new Image(), { src: TITLES[id], alt: SONG[id].name }))
		return a
	})
	for (const b of $('songlist').children) b.firstChild.removeAttribute('aria-hidden')
	pressed($('songlist'), song.tune); const w = 240, h = 96, ready = (id) => !P || P.ready(id); for (const s of SONGS) ready(s.id) // the browser prepares all grounds side by side
	for (const b of $('songlist').children) {
		const id = b.dataset.id, s = SONG[id]
		later(b.querySelector('canvas'), (c) => {
			if ($('book').hidden) { shelved = false; return }
			if (!s) return spread10(c, w, h)
			const keep = G; G = makeSong({ tune: id, mood: s.home, beat: 'straight' }); picture(c, w, h, grid(w, h, 1, 0, 0, 0, 0, 0), s.home, [], null, id); G = keep
		}, () => (s ? ready(id) : SONGS.every((s) => ready(s.id))))
	}
}
function spread10(c, w, h) { fetchSmall(); c.width = w * 2; c.height = h * 2; const x = c.getContext('2d'), n = SONGS.length; SONGS.forEach((_, i) => x.drawImage($('songlist').children[i].querySelector('canvas'), (i * w * 2) / n, 0, (w * 2) / n, h * 2, (i * w * 2) / n, 0, (w * 2) / n + 1, h * 2)) } // a slice of every world

buttons($('brushes'), [...BRUSHES, { id: 'erase', name: 'Eraser' }], (b) => { chosen = null; cur = b.id; hover = null; showBrush(); placePill(); need() }, () => document.createElement('canvas'))
for (const b of $('brushes').children) b.style.setProperty('--now', `var(--${b.dataset.id})`)
SIZES.forEach((_, i) => { const b = document.createElement('button'), d = document.createElement('i'); d.style.width = d.style.height = 5 + i * 4.8 + 'px'; b.append(d); b.dataset.id = i; b.setAttribute('aria-label', ['Hairline', 'Thin', 'Medium', 'Fat', 'Huge'][i]); b.onclick = () => tweak({ z: i }); $('sizes').append(b) })
const portrait = (k) => { const i = document.createElement('i'); i.style.backgroundPosition = `${(k % 5) * 25}% ${Math.floor(k / 5) * 20}%`; return i }
buttons($('insts'), INSTRUMENTS, (it) => tweak({ i: it.id }), (_, k) => portrait(k))
buttons($('kits'), KITS, (it) => tweak({ i: it.id }), (_, k) => portrait(INSTRUMENTS.length + k))
buttons($('moods'), MOODS, (m) => setSong({ mood: m.id }), () => document.createElement('canvas'))
buttons($('beats'), BEATS, (b) => setSong({ beat: b.id }), ({ id }) => {
	const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 40 27')
	s.innerHTML = { straight: [[5, 4], [15, 4], [25, 4], [35, 4]], swing: [[5, 4.5], [17, 2.5], [24, 4.5], [36, 2.5]], waltz: [[8, 6], [22, 3], [33, 3]] }[id].map(([x, r]) => `<circle cx="${x}" cy="14" r="${r}"/>`).join(''); return s
})
$('play').onclick = () => { startedByHand = true; if (playing || tuning) pause(); else { play(); if (touched || strokes.length) setTimeout(() => coach(true), 2500) } }
$('undo').onclick = () => { if (history.length) { const h = history.pop(); restore(h); $('undo').disabled = !history.length; save() } }
$('clear').onclick = () => { if (!strokes.length) return; remember(); pause(); strokes = []; head = 0; choose(null); recompile(); fixLoop(); save(); blank() }
$('mute').onclick = () => { muted = !muted; $('mute').setAttribute('aria-pressed', String(muted)); if (g) g.out.gain.setTargetAtTime(muted ? 0 : 1, g.ctx.currentTime, 0.02) }
for (const id of ['songtoggle', 'versions', 'songs']) $(id).onclick = () => toggle(id, $(id).getAttribute('aria-expanded') !== 'true')
$('speed').oninput = (e) => { setTempo(+e.target.value); showSong(); save() }
$('pitch').onchange = () => { warm(); save() }
$('pitch').oninput = (e) => { song.key = +e.target.value; showSong(); if (!playing) audible({ b: 'tune', i: 'piano' }) }
for (const id of ['speed', 'pitch']) $(id).onpointerdown = remember
$('shuffle').onclick = () => { toggle(); const v = compose(Math.floor(Math.random() * 1e9), song); start(v, v.strokes) }
$('again').onclick = () => { remember(); dress(chosen, G, song.key, Math.random); recompile([chosen]); fixLoop(); visit(chosen); choose(chosen); save() }
$('remove').onclick = () => { remember(); strokes = strokes.filter((s) => s !== chosen); choose(null); markLead(); fixLoop(); dirty(); save() }
$('done').onclick = () => choose(null)

let keys = null, inked = false
addEventListener('keydown', (e) => {
	if (e.metaKey || e.ctrlKey) { if (e.key === 'z') { e.preventDefault(); $('undo').click() } return }
	if (e.altKey) return
	const slider = e.target.type === 'range', onCanvas = e.target === canvas, k = e.key
	if (k === ' ' && (onCanvas || !/BUTTON|INPUT/.test(e.target.tagName))) { e.preventDefault(); $('play').click(); return }
	if (k === 'Escape') { toggle(); choose(null); return }
	if ((k === 'Delete' || k === 'Backspace') && chosen) { e.preventDefault(); $('remove').click(); return }
	if (!slider && (k === '[' || k === ']') && cur !== 'erase') { tweak({ z: clamp(brush[cur].z + (k === ']' ? 1 : -1), 0, SIZES.length - 1) }); return }
	if (!slider && /^[0-9]$/.test(k)) { $('brushes').children[k === '0' ? 9 : k - 1].click(); return }
	if (!onCanvas) return
	const d = { ArrowLeft: [-0.25, 0], ArrowRight: [0.25, 0], ArrowUp: [0, 1.5], ArrowDown: [0, -1.5] }[k]
	keys ||= { u: 4, p: 66 }
	if (d) {
		e.preventDefault(); wake()
		if (e.shiftKey && cur !== 'erase' && !painting) { begin(keys.u, keys.p); inked = true }
		keys = { u: clamp(keys.u + d[0], 0, 31.99), p: clamp(keys.p + d[1], LOW, HIGH) }
		if (inked && painting) extend(keys.u, keys.p); else if (e.shiftKey && cur === 'erase') { remember(); if (!rub(X(keys.u), Y(keys.p, rowOf(keys.u)), rowOf(keys.u))) forget() }
		need()
	} else if (k === 'Enter' && cur !== 'erase') { e.preventDefault(); wake(); begin(keys.u, keys.p); finish() }
})
addEventListener('keyup', (e) => { if (e.key === 'Shift' && inked) { inked = false; if (painting) finish() } })
canvas.addEventListener('blur', () => { if (inked) { inked = false; if (painting) finish() } keys = null; need() })
document.addEventListener('visibilitychange', () => { if (document.hidden) pause() })
new ResizeObserver(layout).observe($('stage'))
setInterval(() => { if (readColours()) { bare = true; pictures(); showSong(); dirty() } }, 700)
still.addEventListener?.('change', dirty)

parsed.then(async () => { await Promise.all(strokes.map((s) => load(s.i))); for (const b of BRUSHES) await load(brush[b.id].i) }) // the song's players first, then those the brushes start with
readColours()
let saved = null; try { saved = localStorage.getItem('ode-to-joy') } catch { /* no storage here */ }
try { if (!saved) throw 0; restore(saved) } catch { Object.assign(song, { tune: 'ode', mood: 'sunny', beat: 'straight', bpm: 126, key: 0 }); G = makeSong(song); strokes = drawStart(STARTS[0], 40); recompile(); showSong(); showBrush(); fixLoop() }
requestAnimationFrame(() => setTimeout(() => { setUpPaint(); layout(); pictures() })) // show the page first: getting the graphics going takes a while
