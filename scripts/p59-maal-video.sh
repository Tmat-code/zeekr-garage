#!/usr/bin/env bash
# P59 - forundersøgelse: hvad koster det Pixa at omkode et telefonklip?
#
# Kør på Pixa (som en bruger der må køre docker, typisk med sudo):
#   curl -fsSL https://raw.githubusercontent.com/Tmat-code/zeekr-garage/main/scripts/p59-maal-video.sh -o /tmp/p59.sh && sudo bash /tmp/p59.sh; rm -f /tmp/p59.sh
#
# Hvad scriptet gør:
#   - Rører IKKE databasen, Coolify eller appen. Læser kun /proc og kalder siden udefra.
#   - Henter ffmpeg som et docker-image (fjernes igen bagefter, hvis det ikke var her i forvejen).
#   - Laver to test-klip i /tmp/p59-maal (telefon-agtige: HEVC i .mov med GPS-placering).
#   - Omkoder dem som vi ville gøre i drift (H.264 MP4, uden metadata/GPS) og måler
#     tid, CPU, RAM og hvor hurtigt zeekr-garage.dk svarer imens.
#   - Rydder alt op til sidst (også hvis man trykker Ctrl+C).
#
# Valgfrit: læg et rigtigt telefonklip på Pixa og giv stien som argument:
#   sudo bash /tmp/p59.sh /sti/til/klip.mov
# Kun dit eget klip (springer de kunstige klip over, tager få minutter, sletter klippet bagefter):
#   sudo P59_KUN_EGET=1 bash /tmp/p59.sh /tmp/eget-klip.mov
#
# Varighed: ca. 10-15 minutter. Kopiér blokken "P59 RESULTAT" til sidst og send den til Claude.

set -u
export LC_ALL=C

