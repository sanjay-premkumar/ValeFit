#!/bin/zsh -l
set -e
cd "${0:A:h}/mobile"
if ! command -v npm >/dev/null && [[ -s "$HOME/.nvm/nvm.sh" ]]; then
  source "$HOME/.nvm/nvm.sh"
fi
[[ -x node_modules/.bin/expo ]] || npm ci
node_modules/.bin/expo login --browser
exec npm start -- --go --lan --port 8082
