// ---- thick paint, lit and wet ----
// The ground, the strokes and the notes write a colour and a height. One lighting pass then lights that relief
// with a lamp, the playhead and the notes that are sounding. Positions are CSS pixels from the top left.
// The paint is alive: the ground is painted anew in every picture, strokes creep along their own bristles, and a small
// grid of ripples, stirred by notes, drums and the brush, bends all of it.
const GLSL = `#version 300 es
precision highp float; precision highp sampler2D;
uniform vec2 uSize; uniform float uScale;
vec2 spot() { return vec2(gl_FragCoord.x / uScale, uSize.y - gl_FragCoord.y / uScale); }
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) { // hash() at the four corners of the cell, sharing what they have in common
	vec2 i = floor(p), f = p - i; f = f * f * (3. - 2. * f); vec4 q = fract(vec4(i, i + 1.) * vec4(123.34, 456.21, 123.34, 456.21)), s = q * (q + 45.32), d = s.xzxz + s.yyww;
	d = fract((q.xzxz + d) * (q.yyww + d)); return mix(mix(d.x, d.y, f.x), mix(d.z, d.w, f.x), f.y); }
`
const PLACE = `vec2 corner() { return vec2(gl_VertexID & 1, gl_VertexID >> 1 & 1); }
vec4 place(vec2 p) { return vec4(p.x / uSize.x * 2. - 1., 1. - p.y / uSize.y * 2., 0, 1); }
`
// How the ripples bend the picture at a place: their slope, and how far the paint is dragged aside. The 'bend' pass works it out once per cell.
const PULL = `uniform sampler2D uPull; vec4 pull(vec2 q) { return textureLod(uPull, q, 0.); }
`
const SHADERS = {
	rect: [`uniform vec4 uRect; ${PLACE} void main() { gl_Position = place(uRect.xy + corner() * uRect.zw); }`],
	// The ground of one world, between the frayed edges of its panels, scored by bar lines and marked where the hidden tune sleeps.
	ground: ['rect', `uniform vec4 uGrid, uPanel; uniform vec2 uPitch; uniform sampler2D uMel; uniform vec3 uHi, uLo, uAcc, uInk; uniform float uGloss, uTime, uBeat;
layout(location=0) out vec4 o0; layout(location=1) out vec4 o1;
#define T uTime
#define B uBeat
float mel(float u) { float x = clamp(u / 32., 0., 1.) * 1023.; int i = int(x); return mix(texelFetch(uMel, ivec2(i, 0), 0).r, texelFetch(uMel, ivec2(min(i + 1, 1023), 0), 0).r, fract(x)); }
// Dabs of a brush: q runs across them, x along them. Returns how solid the paint is, which dab this is, and its bristles.
vec3 dab(float q, float x, float size, float seed) {
	float row = floor(q / size), f = q / size - row, len = size * (4.5 + 4. * hash(vec2(row, seed)));
	float c = x / len + hash(vec2(row + .5, seed + 3.)) * 9. + (noise(vec2(q * 1.2, seed + x / 90.)) - .5) * .34, g = fract(c), r = hash(vec2(floor(c), row) + seed);
	float b = noise(vec2(q * 1.1 + r * 40., x / 34.)), w = .5 - .3 * pow(abs(g * 2. - 1.), 5.); // each dab thins out where the brush lifts
	return vec3(smoothstep(0., .1, g) * smoothstep(1., .88, g) * smoothstep(w, w - .24, abs(f - .5)), r, b);
}
vec3 ring(float r, float a, float size, float seed, float spin) { // the same, laid in circles
	float row = floor(r / size), f = r / size - row, n = max(3., floor(6.2832 * (row + .5) / (3.2 + 2. * hash(vec2(row, seed)))));
	float c = a / 6.28319 * n + spin * T * 6. / (row + 2.) + hash(vec2(row, seed + 3.)) * n, g = fract(c), k = hash(vec2(mod(floor(c), n), row) + seed);
	float b = noise(vec2(r * 1.1 + k * 40., c * 2.)), w = .5 - .3 * pow(abs(g * 2. - 1.), 5.);
	return vec3(smoothstep(0., .1, g) * smoothstep(1., .88, g) * smoothstep(w, w - .24, abs(f - .5)), k, b);
}
void main() {
	vec2 p = spot(); float r = floor(p.y / uGrid.z), y = p.y - r * uGrid.z, side = min(p.x, uSize.x - p.x), rim = 99.;
	// The edge is where the big brush ran out: long bristles left and right, a soft wobble above and below.
	if (side < uPanel.x * 2.2 || y < uPanel.y + 9. || y > uGrid.z - uPanel.z - 9.) {
		float o = p.x < uSize.x * .5 ? 0. : 29., fray = uPanel.x * (.75 - 1.5 * noise(vec2(y * .34, r + 2. + o)) - .5 * noise(vec2(y * 1.3, r + 9. + o))), wob = min(uPanel.x, 5.) * (noise(vec2(p.x / 34., r * 5.)) * .8 + noise(vec2(p.x / 7., r * 3. + 1.)) * .3);
		rim = min(side - uPanel.x + fray, min(y - uPanel.y - wob + 1.5, uGrid.z - uPanel.z - wob + 1.5 - y));
	}
	if (uPanel.x > 0. && rim < 0. || p.x < 0. || y < uPanel.y - 2. || y > uGrid.z - uPanel.z + 2.) { o0 = o1 = vec4(0); return; }
	float u = r * uGrid.w + (p.x - uGrid.x) / uGrid.y, m = mel(u), pit = uPitch.y - (y - uPanel.y - uPanel.w) / uPitch.x, d = pit - m, tuneward = pit - m * 2.4;
	float wide = uSize.x - 2. * uPanel.x, K = uGrid.z - uPanel.y - uPanel.z, v = clamp((y - uPanel.y) / K, 0., 1.), U = clamp(K / 215., .45, 1.5), h = .5, own = 0.; vec2 P = vec2(p.x - uPanel.x + r * wide, y - uPanel.y); vec3 c = uHi;
	{ /*WORLD*/ }
	float k = mod(d + 6., 12.) - 6., path = exp(-k * k / 1.4); // the tune sleeps here, in every octave
	c = mix(c, uAcc, path * (.16 + .1 * noise(vec2(P.x / 30. - T, 3.)))); h += path * .6;
	float bx = abs(fract(u / 2. + .5) - .5) * 2. * uGrid.y, cut = 1. - smoothstep(.3, 1.1, bx);
	c *= 1. - .22 * cut; h -= .7 * cut;
	if (uPanel.x > 0.) h += 1.2 * (1. - smoothstep(0., 5., rim));
	o0 = vec4(clamp(c, 0., 1.), 1); o1 = vec4(h, uGloss, own, 1);
}`],
	// A stroke first becomes coordinates: how far across the brush, how far along, and which way it runs.
	// aEnds: where the segment starts along the stroke, then how far its box must reach beyond each end: 2 at the ends of the stroke, elsewhere just enough to fill the outside of the bend.
	reach: [`layout(location=0) in vec4 aSeg; layout(location=1) in vec3 aEnds; uniform float uR, uK; out vec2 vP; flat out vec4 vSeg; flat out vec3 vEnds; ${PLACE}
void main() { vec2 a = aSeg.xy, b = aSeg.zw, d = length(b - a) > 1e-4 ? normalize(b - a) : vec2(1, 0), n = vec2(-d.y, d.x), c = corner();
	vec2 e = min(aEnds.yz * uR + 1., uR), p = mix(a - d * e.x, b + d * e.y, c.x) + n * uR * (c.y * 2. - 1.); vP = p; vSeg = aSeg; vEnds = aEnds; gl_Position = place(p * vec2(uK, 1)); }`,
	`in vec2 vP; flat in vec4 vSeg; flat in vec3 vEnds; uniform float uR, uK; out vec4 o;
void main() { vec2 a = vSeg.xy, ba = vSeg.zw - a, pa = vP - a; float L = length(ba); vec2 d = L > 1e-4 ? ba / L : vec2(1, 0);
	float q = dot(pa, d), c = clamp(q, 0., L), far = length(pa - d * c), side = dot(pa, vec2(-d.y, d.x));
	if (far > uR) discard;
	bool past = (q < 0. && vEnds.y > 1.5) || (q > L && vEnds.z > 1.5);
	gl_FragDepth = far / uR; o = vec4(past ? side / uR : sign(side) * far / uR, vEnds.x + (past ? q : c), atan(d.y, d.x * uK), 1); }`],
	// Then bristles: streaks along it, ridges at its edges, gaps where the brush runs dry.
	body: ['rect', `uniform sampler2D uAt, uDry; uniform vec3 uC1, uC2; uniform float uR, uLen, uSeed, uLoad, uThick, uOn, uWay;
layout(location=0) out vec4 o0; layout(location=1) out vec4 o1; layout(location=2) out vec4 o2;
void main() {
	vec4 v = texelFetch(uAt, ivec2(gl_FragCoord.xy), 0); if (v.w < .5) discard;
	float s = v.y, t = v.x * (1. + (noise(vec2(s / 40. + uSeed, 3.)) - .5) * .2), y = t * uR;
	float b1 = noise(vec2(y * .2 + uSeed * 7., s / 150.)), b2 = noise(vec2(y * .62 + uSeed * 3., s / 80.)), b3 = noise(vec2(y * 1.7, s / 34. + uSeed)), b = b1 * .42 + b2 * .34 + b3 * .24;
	float edge = 1. - smoothstep(.8 + .14 * b2, .99, abs(t)), past = max(-s, s - uLen), end = uR * (.12 + .5 * b1 + .34 * b2);
	edge *= 1. - smoothstep(end - 1.5, end + 1.5, past);
	float dry = (1. - uLoad) + .2 * smoothstep(.35, 1.05, s / max(uLen, 1.)), a = edge * smoothstep(dry - .14, dry + .06, b + .02);
	a *= mix(1., texture(uDry, gl_FragCoord.xy / vec2(textureSize(uAt, 0))).a, uOn); // paint stays on the ground, so it frays where the ground does
	if (a < .004) discard;
	float ridge = .5 + .5 * smoothstep(.3, .9, abs(t)), h = 1.4 + uThick * (.25 + .9 * b) * ridge * edge + uThick * .5 * smoothstep(end * .1, end, past) * edge;
	vec3 c = mix(uC1, uC2, smoothstep(.5, .78, noise(vec2(y * .15 + 9. + uSeed, s / 210. + uSeed)) * .7 + b2 * .3) * .85) * (.78 + .44 * b);
	o0 = vec4(c, 1) * a; o1 = vec4(h, .85, 0, 1) * a; o2 = vec4(vec2(cos(v.z), sin(v.z)) * uWay * .5 + .5, 0, 1) * a;
}`],
	// The wet picture: ground and strokes, bent by ripples, with the bristles creeping forward.
	wet: ['rect', `uniform sampler2D uG0, uG1, uA, uB, uF; ${PULL}uniform vec4 uHead, uFinish; uniform float uPhase, uTime, uBend, uFree;
layout(location=0) out vec4 o0; layout(location=1) out vec4 o1;
void main() {
	vec2 p = spot(), px = 1. / vec2(textureSize(uA, 0)), uv = gl_FragCoord.xy * px, one = uScale * px; // one: a CSS pixel
	vec4 k = pull(uv); vec2 push = (k.ba + k.rg * uBend * 3.2) * uFree; float dx = uHead.x - p.x;
	push.y += uFree * uHead.w * step(uHead.y, p.y) * step(p.y, uHead.z) * step(0., dx) * 2.6 * sin(dx * .22) * exp(-dx / 50.); // like strings, just plucked by the playhead
	vec4 g0 = texture(uG0, uv + push * .7 * one), g1 = texture(uG1, uv + push * .7 * one), a = vec4(0), b = vec4(0);
	vec2 q = uv + (push + (vec2(noise(p / 38. + uTime * .3), noise(p / 38. + 40. - uTime * .26)) - .5) * 4. * uFree) * one; vec4 f = texture(uF, q);
	if (f.a > .004) {
		// Two copies slide along the stroke, half a turn apart, and hand over to each other, so it creeps without end.
		vec2 way = (f.rg / f.a * 2. - 1.) * vec2(1, -1) * 34. * uFree * one; float k = fract(uPhase + noise(p / 70.) * .8), o = fract(k + .5), w = abs(2. * k - 1.);
		vec2 s = q - way * (k - .5), t = q - way * (o - .5); a = mix(texture(uA, s), texture(uA, t), w); b = mix(texture(uB, s), texture(uB, t), w);
		if (uFinish.x > 0.) { float cap = a.a * smoothstep(.6, .1, texture(uA, q + vec2(0, 2.5 + 4. * noise(vec2(p.x / 9., 1.))) * one).a); a.rgb = mix(a.rgb, vec3(.92, .96, 1) * a.a, cap); b.r += cap * 2.4; }
		if (uFinish.y > 0.) { float j = sin((p.x * .85 + p.y * .6) * 1.9); a.rgb *= .88 + .2 * j; b.r += j * .8 * a.a; }
		if (uFinish.z > 0.) { float m = noise(p / vec2(24, 9) + vec2(-uTime * .5, 7.)), e = smoothstep(.1, 0., abs(m - .5)) * a.a * (1. - .8 * smoothstep(.45, .75, dot(a.rgb, vec3(.3, .55, .15)))); a.rgb = mix(a.rgb * .66, a.rgb * 1.45 + vec3(.22, .1, 0) * a.a, e); b.b += e * 1.1; b.r -= e * 1.2; }
		if (uFinish.w > 0.) { float i = min(min(texture(uA, q + vec2(0, 2.6) * one).a, texture(uA, q - vec2(0, 2.6) * one).a), min(texture(uA, q + vec2(2.6, 0) * one).a, texture(uA, q - vec2(2.6, 0) * one).a)), e = a.a * smoothstep(.75, .2, i); a.rgb = mix(a.rgb, vec3(1, .8, .32) * a.a, e * .9); b.r += e * 1.6; }
	}
	o0 = a + g0 * (1. - a.a); o1 = b + g1 * (1. - b.a);
}`],
	// One step of the ripples: r height, g speed, b and a how far the paint is dragged aside.
	ripple: ['rect', `uniform sampler2D uSim; uniform vec4 uGrid, uPanel; uniform vec2 uWave; out vec4 o;
void main() {
	ivec2 i = ivec2(gl_FragCoord.xy), m = textureSize(uSim, 0) - 1; vec4 s = texelFetch(uSim, i, 0), n = texelFetch(uSim, min(i + ivec2(0, 1), m), 0), e = texelFetch(uSim, min(i + ivec2(1, 0), m), 0), z = texelFetch(uSim, max(i - ivec2(0, 1), ivec2(0)), 0), w = texelFetch(uSim, max(i - ivec2(1, 0), ivec2(0)), 0), l = n + e + z + w;
	s.g = (s.g + (l.r - 4. * s.r) * uWave.x) * uWave.y; s.r = (s.r + s.g) * .998; s.ba = mix(s.ba, l.ba * .25, .16) * .955;
	vec2 p = spot(); float y = p.y - floor(p.y / uGrid.z) * uGrid.z; o = clamp(s * smoothstep(-2., 9., min(min(p.x, uSize.x - p.x) - uPanel.x, min(y - uPanel.y, uGrid.z - uPanel.z - y))), -30., 30.);
}`],
	bend: ['rect', `uniform sampler2D uSim; out vec4 o;
void main() { ivec2 i = ivec2(gl_FragCoord.xy), m = textureSize(uSim, 0) - 1; o = vec4(texelFetch(uSim, min(i + ivec2(1, 0), m), 0).r - texelFetch(uSim, max(i - ivec2(1, 0), ivec2(0)), 0).r, texelFetch(uSim, min(i + ivec2(0, 1), m), 0).r - texelFetch(uSim, max(i - ivec2(0, 1), ivec2(0)), 0).r, texelFetch(uSim, i, 0).ba); }`],
	poke: [`layout(location=0) in vec4 aBox; layout(location=1) in vec4 aCol; out vec2 vP; flat out vec4 vC; ${PLACE}
void main() { vP = corner() * 2. - 1.; vC = aCol; gl_Position = place(aBox.xy + vP * aBox.zw); }`,
	`in vec2 vP; flat in vec4 vC; out vec4 o; void main() { float d = dot(vP, vP); if (d > 1.) discard; o = vC * (1. - d) * (1. - d); }`],
	// Notes, creatures, sparks and halos are all little shapes with a distance to their edge.
	mark: [`layout(location=0) in vec4 aBox; layout(location=1) in vec4 aKind; layout(location=2) in vec4 aCol; layout(location=3) in vec4 aBed; uniform float uPad, uTime, uBend, uFree; uniform vec4 uHead; ${PULL}
out vec2 vP; flat out vec2 vB; flat out vec4 vKind, vCol, vBed; ${PLACE}
void main() {
	float dx = aBox.x - aBox.z - uHead.x, near = uFree * uHead.w * step(uHead.y, aBox.y) * step(aBox.y, uHead.z) * exp(-dx * dx / 700.); // notes stir as the playhead comes
	vec2 size = aBox.zw * aKind.z * vec2(1., 1. + .3 * near), e = size + uPad + aBed.w, p = (corner() * 2. - 1.) * e; float c = cos(aKind.x), s = sin(aKind.x);
	vP = p; vB = size; vKind = aKind; vCol = aCol; vBed = aBed; vec2 q = aBox.xy + vec2(p.x * c - p.y * s, p.x * s + p.y * c), at = vec2(q.x, uSize.y - aBox.y) / uSize; vec4 k = pull(at);
	q += uFree * (vec2(-1, 1) * (k.ba * .8 + k.rg * uBend * 2.4) + vec2(0, .9 * sin(uTime * 1.6 + q.x * .04)));
	gl_Position = place(q); }`,
	`in vec2 vP; flat in vec2 vB; flat in vec4 vKind, vCol, vBed; uniform int uMode; uniform float uSolid, uOwn;
layout(location=0) out vec4 o0; layout(location=1) out vec4 o1;
float box(vec2 p, vec2 b, vec4 r) { r.xy = p.x > 0. ? r.xy : r.zw; r.x = p.y > 0. ? r.x : r.y; vec2 q = abs(p) - b + r.x; return min(max(q.x, q.y), 0.) + length(max(q, 0.)) - r.x; }
float gem(vec2 p, vec2 b) { p = abs(p); return (p.x / b.x + p.y / b.y - 1.) * b.x * b.y / length(b); }
float oval(vec2 p, vec2 b) { return (length(p / b) - 1.) * min(b.x, b.y); }
float line(vec2 p, vec2 a, vec2 b) { vec2 q = p - a, d = b - a; return length(q - d * clamp(dot(q, d) / dot(d, d), 0., 1.)); }
float shape(vec2 p, vec2 b, int k, float e) {
	float r = min(b.x, b.y);
	if (k == 0) return box(p, b, vec4(r));
	if (k == 1) return gem(p, b);
	if (k == 2) { float w = r * .3; return abs(box(p, b - w, vec4(r - w))) - w; }
	if (k == 3) { float x = p.x / b.x, e = b.y * (1. - x * x); return max((abs(p.y) - e) / sqrt(1. + 4. * b.y * b.y * x * x / (b.x * b.x)), abs(p.x) - b.x); }
	if (k == 4) { p.x += p.y * .5; return box(p, b - vec2(b.y * .5, 0), vec4(1)); }
	if (k == 5) return box(p, b, vec4(1.2));
	if (k == 6) return length(p) - r;
	if (k == 7) return max(-p.x - b.x, dot(vec2(abs(p.y), p.x) - vec2(0, b.x), normalize(vec2(2. * b.x, b.y))));
	if (k == 8) { r = min(b.x, b.y * 1.6); return box(p, b, vec4(1., r, 1., r)); }
	if (k == 9) { r *= .3; return box(p, b, vec4(r, r * 3., r * 3., r)); }
	if (k == 10) return abs(length(p) - r * .72) - r * .24;
	if (k == 11) { float a = atan(p.y, p.x), n = 0.7853982; a = mod(a + n * .5, n) - n * .5; vec2 q = length(p) * vec2(cos(a), sin(a)); return max(abs(q.y) - r * .1, q.x - r); }
	if (k == 12) return max(length(p) - r, -p.y);
	if (k == 13) { float x = p.x / b.x; return max(oval(p, b * vec2(1., .72 - .3 * x)), .45 * r - length(p - vec2(b.x * 1.12, 0))); } // petal, with its notch
	if (k == 14) { float t = clamp(.5 - p.y / b.y * .5, 0., 1.); p.x -= e * b.x * 1.4 * t * t; return max((abs(p.x) - b.x * 2.6 * sqrt(t) * (1. - t)) * .75, abs(p.y) - b.y); } // flame
	if (k == 15) { float a = atan(p.y, p.x), n = 1.0471976, l = length(p); a = mod(a + n * .5, n) - n * .5; vec2 q = l * vec2(cos(a), abs(sin(a))); float w = max(.45, r * .09); return min(line(q, vec2(0), vec2(r, 0)), line(q, vec2(r * .5, 0), vec2(r * .82, r * .3))) - w; } // snowflake
	if (k == 16) { p.x = abs(p.x); return length(vec2(p.x, abs(p.y) + (b.x * b.x - b.y * b.y) / (2. * b.y))) - (b.x * b.x + b.y * b.y) / (2. * b.y); } // eye
	if (k == 17) { p.y += e * b.y * .35 * smoothstep(b.x * .4, -b.x, p.x); float body = oval(p - vec2(b.x * .22, 0), vec2(b.x * .72, b.y)), t = max(abs(p.y) - (-p.x - b.x * .38) * .75, abs(p.x + b.x * .72) - b.x * .28); return min(body, t); } // fish
	if (k == 18) { p = abs(p); return (sqrt(p.x / r) + sqrt(p.y / r) - 1.) * r * .45; } // glint
	if (k == 19) { float x = abs(p.x) / b.x; return abs(p.y - b.y * (e * (.1 - .75 * x) + .5 * x * x - .1)) - b.y * .3 * (1.05 - x); } // bird
	if (k == 20) { float f = .25 + .75 * e; vec2 q = vec2(abs(p.x) / f, p.y); return min(min(oval(q - vec2(b.x * .52, -b.y * .3), b * vec2(.5, .52)), oval(q - vec2(b.x * .42, b.y * .42), b * vec2(.38, .42))) * f, line(p, vec2(0, -b.y * .55), vec2(0, b.y * .6)) - b.x * .1); } // butterfly
	return length(p) - r;
}
void main() {
	int k = int(vKind.y); float d = shape(vP, vB, k, vKind.w), px = .7 / uScale;
	if (uMode == 0) { // into the paint
		float a = 1. - smoothstep(-px, px, d - vBed.w), core = 1. - smoothstep(-px, px, d); if (a < .004) discard;
		float r = max(1.5, min(vB.x, vB.y)), f = clamp(-d / r, 0., 1.), dome = sqrt(1. - (1. - f) * (1. - f));
		vec3 c = mix(vBed.rgb, vCol.rgb * (.9 + .16 * f), core); a *= vCol.a;
		if (k == 16) c = mix(vec3(.03, .01, .01), c, smoothstep(vB.x * .3, vB.x * .42, length((vP - vec2(vKind.w * vB.x * .45, 0)) * vec2(1.7, 1.)))); // pupil
		if (k == 17) c = mix(c, vec3(1), .5 * smoothstep(0., vB.y, vP.y) * core);
		o0 = vec4(c, 1) * a; o1 = vec4(3.4 + core * dome * min(r, 4.) * .6, mix(.4, 1.6, core), core * uOwn, 1) * a;
	} else { // onto the screen: a sounding note, or a spark
		float e = vKind.w, a = uMode == 1 ? (1. - smoothstep(-px, px, d)) + .55 * exp(-max(d, 0.) / 3.2) : exp(-dot(vP / vB, vP / vB) * 2.6);
		o0 = vec4(vCol.rgb * a * e, a * e * uSolid);
	}
}`],
	glow: [`layout(location=0) in vec4 aBox; layout(location=1) in vec4 aCol; out vec2 vP; flat out vec3 vC; ${PLACE}
void main() { vP = corner() * 2. - 1.; vC = aCol.rgb * aCol.a; gl_Position = place(aBox.xy + vP * aBox.zw); }`,
	`in vec2 vP; flat in vec3 vC; out vec4 o; void main() { float d = dot(vP, vP); if (d > 1.) discard; float f = 1. - d; o = vec4(vC * f * f * f, 1); }`],
	light: ['rect', `uniform sampler2D uA, uB, uGlow; ${PULL}uniform vec4 uHead, uGrid, uPanel; uniform vec3 uHeadC, uLamp; uniform float uAmb, uNight, uFrame, uBend, uFree; out vec4 o;
float lum(vec3 c) { return dot(c, vec3(.3, .55, .15)); }
float h(ivec2 i) { return texelFetch(uB, i, 0).r; }
void main() {
	ivec2 i = ivec2(gl_FragCoord.xy); vec4 a = texelFetch(uA, i, 0); vec2 p = spot(), uv = gl_FragCoord.xy / uScale / uSize, e = 7. / uSize;
	vec3 g = texture(uGlow, uv).rgb;
	float r = floor(p.y / uGrid.z), y = p.y - r * uGrid.z; vec2 lo = vec2(uPanel.x, uPanel.y), hi = vec2(uSize.x - uPanel.x, uGrid.z - uPanel.z);
	if (a.a < .004) { // the wall: a soft shadow under the panel, and light spilling out of it
		if (uFrame < .5) { o = vec4(0); return; }
		vec2 q = max(max(lo - vec2(p.x, y - 3.), vec2(p.x, y - 3.) - hi), 0.); float s = exp(-dot(q, q) / 40.) * mix(.2, .55, uNight);
		vec3 c = pow(g * .16 * uNight, vec3(.55)); o = vec4(c * .5, s); return;
	}
	float gx = (h(i + ivec2(1, 0)) - h(i - ivec2(1, 0))) * .5 * uScale, gy = (h(i + ivec2(0, 1)) - h(i - ivec2(0, 1))) * .5 * uScale, shine = texelFetch(uB, i, 0).g, own = texelFetch(uB, i, 0).b;
	vec2 w = pull(uv).rg * uBend * uFree * .16; gx += w.x; gy += w.y; // ripples catch the light too
	vec3 n = normalize(vec3(-gx, -gy, 1.25)), c = pow(a.rgb / a.a, vec3(2.2));
	vec3 L = normalize(vec3(-.55, .62, .72)), lit = c * uAmb * (.34 + .66 * max(dot(n, L), 0.) / L.z) * uLamp;
	lit += uLamp * uAmb * shine * (.3 * pow(max(dot(n, normalize(L + vec3(0, 0, 1))), 0.), 46.) );
	lit += c * own; // notes keep a little light of their own when the house goes dark
	float row = step(uHead.y, p.y) * step(p.y, uHead.z), dx = uHead.x - p.x, f = uHead.w * row * (exp(-abs(dx) / 60.) + .35 * exp(-abs(dx) / 260.));
	if (f > .002) { vec3 H = normalize(vec3(dx, 14., 34.)); lit += c * uHeadC * f * max(dot(n, H), 0.) * 1.9 + uHeadC * f * shine * .5 * pow(max(dot(n, normalize(H + vec3(0, 0, 1))), 0.), 22.); }
	float G = lum(g);
	if (G > .002) {
		vec2 to = vec2(lum(texture(uGlow, uv + vec2(e.x, 0)).rgb) - lum(texture(uGlow, uv - vec2(e.x, 0)).rgb), lum(texture(uGlow, uv + vec2(0, e.y)).rgb) - lum(texture(uGlow, uv - vec2(0, e.y)).rgb)) / (G + .03);
		vec3 T = normalize(vec3(to * 1.5, .8)); lit += (c * 1.5 + .025) * g * (.25 + 1.1 * max(dot(n, T), 0.)) + g * shine * .5 * pow(max(dot(n, normalize(T + vec3(0, 0, 1))), 0.), 20.);
	}
	if (uFrame > .5) { vec2 m = min(vec2(p.x, y) - lo, hi - vec2(p.x, y)); float d = min(m.x, m.y); lit *= .82 + .18 * smoothstep(0., 26., d); }
	lit = lit / (1. + max(lit - .55, 0.) * .62);
	o = vec4(pow(lit, vec3(1. / 2.2)) * a.a, a.a);
}`]
}

