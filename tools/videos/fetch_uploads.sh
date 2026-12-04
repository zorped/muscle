#!/bin/sh
# Step 1: list each handle-based trusted channel's uploads (metadata only, nothing downloaded).
# Needs yt-dlp (pip install yt-dlp). Output: uploads/<handle>.tsv  (id <TAB> title <TAB> duration_s)
# Run from the Mac / any machine with internet; the Ubuntu box has none.
set -e
cd "$(dirname "$0")"; mkdir -p uploads
for h in RenaissancePeriodization JeffNippard SquatUniversity JeremyEthier AlanThrall MuscleandStrength ACEFitness bodybuildingcom; do
  yt-dlp --flat-playlist --print "%(id)s	%(title)s	%(duration)s" "https://www.youtube.com/@$h/videos" > "uploads/$h.tsv"
  echo "$h $(wc -l < uploads/$h.tsv)"
done
