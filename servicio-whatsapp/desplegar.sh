#!/usr/bin/env bash
# Crea o actualiza el servicio de la demo en vivo (us-east-1). No toca los recursos de slack-prod.
# Uso: bash servicio-whatsapp/desplegar.sh
# Sin permiso para crear roles: ROL_EXISTENTE=<nombre de un rol de Lambda> bash servicio-whatsapp/desplegar.sh
# (el PIN y los celulares autorizados van entonces en variables de entorno). Para apagar: apagar.sh
set -euo pipefail
export MSYS_NO_PATHCONV=1 AWS_PAGER=""
R=us-east-1
FN=coop-demo-whatsapp
ROL=coop-demo-whatsapp-rol
CUENTA=$(aws sts get-caller-identity --query Account --output text)
DIR=$(cd "$(dirname "$0")" && (pwd -W 2>/dev/null || pwd))
P=arn:aws:ssm:$R:$CUENTA:parameter

# Parámetros propios de la demo: PIN del presentador y celulares autorizados.
if ! aws ssm get-parameter --region $R --name /coop-demo/whatsapp/pin >/dev/null 2>&1; then
  PIN=$(node -e "console.log(String(require('crypto').randomInt(10000000,100000000)))")
  aws ssm put-parameter --region $R --name /coop-demo/whatsapp/pin --type SecureString --value "$PIN" >/dev/null
  echo "PIN creado en /coop-demo/whatsapp/pin"
fi
aws ssm get-parameter --region $R --name /coop-demo/whatsapp/permitidos >/dev/null 2>&1 ||
  aws ssm put-parameter --region $R --name /coop-demo/whatsapp/permitidos --type String --value none >/dev/null

if [ -n "${ROL_EXISTENTE:-}" ]; then
  ROL=$ROL_EXISTENTE
elif ! aws iam get-role --role-name $ROL >/dev/null 2>&1; then
  aws iam create-role --role-name $ROL --description "Demo en vivo de la tienda de la cooperativa" \
    --assume-role-policy-document '{"Version":"2012-10-17","Statement":[{"Effect":"Allow","Principal":{"Service":"lambda.amazonaws.com"},"Action":"sts:AssumeRole"}]}' >/dev/null
  aws iam attach-role-policy --role-name $ROL --policy-arn arn:aws:iam::aws:policy/service-role/AWSLambdaBasicExecutionRole
  CREADO=1
