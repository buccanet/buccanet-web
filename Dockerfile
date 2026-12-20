# syntax = docker/dockerfile:1
#
# The hosted Buccanet: the relay and the web app it serves from the same origin, built from the
# vendor/buccanet (core) and vendor/buccanet-relay submodules. Both submodules point at the same
# core commit as the relay's own vendor/buccanet, so the relay is built against this repository's
# copy of the core. The push gateway of vendor/buccanet-push is built against that copy too, and
# runs as the push service of vps/compose.yaml. The image also carries `bucca`, which runs the
# admission service of the public Try it room and the bot of the App Review room (the door and
# guide services of vps/compose.yaml).

FROM rust:1.94-trixie AS sdk
RUN cargo install wasm-pack --locked
WORKDIR /src
COPY vendor/buccanet ./vendor/buccanet
RUN cd vendor/buccanet && wasm-pack build core/buccanet-wasm --target web --release --out-dir /out/pkg --out-name buccanet

FROM rust:1.94-trixie AS relay
WORKDIR /src
COPY vendor/buccanet-relay/Cargo.toml vendor/buccanet-relay/Cargo.lock ./
COPY vendor/buccanet-relay/src ./src
COPY vendor/buccanet ./vendor/buccanet
RUN cargo build --release --locked && cp target/release/buccanet-relay /usr/local/bin/buccanet-relay

FROM rust:1.94-trixie AS push
WORKDIR /src
COPY vendor/buccanet-push/Cargo.toml vendor/buccanet-push/Cargo.lock ./
COPY vendor/buccanet-push/src ./src
COPY vendor/buccanet ./vendor/buccanet
RUN cargo build --release --locked && cp target/release/buccanet-push /usr/local/bin/buccanet-push

FROM rust:1.94-trixie AS cli
WORKDIR /src
COPY vendor/buccanet ./vendor/buccanet
RUN cd vendor/buccanet && cargo build --release --locked -p buccanet-cli && cp target/release/bucca /usr/local/bin/bucca

FROM node:24-trixie-slim AS web
RUN apt-get update && apt-get install -y --no-install-recommends python3 python3-pil && rm -rf /var/lib/apt/lists/*
WORKDIR /src
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
COPY --from=sdk /out/pkg ./src/sdk/pkg
# The account's ~/buccanet/.env is mounted as .env.production.local for this step alone, when vps-automation's
# apps/buccanet.conf passes it as the app_env build secret (BUILD_ENV_SECRET=app_env). Vite writes its VITE_ values,
# such as the public site key VITE_TENSORPASS_SITE_KEY, into the bundle, and none of the file reaches a layer. A build
# without the secret builds the app with no site key.
RUN --mount=type=secret,id=app_env,target=/src/.env.production.local \
    python3 vendor/buccanet/design/logo/build-icons.py web . && npx vite build

FROM debian:trixie-slim
# Distribution security fixes reach trixie-security before the debian image is rebuilt with them.
# /srv/door and /srv/guide belong to the relay user, so the named volumes of the door and guide
# services mounted there start with that owner.
RUN apt-get update && apt-get upgrade -y --no-install-recommends \
    && apt-get install -y --no-install-recommends ca-certificates && rm -rf /var/lib/apt/lists/* \
    && useradd --system --no-create-home --uid 10001 relay \
    && mkdir -p /srv/door /srv/guide && chown relay /srv/door /srv/guide
COPY --from=relay /usr/local/bin/buccanet-relay /usr/local/bin/buccanet-relay
COPY --from=push /usr/local/bin/buccanet-push /usr/local/bin/buccanet-push
COPY --from=cli /usr/local/bin/bucca /usr/local/bin/bucca
COPY --from=web /src/dist /srv/web
ENV BIND_HOST=0.0.0.0 PORT=8758 MESSAGE_TTL_DAYS=30 STATIC_DIR=/srv/web
EXPOSE 8758
USER relay
CMD ["buccanet-relay"]