DIR=/tmp/p59-maal
IMG=linuxserver/ffmpeg:latest
SITE=${P59_SITE:-https://zeekr-garage.dk/forum}
EGET_KLIP=${1:-}
LOKAL=${P59_LOKAL:-0}          # 1 = brug lokal ffmpeg i stedet for docker (kun til test af scriptet)
KORT=${P59_KORT:-0}            # 1 = små klip (kun til test af scriptet)
KUN_EGET=${P59_KUN_EGET:-0}    # 1 = mål kun det rigtige klip (argument 1)
AMAP='-map 0:a:0?'             # hvilket lydspor der bruges (sættes for eget klip)
TONEMAP=''                     # HDR -> almindelig video (sættes hvis klippet er HDR)
IMG_FANDTES=1
SAMPLER_PID=""

ts() { date '+%H:%M:%S'; }
log() { echo "[$(ts)] $*"; }

ryd_op() {
  [ -n "$SAMPLER_PID" ] && kill "$SAMPLER_PID" 2>/dev/null
  if [ "$LOKAL" != 1 ]; then
    docker ps -aq --filter "name=p59-" | xargs -r docker rm -f >/dev/null 2>&1
    # filer lavet af containeren kan være ejet af root - slet dem via containeren
    [ -d "$DIR" ] && docker run --rm -v "$DIR":/w --entrypoint sh "$IMG" -c 'rm -rf /w/* /w/.[!.]*' >/dev/null 2>&1
    if [ "$IMG_FANDTES" = 0 ]; then docker rmi "$IMG" >/dev/null 2>&1; fi
  fi
  rm -rf "$DIR"
}
trap ryd_op EXIT
trap 'echo; log "Afbrudt - rydder op"; exit 130' INT TERM

# ---------- hjælpere ----------

# ff <navn> <cpus|0> <ffmpeg-argumenter...>   (cpus 0 = intet loft)
ff() {
  local navn=$1 cpus=$2; shift 2
  if [ "$LOKAL" = 1 ]; then
    (cd "$DIR" && ffmpeg -nostdin "$@")
  else
    local loft=()
    [ "$cpus" != 0 ] && loft=(--cpus="$cpus")
    docker run --rm --name "p59-$navn-$$-$RANDOM" "${loft[@]}" -v "$DIR":/w -w /w "$IMG" -nostdin "$@"
  fi
}
fp() {
  if [ "$LOKAL" = 1 ]; then (cd "$DIR" && ffprobe "$@")
  else docker run --rm --name "p59-probe-$$-$RANDOM" -v "$DIR":/w -w /w --entrypoint ffprobe "$IMG" "$@"; fi
}

# CPU: samlet "optaget" i procent af hele maskinen mellem to aflæsninger af /proc/stat
cpu_snap() { awk '/^cpu /{t=0; for(i=2;i<=NF;i++) t+=$i; print t, $5+$6}' /proc/stat; }
cpu_pct() { # <før "total idle"> <efter "total idle">
  echo "$1 $2" | awk '{dt=$3-$1; di=$4-$2; if(dt>0) printf "%.0f", 100*(dt-di)/dt; else print "?"}'
}
mem_avail_mb() { awk '/MemAvailable/{printf "%d", $2/1024}' /proc/meminfo; }

# Baggrunds-måler: hvert sekund ét kald til siden + laveste ledige RAM
start_sampler() { # <fil>
  local f=$1; : > "$f"; : > "$f.mem"
  (
    while :; do
      curl -s -o /dev/null --max-time 20 -w '%{time_total} %{http_code}\n' "$SITE" >> "$f" 2>/dev/null
      mem_avail_mb >> "$f.mem"; echo >> "$f.mem"
      sleep 1
    done
  ) &
  SAMPLER_PID=$!
}
stop_sampler() { [ -n "$SAMPLER_PID" ] && kill "$SAMPLER_PID" 2>/dev/null; wait "$SAMPLER_PID" 2>/dev/null; SAMPLER_PID=""; }
site_stats() { # <fil> -> "median 0.31 s, max 0.52 s, fejl 0 (n=12)"
  awk '{print $1, $2}' "$1" | sort -n | awk '
    {v[NR]=$1; if($2!="200") e++}
    END{ if(NR==0){print "ingen målinger"; exit}
         m=(NR%2)? v[(NR+1)/2] : (v[NR/2]+v[NR/2+1])/2
         printf "median %.2f s, max %.2f s, ikke-200: %d (n=%d)", m, v[NR], e+0, NR }'
}
min_mem() { grep -E '^[0-9]+$' "$1.mem" | sort -n | head -1; }

RES=()   # resultatlinjer
note() { RES+=("$*"); }

# maxrss + CPU-sekunder fra ffmpeg -benchmark i en log
bench() { # <log>
  local rss ut st
  rss=$(grep -o 'maxrss=[0-9]*' "$1" | tail -1 | cut -d= -f2)
  ut=$(grep -o 'utime=[0-9.]*' "$1" | tail -1 | cut -d= -f2)
  st=$(grep -o 'stime=[0-9.]*' "$1" | tail -1 | cut -d= -f2)
  echo "${rss:-0} ${ut:-0} ${st:-0}"
}

# Omkodning som i drift: H.264 MP4, længste side højst <max>, højst 30 fps, AAC, uden metadata/GPS
omkod_args() { # <ind> <ud> <maks-px>
  local mx=$3
  echo "-hide_banner -y -benchmark -i $1 -map 0:v:0 $AMAP -map_metadata -1 -map_chapters -1 \
-vf ${TONEMAP:+$TONEMAP,}scale=w='if(gte(iw,ih),min($mx,iw),-2)':h='if(gte(iw,ih),-2,min($mx,ih))',fps=30 \
-c:v libx264 -preset veryfast -crf 26 -profile:v high -pix_fmt yuv420p -color_primaries bt709 -color_trc bt709 -colorspace bt709 \
-c:a aac -b:a 128k -ac 2 -movflags +faststart $2"
}

# Én måling: <id> <beskrivelse> <cpus> <ind> <maks-px>
maal_en() {
  local id=$1 besk=$2 cpus=$3 ind=$4 mx=$5 ud="ud-$1.mp4"
  log "$id: $besk"
  start_sampler "$DIR/s-$id"
  local c0 t0 t1 c1
  c0=$(cpu_snap); t0=$(date +%s.%N)
  # shellcheck disable=SC2046
  ff "$id" "$cpus" $(omkod_args "$ind" "$ud" "$mx") > "$DIR/log-$id" 2>&1
  local rc=$?
  t1=$(date +%s.%N); c1=$(cpu_snap)
  stop_sampler
  local tid cpu b rss ut st kb
  tid=$(echo "$t0 $t1" | awk '{printf "%.1f", $2-$1}')
  cpu=$(cpu_pct "$c0" "$c1")
  read -r rss ut st <<<"$(bench "$DIR/log-$id")"
  kb=$(du -k "$DIR/$ud" 2>/dev/null | cut -f1)
  if [ $rc -ne 0 ]; then
    note "$id FEJL (rc=$rc): $(tail -3 "$DIR/log-$id" | tr '\n' ' ')"
    return
  fi
  note "$id $besk | tid ${tid} s | CPU-arbejde $(echo "$ut $st" | awk '{printf "%.0f", $1+$2}') kerne-s | Pixa i alt ${cpu} % CPU | ffmpeg RAM $((rss/1024)) MB | laveste ledige RAM $(min_mem "$DIR/s-$id") MB | resultat $((kb/1024)).$(((kb%1024)*10/1024)) MB | siden: $(site_stats "$DIR/s-$id")"
}

# ---------- 0. Udgangspunkt ----------
echo "=============================================="
log "P59-måling starter på $(hostname)"
mkdir -p "$DIR" || { echo "Kan ikke lave $DIR"; exit 1; }
if [ "$LOKAL" != 1 ]; then
  command -v docker >/dev/null || { echo "docker findes ikke - kør scriptet på Pixa med sudo"; exit 1; }
  docker info >/dev/null 2>&1 || { echo "docker svarer ikke - prøv med sudo"; exit 1; }
fi

note "Maskine: $(uname -m), $(nproc) kerner, $(awk -F: '/model name/{gsub(/^ +/,"",$2); print $2; exit}' /proc/cpuinfo)"
note "RAM: $(free -m | awk '/^Mem:/{printf "%d MB i alt, %d MB ledig (available)", $2, $7}')"
note "Disk /tmp: $(df -h /tmp | awk 'NR==2{print $4" fri"}')"

# Vent til Pixa er i ro (fx et Coolify-deploy der bygger)
for i in $(seq 1 30); do
  l1=$(awk '{print $1}' /proc/loadavg)
  if awk -v l="$l1" 'BEGIN{exit !(l < 1.5)}'; then break; fi
  [ "$i" = 1 ] && log "Pixa har travlt (load $l1) - venter op til 5 min på ro..."
  sleep 10
done
note "Load ved start: $(cut -d' ' -f1-3 /proc/loadavg)"

log "Måler 20 s i ro (siden + CPU) ..."
start_sampler "$DIR/s-ro"; c0=$(cpu_snap); sleep 20; c1=$(cpu_snap); stop_sampler
note "I RO (20 s): Pixa i alt $(cpu_pct "$c0" "$c1") % CPU | laveste ledige RAM $(min_mem "$DIR/s-ro") MB | siden: $(site_stats "$DIR/s-ro")"
if [ "$LOKAL" != 1 ]; then
  note "Top-containere i ro: $(docker stats --no-stream --format '{{.CPUPerc}} {{.MemUsage}} {{.Name}}' | sort -rn | head -4 | awk '{printf "%s %s %s; ", $1, $2, substr($NF,1,24)}')"
fi

# ---------- 1. ffmpeg-image ----------
if [ "$LOKAL" != 1 ]; then
  if ! docker image inspect "$IMG" >/dev/null 2>&1; then
    IMG_FANDTES=0
    log "Henter $IMG ..."
    docker pull -q "$IMG" >/dev/null || { echo "Kunne ikke hente $IMG"; exit 1; }
  fi
  note "ffmpeg: $(ff ver 0 -hide_banner -version 2>/dev/null | head -1 | cut -c1-40), image $(docker image inspect -f '{{.Size}}' "$IMG" | awk '{printf "%d MB", $1/1048576}')"
fi

# ---------- 1b. Kun eget klip ----------
info() { fp -v error -show_entries format=duration,size,bit_rate:stream=codec_name,width,height -of compact=p=0:nk=1 "$1" 2>/dev/null | tr '\n' ' '; }
gps_i() { fp -v error -show_entries format_tags -of default=nw=1 "$1" 2>/dev/null | grep -ci 'location' ; }
if [ "$KUN_EGET" = 1 ]; then
  [ -n "$EGET_KLIP" ] && [ -f "$EGET_KLIP" ] || { echo "Klippet findes ikke: '$EGET_KLIP'"; exit 1; }
  KC="klipC.${EGET_KLIP##*.}"; cp "$EGET_KLIP" "$DIR/$KC"
  note "Eget klip: $(du -k "$EGET_KLIP" | awk '{printf "%.1f MB", $1/1024}')"
  while IFS= read -r l; do note "  spor: $l"; done < <(fp -v error -show_entries stream=index,codec_type,codec_name,profile,width,height,pix_fmt,color_transfer,color_primaries,avg_frame_rate,channels -of compact=p=0 "$KC" 2>/dev/null)
  note "  varighed/bitrate: $(fp -v error -show_entries format=duration,bit_rate -of compact=p=0 "$KC" 2>/dev/null) | GPS-felter: $(gps_i "$KC")"
  # lyd: første AAC-spor (iPhones rumlige lyd ligger i et andet format)
  aidx=$(fp -v error -select_streams a -show_entries stream=index,codec_name -of csv=p=0 "$KC" 2>/dev/null | awk -F, '$2=="aac"{print $1; exit}')
  if [ -n "$aidx" ]; then AMAP="-map 0:$aidx"; else AMAP='-map 0:a:0?'; fi
  note "  lydspor der bruges: ${aidx:-første (intet AAC fundet)}"
  trc=$(fp -v error -select_streams v:0 -show_entries stream=color_transfer -of default=nw=1:nk=1 "$KC" 2>/dev/null | head -1 | tr -d ',[:space:]')
  note "  zscale (til HDR-omregning) findes i ffmpeg: $(ff filt 0 -hide_banner -filters 2>/dev/null | grep -c ' zscale ')"
  ff e0 0 -hide_banner -y -i "$KC" -map 0:v:0 $AMAP -c copy -map_metadata -1 -map_chapters -1 -movflags +faststart ud-e0.mp4 > "$DIR/log-e0" 2>&1
  note "E0 kun metadata fjernet | GPS-felter bagefter: $(gps_i ud-e0.mp4)"
  case "$trc" in
    arib-std-b67|smpte2084)
      TM='zscale=t=linear:npl=100,format=gbrpf32le,zscale=p=bt709,tonemap=tonemap=hable:desat=0,zscale=t=bt709:m=bt709:r=tv,format=yuv420p'
      note "  HDR fundet ($trc) - måler med og uden omregning af farver"
      TONEMAP=''; maal_en E2 "eget klip -> 720p UDEN HDR-omregning, loft 2" 2 "$KC" 1280
      TONEMAP=$TM; maal_en E1 "eget klip -> 720p MED HDR-omregning, loft 2 (drift)" 2 "$KC" 1280
      ;;
    *) note "  ikke HDR (${trc:-ukendt})"; maal_en E1 "eget klip -> 720p, loft 2 (drift)" 2 "$KC" 1280 ;;
  esac
  note "E1-resultat: $(fp -v error -show_entries stream=codec_name,width,height,pix_fmt,color_transfer:format=duration,size -of compact=p=0:nk=1 ud-E1.mp4 2>/dev/null | tr '\n' ' ')| GPS-felter: $(gps_i ud-E1.mp4)"
  case "$EGET_KLIP" in /tmp/*) rm -f "$EGET_KLIP" && note "  originalen $EGET_KLIP slettet";; esac
  log "Rydder op ..."
  trap - EXIT; ryd_op
  note "Oprydning: $([ -e "$DIR" ] && echo 'MAPPE FINDES STADIG' || echo '0 filer, mappen væk') | test-containere tilbage: $([ "$LOKAL" = 1 ] && echo 0 || docker ps -aq --filter 'name=p59-' | wc -l) | $([ "$LOKAL" = 1 ] && echo '(lokal test)' || { [ "$IMG_FANDTES" = 0 ] && { docker image inspect "$IMG" >/dev/null 2>&1 && echo 'IMAGE FINDES STADIG' || echo 'image fjernet'; } || echo 'image fandtes i forvejen - urørt'; })"
  echo; echo "=========== P59 EGET KLIP ($(date '+%d-%m %H:%M')) ==========="
  for l in "${RES[@]}"; do echo "$l"; done
  echo "=========== SLUT ==========="
  exit 0
fi

# ---------- 2. Test-klip (måles ikke) ----------
if [ "$KORT" = 1 ]; then A_S=4; B_S=2; B_LOOP=1; B_RES=1280x720; else A_S=30; B_S=10; B_LOOP=5; B_RES=3840x2160; fi
GPS='+55.6200+011.9200/'
log "Laver klip A: 1080p, ${A_S} s, HEVC 8 Mbit/s, 30 fps, .mov med GPS (som en telefon) ..."
ff gena 0 -hide_banner -y \
  -f lavfi -i "testsrc2=s=1920x1080:r=30:d=$A_S,noise=alls=14:allf=t+u" \
  -f lavfi -i "sine=f=330:d=$A_S" \
  -c:v libx265 -preset ultrafast -b:v 8M -tag:v hvc1 -pix_fmt yuv420p -x265-params log-level=error \
  -c:a aac -b:a 128k -ac 2 -metadata location="$GPS" -metadata "com.apple.quicktime.location.ISO6709=$GPS" \
  -movflags use_metadata_tags klipA.mov > "$DIR/log-gena" 2>&1 || { tail -5 "$DIR/log-gena"; exit 1; }
log "Laver klip B: 4K, $((B_S*(B_LOOP+1))) s, HEVC 25 Mbit/s (værste fornuftige tilfælde) ..."
ff genb 0 -hide_banner -y \
  -f lavfi -i "testsrc2=s=$B_RES:r=30:d=$B_S,noise=alls=14:allf=t+u" \
  -f lavfi -i "sine=f=330:d=$B_S" \
  -c:v libx265 -preset ultrafast -b:v 25M -tag:v hvc1 -pix_fmt yuv420p -x265-params log-level=error \
  -c:a aac -b:a 128k -ac 2 -metadata location="$GPS" klipB10.mov > "$DIR/log-genb" 2>&1 || { tail -5 "$DIR/log-genb"; exit 1; }
ff loopb 0 -hide_banner -y -stream_loop "$B_LOOP" -i klipB10.mov -c copy -map_metadata 0 -movflags use_metadata_tags klipB.mov > "$DIR/log-loopb" 2>&1 || { tail -5 "$DIR/log-loopb"; exit 1; }
rm -f "$DIR/klipB10.mov"

note "Klip A: $(info klipA.mov)| GPS-felter: $(gps_i klipA.mov)"
note "Klip B: $(info klipB.mov)| GPS-felter: $(gps_i klipB.mov)"
if [ -n "$EGET_KLIP" ]; then
  if [ -f "$EGET_KLIP" ]; then cp "$EGET_KLIP" "$DIR/klipC.${EGET_KLIP##*.}"; KC="klipC.${EGET_KLIP##*.}"
    note "Klip C (eget): $(info "$KC")| GPS-felter: $(gps_i "$KC")"
  else note "Klip C: filen $EGET_KLIP findes ikke - sprunget over"; EGET_KLIP=""; fi
fi

# ---------- 3. Målinger ----------
log "T0: kun fjern metadata (ingen omkodning) ..."
t0=$(date +%s.%N)
ff t0 0 -hide_banner -y -i klipA.mov -map 0 -c copy -map_metadata -1 -map_chapters -1 -movflags +faststart ud-t0.mp4 > "$DIR/log-t0" 2>&1
note "T0 klip A kun metadata fjernet (ingen omkodning) | tid $(echo "$t0 $(date +%s.%N)" | awk '{printf "%.1f", $2-$1}') s | GPS-felter bagefter: $(gps_i ud-t0.mp4)"

maal_en T1 "klip A -> 720p, intet CPU-loft" 0 klipA.mov 1280
maal_en T2 "klip A -> 720p, loft 2 kerner (drift-forslag)" 2 klipA.mov 1280
maal_en T3 "klip A -> 1080p, loft 2 kerner" 2 klipA.mov 1920
maal_en T4 "klip B (4K 60 s) -> 720p, loft 2 kerner" 2 klipB.mov 1280
[ -n "$EGET_KLIP" ] && maal_en T4C "eget klip -> 720p, loft 2 kerner" 2 "$KC" 1280

# Tjek af resultatet fra T2: codec, størrelse, varighed, GPS
note "T2-resultat: $(info ud-T2.mp4)| GPS-felter: $(gps_i ud-T2.mp4)"
log "Stillbillede (forhåndsvisning) fra klip A ..."
t0=$(date +%s.%N)
ff thumb 2 -hide_banner -y -ss 1 -i klipA.mov -frames:v 1 -vf "scale=w='min(1280,iw)':h=-2" -map_metadata -1 thumb.jpg > "$DIR/log-thumb" 2>&1
note "Stillbillede | tid $(echo "$t0 $(date +%s.%N)" | awk '{printf "%.1f", $2-$1}') s | $(du -k "$DIR/thumb.jpg" 2>/dev/null | cut -f1) kB"

# T5: 3 samtidige uden styring
log "T5: 3 uploads på samme tid, uden loft ..."
start_sampler "$DIR/s-T5"; c0=$(cpu_snap); t0=$(date +%s.%N)
for n in 1 2 3; do
  # shellcheck disable=SC2046
  ( s=$(date +%s.%N); ff "T5-$n" 0 $(omkod_args klipA.mov "ud-T5-$n.mp4" 1280) > "$DIR/log-T5-$n" 2>&1
    echo "$s $(date +%s.%N)" | awk '{printf "%.1f\n", $2-$1}' > "$DIR/tid-T5-$n" ) &
done
wait $(jobs -p | grep -v "^${SAMPLER_PID}$") 2>/dev/null
t1=$(date +%s.%N); c1=$(cpu_snap); stop_sampler
rss5=0; for n in 1 2 3; do r=$(bench "$DIR/log-T5-$n" | cut -d' ' -f1); rss5=$((rss5 + r)); done
note "T5 3 samtidige, intet loft | alle færdige efter $(echo "$t0 $t1" | awk '{printf "%.1f", $2-$1}') s (hver: $(cat "$DIR"/tid-T5-* | tr '\n' ' ')s) | Pixa i alt $(cpu_pct "$c0" "$c1") % CPU | ffmpeg RAM i alt $((rss5/1024)) MB | laveste ledige RAM $(min_mem "$DIR/s-T5") MB | siden: $(site_stats "$DIR/s-T5")"

# T6: 3 i kø, én ad gangen, loft 2 kerner
log "T6: 3 uploads i kø (én ad gangen, loft 2 kerner) ..."
start_sampler "$DIR/s-T6"; c0=$(cpu_snap); t0=$(date +%s.%N); faerdig=""
for n in 1 2 3; do
  # shellcheck disable=SC2046
  ff "T6-$n" 2 $(omkod_args klipA.mov "ud-T6-$n.mp4" 1280) > "$DIR/log-T6-$n" 2>&1
  faerdig="$faerdig$(echo "$t0 $(date +%s.%N)" | awk '{printf "%.1f", $2-$1}') "
done
t1=$(date +%s.%N); c1=$(cpu_snap); stop_sampler
note "T6 3 i kø, loft 2 kerner | nr. 1/2/3 færdig efter ${faerdig}s | Pixa i alt $(cpu_pct "$c0" "$c1") % CPU | laveste ledige RAM $(min_mem "$DIR/s-T6") MB | siden: $(site_stats "$DIR/s-T6")"

# ---------- 4. Oprydning + resultat ----------
log "Rydder op ..."
trap - EXIT
ryd_op
rest_filer=$([ -e "$DIR" ] && echo "MAPPE FINDES STADIG" || echo "0 filer, mappen væk")
rest_cont=$([ "$LOKAL" = 1 ] && echo 0 || docker ps -aq --filter "name=p59-" | wc -l)
if [ "$LOKAL" = 1 ]; then rest_img="(lokal test)"
elif [ "$IMG_FANDTES" = 0 ]; then rest_img=$(docker image inspect "$IMG" >/dev/null 2>&1 && echo "IMAGE FINDES STADIG" || echo "image fjernet")
else rest_img="image fandtes i forvejen - urørt"; fi
note "Oprydning: $rest_filer | test-containere tilbage: $rest_cont | $rest_img"

echo
echo "=========== P59 RESULTAT ($(date '+%d-%m %H:%M')) ==========="
for l in "${RES[@]}"; do echo "$l"; done
echo "=========== SLUT ==========="
