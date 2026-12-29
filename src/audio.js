// ---- sound: recordings and computed sounds → notes → room → speakers ----
// Each recorded player is one strip of sound holding all its notes (TAKES says where each one is), decoded when first
// needed. strips: undefined not ready, null cannot be had or decoded here, so a computed player stands in.
const strips = new Map(), loads = new Map()
const parsed = new Promise((ok) => (document.readyState === 'loading' ? addEventListener('DOMContentLoaded', ok) : ok()))
// The strips are stored as printable text, two characters for 13 or 14 bits (basE91 with 94 characters: all but <); build.js writes them.
const DIGIT = new Uint8Array(128); for (let c = 32, d = 0; c < 127; c++) if (c !== 60) DIGIT[c] = d++
function unpack(text) {
	const out = new Uint8Array(Math.ceil((text.length * 7) / 8)); let v = -1, b = 0, n = 0, k = 0
	for (let i = 0; i < text.length; i++) {
		const d = DIGIT[text.charCodeAt(i)]; if (v < 0) { v = d; continue }
		v += d * 94; b |= v << n; n += (v & 8191) > 643 ? 13 : 14; v = -1
		while (n > 7) { out[k++] = b & 255; b >>>= 8; n -= 8 }
	}
	if (v >= 0) out[k++] = (b | (v << n)) & 255
	return out.slice(0, k)
}
function load(id) {
	if (!TAKES[id]) return Promise.resolve()
	if (!loads.has(id)) loads.set(id, parsed.then(async () => {
		const el = document.getElementById('rec-' + id), far = el.src && await fetch(el.src); if (far && !far.ok) throw new Error(far.status + ' for ' + id) // the published page keeps its strips beside it
		const bytes = far ? await far.arrayBuffer() : unpack(el.textContent).buffer; el.remove()
		const b = await new OfflineAudioContext(1, 1, SR).decodeAudioData(bytes), d = b.getChannelData(0)
		let at = d.findIndex((v) => Math.abs(v) > 0.2); while (Math.abs(d[at + 1]) > Math.abs(d[at])) at++
		if (at < 0 || at > 0.1 * SR) throw new Error('no start mark in ' + id)
		strips.set(id, { b, shift: (at - 1000) / SR }) // browsers disagree by a few milliseconds on where an MP3 begins
	}).catch((e) => { console.warn(e); strips.set(id, null); if (document.getElementById('rec-' + id)) setTimeout(() => loads.delete(id), 5000) })) // lost on the way: the stand-in plays, and whoever asks later tries again
	return loads.get(id)
}
const ready = (id) => !TAKES[id] || strips.has(id)
const playerOf = (id) => (strips.get(id) === null ? (KIT[id] ? 'sid' : 'synth') : id)
// The recording nearest in pitch, among those of the right length and loudness. A little chance keeps repeated notes from sounding stamped.
function takeFor(id, m, v, sec, luck, role) {
	let list = TAKES[id].z
	if (role) { const has = list.some((z) => z.r === role); list = list.filter((z) => z.r === (has ? role : 'T')) }
	else if (sec < 0.24 && list.some((z) => z.a === 's')) list = list.filter((z) => z.a === 's')
	else list = list.filter((z) => z.a === 'l')
	const loud = [...new Set(list.map((z) => z.v))].sort((a, b) => a - b), layer = loud.find((x) => x >= v - 0.02) ?? loud[loud.length - 1]
	list = list.filter((z) => z.v === layer)
	const loose = role ? 0 : INST[id].loose; let best = null, least = Infinity
	list.forEach((z, k) => { const far = (z.m && m ? Math.abs(z.m - m) : 0) + hash(luck * 4294967296, k) * (loose + 0.01); if (far < least) { least = far; best = z } })
	return best
}
const samples = new Map() // computed sounds; warm() drops those of earlier drawings
const keyFor = (st, n, shift) => { const id = playerOf(st.i); return KIT[id] ? `${id}/${n.r}` : `${id}/${st.b}/${Math.round(n.m + shift)}/${id === 'chip' && n.arp ? n.arp.join('.') : ''}` }
function getSample(key) {
	let s = samples.get(key)
	if (!s) {
		const raw = computeSample(key), b = new AudioBuffer({ numberOfChannels: raw.ch.length, length: raw.ch[0].length, sampleRate: SR })
		raw.ch.forEach((c, i) => b.copyToChannel(c, i))
		s = { b, loop: raw.loop, root: raw.root }
		samples.set(key, s)
	}
	return s
}
function makeRoom(ctx) {
	const sr = ctx.sampleRate, len = Math.floor(2.3 * sr), ir = new AudioBuffer({ numberOfChannels: 2, length: len, sampleRate: sr }) // must match the device
	for (let c = 0; c < 2; c++) {
		const d = ir.getChannelData(c), R = rand(91 + c)
		let l = 0, a = 0.75, e = 1; const dull = Math.exp(-1.1 / sr), fade = Math.exp(-1 / 0.42 / sr)
		for (let i = 0; i < len; i++) { const t = i / sr; l += (a + 0.06) * ((R() * 2 - 1) - l); d[i] = t < 0.012 ? 0 : l * e * Math.min(1, (t - 0.012) / 0.02); a *= dull; e *= fade }
		for (const [at, g] of [[0.017, 0.5], [0.029, 0.4], [0.043, 0.32], [0.061, 0.22]]) d[Math.floor((at + c * 0.0037) * sr)] += g * 0.35
	}
	const v = ctx.createConvolver(); v.buffer = ir; return v
}
function makeGraph(ctx) {
	const bus = ctx.createGain(), room = makeRoom(ctx), wet = ctx.createGain(), comp = ctx.createDynamicsCompressor(), out = ctx.createGain(), soft = ctx.createWaveShaper()
	bus.gain.value = 0.62; wet.gain.value = 1.1
	comp.threshold.value = -15; comp.ratio.value = 3; comp.knee.value = 14; comp.attack.value = 0.006; comp.release.value = 0.2
	// Straight up to 0.7, then a gentle bend that never reaches full scale.
	const curve = new Float32Array(2049)
	for (let i = 0; i < 2049; i++) { const x = (i / 1024 - 1) * 2, a = Math.abs(x); curve[i] = Math.sign(x) * (a < 0.7 ? a : 0.7 + 0.27 * Math.tanh((a - 0.7) / 0.27)) }
	const pre = ctx.createGain(); pre.gain.value = 0.5; soft.curve = curve
	bus.connect(comp); room.connect(wet); wet.connect(comp); comp.connect(pre); pre.connect(soft); soft.connect(out); out.connect(ctx.destination)
	return { ctx, bus, room, out, channels: new Map(), voices: new Set() }
}
const PAN = { tune: 0, fancy: 0.08, shadow: -0.45, partner: 0.4, free: -0.2, chords: -0.12, ripple: 0.32, runs: -0.35, bass: 0, drums: 0.05 }
const LOUD = { tune: 1.12, fancy: 1.05, shadow: 0.88, partner: 0.86, free: 1.12, chords: 0.56, ripple: 0.66, runs: 0.72, bass: 1, drums: 0.92 }
// When a tune is sounding, everything else steps back a little.
const stepBack = (b, led) => (!led || LEADS.includes(b) ? 1 : b === 'drums' ? 0.84 : 0.68)
function channel(g, st) {
	let c = g.channels.get(st.id)
	if (!c) {
		const input = g.ctx.createGain(), pan = g.ctx.createStereoPanner(), send = g.ctx.createGain()
		input.connect(pan); pan.connect(g.bus); pan.connect(send); send.connect(g.room)
		c = { input, pan, send }; g.channels.set(st.id, c)
	}
	const kind = KIT[st.i] || INST[st.i]
	c.pan.pan.value = clamp(PAN[st.b] + (hash(st.seed, 5) - 0.5) * 0.3, -0.8, 0.8); c.send.gain.value = kind.wet; c.input.gain.value = LOUD[st.b] * kind.g
	return c
}
// n is a compiled note, sec its length in seconds, shift the song's transposition.
function sound(g, st, n, when, sec, shift = 0, scale = 1) {
	if (n.hush && st.i === 'chip') return // this note is part of the chord another one is playing
	const id = playerOf(st.i); if (!ready(id)) return void load(id)
	const drum = !!KIT[id], kind = drum ? KIT[id] : INST[id], midi = n.m + shift, src = g.ctx.createBufferSource(), env = g.ctx.createGain(), luck = hash(st.seed, n.t, n.m)
	const human = kind.exact ? 0 : luck - 0.5, z = TAKES[id] && takeFor(id, drum ? (kind.tuned && n.p ? n.p + shift : 0) : midi, n.v, sec, luck, drum && n.r), s = z ? null : getSample(keyFor(st, n, shift))
	const rate = Math.pow(2, (z ? (drum ? (kind.tuned && z.m && n.p ? n.p + shift - z.m : human * 0.5) : midi - z.m + human * 0.05) : drum ? 0 : midi - s.root) / 12)
	src.playbackRate.value = rate; let from = 0, full, lead = 0
	if (z) {
		const strip = strips.get(id), t = z.t + strip.shift; src.buffer = strip.b; from = t; full = z.d / rate; lead = kind.wobble ? 0.017 : Math.min(z.w / rate, 0.09) // start early, so the note speaks on the beat
		if (z.l) { src.loop = true; src.loopStart = t + z.l[0]; src.loopEnd = t + z.l[1] }
	} else { src.buffer = s.b; full = s.b.duration / rate; if (s.loop) { src.loop = true; src.loopStart = s.loop[0]; src.loopEnd = s.loop[1] } }
	const early = when - lead, begin = Math.max(g.ctx.currentTime, early); from += (begin - early) * rate
	const v = (z ? z.g : 1) * Math.pow(n.v, 1.6) * scale * (id === 'chip' && st.b === 'chords' ? 1.7 : 1) * /* one voice does the work of three */ (drum ? 1.25 : midi > 74 ? Math.pow(10, (-(midi - 74) * 0.32) / 20) : 1)
	const r = drum ? 0.05 : kind.r, stop = early + full; let end = drum ? stop : when + Math.max(sec, kind.ring || 0); if (!src.loop) end = Math.min(end, Math.max(when + 0.02, stop - r))
	env.gain.setValueAtTime(0, begin); env.gain.linearRampToValueAtTime(v, begin + (kind.wobble ? 0.03 : 0.002))
	env.gain.setValueAtTime(v, end); env.gain.setTargetAtTime(0, end, r / 3)
	src.connect(env); env.connect(channel(g, st).input)
	src.start(begin, from); src.stop(src.loop ? end + r * 1.8 : Math.min(end + r * 1.8, Math.max(begin + 0.03, stop)))
	const voice = { src, env, end }
	if (kind.wobble) { // whistlers slide into a note and let it tremble
		src.playbackRate.setValueAtTime(rate * 0.94, begin); src.playbackRate.setTargetAtTime(rate, begin, 0.022)
		const o = g.ctx.createOscillator(), d = g.ctx.createGain(); o.frequency.value = 5.2 + luck; d.gain.setValueAtTime(0, begin); d.gain.setValueAtTime(0, when + 0.16); d.gain.linearRampToValueAtTime(rate * 0.012, when + 0.5)
		o.connect(d); d.connect(src.playbackRate); o.start(begin); o.stop(end + r * 1.8)
	}
	g.voices.add(voice); src.onended = () => { g.voices.delete(voice); env.disconnect() }
	if (g.voices.size > 90) { let k = 0; for (const o of g.voices) { if (k++ > 8) break; if (o !== voice) hush(g, o, when) } }
}
function hush(g, o, when) {
	try { o.env.gain.cancelScheduledValues(when); o.env.gain.setTargetAtTime(0, when, 0.015); o.src.stop(when + 0.08) } catch { /* already over */ }
	g.voices.delete(o)
}
