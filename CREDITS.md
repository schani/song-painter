# Credits

## Recordings

Nearly every player is a recording of the real thing, cut into short notes, tuned, looped and matched in loudness by [`tools/sound/build-rec.py`](tools/sound/build-rec.py). The results are in [`sound/`](sound). Two of them ask for credit:

| Player | Source | Licence |
| --- | --- | --- |
| Piano | [Salamander Grand Piano](https://github.com/sfzinstruments/SalamanderGrandPiano) by Alexander Holm | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) |
| Choir | [epic-choir](https://github.com/thepok/epic-choir) by thepok, from [VocalSet](https://doi.org/10.5281/zenodo.1442513) (Wilkins, Seetharaman, Wahl, Pardo 2018) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |

`sound/piano.mp3` and `sound/choir.mp3` stay under those licences. Everything else was given away under [CC0](https://creativecommons.org/publicdomain/zero/1.0/):

| Players | Source |
| --- | --- |
| Violin, strings, flute, clarinet, trumpet | [VS Chamber Orchestra: Community Edition](https://github.com/sgossner/VSCO-2-CE) by Versilian Studios and Ivy Audio |
| Organ, harpsichord, harp, marimba, bells, orchestra and hand drums | [Versilian Community Sample Library](https://github.com/sgossner/VCSL) |
| Double bass | [Sneakybass](https://github.com/sfzinstruments/karoryfer.sneakybass) by Karoryfer Samples |
| Guitar | [Meta Open Sound](https://github.com/facebookincubator/Meta-open-sound), nylon guitar |
| Accordion | [Button Accordion HN](https://github.com/freepats/button-accordion-HN) by Jeff Stauffer for FreePats |
| Drum kit | [Virtuosity Drums](https://github.com/sfzinstruments/virtuosity_drums) by Versilian Studios and Karoryfer Samples |
| Drum machine | [Roland TR-808](https://github.com/tidalcycles/sounds-tr808-fischer) recorded by Michael Fischer |
| Music box | [moodyfingers](https://freesound.org/people/moodyfingers/packs/44539/) on Freesound |
| Whistling | [HOrvi64](https://freesound.org/s/832320/) on Freesound |
| Cats | [tuberatanka](https://freesound.org/s/110011/), [lextrack](https://freesound.org/s/333916/), [Mafon2](https://freesound.org/s/436541/), [peridactyloptrix](https://freesound.org/s/214759/), [Kinoton](https://freesound.org/s/741166/), [steffcaffrey](https://freesound.org/s/479272/) and [HenKonen](https://freesound.org/s/757185/) on Freesound |
| Pots and pans | ryancacophony ([1](https://freesound.org/s/201993/), [2](https://freesound.org/s/201998/), [3](https://freesound.org/s/202015/)), [tbone1999](https://freesound.org/s/401706/), [komit.wav](https://freesound.org/s/679051/), [quatricise](https://freesound.org/s/791252/), [fleurescence](https://freesound.org/s/573157/), soundjoao ([1](https://freesound.org/s/329961/), [2](https://freesound.org/s/329962/), [3](https://freesound.org/s/329963/)) and [a former member](https://freesound.org/s/148993/) on Freesound |

[`tools/sound/fs-licences.sh`](tools/sound/fs-licences.sh) reads the licence of each Freesound recording from its own page.

The Synth is computed, and so are the 8-bit player and its drums, which imitate the sound chip of the Commodore 64.

## Songs

All eleven tunes are out of copyright, and so are the words. The notes were checked against free transcriptions, among them those of the [Mutopia Project](https://www.mutopiaproject.org/) (*Für Elise*, *The Blue Danube*, *Ave Maria*), the [OpenScore Lieder Corpus](https://github.com/OpenScore/Lieder) (*Ave Maria*) and Wikipedia.

Every song has to fill sixteen bars, so a few are not note for note:

- *Für Elise* lingers in its middle for two extra bars.
- *Sakura* sings its last line twice.
- *Greensleeves* ends with a folk variant.
- *Ave Maria* goes from the fourth line straight to the closing "Ave Maria".

## Pictures

The song titles and the players were painted by an image model. Everything else on the page is painted live by the code.
