#!/bin/sh
set -e

for name in $(env | sed -n 's/^\(WS_DOCS_[A-Z_]*\)=.*/\1/p'); do
  case "$(printenv "$name")" in
    "" | *[!A-Za-z0-9._:/-]*)
      echo "ws-docs: $name must not be empty and may use only letters, digits and . _ : / -" >&2
      exit 1
      ;;
  esac
done
