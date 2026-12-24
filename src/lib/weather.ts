import "server-only";

const YINCHUAN_LATITUDE = 38.48;
const YINCHUAN_LONGITUDE = 106.27;
const TIME_ZONE = "Asia/Shanghai";

type WeatherResponse = {
  current?: {
    temperature_2m?: number;
    weather_code?: number;
  };
};

const weatherLabels: Record<number, string> = {
  0: "晴",
  1: "大致晴",
  2: "局部多云",
  3: "阴",
  45: "雾",
  48: "雾凇",
  51: "小毛毛雨",
  53: "毛毛雨",
  55: "较强毛毛雨",
  56: "冻毛毛雨",
  57: "较强冻毛毛雨",
  61: "小雨",
  63: "中雨",
  65: "大雨",
  66: "冻雨",
  67: "强冻雨",
  71: "小雪",
  73: "中雪",
  75: "大雪",
  77: "雪粒",
  80: "阵雨",
  81: "较强阵雨",
  82: "强阵雨",
  85: "阵雪",
  86: "强阵雪",
  95: "雷雨",
  96: "雷雨伴冰雹",
  99: "强雷雨伴冰雹",
};

function yinchuanSeason(date: Date) {
  const month = Number(
    new Intl.DateTimeFormat("en-US", { timeZone: TIME_ZONE, month: "numeric" }).format(date),
  );
  if (month >= 3 && month <= 5) return "春季";
  if (month >= 6 && month <= 8) return "夏季";
  if (month >= 9 && month <= 11) return "秋季";
  return "冬季";
}

export async function getYinchuanWeather() {
  const season = yinchuanSeason(new Date());
  const unavailable = { season, label: null, temperature: null };
  const url = new URL("https://api.open-meteo.com/v1/forecast");
  url.search = new URLSearchParams({
    latitude: String(YINCHUAN_LATITUDE),
    longitude: String(YINCHUAN_LONGITUDE),
    current: "temperature_2m,weather_code",
    timezone: TIME_ZONE,
  }).toString();

  try {
    const response = await fetch(url, {
      next: { revalidate: 1800 },
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) return unavailable;
    const data = (await response.json()) as WeatherResponse;
    const temperature = data.current?.temperature_2m;
    const code = data.current?.weather_code;
    if (
      typeof temperature !== "number" ||
      !Number.isFinite(temperature) ||
      typeof code !== "number"
    ) {
      return unavailable;
    }
    return {
      temperature: Math.round(temperature),
      label: weatherLabels[code] ?? "天气情况未知",
      season,
    };
  } catch {
    return unavailable;
  }
}
