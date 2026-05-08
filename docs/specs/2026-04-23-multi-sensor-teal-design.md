# Multi-Sensor Infrastructure + Teal/Amber UI — Design Spec

**Sana:** 2026-04-23  
**Loyiha:** SmartCity IoT Dashboard  
**Holat:** Tasdiqlangan

---

## Qisqacha maqsad

SmartCity platformasini bitta sensor turidan (DHT22) to'rtta sensor turiga kengaytirish:
DHT22 (harorat/namlik), tuproq namligi, suv/katyol harorati, gaz/havo sifati.
Bir vaqtda DashboardPage va Layout ko'rinishini Teal+Amber ranglariga o'tkazish.

**Asosiy prinsip:** IT sohasiga aloqador bo'lmagan odam ham ESP32 qurilmasini o'rnatib ishga tushira olsin — kod o'zgartirish shart emas.

---

## Qamrov

**Kiradi:**
- ESP32 firmware: bitta `smart_sensor.ino` fayl, server-driven sensor type (zero-code o'rnatish)
- Backend: `SensorType` enum, `SensorReading` kengaytmasi, `AlertThreshold` kengaytmasi, API endpoint yangilanishi
- Frontend: sensor tip badge/ikonka, dinamik KPI kartalar, rang o'zgarishlari
- EF Core migration: `AddMultiSensorSupport`

**Kirmaydi:** Yandex Maps, Reports/Excel, Telegram Bot, Light/Dark toggle

---

## 1. Ma'lumotlar modeli

### 1.1 SensorType enum (yangi)

```csharp
public enum SensorType
{
    DHT22,        // Harorat + Namlik
    SoilMoisture, // Tuproq namligi
    WaterTemp,    // Suv / katyol harorati
    Gas           // Havo sifati / gaz miqdori
}
```

### 1.2 Sensor entity — o'zgarish

`Model string?` field olib tashlanadi.  
`SensorType SensorType` enum field qo'shiladi (default: `DHT22`).

```csharp
public SensorType SensorType { get; set; } = SensorType.DHT22;
```

### 1.3 SensorReading — kengayish

Mavjud `Temperature?` va `Humidity?` saqlanadi. Yangi nullable ustunlar:

| Ustun | Tip | Sensor | Birlik |
|---|---|---|---|
| `Temperature` | decimal? | DHT22 | °C |
| `Humidity` | decimal? | DHT22 | % |
| `SoilMoisture` | decimal? | SoilMoisture | % (0–100) |
| `WaterTemperature` | decimal? | WaterTemp | °C |
| `GasLevel` | decimal? | Gas | ppm |

> Izoh: `WaterTemp` sensor `WaterTemperature` ustuniga yozadi, DHT22 esa `Temperature` ga — bir xonada ikkalasi bo'lishi mumkin, ustunlar to'qnashmaydi.

### 1.4 AlertThreshold — kengayish

```csharp
public decimal? SoilMoistureMin { get; set; } = 20;
public decimal? SoilMoistureMax { get; set; } = 80;
public decimal? WaterTempMin    { get; set; } = 5;
public decimal? WaterTempMax    { get; set; } = 45;
public decimal? GasLevelMax     { get; set; } = 1000;
```

### 1.5 EF Core Migration

Nom: `AddMultiSensorSupport`  
Tarkib:
- `Sensors.SensorType` int ustuni (enum as int)
- `Sensors.Model` ustunini o'chirish
- `SensorReadings.SoilMoisture` decimal? ustuni
- `SensorReadings.WaterTemperature` decimal? ustuni
- `SensorReadings.GasLevel` decimal? ustuni
- `AlertThresholds.SoilMoistureMin/Max`, `WaterTempMin/Max`, `GasLevelMax` ustunlari

---

## 2. ESP32 Firmware

### 2.0 Zero-code o'rnatish printsipi

Barcha ESP32 larga **aynan bir xil** firmware flashlanadi. Sensor tipi kod orqali emas, **server orqali** boshqariladi.

```
Dasturchi (bir marta):
  └── Barcha ESP32 larga smart_sensor.ino flashlaydi

O'rnatuvchi (texnik bo'lmagan):
  └── ESP32 ni sensor va WiFi ga ulaydi, quvvat beradi
  └── OLED: "Admin panelda ro'yxatdan o'tkazing" ko'rsatadi

Admin (web paneldan):
  └── Yangi qurilma avtomatik paydo bo'ladi
  └── Sensor tipini belgilaydi, xonaga biriktiradi

Qurilma (avtomatik):
  └── Keyingi token yangilanishida to'g'ri sensor tipida ishlaydi
  └── Hech qanday qayta flashing yoki kod o'zgarishi kerak emas
```

### 2.1 Fayl tuzilmasi

**Bitta fayl:** `firmware/smart_sensor/smart_sensor.ino`  
(Mavjud `test-connection/esp32/dht22_test/dht22_test.ino` asos sifatida ishlatiladi)

### 2.2 Sensor tipini aniqlash — server-driven

`device-token` endpoint javobi kengaytiriladi:

```json
// Avval:
{ "token": "eyJ..." }

// Yangi:
{ "token": "eyJ...", "sensorType": "Gas" }
```

**Firmware boot logikasi:**

```
WiFi → device-token so'rovi
           |
    sensorType keldi?
    |
    +-- HA  → serverdan kelgan tipda ishlaydi
    |         (DHT22 / SoilMoisture / WaterTemp / Gas)
    |
    +-- YO'Q (yangi, ro'yxatdan o'tmagan qurilma)
              → Hardware auto-detect:
                • DHT22   → read() muvaffaqiyatli? (ishonchli)
                • DS18B20 → oneWire.search() topildi? (ishonchli)
                • Analog  → aniqlab bo'lmaydi (floating ADC)
              → Topilgan sensor ma'lumoti yuboriladi
              → OLED: "Admin panelda sozlang"
```

### 2.3 Taxminiy sensor modellar va ulanish

| Sensor | Model | Protocol | GPIO Pin |
|---|---|---|---|
| Harorat/Namlik | DHT22 (AM2302) | Custom 1-Wire | GPIO4 |
| Tuproq namligi | Capacitive V2.0 | Analog (ADC) | GPIO34 |
| Suv harorati | DS18B20 (waterproof) | 1-Wire | GPIO5 |
| Gaz/havo | MQ-135 | Analog (ADC) | GPIO35 |

> Sensor modellar va pin raqamlari IoT mutaxassisi bilan kelishilgandan keyin o'zgartirilishi mumkin. Pin raqamlari firmware config blokida markazlashtirilgan — bitta joyda o'zgartirish yetarli.

### 2.4 Fayl ichki tuzilmasi

```
smart_sensor.ino
+-- Config bloki          <- WiFi, URL, secret, GPIO pinlar
+-- setup()
|   +-- WiFi ulanish
|   +-- fetchDeviceConfig()   <- token + sensorType serverdan
|   +-- initSensor()          <- sensorType ga qarab sensor init
+-- loop()
|   +-- readSensor()          <- sensorType ga qarab to'g'ri o'qish
|   +-- showOLED()            <- o'qilgan qiymatlar
|   +-- postData()            <- HTTP POST
+-- readDHT22()           -> { temperature, humidity }
+-- readSoilMoisture()    -> { soilMoisture }
+-- readWaterTemp()       -> { waterTemperature }
+-- readGas()             -> { gasLevel }
+-- autoDetect()          <- ro'yxatdan o'tmagan qurilmalar uchun
+-- buildPayload()        <- sensorType ga qarab JSON
```

### 2.5 HTTP POST payload formatlari

```json
{ "token":"...", "type":"DHT22", "temperature":24.5, "humidity":61.2 }

{ "token":"...", "type":"SoilMoisture", "soilMoisture":43.0 }

{ "token":"...", "type":"WaterTemp", "waterTemperature":18.3 }

{ "token":"...", "type":"Gas", "gasLevel":412.0 }
```

`type` field server tomonidan berilgan `sensorType` dan olinadi — firmware o'zi belgilaydi.

### 2.6 Mustahkamlik

- WiFi uzilsa → `WiFi.reconnect()`, keyingi loopda qayta urinish
- 401 response → token + sensorType qayta olinadi (`fetchDeviceConfig()`)
- Sensor NaN qaytarsa → OLED xato ko'rsatadi, HTTP yuborilmaydi
- Token 3 marta olmasa → `ESP.restart()`
- `sensorType` null → OLED: "Admin panelda sozlang", yuborish to'xtatiladi

---

## 3. Backend API

### 3.0 GET /api/sensors/device-token — kengayish (muhim)

Mavjud endpoint javobi kengaytiriladi:

```json
// Avval:
{ "token": "eyJ..." }

// Yangi:
{ "token": "eyJ...", "sensorType": "Gas" }
```

`sensorType` — `Sensor` entitiydan olinadigan enum string.  
Sensor hali ro'yxatdan o'tmagan bo'lsa (auto-created, `RoomId = null`) → `sensorType: null` qaytariladi.  
Firmware `null` holat = "admin panelda sozlash kutilmoqda" deb tushunadi.

---

### 3.1 POST /api/sensors/data — kengayish

`type` field qo'shiladi (nullable, backward compat uchun). Validatsiya: `type` = `DHT22` yoki null bo'lsa `temperature` va `humidity` kerak; `SoilMoisture` bo'lsa `soilMoisture` kerak; `WaterTemp` bo'lsa `waterTemperature` kerak; `Gas` bo'lsa `gasLevel` kerak.

```csharp
public record SensorDataRequest(
    string Token,
    string? Type,          // "DHT22" | "SoilMoisture" | "WaterTemp" | "Gas"
    decimal? Temperature,
    decimal? Humidity,
    decimal? SoilMoisture,
    decimal? WaterTemperature,
    decimal? GasLevel
);
```

**Backward compatibility:** `type` null bo'lsa → `DHT22` deb qabul qilinadi.

### 3.2 GET /api/sensors — o'zgarish

Response ga `sensorType` string field qo'shiladi.  
`model` field olib tashlanadi.

### 3.3 POST /api/sensors — o'zgarish (admin)

`sensorType` required field bo'ladi (`model` o'rniga).

