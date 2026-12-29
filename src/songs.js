// ---- the songs ----
// Each tune is written as steps of the scale, bar by bar. After a step: b lowers it a semitone (as often as it is written),
// , and ' move it an octave. Lengths in beats: = ¼, / ⅓, _ ½, : ¾, none 1, . 1½, - 2, ~ 2, -/ 2⅓, -. 3, -: 3½, -- 4. r rests; z: still sounding from the bar before.
// of: beats in half a bar (3 for waltzes and 6/8). home: the mood the song was written in, with its own chords, one per half bar or per quarter.
// rush: how much faster it gets from start to end. lilt: how early, in beats, the band plays the second beat of a waltz, as in Vienna.
// pick: notes sung before the first bar. key: how far from D its composer wrote it.
const again = (n, s) => Array(n).fill(s).join(' ')
const ELISE = '5_ 5b_ 5_ 2_ 4_ 3_ 1 r_ 3,_ 5,_ 1_|2 r_ 5,_ 1b_ 2_ 3 r_ 5,_ 5_ 5b_|5_ 5b_ 5_ 2_ 4_ 3_ 1 r_ 3,_ 5,_ 1_|2 r_ 5,_ 3_ 2_ '
const KING = '1_ 2_ 3_ 4_ 5_ 3_ 5|5b_ 2_ 5b 4_ 2b_ 4|1_ 2_ 3_ 4_ 5_ 3_ 5_ 8_|7_ 5_ 3_ 5_ 7 r|'
const STAR = '1 1 5 5|6 6 5-|4 4 3 3|2 2 1-|'
const JINGLE = '3 3 3-|3 3 3-|3 5 1. 2_|3--|4 4 4. 4_|4 3 3 3_ 3_|'
const LAWRENCE = '4_ 5_ 4_ 1_ 4-|r 4_ 5_ 4_ 5_ 7_ 5_|4_ 5_ 4_ 1_ 3-|r 10 9 5|4_ 5_ 4_ 1_ 4-|r 4_ 5_ 4_ 5_ 7_ 5_|'
const SONGS = [
	{
		id: 'ode', name: 'Ode to Joy', by: 'Beethoven, 1824', of: 2, home: 'sunny',
		// "3~" enters a beat early and is held over the bar line, as in the symphony.
		tune: '3 3 4 5|5 4 3 2|1 1 2 3|3. 2_ 2-|3 3 4 5|5 4 3 2|1 1 2 3|2. 1_ 1-|2 2 3 1|2 3_ 4_ 3 1|2 3_ 4_ 3 2|1 2 5, 3~|z 3 4 5|5 4 3 2|1 1 2 3|2. 1_ 1-',
		words: 'Freu- de, schö- ner Göt- ter- fun- ken, Toch- ter aus E- ly- si- um, wir be- tre- ten feu- er- trun- ken, Himm- li- sche, dein Hei- lig- tum! ' +
			'Dei- ne Zau- ber bin- den * wie- der, was die * Mo- de streng ge- teilt; al- le Men- schen wer- den Brü- der, wo dein sanf- ter Flü- gel weilt.'
	},
	{
		id: 'star', name: 'Twinkle, Twinkle', by: 'French folk tune, 1761', of: 2, home: 'sunny', tune: STAR + STAR + '5 5 4 4|3 3 2-|5 5 4 4|3 3 2-|' + STAR.slice(0, -1),
		words: 'Twin- kle, twin- kle, lit- tle star, how I won- der what you are. When the bla- zing sun is gone, when he no- thing shines u- pon, ' +
			'then you show your lit- tle light, twin- kle, twin- kle, all the night. Twin- kle, twin- kle, lit- tle star, how I won- der what you are!',
		chords: again(2, '0M 0M 5M 0M 5M 0M 7d 0M') + ' ' + again(2, '0M 5M 0M 7d') + ' 0M 0M 5M 0M 5M 0M 7d 0M'
	},
	{
		id: 'green', name: 'Greensleeves', by: 'English, 1580', of: 3, home: 'sad', pick: '1',
		tune: '3- 4 5. 6_ 5|4- 2 7,. 1_ 2|3- 1 1. 1b_ 1|2- 1b 5,- 1|3- 4 5. 6_ 5|4- 2 7,. 1_ 2|3. 2_ 1 1b. 1bbb_ 1b|1- 1 1-.|' +
			'7-. 7. 8bbb_ 5|4- 2 7,. 1_ 2|3- 1 1. 1b_ 1|2- 1b 5,-.|7-. 7. 8bbb_ 5|4- 2 7,. 1_ 2|3. 2_ 1 1b. 1bbb_ 1b|1-. 1- 1',
		words: 'las, my love, * you do me wrong, * to cast me off * dis- cour- teous- ly, and I have lov- * ed you so long, * de- light- * ing in * your com- pa- ny. ' +
			'Green- sleeves * was all my joy, * * Green- sleeves was * my de- * light, Green- sleeves * was my heart of * gold, and * who but la- dy Green- sleeves. A-',
		chords: '0m 0m 10M 10M 0m 0m 7d 7d 0m 0m 10M 10M 0m 7d 0m 0m 3M 3M 10M 10M 0m 0m 7d 7d 3M 3M 10M 10M 0m 7d 0m 0m'
	},
	{
		// The middle lingers on its two hovering notes for two bars more than Beethoven's, to fill the sheet.
		id: 'elise', name: 'Für Elise', by: 'Beethoven, 1810', of: 3, home: 'sad', pick: '5_ 5b_',
		tune: ELISE + '1- 5_ 5b_|' + ELISE + '1 r_ 2_ 3_ 4_|5. 7,_ 6_ 5_ 4. 6,_ 5_ 4_|3. 5,_ 4_ 3_ 2 r_ 5,_ 5_ r_|r_ 5_ 5\'_ r_ r_ 5b_ 5_ r_ r_ 5b_ 5_ r_|r_ 5b_ 5_ r_ r_ 5b_ 5_ 5b_ 5_ 5b_ 5_ 5b_|' + ELISE + '1- 5_ 5b_',
		chords: '0m 0m 7d 0m 0m 0m 7d 0m 0m 0m 7d 0m 0m 0m 7d 0m 3M 10M 0m 7M 7M 7M 7M 7M 0m 0m 7d 0m 0m 0m 7d 0m'
	},
	{
		// Schubert's first four lines and his closing "Ave Maria", with every note twice as long as he wrote it. The four lines between them are left out, to fit the sheet.
		id: 'ave', name: 'Ave Maria', by: 'Schubert, 1825', of: 2, home: 'sunny',
		tune: '1-. 7,_ 1_|3-: 2_|1- r-|2- 1_ 7,_ 6,_ 7,_|1- r 3|3. 2= 1= 7,_ 6,_ 3_ 5b_|3- 3b. 7,_|2. 1_ 7,/ 2/ 3/ 4/ 2/ 7,/|1-. 3_ 2_|2. 7,_ 6,/ 2b/ 3/ 5/ 3/ 2b/|2-/ 6,/ 7,/ 1/ 7,/ 6,/|5,- r-|1-. 7,_ 1_|3-: 2_|1--|r--',
		words: 'A- ve Ma- ri- * a! Jung- * * frau * mild! Er- hö- re * ei- ner Jung- frau Fle- hen! Aus die- sem Fel- * sen, starr * und wild, soll * mein Ge- bet * zu dir * hin we- * * * * * hen. A- ve Ma- ri- * a!',
		chords: '0M 9s 0M 7d 9m 9m 2m 7d 0M 0M 0a 9m 6h 11d 8o 8o 9m 9s 7M 9d 7M 2d 7M 7M 0M 9s 0M 7d 0M 0M 0M 0M'
	},
	{
		id: 'king', name: 'Mountain King', by: 'Grieg, 1875', of: 2, home: 'sad', rush: 0.16, tune: KING + KING + '5_ 8bbb_ 8b_ 8_ 9_ 8b_ 9|10_ 8b_ 10 9_ 8b_ 9|5_ 8bbb_ 8b_ 8_ 9_ 8b_ 9|10_ 8b_ 10 9 r|' + KING.slice(0, -1),
		chords: again(2, '0m 0m 2M 1M 0m 0m 3M 3M') + ' 7M 7M 7a 7M 7M 7M 7a 7M 0m 0m 2M 1M 0m 0m 3M 3M'
	},
	{
		id: 'jingle', name: 'Jingle Bells', by: 'Pierpont, 1857', of: 2, home: 'sunny', tune: JINGLE + '3 2 2 3|2- 5-|' + JINGLE + '5 5 4 2|1--',
		words: again(2, 'Jin- gle bells, jin- gle bells, jin- gle all the way! Oh, what fun it is to ride in a one- horse o- pen sleigh, hey!').replace(/ hey!$/, ''),
		chords: again(2, '0M 0M 0M 0M 0M 0M 0M 0M 0M 0M 0M 0M 0M 0M 0M 0M 5M 5M 5M 5M 5M 0M 0M 0M XX').replace('XX', '2d 2d 2d 2d 7d 7d 7d 7d').replace('XX', '7d 7d 7d 7d 0M 0M 0M 0M')
	},
	{
		id: 'danube', name: 'The Blue Danube', by: 'Johann Strauss, 1866', of: 3, home: 'sunny', lilt: 0.08, pick: '1',
		tune: "1 3 5 5- 5'|5'- 3' 3'- 1|1 3 5 5- 5'|5'- 4' 4'- 7,|7, 2 6 6- 6'|6'- 4' 4'- 7,|7, 2 6 6- 6'|6'- 3' 3'- 1|1 3 5 8- 8'|8'- 5' 5'- 1|1 3 5 8- 8'|8'- 6' 6'- 2|2 4 6 6--|z 5b 5 3'--|z 8 3 3- 2|6- 5 1. 8_ 8",
		chords: again(10, '0M') + ' ' + again(16, '7d') + ' ' + again(16, '0M') + ' 5M 5M 5M 5M 5M 2m 2m 2m 2m 2m 2M 7d 0M 0M 0M 0M 0M 7d 7d 7d 0M 0M'
	},
	{
		id: 'market', name: 'Korobeiniki', by: 'Russian folk song, 1861', of: 2, home: 'sad',
		tune: again(2, '5,. 1b_ 2 1b_ 5,_|1. 3_ 5 4_ 3_|2. 3_ 4 5|3 1 1-|').replace('| ', '|') + again(2, '6. 7_ 8 7_ 6_|5. 6_ 5 4_ 3_|2. 3_ 4 5|3 1 1-|').replace('| ', '|').slice(0, -1),
		words: "Oy, pol- na, pol- na ko- ro- bush- * ka, yest' i si- tets i par- cha. Po- zha- ley, du- sha- za- zno- bush- * ka, mo- lo- dets- ko- go ple- cha. " +
			"Vy- di, vy- di v rozh' vy- so- ku- yu, tam do noch- ki po- go- zhu. A za- vi- zhu cher- no- o- ku- * yu, vse to- va- ry raz- lo- zhu.",
		chords: again(2, '7d 7d 0m 0m 7d 7d 0m 0m') + ' ' + again(2, '5m 5m 0m 0m 7d 7d 0m 0m')
	},
	{
		id: 'auld', name: 'Auld Lang Syne', by: 'Scottish, words by Burns, 1788', of: 2, home: 'sunny', pick: '5,',
		tune: '1. 1_ 1 3|2. 1_ 2 3|1. 1_ 3 5|6-. 6|5. 3_ 3 1|2. 1_ 2 3|1. 6,_ 6, 5,|1-. 6|5. 3_ 3 1|2. 1_ 2 6|5. 3_ 3 5|6-. 6|5. 3_ 3 1|2. 1_ 2 3|1. 6,_ 6, 5,|1-. 5,',
		words: 'auld ac- quain- tance be for- got, and ne- ver brought to mind? Should auld ac- quain- tance be for- got, and auld * lang * syne? For ' +
			"auld * lang * syne, my dear, for auld * lang * syne, we'll tak' a cup o' kind- ness yet, for auld * lang * syne. Should",
		chords: '0M 0M 7d 7d 0M 0M 5M 5M 0M 0M 7d 7d 5M 7d 0M 0M 0M 0M 7d 7d 0M 0M 5M 5M 0M 0M 7d 7d 5M 7d 0M 0M'
	},
	{
		// Fourteen bars in the koto book of 1888; the last line is sung twice here, to fill the sheet.
		id: 'sakura', name: 'Sakura', by: 'Japanese, Edo period', of: 2, home: 'sad',
		tune: '1 1 2-|1 1 2-|1 2 3 2|1 2_ 1_ 6,-|5, 3, 5, 6,|5, 5,_ 3,_ 2,-|1 2 3 2|1 2_ 1_ 6,-|5, 3, 5, 6,|5, 5,_ 3,_ 2,-|1 1 2-|1 1 2-|5, 6, 2_ 1_ 6,|5,--|5, 6, 2_ 1_ 6,|5,--',
		words: 'Sa- ku- ra, sa- ku- ra, ya- yo- i no so- ra * wa mi- wa- ta- su ka- gi- * ri. Ka- su- mi ka ku- mo * ka, ni- o- i zo i- zu- * ru. I- za- ya, i- za- ya, ' + again(2, 'mi ni yu- * * kan.'),
		chords: '0m 7m 0m 7m 0m 0m 0m 8M 0m 0m 0m 7m 0m 0m 0m 8M 0m 0m 0m 7m 0m 7m 0m 7m 0m 8M 7m 7m 0m 8M 7m 7m'
	},
	{
		id: 'lawrence', name: 'Merry Christmas, Mr. Lawrence', by: 'Ryuichi Sakamoto, 1983', of: 2, home: 'sad', key: -4,
		tune: LAWRENCE + '4_ 5_ 4_ 3_ 1--|z z r-|' + LAWRENCE + '4_ 5_ 4_ 3_ 1-.|z r_ 2 3.',
		chords: '8M 8M 8M 8M 10d 10d 10d 10d 0m 0m 0n 0n 0m 0m 0m 10M ' +
			'8M 8M 8M 8M 10d 10d 10d 10d 0m 0m 0n 0n 0m 0m 10M 10M ' +
			'8M 8M 8j 8j 10d 10d 10d 10d 0m 0m 0n 0n 0m 0m 0m 10M ' +
			'8M 8M 8j 8j 10d 10d 10d 10d 0m 0m 0n 0n 0m 0m 3M 3M'
	}
]
const SONG = Object.fromEntries(SONGS.map((s) => [s.id, s]))
const LENGTHS = { '': 1, '=': 0.25, '/': 1 / 3, _: 0.5, ':': 0.75, '.': 1.5, '-': 2, '~': 2, '-/': 7 / 3, '-.': 3, '-:': 3.5, '--': 4 }
function readBar(text, q, out) {
	for (const tok of text.trim().split(/\s+/)) {
		const [, step, flat, oct, len] = tok.match(/^(\d+|r|z)(b*)([,']*)(.*)$/), d = LENGTHS[len]
		if (+step) out.push({ q, d, deg: +step - 1 + 7 * ((oct.match(/'/g) || '').length - (oct.match(/,/g) || '').length), flat: flat.length })
		q += d
	}
	return q
}
for (const s of SONGS) {
	s.notes = []; s.tune.split('|').forEach((bar, b) => readBar(bar, b * s.of * 2, s.notes))
	const words = s.words?.split(' '); s.notes.forEach((n, i) => (n.word = words ? words[i] : ''))
	if (s.pick) { s.lead = []; s.leadTime = readBar(s.pick, 0, s.lead) }
	let sum = 0, all = 0; for (const n of s.notes) { sum += n.deg * n.d; all += n.d }
	s.mid = Math.round(sum / all) // the step the tune hovers around
}

// ---- chords for a tune in a mood it was not written in ----
// Tries every chord the mood knows under every half bar, and keeps the chain that suits the tune and moves the way that mood likes to move.
function harmonise(mel, mood, cell, chordOf) {
	const own = [mood.a, mood.a2, mood.half, mood.full, mood.b].filter(Boolean).join(' | ').split(/[ |]+/), names = [...new Set(own)], home = own[0], moves = new Set(own.slice(1).map((c, i) => own[i] + c)), last = mood.full.split(' ')
	const suits = (name, c) => {
		const { pcs } = chordOf(name); let sum = 0
		for (const n of mel) {
			const a = Math.max(n.t, c * cell), o = Math.min(n.t + n.d, (c + 1) * cell) - a; if (o <= 0.01) continue
			const pc = mod(n.m - TONIC, 12), w = o * (a - c * cell < 0.01 ? 1.5 : 1)
			sum += pcs.includes(pc) ? w : pcs.some((x) => mod(x - pc, 12) === 1 || mod(pc - x, 12) === 1) ? -(o >= 0.75 ? 1.7 : 0.7) * w : -0.5 * w
		}
		return sum + (c === 0 && name === home ? 1.5 : 0) + (c === 31 && name === last[3] ? 3 : 0) + (c === 30 && name === last[0] ? 1 : 0) + (c === 15 && name === last[3] ? 1 : 0) + ((c === 7 || c === 23) && name === mood.half.split(' ')[3] ? 0.7 : 0)
	}
	let best = names.map((n) => ({ sum: suits(n, 0), path: [n] }))
	for (let c = 1; c < CELLS; c++) best = names.map((n) => {
		let top = null; for (const b of best) { const was = b.path[c - 1], sum = b.sum + (was === n ? (b.path[c - 2] === n ? -0.5 : 0.1) : moves.has(was + n) ? 0.7 : 0); if (!top || sum > top.sum) top = { sum, path: b.path } }
		return { sum: top.sum + suits(n, c), path: [...top.path, n] }
	})
	return best.sort((x, y) => y.sum - x.sum)[0].path
}
