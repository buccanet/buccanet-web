#!/bin/bash
# The hosted Buccanet in one machine: MongoDB, the push gateway, the relay with its web app, and the two bots (door, the
# admission of the public room, and guide, the bot of the App Review room). Each runs under its own account and is given
# its own settings alone. MongoDB has no network: it answers on a socket that the relay's account alone may open. When one ends, the machine ends with it, and Hangar starts it again.
set -uo pipefail

DATA=${DATA_DIR:?}
SOCKET=/run/mongodb/mongodb-27017.sock
# MongoDB opens a file for each collection and index, and a socket for each connection.
ulimit -n 64000
declare -a helpers=()
database=''
relay=''

# as USER [NAME=value ...] -- PROGRAM ...: runs it under that account with nothing in its environment but what is named.
as() {
  local account=$1
  shift
  local -a settings=(PATH="$PATH" MALLOC_ARENA_MAX=2)
  while [ "$1" != -- ]; do
    settings+=("$1")
    shift
  done
  shift
  # `alone` holds the command that gives the program an empty network, for the one that needs none.
  exec ${alone[@]+"${alone[@]}"} env -i "${settings[@]}" setpriv --reuid "$account" --regid "$account" --clear-groups --no-new-privs "$@"
}

folder() {
  mkdir -p "$DATA/$2"
  chown "$1:$1" "$DATA/$2"
  chmod 700 "$DATA/$2"
}

until_the_database_answers() {
  until [ -S "$SOCKET" ]; do
    kill -0 "$database" 2> /dev/null || return 1
    sleep 0.1
  done
}

until_it_answers() {
  local port=$1 process=$2
  until (: < "/dev/tcp/127.0.0.1/$port") 2> /dev/null; do
    kill -0 "$process" 2> /dev/null || return 1
    sleep 0.1
  done
}

# The bots first, then the relay, then MongoDB, which writes what it holds before it ends.
stop() {
  trap - TERM INT
  kill -TERM "${helpers[@]}" ${relay:+"$relay"} 2> /dev/null
  [ -z "$relay" ] || wait "$relay"
  [ -z "$database" ] || { kill -TERM "$database" 2> /dev/null; wait "$database"; }
}
trap 'stop; exit 0' TERM INT

folder mongodb db
folder door door
folder guide guide
# What enters this folder is reached by MongoDB and by the relay alone, and nothing else is in it.
install -d -o mongodb -g relay -m 2750 /run/mongodb
install -d -o push -g push -m 500 /run/push
(umask 077 && printf '%s' "${FCM_SERVICE_ACCOUNT:?}" > /run/push/fcm.json && printf '%s' "${APNS_KEY:?}" > /run/push/apns.p8)
chown push:push /run/push/*

# Its option for the cache begins at 256 MB, the size of the whole machine, so the engine is given a smaller one.
(alone=(unshare --net); as mongodb -- mongod --dbpath "$DATA/db" --bind_ip "$SOCKET" --filePermissions 0660 --quiet \
  --wiredTigerEngineConfigString cache_size=96M --setParameter diagnosticDataCollectionEnabled=false) &
database=$!
(as push PORT=8760 BIND_HOST=127.0.0.1 WAKE_RELAY_TOKEN="${WAKE_GATEWAY_TOKEN:?}" WAKE_PRIVATE_KEY="${WAKE_PRIVATE_KEY:?}" \
  FCM_SERVICE_ACCOUNT_FILE=/run/push/fcm.json APNS_KEY_FILE=/run/push/apns.p8 APNS_KEY_ID="${APNS_KEY_ID:?}" \
  APNS_TEAM_ID="${APNS_TEAM_ID:?}" APNS_TOPIC="${APNS_TOPIC:?}" -- buccanet-push) &
helpers+=($!)
until_the_database_answers || { stop; exit 1; }

store=(MONGODB_URI="mongodb://${SOCKET//\//%2F}" MONGODB_DB=buccanet)
(as relay PORT="${PORT:?}" BIND_HOST=0.0.0.0 STATIC_DIR=/srv/web "${store[@]}" \
  PUBLIC_ORIGIN="${PUBLIC_ORIGIN:?}" MESSAGE_TTL_DAYS="${MESSAGE_TTL_DAYS:?}" CLIENT_IP_HEADER=x-real-ip \
  RELAY_KEYS_SECRET="${RELAY_KEYS_SECRET:?}" WAKE_GATEWAY_URL=http://127.0.0.1:8760/wake \
  WAKE_GATEWAY_TOKEN="$WAKE_GATEWAY_TOKEN" WAKE_PUBLIC_KEY="${WAKE_PUBLIC_KEY:?}" \
  REPORTS_EMAIL_API_URL="${REPORTS_EMAIL_API_URL:?}" REPORTS_EMAIL_API_KEY="${REPORTS_EMAIL_API_KEY:?}" \
  REPORTS_EMAIL_TO="${REPORTS_EMAIL_TO:?}" REPORTS_EMAIL_FROM="${REPORTS_EMAIL_FROM:?}" -- buccanet-relay) &
relay=$!
until_it_answers "$PORT" "$relay" || { stop; exit 1; }

# The usage figures, one line each hour, which scripts/stats.sh reads in the machine's log.
(while true; do (as relay "${store[@]}" -- buccanet-relay figures); sleep 3600; done) &
helpers+=($!)

# A bot's profile keeps the address of the relay it was made with, http://app:8758.
echo '127.0.0.1 app' >> /etc/hosts

# Two copies of a bot would answer the same people twice, so BOTS is off while another server still runs them.
if [ "${BOTS:?}" = on ]; then
  (as door BUCCANET_HOME="$DATA/door" BUCCANET_RELAY="http://app:$PORT" -- \
    bucca serve-public --profile door --slug public) &
  helpers+=($!)
  (as guide BUCCANET_HOME="$DATA/guide" BUCCANET_RELAY="http://app:$PORT" -- bucca serve-guide --profile guide) &
  helpers+=($!)
fi

wait -n
echo "start.sh: one of the programs ended, so the machine ends" >&2
stop
exit 1
