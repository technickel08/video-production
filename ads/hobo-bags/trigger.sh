#!/bin/sh
# Creates the "Hobo Bag Ad" project in Video Autopilot and starts its pipeline.
# Usage:  VA_PASSWORD='your admin password' sh ads/hobo-bags/trigger.sh
set -eu
BASE=${VA_BASE:-http://localhost:4317}
HERE=$(cd "$(dirname "$0")" && pwd)
JAR=$(mktemp); trap 'rm -f "$JAR"' EXIT
: "${VA_PASSWORD:?set VA_PASSWORD to the dashboard admin password}"

curl -sf -c "$JAR" -H 'content-type: application/json' \
  -d "$(node -e 'console.log(JSON.stringify({password:process.env.VA_PASSWORD}))')" "$BASE/api/auth/login" >/dev/null \
  || { echo "Sign-in failed"; exit 1; }

BODY=$(REF="$HERE/reference" node -e '
const ref = process.env.REF;
const notes = `PAID PRODUCT AD, not an explainer. Sell a ruched-handle chain-strap hobo bag (slouchy pleated vegan-leather body,
gathered/scrunched fabric top handle, chunky gunmetal curb chain across the front). Three colourways: Burgundy, Mint, Black.
THE BAGS ARE THE HERO: they are on screen almost all the time; people and jokes only serve the bags.
REAL PRODUCT PHOTOS (must be used, cut out / framed, never redrawn as a different bag; keep colours true):
- ${ref}/bag-burgundy.jpg (burgundy, grey blazer, city street)
- ${ref}/bag-mint.jpg (mint, white shirt + jeans)
- ${ref}/bag-black.jpg (black, camel suit)
The bag in the cartoon must match the photos exactly (shape, ruched handle, chain, colours).
TONE: quirky and funny, deadpan narrator; running gag ideas (pick or improve): the bag is so roomy it swallows things;
the chain is "jewellery for your bag"; the scrunchie handle "has done more crunches than you"; choosing one colour is
impossible so the hero ends up with all three. One clear arc and a payoff that echoes the opening.
END: product card with all three colourways side by side + call to action ("Pick your colour. Or all three.").
No real brand names, no prices or claims we cannot back up (no "genuine leather"). Research = audience and ad angles only.
Prefer a fast 2D style; keep rendering light.`;
console.log(JSON.stringify({
  name: "Hobo Bag Ad", niche: "Fashion accessories ad - chain-strap hobo handbags",
  audience: "Women 20-40 who like everyday city style", language: "English", format: "Short",
  duration_sec: 60, aspect_ratio: "9:16", styles: ["midcentury-toon"], voice: true, music: true, captions: true,
  content_type: "fiction", notes, autopilot: false, auto_publish: false, review_steps: false, channel_ids: []
}));')

PID=$(curl -sf -b "$JAR" -H 'content-type: application/json' -d "$BODY" "$BASE/api/projects" | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>console.log(JSON.parse(s).id))')
echo "Project $PID created"
curl -sf -b "$JAR" -H 'content-type: application/json' \
  -d '{"topic":"60-second quirky, funny ad selling the ruched-handle chain-strap hobo bag in Burgundy, Mint and Black, using the real product photos in the notes."}' \
  "$BASE/api/projects/$PID/run"
echo; echo "Pipeline started: open $BASE and watch project \"Hobo Bag Ad\"."
