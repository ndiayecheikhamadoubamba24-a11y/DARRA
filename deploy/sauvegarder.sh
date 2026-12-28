#!/bin/sh
# Copie la base et les fichiers envoyés ; garde 14 jours. « boucle » : une fois par jour.
umask 077
sauver() {
  d=$(date +%Y-%m-%d_%H%M)
  if pg_dump -Fc -f "/sauvegardes/base-$d.tmp" && tar -czf "/sauvegardes/fichiers-$d.tmp" -C /fichiers .; then
    mv "/sauvegardes/base-$d.tmp" "/sauvegardes/base-$d.dump"
    mv "/sauvegardes/fichiers-$d.tmp" "/sauvegardes/fichiers-$d.tar.gz"
    # On n'efface les anciennes copies que si la nouvelle a réussi.
    find /sauvegardes -type f \( -name 'base-*.dump' -o -name 'fichiers-*.tar.gz' \) -mtime +14 -delete
    echo "Sauvegarde $d terminée"
  else
    rm -f "/sauvegardes/base-$d.tmp" "/sauvegardes/fichiers-$d.tmp"
    echo "ÉCHEC de la sauvegarde $d" >&2
    return 1
  fi
}
[ "$1" = boucle ] || { sauver; exit; }
while :; do sauver; sleep 86400; done
