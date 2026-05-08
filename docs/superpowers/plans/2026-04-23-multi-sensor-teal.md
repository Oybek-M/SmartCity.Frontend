# Multi-Sensor Infrastructure + Teal/Amber UI Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** SmartCity platformasini 4 sensor tipiga kengaytirish (DHT22, SoilMoisture, WaterTemp, Gas) — server-driven zero-code o'rnatish bilan — va DashboardPage/Layout ranglarini Teal+Amber palitiga o'tkazish.

**Architecture:** Backend entity/DTO/endpoint yangilanishi → EF migration → firmware (server-driven sensorType) → frontend (types + colors + UI). Har bir task o'z-o'zicha compile bo'lishi kerak; frontend va firmware o'zgarishlari parallel yozilishi mumkin.

**Tech Stack:** ASP.NET 8 Minimal API, EF Core 8, PostgreSQL, Redis, React 18 + Vite + TypeScript + Tailwind, Arduino C++ (ESP32), Lucide React icons

---

## Fayl tuzilmasi

### Backend — yaratiladi:
- `backend/SmartCity.Api/Data/Entities/SensorType.cs` — yangi enum

### Backend — o'zgartiriladi:
- `backend/SmartCity.Api/Data/Entities/Sensor.cs` — `Model` o'chirilib `SensorType` qo'shiladi
- `backend/SmartCity.Api/Data/Entities/SensorReading.cs` — 3 ta yangi nullable ustun
- `backend/SmartCity.Api/Data/Entities/AlertThreshold.cs` — 5 ta yangi threshold field
- `backend/SmartCity.Api/Features/Sensors/SensorEndpoints.cs` — barcha DTOlar va handlerlar
- `backend/SmartCity.Api/Services/AlertCheckService.cs` — tuproq/suv/gaz alert logikasi

### Firmware — yaratiladi:
- `firmware/smart_sensor/smart_sensor.ino` — server-driven, zero-code, barcha sensorlar

### Frontend — o'zgartiriladi:
- `frontend/src/types/index.ts` — SensorType type + Sensor interface yangilanishi
- `frontend/src/components/Layout.tsx` — aktiv nav teal rang
- `frontend/src/pages/DashboardPage.tsx` — Teal+Amber rang tokenlar + dinamik KPI kartalar
- `frontend/src/pages/SensorsPage.tsx` — sensor tip badge/icon, reading per type, form sensorType

---

## Task 1: SensorType enum

**Files:**
- Create: `backend/SmartCity.Api/Data/Entities/SensorType.cs`

- [ ] **Step 1: Fayl yaratish**

```csharp
namespace SmartCity.Api.Data.Entities;

public enum SensorType
{
    DHT22        = 0,  // Harorat + Namlik
    SoilMoisture = 1,  // Tuproq namligi
    WaterTemp    = 2,  // Suv / quvur harorati
    Gas          = 3   // Havo sifati / gaz miqdori
}
```

- [ ] **Step 2: Backend compile bo'lishini tekshirish**

```bash
cd backend/SmartCity.Api
dotnet build
```
Expected: `Build succeeded. 0 Warning(s). 0 Error(s).`

- [ ] **Step 3: Commit**

```bash
cd backend/SmartCity.Api
git add Data/Entities/SensorType.cs
git commit -m "feat: add SensorType enum (DHT22, SoilMoisture, WaterTemp, Gas)"
```

---

## Task 2: Sensor entity — Model o'chiriladi, SensorType qo'shiladi

**Files:**
- Modify: `backend/SmartCity.Api/Data/Entities/Sensor.cs`

- [ ] **Step 1: Sensor.cs ni yangilash**

`public string? Model { get; set; } = "DHT22";` qatorini o'chirib, uning o'rniga:

```csharp
public SensorType SensorType { get; set; } = SensorType.DHT22;
```

To'liq to'g'ri fayl:
```csharp
namespace SmartCity.Api.Data.Entities;

public class Sensor : BaseEntity
{
    public int? RoomId { get; set; }
    public string SerialNumber { get; set; } = "";
    public SensorType SensorType { get; set; } = SensorType.DHT22;
    public string Token { get; set; } = "";
    public string? NvsSecret { get; set; }        // ESP32 shared secret for dynamic token fetch
    public string? LocationDesc { get; set; }
    public DateTime InstalledAt { get; set; } = DateTime.UtcNow;
    public DateTime? LastSeenAt { get; set; }
    public string? FirmwareVer { get; set; }
    public Room Room { get; set; } = null!;
    public ICollection<SensorReading> Readings { get; set; } = new List<SensorReading>();
    public ICollection<Alert> Alerts { get; set; } = new List<Alert>();
    public AlertThreshold? Threshold { get; set; }
}
```

