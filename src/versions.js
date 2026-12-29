// ---- ready-made versions of the other songs ----
// One stroke per entry: brush, player, style, size, first and last half bar, then where to paint. For brushes that follow the tune
// that is an octave (y, a, b, c, d: two and one below the tune's own place, there, one and two above), for the rest a pitch, or two to slope between.
const more = (tune, ...list) => {
	const { mid } = makeSong({ tune })
	for (const [name, mood, beat, bpm, key, art] of list) STARTS.push({ tune, name, mood, beat, bpm, key, art: art.split(',').map((line) => {
		const [b, i, s, z, from, to, p, q] = line.trim().split(' '), at = 'yabcd'.includes(p) ? mid + 12 * ('yabcd'.indexOf(p) - 2) : +p
		return [b, i, +s, +z, +from, at, +to, q ? +q : b === 'drums' ? at : at + 1]
	}) })
}
more('star',
	['Night light', 'sunny', 'straight', 88, 0, 'tune musicbox 0 1 0 32 c, ripple harp 3 0 0 32 60 63, chords choir 0 0 8 32 57 60, bass dbass 0 1 8 32 42, shadow bells 1 0 16 24 d, partner flute 1 1 24 32 76'],
	['Mozart’s parlour', 'sunny', 'straight', 126, -2, 'tune piano 1 1 0 8 c, ripple piano 3 2 0 32 54 56, fancy piano 2 1 8 16 c, fancy piano 0 1 16 24 c, fancy piano 2 1 24 32 c, bass piano 0 1 16 32 40, partner violin 1 1 16 32 68'],
	['Rocket', 'dreamy', 'straight', 122, 0, 'drums machine 2 4 0 32 56, bass synth 3 1 0 32 42, ripple synth 1 2 4 16 66 72, tune synth 0 2 8 32 c, chords strings 0 2 16 32 58, shadow bells 1 0 16 32 d, runs synth 4 2 22 25 80 88'],
	['Barn dance', 'folk', 'straight', 148, 0, 'fancy violin 3 1 0 16 b, chords guitar 3 3 0 32 58, bass dbass 3 1 0 32 41, drums hands 4 4 4 32 56, partner accordion 3 1 16 32 66, fancy violin 1 1 16 24 c, tune violin 0 2 24 32 c'],
	['Midnight jazz', 'jazzy', 'swing', 112, -2, 'fancy piano 4 2 0 16 b, bass dbass 1 1 0 32 42 44, drums band 3 4 0 32 56, partner clarinet 2 1 8 32 74, chords piano 4 2 16 32 60, fancy trumpet 4 1 16 32 b'],
	['Toy shop', 'sunny', 'swing', 144, 3, 'tune marimba 3 1 0 16 c, bass accordion 2 1 0 32 50, drums kitchen 1 4 4 32 56, tune whistle 0 1 16 24 c, partner bells 2 1 8 32 88, tune cats 1 1 24 32 b, fancy musicbox 1 1 24 32 c']
)
more('green',
	['Lute song', 'sad', 'waltz', 138, 0, 'tune guitar 0 1 0 16 b, ripple guitar 3 2 8 32 50 54, tune flute 0 1 16 32 c, bass dbass 0 1 16 32 41, partner violin 1 1 16 32 68, chords strings 0 1 24 32 58'],
	['Royal court', 'folk', 'waltz', 160, 0, 'fancy harpsi 0 1 0 16 b, bass harpsi 1 1 0 32 44, chords strings 0 2 8 32 58, drums hands 0 4 8 32 56, tune trumpet 0 1 16 32 b, partner violin 3 1 16 32 76, shadow flute 0 1 24 32 c'],
	['Candlelit choir', 'sad', 'waltz', 118, -2, 'tune choir 2 1 0 8 b, tune choir 2 3 8 32 b, chords organ 0 2 8 32 56 60, bass organ 0 1 16 32 42, shadow bells 1 0 16 32 c, partner strings 1 1 24 32 74'],
	['Morning mist', 'dreamy', 'waltz', 112, 0, 'ripple harp 4 2 0 32 62 68, tune clarinet 2 1 0 16 b, chords choir 0 2 8 32 58, tune flute 2 1 16 32 c, bass dbass 0 1 8 32 42, ripple musicbox 5 1 16 32 80'],
	['Tavern', 'folk', 'waltz', 176, 3, 'tune accordion 0 2 0 16 b, chords guitar 3 1 0 32 58, bass accordion 2 1 0 32 49, drums hands 2 4 4 32 56, tune whistle 0 1 16 32 c, partner choir 0 2 16 32 58, fancy accordion 1 1 16 32 b'],
	['Blue sleeves', 'jazzy', 'waltz', 152, 0, 'fancy piano 4 1 0 16 b, bass dbass 1 1 0 32 40 42, drums band 3 4 0 32 56, chords piano 4 2 8 32 57, fancy trumpet 4 1 16 24 b, partner clarinet 2 1 16 32 76, tune trumpet 0 2 24 32 b']
)
more('elise',
	['As written', 'sad', 'waltz', 132, -5, 'tune piano 0 1 0 32 c, ripple piano 3 2 0 32 48 50, bass piano 0 1 16 32 40'],
	['Music box', 'dreamy', 'waltz', 112, 4, 'tune musicbox 0 1 0 32 c, ripple harp 3 0 4 32 60, chords choir 0 0 8 32 56, bass harp 0 1 8 32 44, partner bells 1 1 16 32 86'],
	['Tango', 'sad', 'waltz', 156, -5, 'fancy accordion 1 2 0 8 b, tune accordion 0 2 8 16 b, bass dbass 1 1 0 32 43, chords strings 4 1 0 32 60, drums hands 4 4 8 32 56, tune violin 0 1 16 32 c, partner accordion 3 1 16 32 66'],
	['On hold', 'sad', 'waltz', 144, -5, 'tune chip 0 1 0 32 c, ripple chip 3 1 0 16 57, drums sid 1 4 8 32 56, bass chip 3 1 8 32 43, chords chip 0 2 16 32 58, shadow chip 1 0 16 32 c'],
	['Rainy window', 'sad', 'waltz', 96, 0, 'ripple piano 5 2 0 32 72 76, tune violin 2 1 0 16 b, chords strings 0 2 8 32 57, bass dbass 0 1 8 32 42, tune piano 2 1 16 32 c, partner choir 1 1 24 32 64'],
	['Rock opera', 'sad', 'waltz', 176, 0, 'tune organ 0 1 0 8 b, drums band 1 4 6 32 56, bass synth 3 1 8 32 42, tune synth 0 2 8 16 b, chords organ 1 2 8 32 58, fancy synth 3 1 16 24 b, tune trumpet 1 1 24 32 b, runs synth 0 2 24 32 80']
)
more('king',
	['Creeping in', 'sad', 'straight', 138, -3, 'tune dbass 1 1 0 8 y, tune strings 1 1 8 16 a, chords strings 2 2 8 32 60, bass strings 2 1 8 32 42, tune violin 1 1 16 24 b, partner clarinet 3 1 16 24 82, drums orchestra 0 4 16 32 56, tune trumpet 0 3 24 32 b, runs violin 0 2 24 32 86'],
	['Boss fight', 'sad', 'straight', 176, -3, 'tune chip 0 1 0 16 a, bass chip 3 1 0 32 42, drums sid 1 4 4 32 56, ripple chip 1 2 8 24 72, tune chip 0 1 16 32 b, shadow chip 1 1 24 32 c, chords chip 0 2 16 32 58'],
	['Troll disco', 'sad', 'straight', 126, 0, 'drums machine 2 4 0 32 56, bass synth 3 1 0 32 42, tune synth 1 1 4 16 a, chords strings 4 2 8 32 62, tune synth 0 1 16 24 b, partner trumpet 2 1 8 32 74, tune strings 0 2 24 32 b, runs strings 4 2 22 26 80 84'],
	['Tiptoe', 'jazzy', 'swing', 120, 0, 'tune dbass 1 1 0 8 y, drums band 3 4 0 32 56, fancy clarinet 4 1 8 16 a, bass dbass 1 1 8 32 42, chords piano 4 2 8 32 62, fancy marimba 1 1 16 24 b, tune clarinet 1 1 24 32 b, partner whistle 2 1 16 32 84'],
	['Cat burglars', 'sad', 'straight', 116, 0, 'tune cats 1 1 0 16 b, bass piano 2 1 0 32 43, drums kitchen 4 4 8 32 56, shadow whistle 0 1 16 32 c, tune accordion 0 2 16 24 a, tune cats 0 2 24 32 b, runs marimba 0 2 24 32 82'],
	['Stone halls', 'desert', 'straight', 104, -2, 'bass organ 0 2 0 32 44, tune choir 0 1 0 8 a, tune choir 0 3 8 24 b, drums hands 4 4 8 32 56, chords organ 0 2 16 32 58, partner clarinet 3 1 16 32 82, tune organ 0 3 24 32 b']
)
more('jingle',
	['Sleigh ride', 'sunny', 'straight', 184, 3, 'tune bells 0 1 0 16 c, bass piano 2 1 0 32 42, chords strings 2 2 0 32 60, drums hands 1 4 4 32 56, partner whistle 2 1 8 32 86, tune trumpet 0 2 16 32 b, runs flute 4 2 14 18 84 88, runs flute 3 2 24 32 86'],
	['Big band', 'jazzy', 'swing', 168, 0, 'tune trumpet 1 3 0 16 b, bass dbass 1 1 0 32 42 44, drums band 3 4 0 32 56, chords piano 4 2 4 32 60, partner clarinet 2 1 8 16 78, fancy clarinet 4 1 16 24 c, tune trumpet 1 3 24 32 b, partner clarinet 3 1 24 32 78'],
	['First snow', 'dreamy', 'waltz', 104, 0, 'tune musicbox 0 1 0 16 c, tune musicbox 0 2 16 32 c, ripple harp 4 0 4 32 64 70, chords choir 0 0 8 32 58, bass dbass 0 1 8 32 42, partner flute 1 0 16 32 72'],
	['Carol singers', 'sunny', 'straight', 144, -2, 'tune choir 0 1 0 8 b, tune choir 0 3 8 32 b, chords organ 0 2 8 32 58, shadow bells 1 0 16 32 c, bass organ 0 1 16 32 42, partner trumpet 1 1 24 32 74'],
	['Pixel Santa', 'sunny', 'straight', 176, 0, 'tune chip 0 1 0 32 c, bass chip 3 1 0 32 43, drums sid 1 4 4 32 56, ripple chip 1 2 8 16 66, chords chip 0 2 16 32 58, fancy chip 2 1 24 32 c, runs chip 4 1 14 18 80 90'],
	['Coal for Christmas', 'sad', 'straight', 96, 0, 'tune clarinet 0 1 0 16 b, bass dbass 1 1 0 32 40, chords guitar 3 3 4 32 57, tune accordion 0 2 16 24 b, partner violin 1 1 8 32 76, drums band 5 4 16 32 56, tune violin 2 1 24 32 c']
)
more('danube',
	['Vienna ballroom', 'sunny', 'waltz', 168, 0, 'tune violin 0 1 0 16 b, bass dbass 0 1 0 32 42, chords strings 2 2 0 32 60, ripple harp 4 2 14 32 70, tune strings 2 2 16 32 b, partner flute 2 1 8 32 88, drums orchestra 0 4 22 32 56, partner trumpet 1 1 24 32 70'],
	['Ice rink', 'sunny', 'waltz', 156, 0, 'tune organ 0 1 0 16 b, bass organ 2 1 0 32 44, shadow bells 1 0 8 24 b, chords organ 0 2 16 32 60, tune organ 0 2 16 32 b, drums band 0 4 16 32 56, ripple musicbox 0 1 24 32 86'],
	['Under water', 'dreamy', 'waltz', 116, 0, 'ripple synth 5 2 0 32 72 78, tune marimba 0 1 0 16 b, chords choir 0 2 4 32 57, bass dbass 0 1 8 32 42, tune flute 2 1 16 32 b, ripple harp 4 2 16 32 64'],
	['In orbit', 'dreamy', 'waltz', 148, 0, 'chords choir 0 2 0 32 58, tune synth 2 1 0 32 b, ripple synth 0 2 8 24 74, bass synth 0 1 4 32 42, shadow bells 1 0 16 32 b, drums machine 3 4 16 32 56'],
	['River barge', 'folk', 'waltz', 172, 0, 'tune accordion 0 2 0 16 a, bass dbass 0 1 0 32 42, chords guitar 3 1 4 32 58, drums hands 2 4 8 32 56, tune whistle 0 1 16 32 c, partner accordion 3 1 16 32 66'],
	['Swimming lesson', 'jazzy', 'waltz', 160, 0, 'fancy clarinet 4 1 0 16 b, bass dbass 1 1 0 32 40 41, drums band 3 4 0 32 56, chords piano 4 2 4 32 60, tune piano 0 1 16 24 b, partner marimba 3 1 16 32 80, fancy clarinet 0 1 24 32 b']
)
more('market',
	['Market day', 'sad', 'straight', 148, 0, 'tune accordion 0 2 0 16 b, bass accordion 2 1 0 32 50, chords guitar 2 2 0 32 60, drums hands 4 4 8 32 56, tune violin 0 1 16 32 c, partner accordion 3 1 16 32 64, partner clarinet 0 1 24 32 80'],
	['Falling blocks', 'sad', 'straight', 160, -5, 'tune chip 0 1 0 32 c, bass chip 3 1 0 32 43, drums sid 1 4 8 32 56, ripple chip 0 2 8 16 64, chords chip 0 2 16 32 60, shadow chip 1 0 16 24 c, partner chip 0 1 24 32 70'],
	['Soldiers’ choir', 'sad', 'straight', 126, 0, 'tune choir 0 1 0 8 b, tune choir 0 3 8 32 b, bass dbass 0 1 4 32 42, drums orchestra 0 4 8 32 56, chords strings 1 2 16 32 58, partner trumpet 0 1 24 32 74'],
	['Three strings', 'sad', 'straight', 138, -2, 'tune guitar 3 1 0 16 c, chords guitar 3 2 0 32 56, bass guitar 2 1 8 32 46, tune guitar 3 2 16 32 c, partner violin 1 1 16 32 68, drums hands 4 3 16 32 54'],
	['Warehouse', 'sad', 'straight', 136, -2, 'drums machine 2 4 0 32 56, bass synth 3 1 0 32 42, chords synth 2 2 4 32 60, tune synth 1 1 8 16 c, ripple synth 1 2 16 24 68 84, tune synth 0 2 24 32 c, tune choir 0 1 16 24 b'],
	['Swing station', 'jazzy', 'swing', 152, 0, 'fancy violin 4 1 0 16 b, bass dbass 1 1 0 32 42 44, chords guitar 2 2 0 32 58, drums band 3 4 8 32 56, fancy clarinet 1 1 16 24 b, partner piano 2 1 8 32 78, tune trumpet 1 2 24 32 b']
)
more('auld',
	['Midnight', 'sunny', 'straight', 100, 3, 'tune piano 0 1 0 8 b, ripple piano 3 2 4 16 55, tune violin 2 1 8 16 b, tune choir 0 3 16 32 b, chords strings 0 2 16 32 58, bass dbass 0 1 8 32 42, shadow bells 1 0 24 32 c, drums orchestra 0 4 24 32 56'],
	['Pipe band', 'folk', 'straight', 92, 0, 'bass organ 4 1 0 32 45, fancy accordion 1 1 0 16 b, drums orchestra 0 4 8 32 56, fancy accordion 0 2 16 32 b, partner whistle 0 1 16 32 80, tune trumpet 0 1 24 32 b'],
	['Last waltz', 'sunny', 'waltz', 126, 3, 'tune strings 2 1 0 16 b, bass dbass 0 1 0 32 42, chords guitar 2 2 0 32 58, ripple harp 4 2 8 32 66, tune clarinet 0 1 16 24 b, tune violin 2 2 24 32 c, partner strings 1 1 16 32 70'],
	['Closing time', 'sunny', 'swing', 124, 0, 'tune accordion 0 1 0 16 b, bass piano 2 1 0 32 43, chords piano 2 2 0 32 60, drums hands 2 4 8 32 56, tune choir 0 3 16 32 b, partner whistle 0 1 16 32 80, drums kitchen 1 3 24 32 58'],
	['Fireworks', 'sunny', 'straight', 124, 0, 'drums machine 2 4 0 32 56, bass synth 3 1 0 32 42, chords synth 1 2 4 32 60, tune synth 0 2 8 24 c, ripple synth 0 2 16 32 72 84, tune trumpet 0 2 24 32 b, runs synth 4 2 22 26 80 90'],
	['Empty glasses', 'jazzy', 'swing', 80, 0, 'fancy clarinet 4 1 0 16 b, bass dbass 0 1 0 32 41, chords piano 0 2 0 32 58, drums band 3 4 8 32 56, fancy trumpet 4 1 16 32 b, partner clarinet 1 1 16 32 74']
)
more('sakura',
	['Koto garden', 'sad', 'straight', 80, 0, 'tune harp 0 1 0 16 c, bass harp 0 1 0 32 42, ripple harp 4 2 8 32 64 70, tune flute 2 1 16 32 c, chords strings 0 1 16 32 55, partner bells 2 1 16 32 84'],
	['Petal rain', 'dreamy', 'straight', 72, 0, 'ripple piano 5 0 0 32 66 70, tune musicbox 0 1 0 16 d, tune musicbox 0 2 16 32 d, chords choir 0 0 8 32 57, bass dbass 0 1 8 32 42, partner violin 1 0 16 32 66'],
	['Big drums', 'desert', 'straight', 112, 0, 'drums hands 0 4 0 32 56, bass strings 0 2 0 32 44, tune flute 0 1 4 16 c, fancy flute 1 1 16 24 c, tune strings 0 3 24 32 c, drums orchestra 0 3 16 32 48, partner guitar 3 1 16 32 66'],
	['Neon arcade', 'sad', 'straight', 144, 0, 'tune chip 0 1 0 16 c, bass chip 3 1 0 32 43, drums sid 5 4 4 32 56, ripple chip 0 2 8 24 68, chords chip 0 2 16 32 58, tune chip 0 1 16 32 d, shadow chip 1 0 24 32 d'],
	['Late train', 'jazzy', 'swing', 84, 0, 'drums machine 5 4 0 32 56, chords piano 4 2 0 32 58, bass dbass 1 1 0 32 42, fancy guitar 4 1 4 16 c, partner bells 2 1 8 32 82, tune piano 2 1 16 32 c'],
	['Spring fair', 'folk', 'straight', 132, 0, 'tune whistle 0 1 0 16 d, ripple marimba 0 2 0 32 62, bass dbass 3 1 4 32 40, drums hands 4 4 4 32 56, chords guitar 3 2 8 32 57, tune violin 0 1 16 32 c, partner flute 3 1 16 32 80']
)
// Every song has one version for the 8-bit player alone. New versions go below everything here: a version's place in the list seeds its brush strokes.
more('star', ['Moon lander', 'sunny', 'straight', 150, 0, 'tune chip 0 1 0 8 c, bass chip 3 1 0 32 42, drums sid 1 4 4 32 56, tune chip 3 1 8 16 c, ripple chip 1 2 8 16 64, chords chip 0 2 16 32 60, fancy chip 2 1 16 24 c, tune chip 0 2 24 32 c, shadow chip 1 0 24 32 c, runs chip 4 1 22 25 80 90'])
more('green', ['Dungeon', 'sad', 'waltz', 172, 0, 'tune chip 0 1 0 16 c, ripple chip 3 2 0 16 57, bass chip 0 1 4 16 42, drums sid 1 4 8 32 56, bass chip 3 1 16 32 42, chords chip 0 2 16 32 58, fancy chip 0 1 16 24 c, tune chip 0 1 24 32 c, partner chip 1 1 16 32 66'])
more('danube', ['Water level', 'sunny', 'waltz', 184, 0, 'tune chip 0 1 0 16 b, bass chip 2 1 0 16 45, ripple chip 5 1 4 16 80, drums sid 1 4 8 32 56, bass chip 3 1 16 32 42, chords chip 0 2 16 32 60, tune chip 0 1 16 32 b, shadow chip 1 0 16 24 b, ripple chip 1 2 24 32 66'])
more('auld', ['Game over', 'sunny', 'straight', 126, 0, 'tune chip 2 1 0 8 c, chords chip 0 2 0 32 60, bass chip 0 1 0 8 42, bass chip 3 1 8 32 42, drums sid 5 4 8 32 56, tune chip 0 1 8 16 c, fancy chip 1 1 16 24 c, partner chip 0 1 16 32 70, tune chip 0 1 24 32 c, shadow chip 1 0 24 32 c'])
more('ave',
	['By candlelight', 'sunny', 'straight', 60, -4, 'ripple harp 0 2 0 32 64, tune violin 2 1 0 16 c, bass dbass 0 1 4 32 42, chords strings 0 2 8 32 57, tune choir 0 3 16 32 b, partner flute 1 1 16 24 82, tune violin 2 1 24 32 c'],
	['Song and piano', 'sunny', 'straight', 56, -4, 'ripple piano 0 2 0 32 58, bass piano 0 1 0 32 40, tune choir 2 1 0 32 b'],
	['Cathedral', 'sunny', 'straight', 64, 0, 'chords organ 0 2 0 32 57, bass organ 0 1 0 32 42, tune organ 0 1 0 8 c, tune choir 0 3 8 32 b, shadow bells 1 0 16 24 c, partner trumpet 1 1 16 32 74, tune trumpet 2 1 24 32 c, drums orchestra 0 4 23 32 56'],
	['Corner café', 'jazzy', 'waltz', 104, -2, 'tune accordion 2 1 0 16 b, bass dbass 0 1 0 32 41, chords guitar 2 2 0 32 58, drums band 3 4 8 32 56, tune violin 2 1 16 24 c, partner clarinet 1 1 8 24 74, tune accordion 0 2 24 32 b'],
	['Snowfall', 'dreamy', 'straight', 58, 0, 'ripple musicbox 5 0 0 32 82, chords choir 0 0 0 16 57, tune piano 0 2 0 16 c, chords choir 0 1 16 32 57, bass synth 0 1 8 32 42, tune synth 2 1 16 32 c, partner violin 1 1 16 32 66'],
	['Slow dance', 'jazzy', 'swing', 76, 0, 'chords piano 4 2 0 32 58, bass dbass 1 1 0 32 42, tune clarinet 2 1 0 8 b, drums band 3 4 4 32 56, fancy trumpet 4 1 8 24 b, partner strings 1 1 16 32 72, tune trumpet 2 2 24 32 b'],
	['Save point', 'sunny', 'straight', 72, 0, 'ripple chip 0 2 0 16 62, tune chip 2 1 0 16 c, bass chip 0 1 4 16 42, chords chip 0 2 16 32 58, drums sid 5 4 16 32 56, bass chip 3 1 16 32 42, tune chip 0 1 16 32 c, shadow chip 1 0 16 32 b']
)
more('lawrence',
	['Music box and piano', 'sad', 'straight', 96, -4, 'tune piano 0 1 0 32 b, tune musicbox 0 0 0 32 c, bass piano 0 1 0 32 40, ripple piano 3 1 0 32 55, chords piano 0 2 16 32 60'],
	['Chamber strings', 'sad', 'straight', 86, -4, 'tune violin 2 1 0 32 b, bass strings 0 1 0 32 46, chords strings 0 2 0 32 56 59'],
	['Piano waltz', 'sad', 'waltz', 132, -4, 'tune piano 2 1 0 32 b, bass piano 2 1 0 32 45, ripple piano 3 0 16 32 76'],
	['Evening service', 'sad', 'straight', 76, -4, 'tune clarinet 2 1 0 16 b, tune choir 2 1 16 32 b, bass organ 0 1 0 32 46, chords organ 0 1 0 16 57, chords choir 0 2 16 32 58'],
	['Light trails', 'sad', 'swing', 116, -4, 'tune synth 2 1 0 32 b, bass synth 3 1 0 32 42, chords synth 2 1 4 16 56, ripple synth 2 1 16 32 82'],
	['Winter cartridge', 'sad', 'straight', 128, -4, 'tune chip 0 1 0 16 b, tune chip 3 1 16 32 b, bass chip 3 1 0 32 42, ripple chip 1 1 0 16 59, chords chip 0 1 16 32 58']
)
