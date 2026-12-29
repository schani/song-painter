// ---- a world for every song ----
// Each has four colours by night and by day (far, near, accent, second accent), a living ground, a finish for the strokes,
// a way the wet paint ripples, and small creatures that live in it. Ode to Joy keeps the skies of its moods.
// The ground code gets P (pixels from the panel's corner, running on from row to row), v (0 at the top, 1 at the bottom), K (panel height),
// U (how big details are), T (time, which runs faster while music plays) and B (the last drum beat, fading), and sets c, h and own (light of its own).
// finish: snow on top, stitches, molten cracks, a gold rim. wave: speed, staying power, how far it bends the picture.
const WORLDS = {
	ode: {
		wave: [0.3, 0.984, 1], life: { shape: 19, many: 9, size: [7, 11], move: 'fly', tint: [2, 3] },
		ground: `float warp = (noise(P / vec2(170, 80) + T * .02) - .5) * 46. + (noise(P / vec2(70, 38) + 5.) - .5) * 16., x = P.x - T * 11.;
	float q = tuneward * uPitch.x + warp + 400. + 2.5 * sin(P.x / 70. + T * .7);
	vec3 a = dab(q, x, 8., 1.), b = dab(q * .97 + 31., x * 1.02 + 77., 12., 8.);
	float over = step(.52, b.y) * b.x, climb = clamp(v + (noise(P / vec2(120, 60) + 9.) - .5) * .45, 0., 1.);
	c = mix(uHi, uLo, smoothstep(.05, .95, climb)) * (.8 + .3 * a.y + .3 * (a.z - .5));
	c = mix(c, mix(uHi, uLo, smoothstep(.2, .8, climb + (b.y - .75) * 1.6)) * (1. + .5 * (b.z - .3)), over * .85);
	c = mix(c, uAcc, over * smoothstep(.86, .9, b.y) * .6);
	vec2 s = P - vec2((floor(P.x / wide) + .5) * wide, K * 1.25); float ray = smoothstep(.4, .75, noise(vec2(atan(s.x, -s.y) * 9. + T * .06, T * .05))) * exp(-length(s) / (K * 1.5));
	c = mix(c, uAcc, ray * (.5 + .4 * B) * (.6 + .6 * a.z));
	h = (.4 + .6 * a.x) * (.3 + a.z) * 1.5 + over * (.6 + b.z) * 1.3;`
	},
	star: {
		night: '#0a1a4c #17487c #ffd146 #8cc3ee', day: '#6fa6e2 #bfdaf2 #ffc93a #3568b4', wave: [0.26, 0.986, 1.1], life: { shape: 18, many: 26, size: [2.5, 7], move: 'twinkle', tint: [2, 3], glow: 0.9 },
		ground: `float w = 215. * U, i0 = floor(P.x / w), near = 9., R = 1., k0 = 0.; vec2 at = vec2(0);
	for (float i = -1.; i < 2.; i++) { float k = hash(vec2(i0 + i, 3.)), rr = U * (30. + 58. * k * k); vec2 o = vec2((i0 + i + .22 + .56 * hash(vec2(i0 + i, 7.))) * w, K * (.16 + .62 * hash(vec2(i0 + i, 5.)))); float e = length(P - o) / rr; if (e < near) { near = e; R = rr; at = o; k0 = k; } }
	vec2 s = P - at; float r = length(s), an = atan(s.y, s.x), size = max(5., 7.5 * U), pull = exp(-near * near * .35);
	float q = P.y + 24. * U * sin(P.x / (120. * U) + .5 * sin(T * .11)) + (noise(P / (90. * U)) - .5) * 40. * U + s.y * pull * .8 + 400.;
	vec3 a = dab(q, P.x - T * 14., size, 2.), g = ring(r + an / 6.2832 * size * step(.6, k0) * 2., an, size, k0 * 40., .5 + k0);
	c = mix(uHi, uLo, clamp(.2 + .55 * v + (a.y - .5) * .9, 0., 1.)) * (.78 + .5 * a.z); c = mix(c, uInk, step(.86, a.y) * a.x * .5);
	h = (.4 + .7 * a.x) * (.3 + a.z) * 1.6;
	float halo = smoothstep(1.15, .75, near + (g.y - .5) * .5), core = exp(-near * near * 14.) * (1. + .35 * B);
	vec3 hc = mix(mix(uAcc, uInk, smoothstep(.15, .7, near + (g.y - .5) * .4)), c, smoothstep(.55, 1.05, near)) * (.75 + .5 * g.z);
	c = mix(c, hc, halo * (.35 + .65 * g.x)); c = mix(c, uAcc * 1.1, clamp(core * 1.5, 0., 1.)); h = mix(h, (.4 + .8 * g.x) * (.4 + g.z) * 1.9, halo); own = core * .8 + halo * .07 * g.x;`
	},
	green: {
		night: '#12362a #2f5f22 #f0c955 #e0657f', day: '#c6e2c8 #86bd62 #f4c53a #dc4f74', wave: [0.24, 0.976, 1], life: { shape: 20, many: 10, size: [6, 10], move: 'flutter', tint: [2, 3] },
		ground: `float wind = (noise(vec2(P.x / 130. - T * .55, 2.)) - .5) * 2., sway = wind * 26. * U * (1. - v) * (1. + .5 * B), size = max(4., 6. * U);
	vec3 a = dab(P.x + sway + 6. * sin(P.y / 40.) + 300., P.y * .8 + 200., size, 3.), b = dab(P.x + sway * 1.5 + P.y * .16 + 900., P.y, size * 1.5, 9.);
	float over = step(.45, b.y) * b.x; c = mix(uHi, uLo, clamp(v * .9 + (a.y - .5) * .8, 0., 1.)) * (.7 + .3 * a.y + .4 * a.z);
	c = mix(c, mix(uLo, uAcc, .12 + .3 * b.z) * (.75 + .6 * b.z), over * .75 * smoothstep(0., .5, v + .25)); h = (.3 + .7 * a.x) * (.3 + a.z) * 1.5 + over * (.5 + b.z) * 1.2;
	float w = 47. * U; vec2 id = floor(P / w); 
	for (float j = 0.; j < 4.; j++) { vec2 n = id + vec2(mod(j, 2.), floor(j / 2.)) - step(fract(P / w), vec2(.5)); float k = hash(n + 11.); if (k > .5) continue;
		vec2 o = (n + .5 + .5 * (vec2(hash(n + 3.), hash(n + 5.)) - .5)) * w; o.x -= wind * 9. * U * (1. - o.y / K); if (o.y < 9. * U || o.y > K - 6. * U) continue;
		vec2 s = P - o; float an = atan(s.y, s.x) + k * 20. + wind * .5, R = U * (6. + 11. * k) * (1. + .22 * B), r = length(s) / R, e = .72 + .28 * cos(an * (k > .25 ? 5. : 6.));
		if (r < e) { c = mix(k < .17 ? uInk : k < .34 ? uAcc : mix(uHi, vec3(1), .82), uLo, .3 * r) * (.8 + .35 * noise(vec2(an * 5., r * 3.))); h = 2.2 + 1.6 * (1. - r) ; if (r < .3) { c = k < .17 ? uAcc : mix(uInk, uLo * .5, .5); h += 1.; } } }`
	},
	elise: {
		night: '#43142e #14233f #c98f45 #97405a', day: '#f7e6da #ecb6ba #d3a04e #7288b8', wave: [0.2, 0.988, 1.7], life: { shape: 10, many: 16, size: [3, 9], move: 'drift', tint: [2, 1] },
		ground: `vec2 q = P / U; q += 13. * vec2(sin(q.y / 60. + T * .23), sin(q.x / 95. - T * .29)); q += 6. * vec2(sin(q.y / 27. - T * .37), sin(q.x / 33. + T * .31));
	float s = q.y / 12. + (2.6 + .5 * B) * sqrt(abs(sin(q.x * 3.14159 / 44.))) * (.75 + .35 * sin(T * .21 + q.x / 170.)) + (noise(q / 40.) - .5) * 1.4 - T * .16 + 50.;
	float i = floor(s), f = fract(s), k = hash(vec2(i, 3.)), k2 = hash(vec2(i - 1., 3.)); vec3 one = k < .36 ? uHi : k < .66 ? uLo : k < .86 ? uInk : uAcc, was = k2 < .36 ? uHi : k2 < .66 ? uLo : k2 < .86 ? uInk : uAcc;
	float grain = noise(vec2(s * 9., q.x / 50.)); c = mix(was, one, smoothstep(0., .14, f)) * (.86 + .24 * grain); c = mix(c, uAcc, smoothstep(.16, .06, abs(f - .1)) * .5 * step(.6, hash(vec2(i, 8.))));
	h = 1.5 * sin(f * 3.14159) + .6 * grain;`
	},
	ave: {
		night: '#1c2f8c #8e1636 #f2b83e #4b2a86', day: '#a9c0f0 #f0a9b4 #f0bc45 #b9a4e0', wave: [0.2, 0.989, 1.2], finish: [0, 0, 0, 1], life: { shape: 14, many: 12, size: [5, 7.5], move: 'burn', tint: [2, 2], glow: 1.5, also: 'ember' },
		ground: `float w = wide / floor(wide / (112. * max(U, .64)) + .5), n = floor(P.x / w), H = w * .5 - 8. * U, x = (fract(P.x / w) - .5) * w, s = 9. * U + H * 1.48, y1 = P.y - s;
	float d = y1 > 0. ? abs(x) - H : length(vec2(abs(x) + H * .6, y1)) - H * 1.6, r = length(vec2(x, y1 + H * .1)) / H, grit = noise(P / vec2(34, 3) + n), k, e; d = max(d, P.y - K + 8. * U);
	if (r < .74) { float a = atan(x, y1 + H * .1) / 6.2832 * 8. + .5, q = fract(a); k = r < .26 ? .9 : hash(vec2(mod(floor(a), 2.) + step(.52, r) * 3., n + 2.)); e = min(min(q, 1. - q) * r * .785, min(abs(r - .52), abs(r - .26))) * H; if (r < .26) e = (.26 - r) * H; e = min(e, (.74 - r) * H); }
	else { vec2 g = vec2(x + P.y * .62, x - P.y * .62) / (H * .62), f = fract(g); k = hash(floor(g) + n * 7.); f = min(f, 1. - f); e = min(min(f.x, f.y) * H * .5, (r - .74) * H); }
	float sun = .5 + .8 * noise(vec2((P.x + P.y * .5) / (120. * U) - T * .22, T * .05)) + .3 * B, lead = smoothstep(2.6, 1.2, min(e, -d) / min(1., .3 + .7 * U)); vec3 stone = mix(uHi, uLo, .45) * .3 + .05;
	if (d < 0.) { c = (k < .36 ? uHi : k < .62 ? uLo : k < .9 ? uInk : uAcc) * (.5 + .44 * sun) * (.8 + .35 * grit); h = .5 + .9 * grit; own = .22 * sun; }
	else { c = stone * (.75 + .6 * noise(P / vec2(9, 7))); h = 1.6 + 1.2 * noise(P / 5.) - .5 * smoothstep(4., 0., d); lead = 0.; }
	c = mix(c, stone * .5, lead); h += lead * 2.; own *= 1. - lead;
	float beam = smoothstep(.5, .85, noise(vec2((P.x + P.y * .55) / (46. * U) - T * .12, 5.))) * (.1 + .14 * v); c = mix(c, uAcc, beam);`
	},
	king: {
		night: '#1a1312 #33201a #ff5a12 #ffc64a', day: '#c9b6a6 #a0846f #f2560a #ffbf3a', wave: [0.16, 0.97, 1.3], finish: [0, 0, 1, 0], life: { shape: 16, many: 8, size: [8, 12], move: 'watch', tint: [3, 3], glow: 0.75, also: 'ember' },
		ground: `vec2 q = P / (50. * U) + vec2(0, T * .035), id = floor(q), f = fract(q); float d1 = 9., d2 = 9., k = 0.;
	for (int j = 0; j < 9; j++) { vec2 n = vec2(j % 3, j / 3) - 1., z = vec2(hash(id + n), hash(id + n + 31.)), o = n + .5 + .4 * sin(T * .35 + 6.28 * z) - f; float e = length(o); if (e < d1) { d2 = d1; d1 = e; k = z.x; } else if (e < d2) d2 = e; }
	float e = d2 - d1 + (noise(P / 9.) - .5) * .12, crack = 1. - smoothstep(.03, .17, e), grit = noise(P / vec2(9, 5) + k * 30.);
	c = mix(uHi, uLo, k) * (.62 + .5 * grit + .3 * noise(P / 2.4)); h = 2.6 * smoothstep(.02, .3, e) + 1.6 * grit;
	float heat = crack * (.35 + .75 * noise(P / (70. * U) + vec2(T * .2, T * .45))) * (.42 + .5 * v) * (1. + 1.4 * B); c = mix(c, mix(uAcc * .82, uInk, smoothstep(.4, 1., heat)), smoothstep(0., .5, heat)); own = heat * 1.3 + .12 * smoothstep(.4, .1, e) * v;`
	},
	jingle: {
		night: '#0f2450 #bcd0ee #ffd76a #c23a33', day: '#8dbdea #ffffff #ffcf4a #cf3a34', wave: [0.28, 0.98, 0.9], finish: [1, 0, 0, 0], life: { shape: 15, many: 46, size: [2.4, 6.5], move: 'fall', tint: [1, 1], glow: 0.25 },
		ground: `float size = max(5., 8. * U); vec3 a = dab(P.y + 20. * sin(P.x / 160.) + 300., P.x + T * 3., size, 4.); c = mix(uHi, mix(uHi, uLo, .55), smoothstep(-.1, .75, v + (a.y - .5) * .35)) * (.82 + .4 * a.z); h = (.4 + .6 * a.x) * (.3 + a.z) * 1.2;
	vec3 pine = mix(uHi * .45, vec3(.04, .2, .15), .55);
	for (float i = 0.; i < 3.; i++) { float x = P.x + T * (5. + 13. * i * i + 6. * i) + i * 777., far = 1. - i * .5, ridge = K * (.4 + .22 * i) + (noise(vec2(x / (U * (150. - 25. * i)), i)) - .5) * K * .34, w = U * (20. + 13. * i), n = floor(x / w), k = hash(vec2(n, i + 2.)), th = w * (1.1 + 1.3 * k);
		float foot = K * (.4 + .22 * i) + (noise(vec2((n + .5) * w / (U * (150. - 25. * i)), i)) - .5) * K * .34, up = foot + 3. - P.y, tx = abs(fract(x / w) - .5) * w, tier = fract(up / th * 3.4);
		if (k > .42 && up > 0. && up < th && tx < (1. - up / th) * w * (.44 - .13 * tier)) { c = mix(pine, uHi, far * .45) * (.7 + .6 * noise(P / 2.5)); c = mix(c, uLo, smoothstep(.55, .95, 1. - tier) * .5); h = 2.4 - 1.5 * tier; }
		if (P.y > ridge) { float t = P.y - ridge; vec3 b = dab(t + 200., x, size * 1.3, 11. + i); c = mix(uLo, uHi, far * .34 + .3 * smoothstep(0., K * .3, t) - .12 * b.y) * (.9 + .16 * b.z); h = 1. + 1.4 * smoothstep(9., 0., t) + b.x * b.z * .9; } }`
	},
	danube: {
		night: '#102c5e #14506e #f6c767 #78b2e4', day: '#8fc0ea #cfe8f0 #ffcb52 #3f80c4', wave: [0.36, 0.991, 1.5], life: { shape: 17, many: 9, size: [11, 19], move: 'swim', tint: [2, 3] },
		ground: `float deep = .55 + .75 * v, y = P.y + deep * (6. * sin(P.x / (74. * U) + T * .9) + 3.2 * sin(P.x / (29. * U) - T * 1.3 + v * 5.) + 2. * sin(P.x / 13. + T * 2.1)), size = max(4., 7. * U) * mix(.7, 1.5, step(.5, v));
	vec3 a = dab(y + 400., P.x - T * 16. * deep, size, 5.), b = dab(y * .93 + 460., P.x + T * 9., size * 1.7, 12.);
	c = mix(uHi, uLo, clamp(v * .7 + (a.y - .5) * 1.1, 0., 1.)) * (.76 + .5 * a.z); c = mix(c, uInk, step(.6, b.y) * b.x * (.3 + .4 * b.z)); h = (.4 + .8 * a.x) * (.3 + a.z) * 1.4 + b.x * b.z * step(.6, b.y);
	float mid = (floor(P.x / wide) + .62) * wide, path = exp(-pow((P.x - mid + 14. * sin(y / 9.)) / (K * (.18 + .5 * v)), 2.)), glint = smoothstep(.5, .85, noise(vec2(P.x / 15. - T * .8, y / 3.4 + T * .5)));
	c = mix(c, uAcc, clamp(path * (.18 + glint) * (.75 + .5 * B), 0., .9)); own = path * glint * .3; c = mix(c, uAcc, glint * .12);`
	},
	market: {
		night: '#170f0f #8c1418 #eeb63a #2f7a45', day: '#f5e6c8 #cf2e28 #dd9d18 #2f7d47', wave: [0.27, 0.978, 0.9], finish: [0, 0, 0, 1], life: { shape: 6, many: 26, size: [3, 5], move: 'bounce', tint: [1, 2] },
		ground: `float w = K / max(1., floor(K / 88. + .5)), dirt = noise(P / vec2(60, 3)); vec2 id = floor(P / w), f = (fract(P / w) - .5) * w; float turn = mod(id.x + id.y, 2.) * 2. - 1., k = hash(id + 4.), r = length(f) / (w * .5), an = atan(f.y, f.x) + turn * (T * .32 + .16 * B);
	c = uHi * (.8 + .4 * dirt); h = .5 + .6 * dirt; float px = 2.2 / w, brush = .78 + .4 * noise(vec2(an * 7., r * 9.));
	vec2 g = w * .5 - abs(f); float co = length(g) / (w * .5); an += .0;
	float curl = abs(length(f - sign(f) * w * .28) / (w * .5) - .3), leaf = smoothstep(.05, .05 - px, curl) * step(.62, r); c = mix(c, uInk * brush, leaf); h += leaf * 1.2;
	float A = .66 + .2 * abs(cos(an * 4.)), in1 = smoothstep(A, A - px * 2., r), D = .38 + .17 * abs(sin(an * 4.)), in2 = smoothstep(D, D - px * 2., r), in3 = smoothstep(.2, .2 - px * 2., r), rim = smoothstep(.055, .055 - px, abs(r - A));
	c = mix(c, (k < .55 ? uLo : mix(uInk, uLo, .15)) * brush, in1); c = mix(c, uAcc * brush, max(rim, in2)); c = mix(c, uLo * .9 * brush, in3); c = mix(c, uAcc, smoothstep(.08, .08 - px, r));
	h += 1.5 * in1 * (.6 + .4 * abs(cos(an * 4.))) + 1.1 * in2 + .9 * in3 + .7 * rim; float bead = smoothstep(.17, .17 - px * 2., co); c = mix(c, uLo * 1.05, bead); c = mix(c, uAcc, smoothstep(.07, .05, co)); h += bead * 2.; c = mix(c, uHi, .24);`
	},
	auld: {
		night: '#14304f #1f5138 #e6bd45 #c22a30', day: '#b9cde0 #6fa386 #edbd3c #c5343a', wave: [0.22, 0.972, 1.3], finish: [0, 1, 0, 0], life: { shape: 6, many: 20, size: [1.6, 3], move: 'rise', tint: [2, 3], glow: 1.2, rocket: true },
		ground: `float fold = sin((P.x + P.y * .6) / (120. * U) - T * .55) + .5 * sin((P.x - P.y * .8) / (57. * U) + T * .4 + 2.); vec2 q = P + (6. + 2. * B) * vec2(sin(P.y / 60. + T * .7), sin(P.x / 80. - T * .6)) + fold * 3. + 900.; float w = max(2., 2.8 * U); vec2 i = floor(q / w), f = fract(q / w) * 2. - 1.;
	bool up = mod(i.x + i.y, 4.) < 2.; float n = mod(up ? i.x : i.y, 60.), s = min(n, 60. - n);
	c = s < 9. ? uHi : s < 11. ? uInk : s < 14. ? uHi * .55 : s < 24. ? uLo : s < 25. ? uAcc : s < 28. ? uLo : uInk; float t = up ? f.x : f.y;
	c *= (.72 + .3 * (1. - t * t)) * (.9 + .2 * hash(up ? vec2(i.x, 1.) : vec2(2., i.y))) * (1. + .2 * fold); h = 1.1 * (1. - t * t) + .5 * noise(P / 1.7);`
	},
	lawrence: {
		night: '#192346 #12444d #ffc26b #302d51', day: '#a59cb6 #3a7b7b #ffd080 #554e76', wave: [0.29, 0.984, 1.05], life: { shape: 6, many: 28, size: [1.1, 2.5], move: 'twinkle', tint: [2, 2] },
		ground: `float shore = .43, depth = max(0., (v - shore) / (1. - shore)), grain = noise(P / 2.5);
	c = mix(uHi, mix(uHi, uAcc, .35), exp(-abs(v - shore) * 7.)) * (.96 + .08 * grain); h = .5 * grain;
	if (v < shore) {
		for (float i = 0.; i < 3.; i++) {
			float x = P.x / (U * (155. - 30. * i)) + i * 16., ridge = .25 + i * .047 + .24 * (noise(vec2(x, i)) - .5) + .024 * (noise(vec2(x * 4., i)) - .5);
			c = mix(c, mix(uInk, uHi, .56 - i * .22) * (1. + .1 * (grain - .5)), smoothstep(ridge - 1. / K, ridge + 1. / K, v) * (.7 + .14 * i));
		}
	} else {
		float ripple = P.y + (1. + 3. * depth) * sin(P.x / (34. * U) + T * .8 + depth * 11.);
		vec3 a = dab(ripple + 400., P.x + T * 5., max(4., 8. * U), 17.);
		c = mix(mix(uLo, uHi, .38), uLo * .8, depth) * (.83 + .26 * a.z + .12 * a.y);
		c = mix(c, uAcc, .17 * exp(-depth * 9.)); h = 1.3 * a.x * a.z;
	}
	float w = 114. * U, x = P.x - T * 4., cell = floor(x / w), seed = hash(vec2(cell, 5.)), size = U * (3.8 + 5.6 * seed);
	vec2 p = vec2(x - (cell + .26 + .48 * hash(vec2(cell, 3.))) * w, P.y - K * (.51 + .29 * seed) - 1.8 * U * sin(T * 1.2 + cell * 4.));
	float flicker = .91 + .07 * sin(T * 3.1 + cell * 6.) + .08 * B, d = length(p / vec2(1., .8)) / size;
	float halo = exp(-d * d * .15) * flicker, y = max(0., p.y) / size, sway = p.x + size * .47 * sin(y * 3. + T * 2.);
	float spread = sway / (size * (1. + y * .21)), reflection = smoothstep(.25, .95, y) * exp(-y * .54 - spread * spread) * (.2 + .8 * noise(vec2(P.x / (8. * U), y * 4. - T)));
	float box = max(abs(p.x) - size * (.79 + .13 * clamp(-p.y / size, -.7, .7)), abs(p.y + size * .27) - size * .69);
	float paper = 1. - smoothstep(-.6, .7, box), flame = exp(-d * d * 1.8) * flicker, seam = 1. - smoothstep(.1, .9, abs(p.y - size * .32));
	c = mix(c, uAcc, clamp(.24 * halo + .8 * reflection, 0., 1.));
	c = mix(c, mix(uAcc * (.76 - .24 * seam + .23 * grain), vec3(1., .96, .77), flame), paper);
	h += paper * 1.1; own = .42 * halo + .32 * reflection + .76 * paper * flame;`
	},
	sakura: {
		night: '#2b2340 #4a3f63 #f08bab #8d95c8', day: '#fbf3ea #f3d3da #e8587f #6b80ad', wave: [0.2, 0.985, 1.2], life: { shape: 13, many: 34, size: [4, 8], move: 'fall', tint: [2, 2], slow: 1 },
		ground: `float fibre = noise(P * vec2(.05, .9) + 3. * noise(P / 30.)); c = mix(uHi, uLo, smoothstep(0., 1., v + (noise(P / vec2(160, 40) + T * .02) - .5) * .7)) * (.93 + .14 * fibre); h = .8 * fibre;
	vec2 s = P - vec2((floor(P.x / wide) + .7) * wide, K * .36); float sun = smoothstep(K * .25 + 1.5, K * .25 - 1.5, length(s) + 4. * (noise(vec2(atan(s.y, s.x) * 3., 2.)) - .5)); c = mix(c, uAcc * (.85 + .3 * noise(P / vec2(50, 2.5))), sun * .8); h += sun * .9;
	for (float i = 0.; i < 2.; i++) { float ridge = K * (.42 + .16 * i) + (noise(vec2(P.x / (U * (120. - 40. * i)) + i * 9., 1.)) - .5) * K * .4 + (noise(vec2(P.x / 17., i)) - .5) * 9., t = P.y - ridge; if (t > 0.) { c = mix(c, uInk * (.8 + .3 * fibre), (.35 + .25 * i) * exp(-t / (K * .2))); h += .8 * exp(-t / 4.); } }
	float mist = smoothstep(.45, .85, noise(vec2(P.x / 190. - T * .07, P.y / 24. + T * .03))); c = mix(c, mix(uHi, uLo, .5) * 1.08, mist * .55);
	float R = 21. * U, x = P.x + T * 5., y = P.y - K * .74 + 4. * sin(P.x / 90. + T * .9) - 5. * B; if (y > -R) { float row = floor(y / (R * .5)); for (float j = 3.; j >= 0.; j--) { float n = row + j; if (n < 1.) break; vec2 o = vec2((floor(x / (2. * R) + (mod(n, 2.) > .5 ? 0. : .5)) + (mod(n, 2.) > .5 ? .5 : 0.)) * 2. * R, n * R * .5 + R * .5); float r = length(vec2(x, y) - o) / R; if (r < 1.) { float b = r * 3.6, a = smoothstep(.1, .3, abs(fract(b) - .5)); c = mix(mix(uInk, uHi, .22), mix(uHi, vec3(1), .25), a) * (.9 + .2 * fibre); h = 1.4 * a + .8 * (1. - r); break; } } }`
	}
}
// Colours for a song in a mood. In the mood it was written in, a world shows its own colours; any other mood tints them.
const tones = {}
function skyOf(tune, mood) {
	const key = [tune, mood, night].join(), w = WORLDS[tune], s = SKIES[mood], pick = (o) => o[night ? 'night' : 'day'].split(' ').map(rgb)
	if (tones[key]) return tones[key]
	const m = pick(s), own = w.night && pick(w), home = SONG[tune].home === mood
	const [uHi, uLo, uAcc, uInk] = !own ? [...m, mix(m[2], [1, 1, 1], 0.55)] : home ? own : [mix(own[0], m[0], 0.5), mix(own[1], m[1], tune === 'jingle' ? 0.3 : 0.5), mix(own[2], m[2], 0.4), mix(own[3], m[2], 0.25)]
	return (tones[key] = { uHi, uLo, uAcc, uInk, uGloss: night ? 0.55 : 0.35 })
}

