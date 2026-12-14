#!/usr/bin/env python3
"""Fetch live status for today's two flights (Dec 14 return, SBA > SLC > MSP) and print one JSON object.

Sources: FlightAware's public flight page (primary) and FlightStats' JSON
endpoint (fallback). Run from GitHub Actions; brandi.html reads the result.

    python3 -I tools/flight-status/poll.py [previous_status.json] > status.json

If a previous status file is given and a leg cannot be fetched from either
source, that leg is carried over from the previous file so good data is never
replaced by an error.
"""
import datetime
import json
import re
import sys
import time
import urllib.request

UA = ("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 "
      "(KHTML, like Gecko) Chrome/120 Safari/537.36")


def utc(*a):
    return int(datetime.datetime(*a, tzinfo=datetime.timezone.utc).timestamp())


# name: (FlightAware ident, origin, destination, scheduled departure UTC,
#        FlightStats path pieces)
LEGS = {
    "DL4069": ("SKW4069", "SBA", "SLC", utc(2026, 12, 14, 13, 41), ("DL", "4069", "2026/12/14")),
    "DL2924": ("DAL2924", "SLC", "MSP", utc(2026, 12, 14, 17, 27), ("DL", "2924", "2026/12/14")),
}


def get(url):
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    return urllib.request.urlopen(req, timeout=30).read().decode("utf-8", "replace")


def ms(x):
    return x * 1000 if x else None


def iso_ms(s):
    if not s:
        return None
    return int(datetime.datetime.fromisoformat(s.replace("Z", "+00:00")).timestamp() * 1000)


def from_flightaware(ident, origin, dest, sched):
    html = get("https://www.flightaware.com/live/flight/" + ident)
    m = re.search(r"var trackpollBootstrap = (\{.*?\});\s*</script>", html, re.S)
    if not m:
        raise ValueError("no bootstrap")
    data = json.loads(m.group(1))
    best = None
    for v in data.get("flights", {}).values():
        for a in v.get("activityLog", {}).get("flights", []):
            if a.get("origin", {}).get("iata") != origin or a.get("destination", {}).get("iata") != dest:
                continue
            s = (a.get("gateDepartureTimes") or {}).get("scheduled")
            if s and abs(s - sched) <= 3 * 3600 and (
                    best is None or abs(s - sched) < abs(best["gateDepartureTimes"]["scheduled"] - sched)):
                best = a
    if not best:
        raise ValueError("flight not in activity log")
    gd = best.get("gateDepartureTimes") or {}
    ga = best.get("gateArrivalTimes") or {}
    return {
        "source": "FlightAware",
        "status": best.get("flightStatus") or "scheduled",
        "cancelled": bool(best.get("cancelled")),
        "originGate": (best.get("origin") or {}).get("gate"),
        "destGate": (best.get("destination") or {}).get("gate"),
        "dep": {"sched": ms(gd.get("scheduled")), "est": ms(gd.get("estimated")), "act": ms(gd.get("actual"))},
        "arr": {"sched": ms(ga.get("scheduled")), "est": ms(ga.get("estimated")), "act": ms(ga.get("actual"))},
        "error": None,
    }


def from_flightstats(carrier, number, date):
    d = json.loads(get("https://www.flightstats.com/v2/api-next/flight-tracker/%s/%s/%s" % (carrier, number, date)))["data"]
    sch = d.get("schedule") or {}
    note = d.get("flightNote") or {}
    st = d.get("status") or {}
    dep_est = iso_ms(sch.get("estimatedActualDepartureUTC"))
    arr_est = iso_ms(sch.get("estimatedActualArrivalUTC"))
    dep_act = dep_est if note.get("hasActualGateDepartureTime") or note.get("hasDepartedGate") else None
    arr_act = arr_est if note.get("landed") or d.get("isLanded") else None
    return {
        "source": "FlightStats",
        "status": st.get("statusDescription") or st.get("status") or "scheduled",
        "cancelled": bool(note.get("canceled")),
        "originGate": (d.get("departureAirport") or {}).get("gate"),
        "destGate": (d.get("arrivalAirport") or {}).get("gate"),
        "dep": {"sched": iso_ms(sch.get("scheduledDepartureUTC")), "est": dep_est, "act": dep_act},
        "arr": {"sched": iso_ms(sch.get("scheduledArrivalUTC")), "est": arr_est, "act": arr_act},
        "error": None,
    }


def main():
    previous = {}
    if len(sys.argv) > 1:
        try:
            with open(sys.argv[1], encoding="utf-8") as f:
                previous = json.load(f).get("legs", {})
        except (OSError, ValueError):
            previous = {}
    out = {"updatedAt": int(time.time() * 1000), "source": "FlightAware", "legs": {}}
    sources = []
    failures = 0
    for name, (ident, origin, dest, sched, fs) in LEGS.items():
        errors = []
        leg = None
        for fn in (lambda: from_flightaware(ident, origin, dest, sched), lambda: from_flightstats(*fs)):
            try:
                leg = fn()
                break
            except Exception as e:  # noqa: BLE001 - any failure means try the next source
                errors.append(str(e)[:100])
        if leg is None:
            failures += 1
            leg = previous.get(name) or {"status": "unknown", "dep": {}, "arr": {}}
            leg = dict(leg)
            leg["error"] = "; ".join(errors)
            leg["carriedOver"] = bool(previous.get(name))
        else:
            sources.append(leg["source"])
        out["legs"][name] = leg
    if sources:
        out["source"] = " + ".join(sorted(set(sources)))
    print(json.dumps(out))
    sys.exit(2 if failures == len(LEGS) and not previous else 0)


if __name__ == "__main__":
    main()
