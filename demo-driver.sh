#!/bin/bash
# Demo driver: feeds CLI commands with pauses so asciinema captures readable output.
cd ~/workspace/hackathons/cmc-market-agent
export CMC_BASE_URL=http://127.0.0.1:8791
{
  sleep 2
  echo 'harga BTC berapa?'
  sleep 8
  echo '/top 5'
  sleep 8
  echo '/movers'
  sleep 8
  echo '/market'
  sleep 8
  echo 'pantau PULSE kalau naik 25%'
  sleep 8
  echo 'exit'
  sleep 2
} | node src/cli.js