fi
[ -z "${ROL_EXISTENTE:-}" ] && aws iam put-role-policy --role-name $ROL --policy-name acceso-minimo --policy-document "{
  \"Version\": \"2012-10-17\",
  \"Statement\": [
    {\"Effect\": \"Allow\", \"Action\": \"ssm:GetParameter\", \"Resource\": [
      \"$P/coop-demo/whatsapp/*\", \"$P/mindfultech/meta/system-user-token\", \"$P/mindfultech/meta/linked-phones\",
      \"$P/slack/prod/whatsapp-phone-number-id\"]},
    {\"Effect\": \"Allow\", \"Action\": \"kms:Decrypt\", \"Resource\": \"*\", \"Condition\": {\"StringEquals\": {\"kms:ViaService\": \"ssm.$R.amazonaws.com\"}}},
    {\"Effect\": \"Allow\", \"Action\": \"dynamodb:Query\", \"Resource\": \"arn:aws:dynamodb:$R:$CUENTA:table/slack-prod-messages\"}
  ]
}"
[ "${CREADO:-}" = 1 ] && sleep 10

ZIP=$(cd "$(mktemp -d)" && (pwd -W 2>/dev/null || pwd))/codigo.zip
node -e "
const fs=require('fs'),zlib=require('zlib');
// zip mínimo con un solo archivo (index.mjs)
const datos=fs.readFileSync(process.argv[1]),comp=zlib.deflateRawSync(datos),nombre=Buffer.from('index.mjs');
const crc=(b)=>{let c=~0;for(const x of b){c^=x;for(let k=0;k<8;k++)c=c&1?(c>>>1)^0xEDB88320:c>>>1}return ~c>>>0};
const h=Buffer.alloc(30);h.writeUInt32LE(0x04034b50,0);h.writeUInt16LE(20,4);h.writeUInt16LE(8,8);h.writeUInt32LE(crc(datos),14);h.writeUInt32LE(comp.length,18);h.writeUInt32LE(datos.length,22);h.writeUInt16LE(nombre.length,26);
const c=Buffer.alloc(46);c.writeUInt32LE(0x02014b50,0);c.writeUInt16LE(20,4);c.writeUInt16LE(20,6);c.writeUInt16LE(8,10);c.writeUInt32LE(crc(datos),16);c.writeUInt32LE(comp.length,20);c.writeUInt32LE(datos.length,24);c.writeUInt16LE(nombre.length,28);c.writeUInt32LE(0o100644<<16>>>0,38);
const cd=Buffer.concat([c,nombre]),off=30+nombre.length+comp.length;
const e=Buffer.alloc(22);e.writeUInt32LE(0x06054b50,0);e.writeUInt16LE(1,8);e.writeUInt16LE(1,10);e.writeUInt32LE(cd.length,12);e.writeUInt32LE(off,16);
fs.writeFileSync(process.argv[2],Buffer.concat([h,nombre,comp,cd,e]));
" "$DIR/index.mjs" "$ZIP"

EXTRA='{}'
if [ -n "${ROL_EXISTENTE:-}" ]; then
  PIN=$(aws ssm get-parameter --region $R --name /coop-demo/whatsapp/pin --with-decryption --query Parameter.Value --output text)
  PERMITIDOS=$(aws ssm get-parameter --region $R --name /coop-demo/whatsapp/permitidos --query Parameter.Value --output text)
  EXTRA=$(PIN="$PIN" PERMITIDOS="$PERMITIDOS" node -e "console.log(JSON.stringify({PIN_SHA256:require('crypto').createHash('sha256').update(process.env.PIN).digest('hex'),PERMITIDOS:process.env.PERMITIDOS}))")
fi
ENTORNO=$(EXTRA="$EXTRA" node -e "console.log(JSON.stringify({Variables:{TOKEN_PARAMETER:'/mindfultech/meta/system-user-token',PHONE_NUMBER_ID_PARAMETER:'/slack/prod/whatsapp-phone-number-id',LINKED_PHONES_PARAMETER:'/mindfultech/meta/linked-phones',PIN_PARAMETER:'/coop-demo/whatsapp/pin',PERMITIDOS_PARAMETER:'/coop-demo/whatsapp/permitidos',TABLA_MENSAJES:'slack-prod-messages',IMAGEN:'https://crpozo.github.io/demo-cooperativa/tienda/vehiculo-campana.jpg',META_GRAPH_VERSION:'v25.0',...JSON.parse(process.env.EXTRA)}}))")
if aws lambda get-function --region $R --function-name $FN >/dev/null 2>&1; then
  aws lambda update-function-code --region $R --function-name $FN --zip-file "fileb://$ZIP" >/dev/null
  aws lambda wait function-updated --region $R --function-name $FN
  aws lambda update-function-configuration --region $R --function-name $FN --environment "$ENTORNO" >/dev/null
else
  aws lambda create-function --region $R --function-name $FN --runtime nodejs22.x --architectures arm64 \
    --handler index.handler --timeout 15 --memory-size 256 --role "arn:aws:iam::$CUENTA:role/$ROL" \
    --zip-file "fileb://$ZIP" --environment "$ENTORNO" --description "Demo en vivo de la tienda de la cooperativa" >/dev/null
  aws lambda wait function-active --region $R --function-name $FN
fi

CORS='AllowOrigins=https://crpozo.github.io,http://localhost:5173,AllowMethods=GET,POST,AllowHeaders=content-type,x-pin,MaxAge=600'
if aws lambda get-function-url-config --region $R --function-name $FN >/dev/null 2>&1; then
  aws lambda update-function-url-config --region $R --function-name $FN --auth-type NONE --cors "$CORS" >/dev/null
else
  aws lambda create-function-url-config --region $R --function-name $FN --auth-type NONE --cors "$CORS" >/dev/null
  aws lambda add-permission --region $R --function-name $FN --statement-id url-publica \
    --action lambda:InvokeFunctionUrl --principal '*' --function-url-auth-type NONE >/dev/null
  aws lambda add-permission --region $R --function-name $FN --statement-id url-publica-invocar \
    --action lambda:InvokeFunction --principal '*' --invoked-via-function-url >/dev/null 2>&1 || true
fi
echo "Servicio: $(aws lambda get-function-url-config --region $R --function-name $FN --query FunctionUrl --output text)"