- [ ] **Step 2: Compile (SensorEndpoints.cs hali `Model` ishlatadi — warning bo'lishi mumkin)**

```bash
cd backend/SmartCity.Api
dotnet build
```
Expected: Build succeeded (compile xatolar bo'lishi mumkin — keyingi tasklarda tuzatiladi).

---

## Task 3: SensorReading — yangi nullable ustunlar

**Files:**
- Modify: `backend/SmartCity.Api/Data/Entities/SensorReading.cs`

- [ ] **Step 1: SensorReading.cs ni yangilash**

To'liq yangi fayl:
```csharp
namespace SmartCity.Api.Data.Entities;

public class SensorReading
{
    public long Id { get; set; }
    public int SensorId { get; set; }
    public decimal? Temperature { get; set; }       // °C  — DHT22
    public decimal? Humidity { get; set; }           // %   — DHT22
    public decimal? SoilMoisture { get; set; }       // %   — SoilMoisture sensor
    public decimal? WaterTemperature { get; set; }   // °C  — WaterTemp sensor (DS18B20)
    public decimal? GasLevel { get; set; }           // ppm — Gas sensor (MQ-135)
    public DateTime RecordedAt { get; set; } = DateTime.UtcNow;

    public Sensor Sensor { get; set; } = null!;
}
```

- [ ] **Step 2: Commit**

```bash
git add backend/SmartCity.Api/Data/Entities/Sensor.cs \
        backend/SmartCity.Api/Data/Entities/SensorReading.cs
git commit -m "feat: add SensorType to Sensor entity, add multi-sensor reading columns"
```

---

## Task 4: AlertThreshold — yangi threshold fieldlar

**Files:**
- Modify: `backend/SmartCity.Api/Data/Entities/AlertThreshold.cs`

- [ ] **Step 1: AlertThreshold.cs ni yangilash**

To'liq yangi fayl:
```csharp
namespace SmartCity.Api.Data.Entities;

public class AlertThreshold
{
    public int Id { get; set; }
    public int? SensorId { get; set; }          // null = global default
    public int? OrgTypeId { get; set; }         // null = barcha turlar uchun
    public decimal TempMin { get; set; } = 16;
    public decimal TempMax { get; set; } = 30;
    public decimal HumidityMin { get; set; } = 30;
    public decimal HumidityMax { get; set; } = 80;
    public decimal? SoilMoistureMin { get; set; } = 20;
    public decimal? SoilMoistureMax { get; set; } = 80;
    public decimal? WaterTempMin { get; set; } = 5;
    public decimal? WaterTempMax { get; set; } = 45;
    public decimal? GasLevelMax { get; set; } = 1000;
    public int OfflineAfterMinutes { get; set; } = 5;
    public bool IsActive { get; set; } = true;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    public Sensor? Sensor { get; set; }
    public OrganizationType? OrgType { get; set; }
}
```

- [ ] **Step 2: Commit**

```bash
git add backend/SmartCity.Api/Data/Entities/AlertThreshold.cs
git commit -m "feat: add SoilMoisture, WaterTemp, Gas threshold fields to AlertThreshold"
```

---

## Task 5: EF Core Migration yaratish va apply qilish

**Files:**
- Auto-generated: `backend/SmartCity.Api/Migrations/...AddMultiSensorSupport.cs`

- [ ] **Step 1: Migration yaratish**

```bash
cd backend/SmartCity.Api
dotnet ef migrations add AddMultiSensorSupport
```
Expected: `Build started... Done. To undo this action, use 'ef migrations remove'`

- [ ] **Step 2: Migration SQL ko'rish (tekshirish)**

```bash
dotnet ef migrations script --idempotent --output /tmp/migration_check.sql
```
Migration faylida quyidagilar bo'lishi kerak:
- `ALTER TABLE "Sensors" ADD "SensorType" integer NOT NULL DEFAULT 0;`
- `ALTER TABLE "Sensors" DROP COLUMN "Model";`
- `ALTER TABLE "SensorReadings" ADD "SoilMoisture" numeric;`
- `ALTER TABLE "SensorReadings" ADD "WaterTemperature" numeric;`
- `ALTER TABLE "SensorReadings" ADD "GasLevel" numeric;`
- `ALTER TABLE "AlertThresholds" ADD "SoilMoistureMin" numeric;` (va boshqa 4 ta)

- [ ] **Step 3: Migration apply qilish**

```bash
dotnet ef database update
```
Expected: `Applying migration '..._AddMultiSensorSupport'.`
`Done.`

- [ ] **Step 4: Commit**

```bash
git add backend/SmartCity.Api/Migrations/
git commit -m "feat: EF migration AddMultiSensorSupport — multi-sensor columns"
```

---

## Task 6: SensorEndpoints — barcha DTOlar yangilanishi

**Files:**
- Modify: `backend/SmartCity.Api/Features/Sensors/SensorEndpoints.cs` (fayl oxiri, 380-393 qatorlar)

- [ ] **Step 1: Faylning pastki qismidagi DTOlarni to'liq almashtirish**

Faylning oxirida joylashgan barcha `record` larni quyidagiga almashtirish:

```csharp
// ── DTOs ──────────────────────────────────────────────────────
public record SensorDataRequest(
    string Token,
    string? Type,               // "DHT22" | "SoilMoisture" | "WaterTemp" | "Gas" | null (→ DHT22)
    double? Temperature,
    double? Humidity,
    double? SoilMoisture,
    double? WaterTemperature,
    double? GasLevel
);

public record SensorLatestDto(
    int SensorId,
    double? Temperature,
    double? Humidity,
    double? SoilMoisture,
    double? WaterTemperature,
    double? GasLevel,
    DateTime RecordedAt
);

public record ReadingDto(
    long Id,
    decimal? Temperature,
    decimal? Humidity,
    decimal? SoilMoisture,
    decimal? WaterTemperature,
    decimal? GasLevel,
    DateTime RecordedAt
);

public record SensorDto(
    int Id, int? RoomId,
    string? RoomName, string? BuildingName, string? OrgName,
    string SerialNumber, string SensorType, string Token,
    string? LocationDesc, bool IsActive, bool IsDeleted,
    DateTime InstalledAt, DateTime? LastSeenAt, bool IsOnline,
    double? LatestTemp, double? LatestHumidity,
    double? LatestSoilMoisture, double? LatestWaterTemp, double? LatestGasLevel,
    DateTime? LatestReadingAt
);

public record CreateSensorRequest(
    int RoomId,
    string SerialNumber,
    string? SensorType,        // "DHT22" | "SoilMoisture" | "WaterTemp" | "Gas"
    string? LocationDesc,
    string? FirmwareVer,
    string? NvsSecret
);

public record UpdateSensorRequest(
    int? RoomId,
    string? SensorType,        // nullable — o'zgartirish ixtiyoriy
    string? LocationDesc,
    string? FirmwareVer,
    string? NvsSecret
);
```

- [ ] **Step 2: Compile tekshirish (mapper xatolar bo'ladi — keyingi task)**

```bash
cd backend/SmartCity.Api
dotnet build 2>&1 | grep -E "error|Error"
```
DTOga bog'liq xatolar kutiladi — Task 7–10 da tuzatiladi.

---

## Task 7: GetDeviceToken endpoint — sensorType qaytarish

**Files:**
- Modify: `backend/SmartCity.Api/Features/Sensors/SensorEndpoints.cs` (GetDeviceToken metodi)

- [ ] **Step 1: Mavjud sensorga sensorType qo'shish**

```csharp
// Mavjud sensor — serial + secret mos kelsa token qaytarish
var existing = await db.Sensors
    .Where(s => s.SerialNumber == serial && s.NvsSecret == secret && s.IsActive)
    .Select(s => new { s.Token, s.SensorType, s.RoomId })
    .FirstOrDefaultAsync();

if (existing is not null)
    return Results.Ok(new {
        token = existing.Token,
        sensorType = existing.RoomId.HasValue ? existing.SensorType.ToString() : (string?)null
    });
```

> Izoh: `RoomId == null` bo'lsa admin hali tipni belgilamagan — `null` qaytariladi, firmware OLED'da "sozlang" ko'rsatadi.

- [ ] **Step 2: Yangi qurilma auto-registration qismini yangilash**

`Model = "DHT22"` ni o'chirib, `SensorType = SensorType.DHT22` qo'shish:

```csharp
var newSensor = new Sensor
{
    SerialNumber = serial,
    Token        = TokenService.GenerateSensorToken(),
    NvsSecret    = secret,
    SensorType   = SensorType.DHT22,   // default, admin panel'dan o'zgartiriladi
    IsActive     = true,
};
db.Sensors.Add(newSensor);
await db.SaveChangesAsync();

logger.LogInformation("Yangi qurilma avtomatik ro'yxatdan o'tdi: serial={serial}", serial);
return Results.Ok(new { token = newSensor.Token, sensorType = (string?)null, autoRegistered = true });
```

---

## Task 8: ReceiveData endpoint — multi-sensor validatsiya

**Files:**
- Modify: `backend/SmartCity.Api/Features/Sensors/SensorEndpoints.cs` (ReceiveData metodi)

- [ ] **Step 1: ReceiveData metodini to'liq almashtirish**

```csharp
private static async Task<IResult> ReceiveData(
    SensorDataRequest req, AppDbContext db, CacheService cache, ILogger<Program> logger)
{
    if (string.IsNullOrWhiteSpace(req.Token))
        return Results.BadRequest(new { error = "Token majburiy" });

    var sensor = await db.Sensors
        .FirstOrDefaultAsync(s => s.Token == req.Token && s.IsActive);

    if (sensor is null)
    {
        logger.LogWarning("Noto'g'ri sensor tokeni: {token}", req.Token[..Math.Min(8, req.Token.Length)]);
        return Results.Unauthorized();
    }

    // Sensor tipini aniqlash: req.Type ustunlik qiladi, aks holda sensor.SensorType
    var effectiveType = req.Type switch
    {
        "SoilMoisture" => SensorType.SoilMoisture,
        "WaterTemp"    => SensorType.WaterTemp,
        "Gas"          => SensorType.Gas,
        _              => SensorType.DHT22   // null yoki "DHT22" → DHT22 (backward compat)
    };

    // Tip bo'yicha validatsiya
    var reading = new SensorReading { SensorId = sensor.Id, RecordedAt = DateTime.UtcNow };

    switch (effectiveType)
    {
        case SensorType.DHT22:
            if (req.Temperature is < -40 or > 80)
                return Results.BadRequest(new { error = "Harorat diapazoni noto'g'ri (-40...80°C)" });
            if (req.Humidity is < 0 or > 100)
                return Results.BadRequest(new { error = "Namlik diapazoni noto'g'ri (0...100%)" });
            reading.Temperature = (decimal?)req.Temperature;
            reading.Humidity    = (decimal?)req.Humidity;
            break;

        case SensorType.SoilMoisture:
            if (req.SoilMoisture is null)
                return Results.BadRequest(new { error = "SoilMoisture sensor uchun soilMoisture majburiy" });
            if (req.SoilMoisture is < 0 or > 100)
                return Results.BadRequest(new { error = "Tuproq namligi diapazoni noto'g'ri (0...100%)" });
            reading.SoilMoisture = (decimal?)req.SoilMoisture;
            break;

        case SensorType.WaterTemp:
            if (req.WaterTemperature is null)
                return Results.BadRequest(new { error = "WaterTemp sensor uchun waterTemperature majburiy" });
            if (req.WaterTemperature is < -10 or > 100)
                return Results.BadRequest(new { error = "Suv harorati diapazoni noto'g'ri (-10...100°C)" });
            reading.WaterTemperature = (decimal?)req.WaterTemperature;
            break;

        case SensorType.Gas:
            if (req.GasLevel is null)
                return Results.BadRequest(new { error = "Gas sensor uchun gasLevel majburiy" });
            if (req.GasLevel is < 0 or > 10000)
                return Results.BadRequest(new { error = "Gaz darajasi diapazoni noto'g'ri (0...10000 ppm)" });
            reading.GasLevel = (decimal?)req.GasLevel;
            break;
    }

    db.SensorReadings.Add(reading);
    sensor.LastSeenAt = DateTime.UtcNow;
    await db.SaveChangesAsync();

    // Redis ga so'nggi qiymatni yozish (TTL: 2 daqiqa)
    await cache.SetSensorLatestAsync(sensor.Id, new SensorLatestDto(
        SensorId:         sensor.Id,
        Temperature:      req.Temperature,
        Humidity:         req.Humidity,
        SoilMoisture:     req.SoilMoisture,
        WaterTemperature: req.WaterTemperature,
        GasLevel:         req.GasLevel,
        RecordedAt:       reading.RecordedAt
    ));

    return Results.Ok(new { status = "ok", message = "Ma'lumot qabul qilindi", timestamp = reading.RecordedAt });
}
```

---

## Task 9: GetAll, GetLatest, GetReadings — yangi fieldlar

**Files:**
- Modify: `backend/SmartCity.Api/Features/Sensors/SensorEndpoints.cs`

- [ ] **Step 1: GetAll ichidagi DB fallback cached ni yangilash**

```csharp
// Eski:
cached = new SensorLatestDto(s.Id, (double?)dbR.Temperature, (double?)dbR.Humidity, dbR.RecordedAt);

// Yangi:
cached = new SensorLatestDto(
    s.Id,
    (double?)dbR.Temperature,
    (double?)dbR.Humidity,
    (double?)dbR.SoilMoisture,
    (double?)dbR.WaterTemperature,
    (double?)dbR.GasLevel,
    dbR.RecordedAt
);
```

- [ ] **Step 2: GetLatest DB fallback yangilash**

```csharp
// Eski:
return Results.Ok(new SensorLatestDto(id,
    (double?)reading.Temperature, (double?)reading.Humidity, reading.RecordedAt));

// Yangi:
return Results.Ok(new SensorLatestDto(
    id,
    (double?)reading.Temperature,
    (double?)reading.Humidity,
    (double?)reading.SoilMoisture,
    (double?)reading.WaterTemperature,
    (double?)reading.GasLevel,
    reading.RecordedAt
));
```

- [ ] **Step 3: GetReadings Select proeksiyasini yangilash**

```csharp
// Eski:
.Select(r => new ReadingDto(r.Id, r.Temperature, r.Humidity, r.RecordedAt))

// Yangi:
.Select(r => new ReadingDto(r.Id, r.Temperature, r.Humidity,
    r.SoilMoisture, r.WaterTemperature, r.GasLevel, r.RecordedAt))
```

---

## Task 10: Create, ToDto, ToDetailDto, Update — SensorType bilan ishlash

**Files:**
- Modify: `backend/SmartCity.Api/Features/Sensors/SensorEndpoints.cs`

- [ ] **Step 1: Create handler yangilash**

`Model = req.Model ?? "DHT22"` ni o'chirib:

```csharp
var sensor = new Sensor
{
    RoomId       = req.RoomId,
    SerialNumber = req.SerialNumber,
    SensorType   = req.SensorType switch
    {
        "SoilMoisture" => SensorType.SoilMoisture,
        "WaterTemp"    => SensorType.WaterTemp,
        "Gas"          => SensorType.Gas,
        _              => SensorType.DHT22
    },
    Token        = TokenService.GenerateSensorToken(),
    NvsSecret    = req.NvsSecret,
    LocationDesc = req.LocationDesc,
    FirmwareVer  = req.FirmwareVer,
    InstalledAt  = DateTime.UtcNow,
    CreatorId    = user.GetUserId() > 0 ? user.GetUserId() : null,
    CreatedDate  = DateTime.UtcNow
};
```

- [ ] **Step 2: Update handler — SensorType yangilash qo'shish**

Mavjud `Update` metodiga qo'shish:
```csharp
if (req.SensorType != null)
    sensor.SensorType = req.SensorType switch
    {
        "SoilMoisture" => SensorType.SoilMoisture,
        "WaterTemp"    => SensorType.WaterTemp,
        "Gas"          => SensorType.Gas,
        _              => SensorType.DHT22
    };
```

- [ ] **Step 3: ToDto mapper yangilash**

```csharp
private static SensorDto ToDto(Sensor s, SensorLatestDto? latest = null) => new(
    s.Id, s.RoomId,
    s.Room?.Name, s.Room?.Building?.Name, s.Room?.Building?.Organization?.Name,
    s.SerialNumber, s.SensorType.ToString(), s.Token,
    s.LocationDesc, s.IsActive, s.IsDeleted, s.InstalledAt, s.LastSeenAt,
    IsOnline:           s.IsActive && s.LastSeenAt.HasValue && DateTime.UtcNow - s.LastSeenAt < TimeSpan.FromMinutes(5),
    LatestTemp:         latest?.Temperature,
    LatestHumidity:     latest?.Humidity,
    LatestSoilMoisture: latest?.SoilMoisture,
    LatestWaterTemp:    latest?.WaterTemperature,
    LatestGasLevel:     latest?.GasLevel,
    LatestReadingAt:    latest?.RecordedAt
);
```

- [ ] **Step 4: ToDetailDto mapper yangilash**

```csharp
private static object ToDetailDto(Sensor s) => new
{
    s.Id, s.RoomId, s.SerialNumber,
    SensorType   = s.SensorType.ToString(),
    s.Token,
    s.LocationDesc, s.IsActive, s.IsDeleted, s.InstalledAt, s.LastSeenAt, s.FirmwareVer,
    s.CreatedDate,
    IsOnline = s.IsActive && s.LastSeenAt.HasValue && DateTime.UtcNow - s.LastSeenAt < TimeSpan.FromMinutes(5),
    Room = s.Room == null ? null : new { s.Room.Id, s.Room.Name, s.Room.Floor },
    Threshold = s.Threshold == null ? null : new
    {
        s.Threshold.TempMin, s.Threshold.TempMax,
        s.Threshold.HumidityMin, s.Threshold.HumidityMax,
        s.Threshold.SoilMoistureMin, s.Threshold.SoilMoistureMax,
        s.Threshold.WaterTempMin, s.Threshold.WaterTempMax,
        s.Threshold.GasLevelMax
    }
};
```

- [ ] **Step 5: Backend to'liq compile bo'lishini tasdiqlash**

```bash
cd backend/SmartCity.Api
dotnet build
```
Expected: `Build succeeded. 0 Warning(s). 0 Error(s).`

- [ ] **Step 6: Commit**

```bash
git add backend/SmartCity.Api/Features/Sensors/SensorEndpoints.cs
git commit -m "feat: update SensorEndpoints for multi-sensor support — DTOs, handlers, mappers"
```

---

## Task 11: AlertCheckService — tuproq/suv/gaz alert logikasi

**Files:**
- Modify: `backend/SmartCity.Api/Services/AlertCheckService.cs`

- [ ] **Step 1: CheckSensorAsync metodida tuproq/suv/gaz bloklarini qo'shish**

Mavjud `// ── 4. Namlik tekshirish` blokidan keyin qo'shish:

```csharp
// ── 5. Tuproq namligi tekshirish ──────────────────────────
if (latest.SoilMoisture.HasValue && threshold.SoilMoistureMin.HasValue && threshold.SoilMoistureMax.HasValue)
{
    var soil = latest.SoilMoisture.Value;

    if (soil > threshold.SoilMoistureMax.Value)
        await EnsureAlertAsync(db, sensor.Id, "SOIL_HIGH", soil, threshold.SoilMoistureMax,
            $"Tuproq namligi {soil}% — maksimumdan ({threshold.SoilMoistureMax}%) yuqori", "INFO", ct);
    else
        await ResolveAlertIfExistsAsync(db, sensor.Id, "SOIL_HIGH", ct);

    if (soil < threshold.SoilMoistureMin.Value)
        await EnsureAlertAsync(db, sensor.Id, "SOIL_LOW", soil, threshold.SoilMoistureMin,
            $"Tuproq namligi {soil}% — minimumdan ({threshold.SoilMoistureMin}%) past", "INFO", ct);
    else
        await ResolveAlertIfExistsAsync(db, sensor.Id, "SOIL_LOW", ct);
}

// ── 6. Suv harorati tekshirish ────────────────────────────
if (latest.WaterTemperature.HasValue && threshold.WaterTempMin.HasValue && threshold.WaterTempMax.HasValue)
{
    var wt = latest.WaterTemperature.Value;

    if (wt > threshold.WaterTempMax.Value)
        await EnsureAlertAsync(db, sensor.Id, "WATER_TEMP_HIGH", wt, threshold.WaterTempMax,
            $"Suv harorati {wt}°C — maksimumdan ({threshold.WaterTempMax}°C) yuqori", "WARNING", ct);
    else
        await ResolveAlertIfExistsAsync(db, sensor.Id, "WATER_TEMP_HIGH", ct);

    if (wt < threshold.WaterTempMin.Value)
        await EnsureAlertAsync(db, sensor.Id, "WATER_TEMP_LOW", wt, threshold.WaterTempMin,
            $"Suv harorati {wt}°C — minimumdan ({threshold.WaterTempMin}°C) past", "WARNING", ct);
    else
        await ResolveAlertIfExistsAsync(db, sensor.Id, "WATER_TEMP_LOW", ct);
}

// ── 7. Gaz darajasi tekshirish ────────────────────────────
if (latest.GasLevel.HasValue && threshold.GasLevelMax.HasValue)
{
    var gas = latest.GasLevel.Value;

    if (gas > threshold.GasLevelMax.Value)
        await EnsureAlertAsync(db, sensor.Id, "GAS_HIGH", gas, threshold.GasLevelMax,
            $"Gaz darajasi {gas} ppm — maksimumdan ({threshold.GasLevelMax} ppm) yuqori", "CRITICAL", ct);
    else
        await ResolveAlertIfExistsAsync(db, sensor.Id, "GAS_HIGH", ct);
}
```

- [ ] **Step 2: Compile tekshirish**

```bash
cd backend/SmartCity.Api
dotnet build
```
Expected: `Build succeeded. 0 Warning(s). 0 Error(s).`

- [ ] **Step 3: Server ishga tushirish va API test**

```bash
dotnet run
```
Boshqa terminalda:
```bash
# DHT22 ma'lumot yuborish (backward compat)
curl -X POST http://localhost:5000/api/sensors/data \
  -H "Content-Type: application/json" \
  -d '{"token":"<valid_token>","temperature":24.5,"humidity":61.2}'

# Gas sensor ma'lumot yuborish
curl -X POST http://localhost:5000/api/sensors/data \
  -H "Content-Type: application/json" \
  -d '{"token":"<valid_token>","type":"Gas","gasLevel":412.0}'

# device-token
curl "http://localhost:5000/api/sensors/device-token?serial=ESP32-TEST001&secret=esp32_device_secret_2026"
```
Expected: `{"status":"ok","message":"Ma'lumot qabul qilindi",...}` va token endpointdan `{"token":"...","sensorType":"DHT22"}` yoki `null`

- [ ] **Step 4: Commit**

```bash
git add backend/SmartCity.Api/Services/AlertCheckService.cs
git commit -m "feat: add SOIL_HIGH/LOW, WATER_TEMP_HIGH/LOW, GAS_HIGH alert checks"
```

---

## Task 12: Firmware — smart_sensor.ino (server-driven, zero-code)

**Files:**
- Create: `firmware/smart_sensor/smart_sensor.ino`

- [ ] **Step 1: Firmware papkasini yaratish va fayl yozish**

```bash
mkdir -p firmware/smart_sensor
```

`firmware/smart_sensor/smart_sensor.ino` faylini quyidagi to'liq kod bilan yaratish:

```cpp
// ============================================================
//  SmartCity IoT — ESP32 Smart Sensor (Multi-type, Zero-code)
//
//  Maqsad: DHT22, SoilMoisture, WaterTemp (DS18B20) yoki Gas
//          (MQ-135) sensorlaridan ma'lumot o'qib HTTP POST.
//          Sensor tipi serverdan (device-token) olinadi.
//          BARCHA ESP32 larga AYNAN SHU firmware flashlanadi.
//
//  Kerakli kutubxonalar (Arduino Library Manager):
//    1. DHT sensor library      (Adafruit)
//    2. Adafruit Unified Sensor (Adafruit)
//    3. OneWire                 (Paul Stoffregen)
//    4. DallasTemperature       (Miles Burton)
//    5. ArduinoJson             (Benoit Blanchon) v6+
//    6. Adafruit SSD1306        (Adafruit)
//    7. Adafruit GFX Library    (Adafruit)
//
//  GPIO ulanish sxemasi:
//    DHT22  → GPIO4  (1-Wire custom, 10kΩ pull-up)
//    DS18B20→ GPIO5  (1-Wire, 4.7kΩ pull-up)
//    Soil   → GPIO34 (ADC, analog)
//    MQ-135 → GPIO35 (ADC, analog)
//    OLED (SSD1306 I2C): SDA=GPIO21, SCL=GPIO22
// ============================================================

#include <WiFi.h>
#include <HTTPClient.h>
#include <ArduinoJson.h>
#include <DHT.h>
#include <OneWire.h>
#include <DallasTemperature.h>
#include <Wire.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>

// ── OLED ─────────────────────────────────────────────────────
#define OLED_WIDTH   128
#define OLED_HEIGHT   32
#define OLED_RESET    -1
#define OLED_ADDRESS  0x3C
Adafruit_SSD1306 display(OLED_WIDTH, OLED_HEIGHT, &Wire, OLED_RESET);

// ── CONFIG BLOKI — faqat shu joyni o'zgartirish kerak ────────
const char* WIFI_SSID       = "206";
const char* WIFI_PASSWORD   = "11223344";
const char* SERVER_BASE_URL = "http://student.b26.uz";
const char* SENSOR_SECRET   = "esp32_device_secret_2026";

// GPIO pinlar — IoT mutaxassisi bilan kelishilgandan keyin o'zgartirish
#define PIN_DHT22        4
#define PIN_DS18B20      5
#define PIN_SOIL_ADC    34
#define PIN_GAS_ADC     35

// Yuborish intervali (ms)
const int SEND_INTERVAL_MS = 5000;

// ADC kalibrasiya — 0–4095 → 0–100%
// Quruq = 3300 (air), To'liq nam = 1500 (suv ichida). Sensorga qarab moslashtiring.
const int SOIL_ADC_DRY = 3300;
const int SOIL_ADC_WET = 1500;

// MQ-135 ppm kalibrasiya (taxminiy, haqiqiy Ro kalibrasiya keyinroq)
const float MQ135_RATIO_CLEAN_AIR = 3.6;  // datasheet
// ─────────────────────────────────────────────────────────────

// Sensor tipi (serverdan olinadi)
enum SensorTypeEnum { UNKNOWN, DHT22_TYPE, SOIL_TYPE, WATER_TEMP_TYPE, GAS_TYPE };
SensorTypeEnum currentSensorType = UNKNOWN;

DHT dht(PIN_DHT22, DHT22);
OneWire oneWire(PIN_DS18B20);
DallasTemperature ds18b20(&oneWire);

String deviceSerial = "";
String sensorToken  = "";

// URL helpers
String getDataUrl()  { return String(SERVER_BASE_URL) + "/api/sensors/data"; }
String getTokenUrl() {
  return String(SERVER_BASE_URL) + "/api/sensors/device-token?serial=" +
         deviceSerial + "&secret=" + SENSOR_SECRET;
}

// ─────────────────────────────────────────────────────────────
//  Server dan token + sensorType olish
// ─────────────────────────────────────────────────────────────
bool fetchDeviceConfig() {
  Serial.println("Konfiguratsiya olinmoqda...");
  HTTPClient http;
  http.begin(getTokenUrl());
  http.setTimeout(8000);
  int code = http.GET();

  if (code == 200) {
    StaticJsonDocument<256> doc;
    if (!deserializeJson(doc, http.getString())) {
      sensorToken = doc["token"].as<String>();
      const char* st = doc["sensorType"] | "";

      if      (strcmp(st, "SoilMoisture") == 0) currentSensorType = SOIL_TYPE;
      else if (strcmp(st, "WaterTemp")    == 0) currentSensorType = WATER_TEMP_TYPE;
      else if (strcmp(st, "Gas")          == 0) currentSensorType = GAS_TYPE;
      else if (strcmp(st, "DHT22")        == 0) currentSensorType = DHT22_TYPE;
      else                                       currentSensorType = UNKNOWN;  // null → admin sozlashi kerak

      Serial.printf("Token: ...%s | SensorType: %s\n",
        sensorToken.substring(sensorToken.length()-6).c_str(), st);
      http.end();
      return true;
    }
  }
  Serial.printf("Config xatosi: HTTP %d\n", code);
  http.end();
  return false;
}

// ─────────────────────────────────────────────────────────────
//  Sensor init
// ─────────────────────────────────────────────────────────────
void initSensor() {
  switch (currentSensorType) {
    case DHT22_TYPE:
      dht.begin();
      Serial.println("DHT22 ishga tushirildi (GPIO" + String(PIN_DHT22) + ")");
      break;
    case WATER_TEMP_TYPE:
      ds18b20.begin();
      Serial.println("DS18B20 ishga tushirildi (GPIO" + String(PIN_DS18B20) + ")");
      break;
    case SOIL_TYPE:
      Serial.println("Tuproq namligi sensori (GPIO" + String(PIN_SOIL_ADC) + " ADC)");
      break;
    case GAS_TYPE:
      Serial.println("MQ-135 gaz sensori (GPIO" + String(PIN_GAS_ADC) + " ADC)");
      break;
    case UNKNOWN:
      Serial.println("UNKNOWN: Admin panelda sensor tipini sozlang.");
      break;
  }
}

// ─────────────────────────────────────────────────────────────
//  O'qish funksiyalari
// ─────────────────────────────────────────────────────────────
struct DHT22Reading    { float temp; float hum; bool ok; };
struct SoilReading     { float pct; bool ok; };
struct WaterTempReading{ float temp; bool ok; };
struct GasReading      { float ppm; bool ok; };

DHT22Reading readDHT22() {
  float h = dht.readHumidity();
  float t = dht.readTemperature();
  if (isnan(h) || isnan(t)) return {0, 0, false};
  return {round(t*10)/10.0f, round(h*10)/10.0f, true};
}

SoilReading readSoilMoisture() {
  int raw = analogRead(PIN_SOIL_ADC);
  // ADC qiymati past = nam, yuqori = quruq
  int clamped = constrain(raw, SOIL_ADC_WET, SOIL_ADC_DRY);
  float pct = 100.0f * (SOIL_ADC_DRY - clamped) / (SOIL_ADC_DRY - SOIL_ADC_WET);
  return {round(pct*10)/10.0f, true};
}

WaterTempReading readWaterTemp() {
  ds18b20.requestTemperatures();
  float t = ds18b20.getTempCByIndex(0);
  if (t == DEVICE_DISCONNECTED_C) return {0, false};
  return {round(t*10)/10.0f, true};
}

GasReading readGas() {
  int raw = analogRead(PIN_GAS_ADC);
  // Oddiy chiziqli taxmin — haqiqiy Ro kalibrasiya keyinroq
  // 0–4095 → taxminiy 0–2000 ppm (MQ-135 uchun taxmin)
  float voltage = raw * (3.3f / 4095.0f);
  float ppm = 116.6020682f * pow(voltage / (3.3f - voltage) / MQ135_RATIO_CLEAN_AIR, -2.769034857f);
  if (ppm < 0 || ppm > 10000) return {0, false};
  return {round(ppm), true};
}

// ─────────────────────────────────────────────────────────────
//  OLED ko'rsatish
// ─────────────────────────────────────────────────────────────
void showOLED(const String& line1, const String& line2, const String& line3 = "") {
  display.clearDisplay();
  display.setTextSize(1);
  display.setTextColor(SSD1306_WHITE);
  display.setCursor(0, 0);  display.println(line1);
  display.setCursor(0, 11); display.println(line2);
  if (line3.length()) { display.setCursor(0, 22); display.println(line3); }
  display.display();
}

// ─────────────────────────────────────────────────────────────
//  HTTP POST
// ─────────────────────────────────────────────────────────────
void postData(const String& payload) {
  HTTPClient http;
  http.begin(getDataUrl());
  http.addHeader("Content-Type", "application/json");
  http.setTimeout(8000);
  int code = http.POST(payload);

  if      (code == 200)  Serial.println("OK 200 — qabul qilindi");
  else if (code == 401) {
    Serial.println("401 — token yangilanmoqda...");
    sensorToken = "";
    fetchDeviceConfig();
  }
  else Serial.printf("HTTP %d\n", code);

  http.end();
}

// ─────────────────────────────────────────────────────────────
//  SETUP
// ─────────────────────────────────────────────────────────────
void setup() {
  Serial.begin(115200);
  delay(1000);

  // OLED
  if (display.begin(SSD1306_SWITCHCAPVCC, OLED_ADDRESS))
    showOLED("SmartCity IoT", "Ishga tushmoqda...");
  else
    Serial.println("OLED topilmadi");

  // MAC → deviceSerial
  deviceSerial = "ESP32-" + WiFi.macAddress();
  deviceSerial.replace(":", "");
  Serial.println("Serial: " + deviceSerial);

  // WiFi
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  showOLED("WiFi ulanmoqda...", WIFI_SSID);
  int attempt = 0;
  while (WiFi.status() != WL_CONNECTED) {
    delay(500); Serial.print(".");
    if (++attempt > 40) {
      showOLED("WiFi XATO!", "Qayta tushirilmoqda");
      delay(5000); ESP.restart();
    }
  }
  Serial.println("\nWiFi OK: " + WiFi.localIP().toString());
  showOLED("WiFi ulandi!", WiFi.localIP().toString());

  // Device config olish (token + sensorType)
  int cfgAttempt = 0;
  while (sensorToken.isEmpty() && cfgAttempt < 3) {
    if (fetchDeviceConfig()) break;
    cfgAttempt++;
    delay(2000);
  }
  if (sensorToken.isEmpty()) {
    showOLED("TOKEN XATO!", "Serial/Secret ni", "tekshiring.");
    delay(30000); ESP.restart();
  }

  if (currentSensorType == UNKNOWN) {
    showOLED("Admin panelda", "sensor tipini", "sozlang!");
  } else {
    initSensor();
    showOLED("Tayyor!", "O'lchov boshlandi");
    delay(1000);
  }
}

// ─────────────────────────────────────────────────────────────
//  LOOP
// ─────────────────────────────────────────────────────────────
void loop() {
  delay(SEND_INTERVAL_MS);

  // WiFi ulanishini tekshirish
  if (WiFi.status() != WL_CONNECTED) {
    Serial.println("WiFi uzildi, qayta ulanmoqda...");
    WiFi.reconnect();
    delay(3000);
    return;
  }

  // UNKNOWN holat — faqat OLED ko'rsatish, HTTP yo'q
  if (currentSensorType == UNKNOWN) {
    // Har 30 sekundda config qayta olish urinishi
    static unsigned long lastConfigRetry = 0;
    if (millis() - lastConfigRetry > 30000) {
      lastConfigRetry = millis();
      fetchDeviceConfig();
      if (currentSensorType != UNKNOWN) initSensor();
    }
    showOLED("Admin panelda", "sozlang", WiFi.localIP().toString());
    return;
  }

  StaticJsonDocument<256> doc;
  doc["token"] = sensorToken;

  switch (currentSensorType) {
    case DHT22_TYPE: {
      auto r = readDHT22();
      if (!r.ok) { showOLED("DHT22 XATO!", "Sensor ulanishini", "tekshiring."); return; }
      doc["type"]        = "DHT22";
      doc["temperature"] = r.temp;
      doc["humidity"]    = r.hum;
      showOLED("DHT22", String(r.temp) + (char)247 + "C", String(r.hum) + "% nam");
      Serial.printf("DHT22: %.1f C | %.1f%%\n", r.temp, r.hum);
      break;
    }
    case SOIL_TYPE: {
      auto r = readSoilMoisture();
      if (!r.ok) { showOLED("SOIL XATO!", "ADC o'qishda xato"); return; }
      doc["type"]         = "SoilMoisture";
      doc["soilMoisture"] = r.pct;
      showOLED("Tuproq namligi", String(r.pct) + "%");
      Serial.printf("Soil: %.1f%%\n", r.pct);
      break;
    }
    case WATER_TEMP_TYPE: {
      auto r = readWaterTemp();
      if (!r.ok) { showOLED("DS18B20 XATO!", "Sensor ulanishini", "tekshiring."); return; }
      doc["type"]             = "WaterTemp";
      doc["waterTemperature"] = r.temp;
      showOLED("Suv harorati", String(r.temp) + (char)247 + "C");
      Serial.printf("Water: %.1f C\n", r.temp);
      break;
    }
    case GAS_TYPE: {
      auto r = readGas();
      if (!r.ok) { showOLED("MQ-135 XATO!", "ADC o'qishda xato"); return; }
      doc["type"]     = "Gas";
      doc["gasLevel"] = r.ppm;
      showOLED("Havo sifati", String(r.ppm) + " ppm");
      Serial.printf("Gas: %.0f ppm\n", r.ppm);
      break;
    }
    default: return;
  }

  String payload;
  serializeJson(doc, payload);
  Serial.println("POST: " + payload);
  postData(payload);
}
```

- [ ] **Step 2: Commit**

```bash
git add firmware/
git commit -m "feat: add smart_sensor.ino — server-driven multi-sensor zero-code firmware"
```

---

## Task 13: Frontend — types/index.ts yangilash

**Files:**
- Modify: `frontend/src/types/index.ts`

- [ ] **Step 1: SensorType type alias qo'shish va Sensor interface yangilash**

`types/index.ts` da `Sensor` interface dan oldin qo'shish:

```typescript
export type SensorType = 'DHT22' | 'SoilMoisture' | 'WaterTemp' | 'Gas'
```

`Sensor` interface ni to'liq almashtirish:

```typescript
// Matches SensorDto from backend
export interface Sensor {
  id: number
  roomId: number | null
  roomName: string | null
  buildingName: string | null
  orgName: string | null
  serialNumber: string
  nvsSecret?: string
  sensorType: SensorType
  token: string
  locationDesc: string | null
  isActive: boolean
  isDeleted?: boolean
  createdDate?: string
  editedDate?: string
  installedAt: string
  lastSeenAt: string | null
  isOnline: boolean
  latestTemp: number | null
  latestHumidity: number | null
  latestSoilMoisture: number | null
  latestWaterTemp: number | null
  latestGasLevel: number | null
  latestReadingAt: string | null
}
```

- [ ] **Step 2: TypeScript compile tekshirish**

```bash
cd frontend
npm run build 2>&1 | head -30
```
Expected: Type xatolar bo'lmasligi kerak (SensorsPage `model` ishlatsa — keyingi taskda tuzatiladi).

---

## Task 14: Layout.tsx — aktiv nav teal rang

**Files:**
- Modify: `frontend/src/components/Layout.tsx`

- [ ] **Step 1: Aktiv nav rang o'zgartirish**

`Layout.tsx` da barcha `bg-blue-600` ni `bg-teal-500` ga almashtirish (active nav uchun):

```bash
# Fayl ichida topish:
grep -n "bg-blue-600" frontend/src/components/Layout.tsx
```

Topilgan qatordagi `bg-blue-600` ni `bg-teal-500` ga almashtirish.

- [ ] **Step 2: Commit**

```bash
cd frontend
git add src/components/Layout.tsx src/types/index.ts
git commit -m "feat: teal active nav color + multi-sensor TypeScript types"
```

---

## Task 15: DashboardPage.tsx — Teal+Amber rang tokenlar

**Files:**
- Modify: `frontend/src/pages/DashboardPage.tsx` (CSS const bloki, 10-38 qatorlar)

- [ ] **Step 1: CSS const blokini yangilash**

`DashboardPage.tsx` ning yuqorisidagi `const CSS = ` blokida quyidagi almashtirishlarni qilish:

| Eski | Yangi |
|------|-------|
| `background:#00ff88` (`.sc-pulse`) | `background:#34d399` |
| `box-shadow:0 0 8px #00ff88` (`.sc-pulse`) | `box-shadow:0 0 8px #34d399` |
| `background:linear-gradient(to top,#0080ff,#00f5ff)` (`.sc-mini-bar`) | `background:linear-gradient(to top,#0d9488,#2dd4bf)` |
| `box-shadow:0 0 4px #00f5ff` (`.sc-mini-bar`) | `box-shadow:0 0 4px #2dd4bf` |
| `border:1px solid rgba(0,245,255,0.25)` (`.sc-panel`) | `border:1px solid rgba(45,212,191,0.25)` |
| `background:linear-gradient(90deg,transparent,#00f5ff,transparent)` (`.sc-panel::before`) | `background:linear-gradient(90deg,transparent,#2dd4bf,transparent)` |
| `rgba(0,245,255,0.1)` (`.sc-hbar-outer`) | `rgba(45,212,191,0.1)` |
| `rgba(0,245,255,0.15)` (`.sc-hbar-outer`) | `rgba(45,212,191,0.15)` |
| `background:linear-gradient(90deg,#0080ff,#00f5ff)` (`.sc-hbar-inner`) | `background:linear-gradient(90deg,#0d9488,#2dd4bf)` |
| `box-shadow:0 0 8px #00f5ff` (`.sc-hbar-inner`) | `box-shadow:0 0 8px #2dd4bf` |
| `rgba(0,245,255,0.06)` (`.sc-data-row:hover`) | `rgba(45,212,191,0.06)` |
| `rgba(0,30,70,0.6)` (`.sc-stat-card`) | `rgba(10,14,20,0.6)` |
| `rgba(0,245,255,0.2)` (`.sc-stat-card`) | `rgba(45,212,191,0.2)` |
| `rgba(0,245,255,0.5)` (`.sc-stat-card::after`) | `rgba(45,212,191,0.5)` |
| `border-color:#00f5ff` (`.sc-corner`) | `border-color:#2dd4bf` |
| `color:#00f5ff;text-shadow:0 0 10px #00f5ff,0 0 30px rgba(0,245,255,0.4)` (`.glow-cyan`) | `color:#2dd4bf;text-shadow:0 0 10px #2dd4bf,0 0 30px rgba(45,212,191,0.4)` |
| `color:#00ff88;text-shadow:0 0 10px #00ff88` (`.glow-green`) | `color:#34d399;text-shadow:0 0 10px #34d399` |
| `color:#ff8c00;text-shadow:0 0 10px #ff8c00` (`.glow-orange`) | `color:#f59e0b;text-shadow:0 0 10px #f59e0b` |
| `color:#ff3366;text-shadow:0 0 10px #ff3366` (`.glow-red`) | `color:#f87171;text-shadow:0 0 10px #f87171` |
| `color:#00f5ff` (`.sc-sec-num`) | `color:#2dd4bf` |

- [ ] **Step 2: Inline style lardagi rang almashtirishlar**

Faylning qolgan qismida ham `#00f5ff` → `#2dd4bf`, `#00ff88` → `#34d399`, `#ff3366` → `#f87171`, `#ff8c00` → `#f59e0b`, `rgba(0,245,255,...)` → `rgba(45,212,191,...)` almashtirishlarni qilish.

```bash
# Tekshirish — eski ranglar qolganini topish:
grep -n "#00f5ff\|#00ff88\|#ff3366\|rgba(0,245,255" frontend/src/pages/DashboardPage.tsx | wc -l
```
Expected: `0` (barcha eski ranglar almashtirilgan)

- [ ] **Step 3: Vizual tekshirish**

```bash
cd frontend
npm run dev
```
Dashboard ochib, ranglar teal+amber ekanligini ko'rish: asosiy accent — teal/mint (`#2dd4bf`), highlight/warn — amber (`#f59e0b`), online — yashil (`#34d399`), error — qizil (`#f87171`).

- [ ] **Step 4: Commit**

```bash
git add src/pages/DashboardPage.tsx
git commit -m "feat: teal+amber color palette in DashboardPage CSS tokens"
```

---

## Task 16: DashboardPage.tsx — dinamik KPI kartalar

**Files:**
- Modify: `frontend/src/pages/DashboardPage.tsx` (KPI section)

- [ ] **Step 1: Sensors query ni tekshirish**

DashboardPage'da sensors ma'lumoti allaqachon `useQuery` bilan olinayaptimi? Agar yo'q bo'lsa qo'shish kerak. Topish:

```bash
grep -n "sensors\|getSensors\|/sensors" frontend/src/pages/DashboardPage.tsx | head -10
```

Agar `api.get('/sensors')` chaqirilmayotgan bo'lsa, DashboardPage component ichiga quyidagini qo'shish:

```typescript
const { data: sensorsData } = useQuery({
  queryKey: ['dashboard-sensors'],
  queryFn: () => api.get<PagedResult<Sensor>>('/sensors', {
    params: { pageSize: 200, activeOnly: true }
  }).then(r => r.data),
  refetchInterval: 30_000,
})
const allSensors = sensorsData?.items ?? []
```

- [ ] **Step 2: KPI helper funksiyalar qo'shish**

DashboardPage component ichida (render dan oldin):

```typescript
// Sensor tipiga qarab mavjud tiplarni aniqlash
const hasDHT22   = allSensors.some(s => s.sensorType === 'DHT22')
const hasSoil    = allSensors.some(s => s.sensorType === 'SoilMoisture')
const hasWater   = allSensors.some(s => s.sensorType === 'WaterTemp')
const hasGas     = allSensors.some(s => s.sensorType === 'Gas')

// O'rtacha hisoblash (null qiymatlar hisobga olinmaydi)
function avg(values: (number | null)[]): number | null {
  const valid = values.filter((v): v is number => v !== null)
  return valid.length ? +(valid.reduce((a, b) => a + b, 0) / valid.length).toFixed(1) : null
}

const avgSoil  = avg(allSensors.filter(s => s.sensorType === 'SoilMoisture').map(s => s.latestSoilMoisture))
const avgGas   = avg(allSensors.filter(s => s.sensorType === 'Gas').map(s => s.latestGasLevel))
const avgWater = avg(allSensors.filter(s => s.sensorType === 'WaterTemp').map(s => s.latestWaterTemp))
```

- [ ] **Step 3: Dinamik KPI kartalar render qilish**

Mavjud KPI kartalar (harorat + namlik) yoniga shartli ravishda yangilarini qo'shish:

```tsx
{/* Tuproq namligi KPI — faqat SoilMoisture sensorlar bo'lsa */}
{hasSoil && (
  <KpiCard
    label="O'rtacha tuproq namligi"
    value={avgSoil !== null ? avgSoil : '—'}
    unit="%"
    sub={`${allSensors.filter(s => s.sensorType === 'SoilMoisture').length} sensor`}
    barPct={avgSoil ?? 0}
    barColor="#2dd4bf"
  />
)}

{/* Gaz darajasi KPI — faqat Gas sensorlar bo'lsa */}
{hasGas && (
  <KpiCard
    label="O'rtacha gaz darajasi"
    value={avgGas !== null ? avgGas : '—'}
    unit=" ppm"
    sub={`${allSensors.filter(s => s.sensorType === 'Gas').length} sensor`}
    barPct={avgGas !== null ? Math.min((avgGas / 1000) * 100, 100) : 0}
    barColor={avgGas !== null && avgGas > 800 ? '#f87171' : '#34d399'}
    alertStyle={avgGas !== null && avgGas > 1000}
  />
)}

{/* Suv harorati KPI — faqat WaterTemp sensorlar bo'lsa */}
{hasWater && (
  <KpiCard
    label="O'rtacha suv harorati"
    value={avgWater !== null ? avgWater : '—'}
    unit="°C"
    sub={`${allSensors.filter(s => s.sensorType === 'WaterTemp').length} sensor`}
    barPct={avgWater !== null ? Math.min(((avgWater + 10) / 110) * 100, 100) : 0}
    barColor="#f59e0b"
  />
)}
```

- [ ] **Step 4: Vizual tekshirish**

Test uchun: agar hali multi-sensor ma'lumotlari yo'q bo'lsa, yangi KPI kartalar ko'rinmaydi (shartli render). Backend'da Gas sensor bilan birta o'qish yaratib, dashboard'da `O'rtacha gaz darajasi` KPI paydo bo'lishini tekshirish.

- [ ] **Step 5: Commit**

```bash
git add src/pages/DashboardPage.tsx
git commit -m "feat: dynamic KPI cards for soil, gas, water sensor types in dashboard"
```

---

## Task 17: SensorsPage.tsx — sensor tip badge, ikonka, o'qish, form

**Files:**
- Modify: `frontend/src/pages/SensorsPage.tsx`

- [ ] **Step 1: Import lar yangilash**

Faylning yuqorisidagi import qatorida `Thermometer, Droplets` allaqachon bor. Qo'shimcha:

```typescript
import { Plus, Pencil, Trash2, Activity, WifiOff, Copy, RefreshCw, Check,
         Thermometer, Droplets, Waves, Wind, Clock } from 'lucide-react'
```

- [ ] **Step 2: `empty` form va sensorType state**

```typescript
const empty = {
  roomId: null as number | null,
  serialNumber: '',
  sensorType: 'DHT22' as string,
  locationDesc: '',
  firmwareVer: '',
  nvsSecret: ''
}
```

- [ ] **Step 3: `openEdit` funksiyasini yangilash**

```typescript
function openEdit(s: Sensor) {
  setSelected(s)
  setForm({
    roomId: s.roomId,
    serialNumber: s.serialNumber,
    sensorType: s.sensorType ?? 'DHT22',
    locationDesc: s.locationDesc ?? '',
    firmwareVer: '',
    nvsSecret: ''
  })
  setModal('edit')
}
```

- [ ] **Step 4: `createMut` ni yangilash**

```typescript
const createMut = useMutation({
  mutationFn: (d: typeof form) => api.post('/sensors', {
    roomId: Number(d.roomId),
    serialNumber: d.serialNumber,
    sensorType: d.sensorType || 'DHT22',
    locationDesc: d.locationDesc || null,
    firmwareVer: d.firmwareVer || null,
    nvsSecret: d.nvsSecret || null
  }),
  onSuccess: () => { invalidate(); setModal(null); setError(null) },
  onError: () => setError("Sensor yaratishda xatolik yuz berdi"),
})
```

- [ ] **Step 5: Sensor tip helper funksiyalari qo'shish**

Component ichida (return dan oldin):

```typescript
function getSensorIcon(type: string) {
  switch (type) {
    case 'SoilMoisture': return <Droplets size={14} className="text-teal-400" />
    case 'WaterTemp':    return <Waves    size={14} className="text-blue-400" />
    case 'Gas':          return <Wind     size={14} className="text-amber-400" />
    default:             return <Thermometer size={14} className="text-teal-400" />
  }
}

function getSensorBadgeLabel(type: string) {
  switch (type) {
    case 'SoilMoisture': return 'Tuproq'
    case 'WaterTemp':    return 'Suv'
    case 'Gas':          return 'Gaz'
    default:             return 'DHT22'
  }
}

function formatLatestReading(s: Sensor): string {
  switch (s.sensorType) {
    case 'SoilMoisture': return s.latestSoilMoisture != null ? `${s.latestSoilMoisture.toFixed(1)}% nam` : '—'
    case 'WaterTemp':    return s.latestWaterTemp    != null ? `${s.latestWaterTemp.toFixed(1)}°C`       : '—'
    case 'Gas':          return s.latestGasLevel     != null ? `${s.latestGasLevel.toFixed(0)} ppm`      : '—'
    default:             // DHT22
      if (s.latestTemp != null || s.latestHumidity != null)
        return `${s.latestTemp?.toFixed(1) ?? '—'}°C / ${s.latestHumidity?.toFixed(1) ?? '—'}%`
      return '—'
  }
}
```

- [ ] **Step 6: Sensor karta ichida badge + ikonka + o'qish ko'rsatish**

Sensor karta elementida `s.model` ishlatilgan joyda (yoki `latestTemp/latestHumidity` ko'rsatilgan joyda) quyidagilarni qo'shish/almashtirish:

```tsx
{/* Sensor tip badge */}
<span className="flex items-center gap-1 px-2 py-0.5 rounded-full text-xs border border-teal-700/50 bg-teal-900/30 text-teal-300">
  {getSensorIcon(s.sensorType)}
  {getSensorBadgeLabel(s.sensorType)}
</span>

{/* Oxirgi o'qish */}
<span className="text-xs text-gray-400 flex items-center gap-1">
  <Clock size={11} />
  {formatLatestReading(s)}
</span>
```

- [ ] **Step 7: Modal formda sensorType select qo'shish**

Create modal formda `serialNumber` inputdan keyin:

```tsx
<div>
  <label className="block text-xs text-gray-400 mb-1">Sensor turi</label>
  <select
    value={form.sensorType}
    onChange={f('sensorType')}
    className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-teal-500"
  >
    <option value="DHT22">DHT22 — Harorat + Namlik</option>
    <option value="SoilMoisture">Tuproq namligi</option>
    <option value="WaterTemp">Suv harorati (DS18B20)</option>
    <option value="Gas">Gaz / Havo sifati (MQ-135)</option>
  </select>
</div>
```

Edit modal formda ham xuddi shu select ni qo'shish (va `editMut` da `sensorType: d.sensorType` ni PUT so'roviga qo'shish).

- [ ] **Step 8: Build va vizual tekshirish**

```bash
cd frontend
npm run build && npm run dev
```

SensorsPage'da:
1. Har bir sensor kartasida teal badge ko'rinishi (DHT22, Tuproq, Suv, Gaz)
2. Tegishli ikonka (Thermometer/Droplets/Waves/Wind)
3. Oxirgi o'qish sensor tipiga mos formatda
4. Create modal'da "Sensor turi" dropdown mavjud

- [ ] **Step 9: Commit**

```bash
git add src/pages/SensorsPage.tsx
git commit -m "feat: sensor type badge, icon, per-type readings, sensorType form in SensorsPage"
```

---

## End-to-end Tekshirish

- [ ] **1. Backend ishga tushirish va migration tasdiqlash**

```bash
cd backend/SmartCity.Api
dotnet run
```
Swagger/Postman orqali:
- `GET /api/sensors/device-token?serial=TEST001&secret=esp32_device_secret_2026` → `{"token":"...","sensorType":null}`
- Admin paneldan sensor tipini `Gas` ga o'rnatish
- Qayta `GET /device-token` → `{"token":"...","sensorType":"Gas"}`

- [ ] **2. Gas sensor simulatsiya**

```bash
curl -X POST http://localhost:5000/api/sensors/data \
  -H "Content-Type: application/json" \
  -d '{"token":"<sensor_token>","type":"Gas","gasLevel":850.0}'
```
Expected: `{"status":"ok",...}`

- [ ] **3. Dashboard KPI tekshirish**

Frontend'da `npm run dev` bilan dashboard ochib, `O'rtacha gaz darajasi` KPI kartasi ko'rinishini tasdiqlash.

- [ ] **4. SensorsPage tekshirish**

Gas sensor kartasida `Gaz` badge va `Wind` ikonkasi, oxirgi o'qish `850 ppm` ko'rinishi.

- [ ] **5. Alert tekshirish (ixtiyoriy)**

Alert threshold `GasLevelMax = 1000` bo'lganda `gasLevel = 1200` yuborib, alerts listida `GAS_HIGH` paydo bo'lishini kutish (AlertCheckService intervaliga qarab — default 60 sekund).

---

## Spec Coverage — Self-Review

| Spec bo'limi | Task |
|---|---|
| 1.1 SensorType enum | Task 1 |
| 1.2 Sensor entity (Model→SensorType) | Task 2 |
| 1.3 SensorReading kengaytmasi | Task 3 |
| 1.4 AlertThreshold kengaytmasi | Task 4 |
| 1.5 EF Migration AddMultiSensorSupport | Task 5 |
| 2.0 Zero-code o'rnatish printsipi | Task 12 |
| 2.2 server-driven sensorType | Task 7, Task 12 |
| 2.4 Firmware ichki tuzilmasi | Task 12 |
| 2.5 HTTP POST payload formatlari | Task 8, Task 12 |
| 2.6 Mustahkamlik (reconnect, 401, NaN) | Task 12 |
| 3.0 device-token endpoint kengaytmasi | Task 7 |
| 3.1 POST /sensors/data kengaytmasi | Task 8 |
| 3.2 GET /sensors sensorType qo'shish | Task 10 |
| 3.3 POST /sensors sensorType | Task 10 |
| 3.4 Alert logikasi kengaytmasi | Task 11 |
| 4.1 Teal+Amber rang palleti | Task 14, Task 15 |
| 4.2 SensorsPage badge/ikonka | Task 17 |
| 4.3 DashboardPage dinamik KPI | Task 16 |
| 4.4 AlertsPage yangi threshold | ⚠️ Qoldirildi — alohida sprint (AlertsPage'da threshold CRUD UI yo'q) |
