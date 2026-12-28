#!/usr/bin/env bash
#
# Print the usage figures of https://app.buccanet.com: devices, devices active per day, rooms, public rooms and message
# volume. These are the counts the relay already holds and that buccanet/docs/PRIVACY.md lists. Its machine writes them
# in its log each hour (hosting/start.sh, `buccanet-relay figures`), and this script reads the last line.
#
# The relay knows devices, never people: one person with a phone and a Mac counts twice, and a
# device stays registered after its app is uninstalled. Active days come from the credential
# issuances, which the relay keeps for 3 days, so the script shows at most the last 3 days.
#
#   scripts/stats.sh

set -euo pipefail

readonly APP_NAME='buccanet'
# The most hangar gives, and more than the machine writes in an hour.
readonly LINES_READ=1000

figures="$(hangar logs --app "${APP_NAME}" --lines "${LINES_READ}" | grep -F ' {"devices":{"registered":' | tail -n 1)" ||
  { echo 'the log holds no figures of the last hour' >&2; exit 1; }

printf 'Read at %s\n\n' "${figures%% *}"
jq -r '
  def line($label; $value): "  \($label + " " * (36 - ($label | length)))\($value)";
  (now / 86400 | floor) as $today
  | "Devices",
    line("registered"; .devices.registered),
    line("registered in the last 7 days"; .devices.registered_in_7_days),
    (.devices.active[]
      | line("active on \(.day * 86400 | strftime("%Y-%m-%d"))\(if .day == $today then " (today so far)" else "" end)"; .devices)),
    "", "Rooms",
    line("rooms"; .rooms.all),
    line("memberships, all rooms"; .rooms.memberships),
    line("rooms of 2 members"; .rooms.of_2),
    line("rooms of 3 to 10 members"; .rooms.of_3_to_10),
    line("rooms of more than 10 members"; .rooms.over_10),
    line("rooms with a message in 7 days"; .rooms.with_a_message_in_7_days),
    "", "Messages",
    line("in the last 24 hours"; .messages.in_a_day),
    line("in the last 7 days"; .messages.in_7_days),
    line("stored (kept 30 days)"; .messages.stored),
    "", "Public rooms",
    line("listed"; .listings | length),
    (.listings[] | line("/\(.slug)"; "\(if .members then "\(.members) members" else "no room" end), \(.title)"))
' <<< "{${figures#*\{}"
