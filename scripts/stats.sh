#!/usr/bin/env bash
#
# Print the usage figures of https://app.buccanet.com from its MongoDB, read only: devices,
# devices active per day, rooms, public rooms and message volume. These are the counts the relay
# already holds and that buccanet/docs/PRIVACY.md lists; the script reads them and stores nothing.
#
# The relay knows devices, never people: one person with a phone and a Mac counts twice, and a
# device stays registered after its app is uninstalled. Active days come from the credential
# issuances, which the relay keeps for 3 days, so the script shows at most the last 3 days.
#
#   scripts/stats.sh

set -euo pipefail

readonly APP_USER='buccanet'
readonly SSH_HOST="${VPS_AUTOMATION_VPS_HOST:-vps}"
readonly MONGO_CONTAINER='buccanet-mongo-1'
readonly DATABASE='buccanet'

read -r -d '' QUERIES <<'JS' || true
const DAY = 86_400_000;
const now = Date.now();
const since = (days) => new Date(now - days * DAY);
const line = (label, value) => print(`  ${label.padEnd(34)}${value}`);
const count = (name, filter = {}) => db.getCollection(name).countDocuments(filter);

print('Devices');
line('registered', count('devices'));
line('registered in the last 7 days', count('devices', { created_at: { $gte: since(7) } }));
const today = Math.floor(now / DAY);
const active = db.credential_issuances
  .aggregate([{ $group: { _id: '$day', devices: { $sum: 1 } } }, { $sort: { _id: -1 } }])
  .toArray();
for (const { _id: day, devices } of active) {
  const date = new Date(day * DAY).toISOString().slice(0, 10);
  const label = day === today ? `active on ${date} (today so far)` : `active on ${date}`;
  line(label, devices);
}

print('\nRooms');
line('rooms', count('rooms'));
const [members] = db.rooms
  .aggregate([{ $group: { _id: null, total: { $sum: '$member_count' } } }])
  .toArray();
line('memberships, all rooms', members ? members.total : 0);
line('rooms of 2 members', count('rooms', { member_count: 2 }));
line('rooms of 3 to 10 members', count('rooms', { member_count: { $gte: 3, $lte: 10 } }));
line('rooms of more than 10 members', count('rooms', { member_count: { $gt: 10 } }));
const recent = db.log
  .aggregate([
    { $match: { kind: 'application', created_at: { $gte: since(7) } } },
    { $group: { _id: '$room_id' } },
    { $count: 'rooms' },
  ])
  .toArray();
line('rooms with a message in 7 days', recent.length ? recent[0].rooms : 0);

print('\nMessages');
line('in the last 24 hours', count('log', { kind: 'application', created_at: { $gte: since(1) } }));
line('in the last 7 days', count('log', { kind: 'application', created_at: { $gte: since(7) } }));
line('stored (kept 30 days)', count('log', { kind: 'application' }));

print('\nPublic rooms');
const listings = db.listings
  .aggregate([
    { $lookup: { from: 'rooms', localField: 'room_id', foreignField: '_id', as: 'room' } },
    { $sort: { _id: 1 } },
  ])
  .toArray();
line('listed', listings.length);
for (const listing of listings) {
  const members = listing.room.length ? listing.room[0].member_count : 'no room';
  line(`/${listing._id}`, `${members} members, ${listing.title}`);
}
JS

encoded="$(printf '%s' "${QUERIES}" | base64 | tr -d '\n')"
ssh "${SSH_HOST}" "su - ${APP_USER} -c 'docker exec ${MONGO_CONTAINER} mongosh --quiet --norc ${DATABASE} \
  --eval \"\$(printf %s ${encoded} | base64 -d)\"'"
