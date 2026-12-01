# P59: video-arbejder til Zeekr Garage (Coolify-ressource på Pixa).
# Ubuntu 24.04: distro-ffmpeg er bygget med libzimg (zscale), som HDR-omregningen
# fra iPhone kræver (tjekket 30-11). Node 18 fra apt er nok (kun fetch + aws4fetch).
FROM ubuntu:24.04

ENV DEBIAN_FRONTEND=noninteractive \
    NODE_ENV=production \
    ARBEJDSMAPPE=/arbejde

RUN apt-get update \
 && apt-get install -y --no-install-recommends ffmpeg nodejs npm ca-certificates \
 && rm -rf /var/lib/apt/lists/*

WORKDIR /app
COPY package.json ./
RUN npm install --omit=dev --no-audit --no-fund && npm cache clean --force
COPY worker.mjs billed-oprydning.mjs ./

# Midlertidige filer på disken (Coolify: persistent volume på /arbejde), IKKE /tmp.
VOLUME ["/arbejde"]

# Lav prioritet, så siden altid går forrest; CPU-loftet (2) sættes i Coolify.
CMD ["nice", "-n", "10", "node", "worker.mjs"]
