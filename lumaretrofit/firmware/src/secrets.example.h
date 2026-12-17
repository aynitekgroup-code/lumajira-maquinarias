#pragma once
// Copiar a secrets.h (excluido de Git) y completar con valores locales.
#define LUMACONTROL_WIFI_SSID "NOMBRE_RED_2_4GHZ"
#define LUMACONTROL_WIFI_PASS "CONTRASENA_WIFI"
#define LUMACONTROL_SUPABASE_URL "https://TU_PROYECTO.supabase.co"
#define LUMACONTROL_SUPABASE_PUBLISHABLE_KEY "sb_publishable_..."
#define LUMACONTROL_DEVICE_ID "lumaretrofit-01"
#define LUMACONTROL_DEVICE_TOKEN "TOKEN_ALEATORIO_DE_32_BYTES_EN_HEX"
static const char LUMACONTROL_ROOT_CA[] = R"CERT(
-----BEGIN CERTIFICATE-----
...certificado raíz TLS del proyecto Supabase...
-----END CERTIFICATE-----
)CERT";
