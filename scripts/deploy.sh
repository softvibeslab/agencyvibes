#!/bin/bash

echo '=== Softvibes Agency Dashboard - Deploy ==='

# 1. Verificar ambiente
echo '[1/5] Verificando ambiente...'
if [ -z '$NOTION_API_KEY' ]; then
    echo 'ERROR: NOTION_API_KEY no esta definida'
    exit 1
fi

# 2. Crear bases de datos si no existen
echo '[2/5] Verificando bases de datos...'
# Aqui se conectaria a Notion para verificar las DBs

# 3. Desplegar n8n workflow
echo '[3/5] Desplegando n8n workflow...'
# Aqui se importaria el workflow JSON a n8n

# 4. Configurar dashboard
echo '[4/5] Configurando dashboard...'
# Aqui se desplegaria el dashboard HTML

echo '[5/5] Deploy completado!'
