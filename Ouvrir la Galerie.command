#!/bin/zsh
# Double-clic : démarre la Galerie si elle ne tourne pas déjà, puis l'ouvre dans le navigateur. Tout reste sur ce Mac.
cd "${0:A:h}"
PATH="/opt/homebrew/opt/node@24/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"
adresse="http://localhost:4777"
repond() { curl -sf -o /dev/null -m 2 "$adresse/"; }
if ! repond; then
  nohup node galerie/serveur.ts > /dev/null 2>&1 &!
  for i in {1..40}; do repond && break; sleep 0.25; done
fi
if repond; then open "$adresse"; else echo "La Galerie n'a pas démarré. Copie ceci à Claude :"; node galerie/serveur.ts; fi
