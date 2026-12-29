#!/bin/bash
# fetch.sh: downloads the raw recordings the instruments are built from into /tmp/lib (about 3 GB; free licences, see CREDITS.md)
mkdir -p /tmp/lib; cd /tmp/lib
get(){ # repo, then folders
  local r=$1 n=${1##*/}; shift
  [ -d $n ] || git clone -q --filter=blob:none --no-checkout --depth 1 https://github.com/$r $n
  git -C $n sparse-checkout set --no-cone "$@"; git -C $n checkout -q && echo "$n $(du -sh --exclude=.git $n | cut -f1)"; }
S="/Idiophones/Struck Idiophones"; M="/Membranophones/Struck Membranophones"
get sgossner/VSCO-2-CE "/Strings/Solo Violin/Arco Vib" "/Strings/Solo Violin/spic" "/Strings/Violin Section/susVib" "/Strings/Violin Section/Spic" "/Strings/Viola Section/susvib" "/Strings/Cello Section/susvib" "/Strings/Cello Section/spic" "/Strings/Solo Contrabass/Pizz" "/Strings/Solo Contrabass/SusVib" "/Woodwinds/Flute/susvib" "/Woodwinds/Flute/expvib" "/Woodwinds/Flute/stac" "/Woodwinds/Clarinet/susLong" "/Woodwinds/Clarinet/stac" "/Brass/Trumpet/sus" "/Brass/Trumpet/susvib" "/Brass/Trumpet/stac" &
get sgossner/VCSL "/Aerophones/Edge-blown Aerophones/Pipe Organ" "/Chordophones/Zithers/Harpsichord, French" "/Chordophones/Zithers/Harpsichord, Flemish" "/Chordophones/Composite Chordophones/Concert Harp" "$S/Marimba" "$S/Glockenspiel" "$S/Tubular Bells 1" "$S/Tubular Bells 2" "$S/Claps" "$S/Cajon" "$S/Clash Cymbals 1" "$S/Suspended Cymbal 1" "$S/Triangles" "$S/Shaker, Small" "$S/Tambourine 1" "$S/Tambourine 2" "$S/Cowbells" "$S/Finger Cymbals" "$M/Timpani 1" "$M/Bass Drum 1" "$M/Conga" "$M/Bongos" "$M/Snare Drum, Modern 1" "$M/Snare Drum, Rope Tension" "$M/Frame Drum" &
get sfzinstruments/karoryfer.sneakybass "/*" &
get tidalcycles/sounds-tr808-fischer "/*" &
get freepats/button-accordion-HN "/*" &
get freepats/spanish-classical-guitar "/*" &
wait
# Salamander: every third semitone, a soft, a medium and a loud layer
cd SalamanderGrandPiano; git sparse-checkout set --no-cone $(for v in 5 9 13; do echo "*v$v.flac"; done); git checkout -q; echo "Salamander $(du -sh --exclude=.git . | cut -f1)"
echo FETCHED
# the drum kit (stereo room pair plus close microphones) and the nylon guitar
get sfzinstruments/virtuosity_drums $(for m in mid kickmic; do echo "/Samples/$m/kick/*snoff_vl[234]_rr[123].flac"; done) $(for m in mid snaremic; do echo "/Samples/$m/snare/*center_vl*.flac" "/Samples/$m/snare/*flam*.flac" "/Samples/$m/htom/*_center_*" "/Samples/$m/ltom/*_center_*"; done) $(for m in mid oh; do echo "/Samples/$m/hh/*" "/Samples/$m/ride/*" "/Samples/$m/crash/*crash_crash*"; done)
cd /tmp/lib; mkdir -p guitar; [ -d guitar/wav ] || { curl -sL -o guitar/g.zip https://github.com/facebookincubator/Meta-open-sound/releases/download/meta-nylon-guitar-v1.0.1/meta-open-sound-meta-nylon-guitar-wav.zip; unzip -qo guitar/g.zip -d guitar/wav; rm guitar/g.zip; }
# Salamander (the block above expects a clone), the choir, and the Freesound recordings (all CC0; checked one by one)
[ -d /tmp/lib/SalamanderGrandPiano ] || echo "clone sfzinstruments/SalamanderGrandPiano (sparse) before the Salamander block"
mkdir -p /tmp/lib/choir /tmp/lib/hq; cd /tmp/lib/choir; for p in S A T B; do curl -sL -o $p.zip https://github.com/thepok/epic-choir/releases/download/v1.0/epic-choir-v1.0-$p.zip; unzip -qo $p.zip; rm $p.zip; done
cd /tmp/lib/hq; for id in 832332 832333 832334 832335 832336 832337 832338 832339 832341 832342 832392 832320 110011 333916 436541 214759 741166 479272 757185 201993 201998 202015 401706 679051 148993 791252 573157 329961 329962 329963; do u=$(curl -sL -A Mozilla/5.0 https://freesound.org/s/$id/ | grep -oE "https://cdn.freesound.org/previews/[0-9]+/${id}_[0-9]+-hq.mp3" | head -1); curl -sL -A Mozilla/5.0 "$u" -o $id.mp3; done
