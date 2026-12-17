#!/usr/bin/env bash
# Apaga la demo en vivo: borra la Lambda y su dirección pública y, si se desvinculó un número para la
# demo, restaura la lista de números vinculados de slack-prod tal como estaba.
set -euo pipefail
export MSYS_NO_PATHCONV=1 AWS_PAGER=""
R=us-east-1

if aws lambda get-function --region $R --function-name coop-demo-whatsapp >/dev/null 2>&1; then
  aws lambda delete-function --region $R --function-name coop-demo-whatsapp
  echo "Lambda de la demo borrada."
fi

if RESPALDO=$(aws ssm get-parameter --region $R --name /coop-demo/whatsapp/linked-phones-respaldo --with-decryption --query Parameter.Value --output text 2>/dev/null); then
  aws ssm put-parameter --region $R --name /mindfultech/meta/linked-phones --type String --value "$RESPALDO" --overwrite >/dev/null
  aws ssm delete-parameter --region $R --name /coop-demo/whatsapp/linked-phones-respaldo
  echo "Números vinculados de slack-prod restaurados (slack-prod los vuelve a leer en unos 5 minutos)."
fi
echo "Demo en vivo apagada."
