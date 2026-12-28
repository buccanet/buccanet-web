# syntax = docker/dockerfile:1
#
# The hosted Buccanet in one image: the relay and the web app it serves from the same origin, MongoDB, the push gateway
# and `bucca`, which runs the admission of the public Try it room and the bot of the App Review room. hosting/start.sh
# starts them. vendor/buccanet and the vendor/buccanet of each program point at the same core commit, so all are built
# against this repository's copy of the core.

FROM mongo:9.0.8 AS mongo

# One program after the other: three release builds at once need more memory than a builder has.
FROM rust:1.94-trixie AS programs
WORKDIR /src
COPY vendor/buccanet ./buccanet
RUN mkdir -p /out relay/vendor push/vendor && ln -s /src/buccanet relay/vendor/buccanet && ln -s /src/buccanet push/vendor/buccanet
RUN cd buccanet && cargo build --release --locked -p buccanet-cli && cp target/release/bucca /out/
COPY vendor/buccanet-push/Cargo.toml vendor/buccanet-push/Cargo.lock ./push/
COPY vendor/buccanet-push/src ./push/src
RUN cd push && cargo build --release --locked && cp target/release/buccanet-push /out/
COPY vendor/buccanet-relay/Cargo.toml vendor/buccanet-relay/Cargo.lock ./relay/
COPY vendor/buccanet-relay/src ./relay/src
RUN cd relay && cargo build --release --locked && cp target/release/buccanet-relay /out/

FROM node:24-trixie-slim AS web
RUN apt-get update && apt-get install -y --no-install-recommends python3 python3-pil && rm -rf /var/lib/apt/lists/*
WORKDIR /src
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
# `npm run sdk` builds the WebAssembly of vendor/buccanet into src/sdk/pkg first, since its tools come from sites the
# builder does not read. Vite reads the public settings of .env.production.
RUN python3 vendor/buccanet/design/logo/build-icons.py web . && npx vite build

# The system mongod is built for: its C library is newer than that of Debian 13, which the relay is built on.
FROM ubuntu:26.04
RUN apt-get update && apt-get upgrade -y --no-install-recommends \
    && apt-get install -y --no-install-recommends ca-certificates libcurl4t64 && rm -rf /var/lib/apt/lists/* \
    && useradd --system --no-create-home --user-group --uid 999 mongodb \
    && useradd --system --no-create-home --user-group --uid 10001 relay \
    && useradd --system --no-create-home --user-group --uid 10002 push \
    && useradd --system --no-create-home --user-group --uid 10003 door \
    && useradd --system --no-create-home --user-group --uid 10004 guide
COPY --from=mongo /usr/bin/mongod /usr/local/bin/mongod
RUN mongod --version
COPY --from=programs /out/ /usr/local/bin/
COPY hosting/start.sh /usr/local/bin/start.sh
COPY --from=web /src/dist /srv/web
CMD ["start.sh"]
