#!/bin/zsh
# usage: q1/scripts/queue.sh id1 id2 ...  -> serial render, one job at a time; log q1/work/queue.log
cd ~/DevFoundy-jan-mar/Devfoundy-content-formula
for id in "$@"; do
  echo "[$(date +%H:%M:%S)] render $id" >> q1/work/queue.log
  node q1/scripts/render.mjs $id > q1/work/render-$id.log 2>&1 && echo "[$(date +%H:%M:%S)] ok $id" >> q1/work/queue.log || echo "[$(date +%H:%M:%S)] FAIL $id" >> q1/work/queue.log
done
echo "[$(date +%H:%M:%S)] queue done" >> q1/work/queue.log
