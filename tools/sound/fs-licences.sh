#!/bin/bash
# fs-licences.sh: prints id, author, title and licence of every Freesound recording the page uses, read from each sound's own page
for id in 832332 832333 832334 832335 832336 832337 832338 832339 832341 832342 832392 832320 110011 333916 436541 214759 741166 479272 757185 201993 201998 202015 401706 679051 148993 791252 573157 329961 329962 329963; do
  h=$(curl -sL -m 20 -A Mozilla/5.0 https://freesound.org/s/$id/)
  t=$(echo "$h" | grep -oE '<title>[^<]*' | head -1 | sed 's/<title>//')
  u=$(echo "$h" | grep -oE "/people/[^/\"]+/sounds/$id" | head -1 | cut -d/ -f3)
  l=$(echo "$h" | grep -oE 'https?://creativecommons.org/[a-z]+/[a-z0-9./-]+' | sort -u | tr '\n' ' ')
  echo "$id | $u | $t | $l"
done