function makePainter(canvas) {
	const gl = canvas.getContext('webgl2', { antialias: false, powerPreference: 'high-performance' })
	if (!gl || !(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'))) return null
	const programs = {}, parallel = gl.getExtension('KHR_parallel_shader_compile')
	function build(name, v, f) { // only starts the work, so the browser can do all of them side by side while the page goes on
		const p = gl.createProgram(), parts = [[gl.VERTEX_SHADER, v === 'rect' ? SHADERS.rect[0] : v], [gl.FRAGMENT_SHADER, f]].map(([kind, src]) => {
			const s = gl.createShader(kind); gl.shaderSource(s, GLSL.replace(/vec2 spot[^\n]*\n/, (m) => (kind === gl.VERTEX_SHADER ? '' : m)) + src); gl.compileShader(s); gl.attachShader(p, s); return s
		})
		gl.linkProgram(p); programs[name] = { p, parts }
	}
	function finish(name) { // waits until it is done, and finds its uniforms
		const { p, parts } = programs[name], set = {}; let unit = 0
		if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(name + ': ' + [...parts.map((s) => gl.getShaderInfoLog(s)), gl.getProgramInfoLog(p)].join(' '))
		for (let i = 0; i < (gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) || 0); i++) {
			const a = gl.getActiveUniform(p, i), l = gl.getUniformLocation(p, a.name)
			if (a.type === gl.SAMPLER_2D) { const k = unit++; gl.useProgram(p); gl.uniform1i(l, k); set[a.name] = (t) => { gl.activeTexture(gl.TEXTURE0 + k); gl.bindTexture(gl.TEXTURE_2D, t) } }
			else set[a.name] = { [gl.FLOAT]: (x) => gl.uniform1f(l, x), [gl.INT]: (x) => gl.uniform1i(l, x), [gl.FLOAT_VEC2]: (x) => gl.uniform2fv(l, x), [gl.FLOAT_VEC3]: (x) => gl.uniform3fv(l, x), [gl.FLOAT_VEC4]: (x) => gl.uniform4fv(l, x) }[a.type]
		}
		programs[name].set = set
	}
	for (const name in SHADERS) if (SHADERS[name].length > 1 && name !== 'ground') build(name, ...SHADERS[name])
	const basic = Object.keys(programs), use = (name, values) => { if (!programs[name].set) finish(name); const { p, set } = programs[name]; gl.useProgram(p); for (const k in values) set[k]?.(values[k]) }
	const texture = (w, h, format, smooth) => {
		const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, format, w, h)
		for (const [k, x] of [[gl.TEXTURE_MIN_FILTER, smooth ? gl.LINEAR : gl.NEAREST], [gl.TEXTURE_MAG_FILTER, smooth ? gl.LINEAR : gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, x)
		return t
	}
	function target(w, h, formats, depth, smooth = true) {
		const fb = gl.createFramebuffer(), t = formats.map((f) => texture(w, h, f, smooth)); gl.bindFramebuffer(gl.FRAMEBUFFER, fb)
		t.forEach((x, i) => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, x, 0)); gl.drawBuffers(t.map((_, i) => gl.COLOR_ATTACHMENT0 + i))
		let rb = null
		if (depth) { rb = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, rb); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb) }
		gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT)
		return { fb, t, w, h, free() { gl.deleteFramebuffer(fb); t.forEach((x) => gl.deleteTexture(x)); if (rb) gl.deleteRenderbuffer(rb) } }
	}
	const plain = gl.createVertexArray()
	// Every little shape is four corners with the same numbers. One draw call for all of them is many times quicker than one instance each.
	const order = gl.createBuffer(); let room = 0
	const shapes = (...sizes) => { // one vertex array per kind of shape
		const vao = gl.createVertexArray(), b = gl.createBuffer(), n = sizes.reduce((x, y) => x + y); let at = 0, was = null
		gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, order)
		sizes.forEach((k, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, k, gl.FLOAT, false, n * 4, at); at += k * 4 })
		return (list) => {
			const many = list.length / n; gl.bindVertexArray(vao)
			if (many > room) { room = many * 2; gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, Uint32Array.from({ length: room * 6 }, (_, i) => ((i / 6) | 0) * 4 + [0, 1, 2, 2, 1, 3][i % 6]), gl.STATIC_DRAW) }
			if (list !== was) { const all = new Float32Array(list.length * 4); for (let i = 0, k = 0; i < list.length; i += n) for (let c = 0; c < 4; c++) for (let j = 0; j < n; j++) all[k++] = list[i + j]; gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, all, gl.DYNAMIC_DRAW); was = list }
			gl.drawElements(gl.TRIANGLES, many * 6, gl.UNSIGNED_INT, 0)
		}
	}
	const segments = shapes(4, 3), marks = shapes(4, 4, 4, 4), kept = shapes(4, 4, 4, 4), lights = shapes(4, 4)
	const rect = () => { gl.bindVertexArray(plain); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4) }
	const mel = texture(1024, 1, gl.R32F), calm = target(1, 1, [gl.RGBA16F])
	const groundFor = (world) => { const name = 'ground-' + world; if (!programs[name]) build(name, 'rect', SHADERS.ground[1].replace('/*WORLD*/', () => WORLDS[world].ground)); return name }

	// A view is one picture with its own buffers: the big page, which moves, or a thumbnail, which does not.
	function view(w, h, scale, moves) {
		const pw = Math.max(2, Math.round(w * scale)), ph = Math.max(2, Math.round(h * scale)), paint = [gl.RGBA8, gl.RGBA16F], strokes = [...paint, gl.RGBA8], part = (n, d, f, depth) => target(Math.ceil(n / d), Math.ceil(ph / d), f, depth), soft = moves ? 1.5 : 1
		const layers = { ground: part(pw, soft, paint), base: part(pw, 1, strokes), top: part(pw, 1, paint), at: part(pw, 1, [gl.RGBA16F], true), glow: part(pw, 4 * Math.max(1, scale / 2), [gl.RGBA16F]) }
		if (moves) { layers.wet = part(pw, 1, strokes); for (const k of ['sim', 'sim2', 'pull']) layers[k] = target(Math.ceil(w / 4), Math.ceil(h / 4), [gl.RGBA16F]) } else layers.out = part(pw, 1, [gl.RGBA8])
		const all = { uSize: [w, h], uScale: scale }, pull = { uPull: (moves ? layers.pull : calm).t[0] }
		const onto = (name, blend) => { const L = layers[name]; gl.bindFramebuffer(gl.FRAMEBUFFER, L ? L.fb : null); gl.viewport(0, 0, L ? L.w : pw, L ? L.h : ph); gl.disable(gl.DEPTH_TEST); if (blend) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, blend === 'add' ? gl.ONE : gl.ONE_MINUS_SRC_ALPHA) } else gl.disable(gl.BLEND) }
		const wipe = (name) => { onto(name); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT) }
		const clip = (r) => { gl.enable(gl.SCISSOR_TEST); const x0 = Math.floor(r[0] * scale), y0 = Math.floor((h - r[1] - r[3]) * scale); gl.scissor(Math.max(0, x0), Math.max(0, y0), Math.max(0, Math.ceil((r[0] + r[2]) * scale) - Math.max(0, x0)), Math.max(0, Math.ceil((h - r[1]) * scale) - Math.max(0, y0))) }
		let on = 0
		return {
			w, h, scale, pw, ph, layers, wipe,
			free() { for (const k in layers) layers[k].free() },
			ground(world, look) {
				on = look ? 1 : 0; if (!look) return wipe('ground')
				const name = groundFor(world); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, mel); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 1024, 1, gl.RED, gl.FLOAT, look.mel)
				onto('ground'); use(name, { ...all, uScale: layers.ground.w / w, uRect: [0, 0, w, h], ...look, uMel: mel }); rect()
			},
			copy(from, to) { gl.bindFramebuffer(gl.READ_FRAMEBUFFER, layers[from].fb); gl.activeTexture(gl.TEXTURE0); layers[to].t.forEach((t, i) => { gl.readBuffer(gl.COLOR_ATTACHMENT0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.copyTexSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 0, 0, pw, ph) }) },
			// path in pixels; r the brush's reach up and down, k its reach sideways as a share of that
			stroke(to, path, r, k, look, within) {
				const list = []; let s = 0, was = null
				for (let i = 1; i < path.length; i++) { const [ax, ay] = path[i - 1], [bx, by] = path[i], dx = (bx - ax) / k, dy = by - ay, L = Math.hypot(dx, dy); if (L < 0.01 && path.length > 2) continue
					const turn = !was ? 2 : dx * was[0] + dy * was[1] > 0 ? Math.abs(dx * was[1] - dy * was[0]) / (L * was[2]) : 1; if (was) list[list.length - 1] = turn
					list.push(ax / k, ay, bx / k, by, s, turn, 2); s += L; was = [dx, dy, L]
				}
				if (!list.length) return
				const xs = path.map((p) => p[0]), ys = path.map((p) => p[1]), x0 = Math.max(within[0], Math.min(...xs) - r * k), y0 = Math.max(within[1], Math.min(...ys) - r), x1 = Math.min(within[0] + within[2], Math.max(...xs) + r * k), y1 = Math.min(within[1] + within[3], Math.max(...ys) + r)
				if (x1 <= x0 || y1 <= y0) return
				const area = [x0, y0, x1 - x0, y1 - y0]
				onto('at'); clip(area); gl.enable(gl.DEPTH_TEST); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
				use('reach', { ...all, uR: r, uK: k }); segments(list)
				onto(to, 'over'); use('body', { ...all, uRect: area, uAt: layers.at.t[0], uDry: layers.ground.t[0], uOn: on, uR: r, uLen: s, uSeed: look.seed, uC1: look.c1, uC2: look.c2, uLoad: look.load, uThick: clamp(r * 0.36, 2.4, 6.5), uWay: path[path.length - 1][0] < path[0][0] ? -1 : 1 }); rect()
				gl.disable(gl.SCISSOR_TEST)
			},
			ripple(look, pokes, steps) { // new knocks, then the water carries them on
				if (pokes.length) { onto('sim', 'add'); use('poke', all); lights(pokes) }
				for (let i = 0; i < steps; i++) { onto('sim2'); use('ripple', { ...all, uScale: layers.sim.w / w, uRect: [0, 0, w, h], uSim: layers.sim.t[0], ...look }); rect(); [layers.sim, layers.sim2] = [layers.sim2, layers.sim] }
				if (pokes.length || steps) { onto('pull'); use('bend', { ...all, uRect: [0, 0, w, h], uSim: layers.sim.t[0] }); rect() }
			},
			wet(from, look) { const g = layers.ground.t, a = layers[from].t; onto('top'); use('wet', { ...all, ...pull, uRect: [0, 0, w, h], uG0: g[0], uG1: g[1], uA: a[0], uB: a[1], uF: a[2], ...look }); rect() },
			marks(list, look) { if (!list.length) return; onto('top', 'over'); use('mark', { ...all, ...pull, uPad: 1.5, uMode: 0, uSolid: 1, uOwn: 0.5, ...look }); (list instanceof Float32Array ? kept : marks)(list) }, // notes that stay put come as a Float32Array and are sent only once
			light(look, glow = []) {
				wipe('glow'); if (glow.length) { onto('glow', 'add'); use('glow', all); lights(glow) }
				wipe(moves ? null : 'out')
				use('light', { ...all, ...pull, uRect: [0, 0, w, h], uA: layers.top.t[0], uB: layers.top.t[1], uGlow: layers.glow.t[0], ...look }); rect()
			},
			show(x, y) { gl.bindFramebuffer(gl.READ_FRAMEBUFFER, layers.out.fb); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, null); gl.blitFramebuffer(0, 0, pw, ph, x, y, x + pw, y + ph, gl.COLOR_BUFFER_BIT, gl.NEAREST) }, // puts a small picture somewhere on the big canvas
			shine(list, sparks, night, look) { for (const [L, m] of [[list, 1], [sparks, 2]]) if (L.length) { onto(null, night ? 'add' : 'over'); use('mark', { ...all, ...pull, ...look, uFree: m === 1 ? look.uFree : 0, uPad: m === 1 ? 9 : 0, uMode: m, uSolid: night ? 0 : 1 }); marks(L) } }
		}
	}
	// Can this world be painted without waiting? The first question starts its ground. Throws when the graphics cannot do it.
	const ready = (world) => { const all = [...basic, groundFor(world)].filter((n) => !programs[n].set); if (parallel && !all.every((n) => gl.getProgramParameter(programs[n].p, parallel.COMPLETION_STATUS_KHR))) return false; all.forEach(finish); return true }
	return { gl, view, ready }
}
