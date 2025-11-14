# Kuntur Binance P2P Updater

Actualiza automáticamente la cotización USDT/BOB desde Binance P2P a Supabase.

## 🚀 Configuración

### 1. Secrets de GitHub

Ve a tu repositorio → Settings → Secrets and variables → Actions → New repository secret

Agrega estos secrets:

- **SUPABASE_URL**: `https://tu-proyecto.supabase.co`
- **SUPABASE_SERVICE_KEY**: Tu service role key de Supabase

### 2. Obtener Supabase Service Key

1. Ve a tu proyecto Supabase
2. Settings → API
3. Copia el valor de `service_role` key (⚠️ NO la `anon` key)

### 3. Horarios de actualización

La cotización se actualiza automáticamente:
- **6:00 AM - 10:00 PM** (Bolivia): Cada 1 hora
- **10:00 PM - 6:00 AM** (Bolivia): Cada 3 horas

## 🧪 Testing Local
```bash
# Instalar dependencias
# Requiere: curl, jq

# Configurar variables de entorno
export SUPABASE_URL="https://tu-proyecto.supabase.co"
export SUPABASE_SERVICE_KEY="tu-service-key"

# Ejecutar script
chmod +x scripts/update_rate.sh
./scripts/update_rate.sh
```

## 📊 Verificar que funciona

### En GitHub:
1. Ve a Actions
2. Busca "Update Binance P2P Rate"
3. Click en "Run workflow" para ejecutar manualmente
4. Revisa los logs

### En Supabase:
```sql
SELECT * FROM exchange_rates
WHERE currency = 'USDT'
ORDER BY updated_at DESC
LIMIT 1;
```

Deberías ver la cotización actualizada recientemente.

## 🔧 Troubleshooting

**Error: "Invalid rate received"**
- La API de Binance puede estar caída temporalmente
- Verificar en https://www.binance.com/es/p2p que el mercado BOB esté disponible

**Error: "Error updating Supabase"**
- Verificar que los secrets estén configurados correctamente
- Verificar que la tabla `exchange_rates` exista en Supabase
- Verificar que el service_role_key tenga permisos

**GitHub Actions no se ejecuta**
- Verificar que el repositorio no esté en modo privado sin plan Pro
- Verificar que las Actions estén habilitadas en Settings → Actions