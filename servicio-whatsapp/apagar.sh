#!/usr/bin/env bash
# Borra la Lambda de la demo en vivo y su dirección pública. No toca slack-prod ni los parámetros.
set -euo pipefail
export MSYS_NO_PATHCONV=1 AWS_PAGER=""
aws lambda delete-function --region us-east-1 --function-name coop-demo-whatsapp
echo "Servicio de la demo apagado."