### 3.4 Alert logikasi kengaytmasi

`SoilMoisture` reading kelganda: `SoilMoistureMin/Max` chegaralarini tekshirish.  
`Gas` reading kelganda: `GasLevelMax` dan oshsa → alert yaratish.  
`WaterTemp` reading kelganda: `WaterTempMin/Max` chegaralarini tekshirish.

---

## 4. Frontend

### 4.1 Teal+Amber rang palleti

**DashboardPage.tsx** (CSS-in-JS `const CSS`):

| Eski qiymat | Yangi qiymat | Maqsad |
|---|---|---|
| `#020b18` | `#0a0e14` | Body background |
| `#00f5ff` | `#2dd4bf` | Primary teal accent |
| `rgba(0,245,255,...)` | `rgba(45,212,191,...)` | Panel/overlay |
| `#00ff88` | `#34d399` | Online/OK green |
| `#ff4444` | `#f87171` | Error/offline red |
| Bar/KPI highlight | `#f59e0b` | Amber warm highlight |

**Layout.tsx** (Tailwind):
- `bg-blue-600` (active nav) → `bg-teal-500`

### 4.2 SensorsPage — sensor tip ko'rsatish

Har bir sensor kartasida:
- **Badge:** `DHT22` | `Tuproq` | `Suv` | `Gaz` (rang: teal)
- **Ikonka** (Lucide):
  - DHT22 → `Thermometer`
  - SoilMoisture → `Droplets`
  - WaterTemp → `Waves`
  - Gas → `Wind`
