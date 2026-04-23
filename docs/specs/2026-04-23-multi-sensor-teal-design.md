# Multi-Sensor Infrastructure + Teal/Amber UI — Design Spec

**Sana:** 2026-04-23  
**Loyiha:** SmartCity IoT Dashboard  
**Holat:** Tasdiqlangan

---

## Qisqacha maqsad

SmartCity platformasini bitta sensor turidan (DHT22) to'rtta sensor turiga kengaytirish:
DHT22 (harorat/namlik), tuproq namligi, suv/katyol harorati, gaz/havo sifati.
Bir vaqtda DashboardPage va Layout ko'rinishini Teal+Amber ranglariga o'tkazish.

---

## Qamrov

**Kiradi:**
- ESP32 firmware: bitta `smart_sensor.ino` fayl, compile-time `#define SENSOR_TYPE`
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
| `Temperature` | decimal? | DHT22, WaterTemp | °C |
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

### 2.1 Fayl tuzilmasi

**Bitta fayl:** `firmware/smart_sensor/smart_sensor.ino`  
(Mavjud `test-connection/esp32/dht22_test/dht22_test.ino` asos sifatida ishlatiladi)

### 2.2 Sensor turi tanlash

```cpp
// Flashdan oldin faqat shu qatorni o'zgartiring:
#define SENSOR_TYPE DHT22
// Mumkin qiymatlar: DHT22 | SOIL | WATER | GAS | ALL_TEST
```

### 2.3 Taxminiy sensor modellar va ulanish

| Sensor | Model | Protocol | GPIO Pin |
|---|---|---|---|
| Harorat/Namlik | DHT22 (AM2302) | Custom 1-Wire | GPIO4 |
| Tuproq namligi | Capacitive V2.0 | Analog (ADC) | GPIO34 |
| Suv harorati | DS18B20 (waterproof) | 1-Wire | GPIO5 |
| Gaz/havo | MQ-135 | Analog (ADC) | GPIO35 |

> Sensor modellar va pin raqamlari IoT mutaxassisi bilan kelishilgandan keyin o'zgartirilishi mumkin.

### 2.4 Fayl ichki tuzilmasi

```
smart_sensor.ino
├── #define SENSOR_TYPE       ← bitta qator
├── Config bloki              ← WiFi, URL, secret, pinlar
├── #include (shartli)        ← SENSOR_TYPE ga qarab kutubxonalar
├── setup()                   ← WiFi → token → sensor init
├── loop()                    ← o'qish → OLED → HTTP POST
├── readDHT22()               → { temperature, humidity }
├── readSoilMoisture()        → { soilMoisture }
├── readWaterTemp()           → { waterTemperature }
├── readGas()                 → { gasLevel }
└── buildPayload()            ← SENSOR_TYPE ga qarab JSON
```

### 2.5 HTTP POST payload formatlari

```json
// DHT22
{ "token":"...", "type":"DHT22", "temperature":24.5, "humidity":61.2 }

// SoilMoisture
{ "token":"...", "type":"SoilMoisture", "soilMoisture":43.0 }

// WaterTemp
{ "token":"...", "type":"WaterTemp", "waterTemperature":18.3 }

// Gas
{ "token":"...", "type":"Gas", "gasLevel":412.0 }

// ALL_TEST (barcha sensor bitta ESP32 ga ulangan holat)
{
  "token":"...", "type":"ALL_TEST",
  "temperature":24.5, "humidity":61.2,
  "soilMoisture":43.0, "waterTemperature":18.3, "gasLevel":412.0
}
```

### 2.6 Mustahkamlik

- WiFi uzilsa → `WiFi.reconnect()`, keyingi loop da qayta urinish
- 401 response → token qayta olinadi (`fetchDeviceToken()`)
- Sensor NaN qaytarsa → OLED xato ko'rsatadi, HTTP yuborilmaydi
- Token 3 marta olmasa → `ESP.restart()`

---

## 3. Backend API

### 3.1 POST /api/sensors/data — kengayish

`type` field qo'shiladi (nullable, backward compat uchun). Validatsiya: `type` = `DHT22` yoki null bo'lsa `temperature` va `humidity` kerak; `SoilMoisture` bo'lsa `soilMoisture` kerak; `WaterTemp` bo'lsa `waterTemperature` kerak; `Gas` bo'lsa `gasLevel` kerak.

```csharp
public record SensorDataRequest(
    string Token,
    string Type,           // "DHT22" | "SoilMoisture" | "WaterTemp" | "Gas" | "ALL_TEST"
    decimal? Temperature,
    decimal? Humidity,
    decimal? SoilMoisture,
    decimal? WaterTemperature,
    decimal? GasLevel
);
```

**Backward compatibility:** Eski firmware (`type` field yo'q) → `type` null bo'lsa `DHT22` deb qabul qilinadi.

### 3.2 GET /api/sensors — o'zgarish

Response ga `sensorType` string field qo'shiladi.  
`model` field olib tashlanadi yoki null qaytariladi.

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
3. API endpoint kengaytmasi (`/sensors/data` + `/sensors`)
4. Alert logikasi yangilanishi
5. `smart_sensor.ino` firmwareni yozish
6. Frontend: rang o'zgarishlari (DashboardPage + Layout)
7. Frontend: SensorsPage sensor tip UI
8. Frontend: DashboardPage dinamik KPI
9. Frontend: AlertsPage yangi threshold UI
10. End-to-end test: ALL_TEST firmware bilan

---

## 6. Ochiq savollar (kechroq hal qilinadi)

- Tuproq namligi sensori aniq modeli (Capacitive V2.0 taxmin — IoT mutaxassisi tasdiqlaydi)
- MQ-135 ppm kalibrasiyasi uchun referans qiymatlar
- DS18B20 bir Wire ga bir nechta ulash kerakmi (multi-drop)?
- `ALL_TEST` режimi produksionga qoldirilsinmi yoki faqat test uchunmi?
