# Song painter

**Paint a song. [Play it in your browser.](https://schani.github.io/song-painter/)**

[![Five songs playing: a starry night, a lava cave, a cathedral, a river and New Year's fireworks](docs/film.webp)](https://schani.github.io/song-painter/)

Every song hides a whole orchestra under the paint. Each brush uncovers one part of it: the tune, a second voice, chords, ripples, bass or drums. Where you paint decides what you hear. Left to right is time, low to high is pitch, and a fatter brush brings in more notes. Whatever you paint fits the song, so you cannot play a wrong note.

There are 12 songs, 82 ready-made versions, 10 brushes with 50 styles, 20 players and 6 drum kits. **Shuffle** composes a new version every time.

[![Ave Maria by candlelight](docs/page.jpg)](https://schani.github.io/song-painter/)

## Every song lives in its own world

The paint is wet. It creeps along its bristles, ripples when a note sounds and gives way to your brush. Candles lean away from your hand, fish scatter, and eyes in the lava follow the music.

| | |
| --- | --- |
| ![Ode to Joy](docs/song-ode.jpg) **Ode to Joy**, Beethoven | ![Twinkle, Twinkle](docs/song-star.jpg) **Twinkle, Twinkle**, French folk tune |
| ![Greensleeves](docs/song-green.jpg) **Greensleeves**, English | ![Für Elise](docs/song-elise.jpg) **Für Elise**, Beethoven |
| ![Ave Maria](docs/song-ave.jpg) **Ave Maria**, Schubert | ![Mountain King](docs/song-king.jpg) **In the Hall of the Mountain King**, Grieg |
| ![Jingle Bells](docs/song-jingle.jpg) **Jingle Bells**, Pierpont | ![The Blue Danube](docs/song-danube.jpg) **The Blue Danube**, Johann Strauss |
| ![Korobeiniki](docs/song-market.jpg) **Korobeiniki**, Russian folk song | ![Auld Lang Syne](docs/song-auld.jpg) **Auld Lang Syne**, Scottish |
| ![Sakura](docs/song-sakura.jpg) **Sakura**, Japanese | ![Merry Christmas, Mr. Lawrence](docs/song-lawrence.jpg) **Merry Christmas, Mr. Lawrence**, Ryuichi Sakamoto |

![The song book](docs/songs.jpg)

## Every song has its own versions

Mountain King creeps in, goes disco or gets burgled by cats. Each song also has a version for the 8-bit player alone, which imitates the sound chip of the Commodore 64.

![The versions of Mountain King](docs/versions.jpg)

## The players breathe

Nobody great plays like a clock, and nobody great wobbles either. Alone, the players hold the beat nearly flat, slow a little into the end of a line and are back in tempo with the next note. As soon as somebody drums, they keep the beat. The tune comes a hair before its accompaniment, a jazz soloist leans back, and the band in the Blue Danube plays Vienna's early second beat. Each line swells toward its highest note and fades as it comes to rest. The shape comes from 22 pianists playing Mozart and Schubert in the [Vienna 4x22 corpus](https://github.com/CPJKU/vienna4x22) (Werner Goebl, CC BY 4.0), at about half their strength.

## By day, and on a phone

The page follows your light or dark theme and fits a phone.

<p>
<img src="docs/day.jpg" alt="Für Elise in the light theme" width="72%">
<img src="docs/phone.jpg" alt="Sakura on a phone" width="24%">
</p>

## How it works

The whole arrangement exists before you touch the page. Everything you hear is computed from the song's settings and your strokes, so the same paint in the same place always uncovers the same notes.

1. [`songs.js`](src/songs.js) holds each tune as steps of a scale, with its own chords. When you change the mood, the tune moves to another scale and a small search finds new chords for it.
2. [`core.js`](src/core.js) turns a stroke into lanes of time and pitch, and each brush reads its notes out of those lanes: the tune, a harmony below it, or an arpeggio through the chord.
3. [`feel.js`](src/feel.js) turns the score into a performance. It bends one pulse that all players, the playhead and the words share, and moves single notes a few hundredths of a second off it.
4. [`audio.js`](src/audio.js) and [`play.js`](src/play.js) play them. Most players are short recordings of real instruments. [`sid.js`](src/sid.js) emulates the C64 chip, with its filter and its fast arpeggios.
5. [`worlds.js`](src/worlds.js), [`gl.js`](src/gl.js) and [`draw.js`](src/draw.js) paint it all with WebGL. The ground, the strokes and the notes write a colour and a height, a grid of ripples bends them, and one lighting pass lights the relief.

The idea comes from [Piers Cowburn's city toy](https://typo.toys/city), where a brush uncovers a city that was there all along.

## Build it

```sh
npm install
npm run build   # writes dist/index.html, one file that needs nothing else, and dist/web, the published page
npm test        # checks every song, every version and a few hundred shuffles
```

Open `dist/index.html` in a browser. A push to `main` tests, builds and publishes `dist/web`, which fetches each player's recordings only when a song first needs them. A visitor downloads about 1.8 MB before the opening song plays, instead of 3 MB for all players.

To add a song, add its notes to [`songs.js`](src/songs.js), a world to [`worlds.js`](src/worlds.js), a title picture to [`art/`](art) and at least six versions, one of them for the 8-bit player, to the end of [`versions.js`](src/versions.js). The tools that made the sounds, the art and these pictures are in [`tools/`](tools).

## Credits

The piano is the [Salamander Grand](https://github.com/sfzinstruments/SalamanderGrandPiano) by Alexander Holm (CC BY 3.0), and the choir is [epic-choir](https://github.com/thepok/epic-choir) by thepok, from VocalSet (CC BY 4.0). All other recordings are CC0. [CREDITS.md](CREDITS.md) lists every source.

## License

[MIT](LICENSE), except for Ryuichi Sakamoto’s composition *Merry Christmas, Mr. Lawrence* and the recordings in [`sound/`](sound). The recordings keep the licenses listed in [CREDITS.md](CREDITS.md).
