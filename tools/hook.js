// Added to dist/test.html only: the page's insides, for the tools that film it and measure it.
window.T = {
	STARTS, SONGS, WORLDS, song, load, makeSong, compile, lanesOf, drawStart, compose, swingTime, breathe, pulseAt, touch, stepBack, sound, makeGraph, showPlay,
	get G() { return G }, get pulse() { return pulse }, beatNow, get strokes() { return strokes }, get flashes() { return flashes }, get playing() { return playing }, get ctx() { return g.ctx },
	set quality(q) { quality = q; pinned = true; layout() },
	shut() { window.requestAnimationFrame = () => 0 }, step(now) { frame(now) },
	rig(o) { if ('g' in o) g = o.g; if ('playing' in o) playing = o.playing; if ('marks' in o) marks = o.marks; if ('flashes' in o) flashes = o.flashes; if ('last' in o) last = o.last },
	startVersion(d) { startedByHand = true; start(d); pause() }
}
