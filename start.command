#!/bin/zsh -l
# Dwuklik w Finderze uruchamia aplikację i otwiera przeglądarkę.
cd "$(dirname "$0")" || exit 1
# Node z Homebrew albo nvm bywa ustawiony tylko w .zshrc, którego dwuklik nie wczytuje.
path+=(/opt/homebrew/bin /usr/local/bin)
NVM="${NVM_DIR:-$HOME/.nvm}/nvm.sh"
if ! command -v node >/dev/null && [ -s "$NVM" ]; then source "$NVM"; fi
if ! command -v node >/dev/null; then
  echo "Brakuje Node.js. Zainstaluj go z https://nodejs.org i uruchom ten plik ponownie."
  read -k 1
  exit 1
fi
exec node serwer.mjs --otworz