- **Oxirgi o'qish:**
  - DHT22 → `24.5°C / 61%`
  - Soil → `43% nam`
  - Water → `18.3°C`
  - Gas → `412 ppm`

### 4.3 DashboardPage — dinamik KPI

KPI kartalar mavjud sensor tiplariga qarab chiqadi:
- Faqat DHT22 sensorlar bo'lsa → harorat + namlik KPI
- Tuproq sensorlar ham bo'lsa → `O'rtacha tuproq namligi` KPI qo'shiladi
- Gaz sensorlar bo'lsa → `O'rtacha gaz darajasi` KPI qo'shiladi
- Yo'q bo'lsa → ko'rinmaydi

### 4.4 AlertsPage — yangi threshold UI

Sensor tipiga qarab threshold formida yangi fieldlar:
- SoilMoisture → min/max namlik (%)
- WaterTemp → min/max harorat (°C)
- Gas → max gaz darajasi (ppm)

---

## 5. Bajarish tartibi

1. EF Core migration yozish + apply
2. `SensorType` enum + entity o'zgarishlari
3. `device-token` endpoint kengaytmasi (sensorType qo'shish)
4. `/sensors/data` endpoint kengaytmasi
5. `/sensors` GET/POST endpoint yangilanishi
6. Alert logikasi yangilanishi
7. `smart_sensor.ino` firmwareni yozish (server-driven, zero-code)
8. Frontend: rang o'zgarishlari (DashboardPage + Layout)
9. Frontend: SensorsPage sensor tip UI
10. Frontend: DashboardPage dinamik KPI
11. Frontend: AlertsPage yangi threshold UI
12. End-to-end test: real ESP32 + server-driven sensor type

---

## 6. Ochiq savollar (kechroq hal qilinadi)

- Tuproq namligi sensori aniq modeli (Capacitive V2.0 taxmin — IoT mutaxassisi tasdiqlaydi)
- MQ-135 ppm kalibrasiyasi uchun referans qiymatlar
- DS18B20 bir Wire ga bir nechta ulash kerakmi (multi-drop)?