// ---- what lives in the paint ----
// Creatures drift with the wind, scatter from the brush, and start when a note near them sounds.
let herd = [], herdFor = ''
const roam = (a, b) => a + Math.random() * (b - a)
function settle() { // fill the page for this song and size
	const L = WORLDS[song.tune].life, key = [song.tune, geo.W, geo.H].join(); if (key === herdFor) return; herdFor = key; herd = []
	const unit = clamp(geo.rowH / 250, 0.55, 1.25), many = Math.round(L.many * clamp((geo.W * geo.H) / 560000, 0.45, 1.8))
	const make = (kind, i, n) => { const r = i % geo.rows, [x, y, w, h] = panel(r); herd.push({ kind, r, x: x + ((Math.floor(i / geo.rows) + Math.random()) / Math.ceil(n / geo.rows)) * w, y: y + h * (kind === 'bounce' ? 0.95 : roam(0.12, 0.85)), vx: 0, vy: 0, a: kind === 'watch' ? 0 : roam(0, TAU), s: roam(...L.size) * unit, k: Math.random(), way: Math.random() < 0.5 ? -1 : 1, up: 0, t: roam(0, 60) }) }
	for (let i = 0; i < many; i++) make(L.move, i, many)
	if (L.also) for (let i = 0; i < 24; i++) make(L.also, i, 24)
}
function startle(x, y, power, reach = 90) { for (const c of herd) { const dx = c.x - x, dy = c.y - y, d = Math.hypot(dx, dy); if (d < reach) { const f = (power * (1 - d / reach)) / (d + 8); c.vx += dx * f; c.vy += dy * f - (c.kind === 'bounce' ? power * 0.5 : 0); c.up = Math.min(1, c.up + 0.6) } } }
function herdMarks(dt, playX, playRow) { // moves everything a little and returns it as shapes
	const L = WORLDS[song.tune].life, sky = skyOf(song.tune, song.mood), pal = [sky.uHi, sky.uLo, sky.uAcc, sky.uInk], out = [], q = Math.min(dt, 0.05), brisk = 0.6 + 0.8 * house
	for (const c of herd) {
		const [x0, y0, w, h] = panel(c.r), calm = Math.exp(-q * 2.2); c.t += q; c.up *= Math.exp(-q * 2.5)
		let shape = L.shape, a = c.s, b = c.s, tint = pal[L.tint[c.k < 0.5 ? 0 : 1]], alpha = 0.92, extra = 0, spin = c.a, light = L.glow || 0
		const go = (vx, vy) => { c.x += (vx + c.vx) * q; c.y += (vy + c.vy) * q; c.vx *= calm; c.vy *= calm; const m = c.s * 1.5; if (c.x < x0 - m) c.x += w + 2 * m; if (c.x > x0 + w + m) c.x -= w + 2 * m; if (c.y < y0 - m) c.y += h + 2 * m; if (c.y > y0 + h + m) c.y -= h + 2 * m }
		switch (c.kind) {
			case 'fall': go((10 + 16 * Math.sin(c.t * 0.9 + c.k * 9)) * brisk, (L.slow ? 13 : 17 + 9 * c.k) * brisk * (0.6 + c.s / 9)); c.a += q * (L.slow ? 1.1 : 0.5) * c.way * (1 + 5 * c.up); if (L.slow) b *= 0.45 + 0.55 * Math.abs(Math.sin(c.t * 1.3 + c.k * 5)); break
			case 'rise': case 'ember': go(9 * Math.sin(c.t * 1.7 + c.k * 9), -(12 + 26 * c.k) * brisk); if (c.kind === 'ember') { shape = 6; a = b = (0.9 + 1.5 * c.k) * (0.7 + 0.5 * Math.sin(c.t * 6)); tint = pal[2 + (c.k > 0.6)]; light = 1.6 } else { a = b = c.s * (0.8 + 0.3 * Math.sin(c.t * 4 + c.k * 9)) } break
			case 'drift': go(11 * Math.cos(c.t * 0.3 + c.k * 9), 7 * Math.sin(c.t * 0.4 + c.k * 7)); a = b = c.s * (1 + 0.5 * c.up + 0.08 * Math.sin(c.t * 1.4)); break
			case 'twinkle': go(1.2, 0); c.a = 0.2 * Math.sin(c.t * 0.5); a = b = c.s * (0.62 + 0.38 * Math.sin(c.t * (1 + c.k * 2) + c.k * 9) + 0.9 * c.up); break
			case 'fly': go(c.way * (20 + 20 * c.k) * brisk, 7 * Math.sin(c.t * 0.7 + c.k * 9)); extra = Math.sin(c.t * (5 + 3 * c.k + 6 * c.up)); b = c.s * 0.7; spin = 0.08 * Math.sin(c.t); break
			case 'flutter': go(c.way * 16 * Math.cos(c.t * 0.5 + c.k * 5) * brisk, 17 * Math.sin(c.t * 1.1 + c.k * 9)); extra = Math.abs(Math.sin(c.t * (4 + 7 * c.up + 2 * c.k))); spin = 0.35 * Math.sin(c.t * 0.9 + c.k * 5); break
			case 'swim': { const vx = c.way * (13 + 15 * c.k) * (1 + 2.5 * c.up) * brisk, vy = 5 * Math.sin(c.t * 0.6 + c.k * 9); go(vx, vy); if (Math.abs(c.vx) > 60 && Math.sign(c.vx) !== c.way) c.way *= -1; b = c.s * 0.36; extra = Math.sin(c.t * (4 + 8 * c.up)); spin = c.way < 0 ? Math.PI - vy / 30 : vy / 30; alpha = 0.8; break }
			case 'watch': { // a pair of eyes that blinks, and follows the music or your hand
				c.vx = c.vy = 0; const m = (c.t + c.k * 7) % (4 + 4 * c.k), lid = Math.min(1, Math.abs(m - 0.12) / 0.12), look = hover && rowOfY(hover.y) === c.r ? hover.x : playing && playRow === c.r ? playX : c.x + 40 * Math.sin(c.t * 0.4 + c.k * 9)
				const hide = (c.t + c.k * 40) % 26 < 5 ? 0 : 1; if (!hide) c.x = clamp(c.x + c.way * 60 * q, x0 + 20, x0 + w - 20); b = c.s * 0.72 * lid * (hide ? 1 : 0) * (1 + 0.35 * c.up); extra = clamp((look - c.x) / 130, -1, 1); if (b < 0.7) continue
				for (const e of [-1, 1]) out.push(c.x + e * c.s * 1.15, c.y, a, b, e * 0.16, shape, 1, extra, ...tint, 1, 0.02, 0.01, 0.01, 1); continue
			}
			case 'burn': { // a candle on the sill: it leans away from the brush, and flares when a note sounds near it
				const tall = c.s * (1.6 + 2 * c.k), foot = y0 + h - 5; c.x = clamp(c.x, x0 + 14, x0 + w - 14); c.vx *= calm; c.vy = 0; b = c.s * (1.5 + 0.12 * Math.sin(c.t * 9 + c.k * 9) + 0.9 * c.up); a = c.s * 0.62; c.y = foot - 2 * tall - b * 0.8
				extra = clamp(c.vx / 60, -1, 1) + 0.25 * Math.sin(c.t * 2.3 + c.k * 9); out.push(c.x, foot - tall, c.s * 0.42, tall, 0, 5, 1, 0, ...mix(sky.uAcc, [1, 0.97, 0.88], 0.75), 0.95, ...mix(sky.uHi, [0, 0, 0], 0.6), 0.8)
				out.push(c.x, c.y, a, b, 0, shape, 1, extra, ...mix(tint, [1, 0.95, 0.7], 0.35), 0.95, ...mix(tint, [0.9, 0.3, 0.05], 0.6), 1.2); continue
			}
			case 'bounce': c.vy += 640 * q; c.x += (c.vx + 5 * c.way) * q; c.y += c.vy * q; c.vx *= Math.exp(-q * 0.7); { const f = y0 + h - c.s - 2; if (c.y > f) { c.y = f; c.vy *= -0.55; if (Math.abs(c.vy) < 25) c.vy = 0 } if (c.y < y0 + c.s) { c.y = y0 + c.s; c.vy = Math.abs(c.vy) * 0.4 } if (c.x < x0 + 6 || c.x > x0 + w - 6) { c.vx *= -1; c.way *= -1; c.x = clamp(c.x, x0 + 6, x0 + w - 6) } }
		}
		alpha *= clamp((Math.min(c.x - x0, x0 + w - c.x, c.y - y0, y0 + h - c.y) - c.s * 0.4) / (c.s * 0.6), 0, 1); if (!alpha) continue // they stay inside the painting, off the words
		out.push(c.x, c.y, a, b, spin, shape, 1, extra || light * 0.001, ...tint, alpha, ...mix(sky.uHi, [0, 0, 0], 0.5), night ? 0.8 : 0.5)
	}
	return out
}
