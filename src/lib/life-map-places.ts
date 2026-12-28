export const cityCoordinates: Record<string, [number, number]> = {
  晋中: [112.7527, 37.6872], 泰安: [117.0876, 36.2003],
  自贡: [104.7784, 29.3392], 雅安: [103.001, 29.98],
  三亚: [109.5119, 18.2528], 迪庆藏族自治州: [99.7065, 27.8269],
  甘孜藏族自治州: [101.9625, 30.0507],
  武威: [102.6380, 37.9283],
  乌海: [106.7956, 39.6539],
  平凉: [106.6652, 35.543], 天水: [105.7249, 34.5809],
  柳州: [109.4281, 24.3254], 桂林: [110.2902, 25.2736],
  丽江: [100.2274, 26.8565], 香格里拉: [99.7065, 27.8269],
  银川: [106.2309, 38.4872], 北京: [116.4053, 39.9049], 上海: [121.4737, 31.2304],
  天津: [117.2, 39.12], 重庆: [106.5516, 29.563], 广州: [113.2644, 23.1291],
  深圳: [114.0579, 22.5431], 杭州: [120.1551, 30.2741], 南京: [118.7969, 32.0603],
  成都: [104.0665, 30.5723], 西安: [108.9398, 34.3416], 武汉: [114.3054, 30.5931],
  长沙: [112.9388, 28.2282], 郑州: [113.6254, 34.7466], 济南: [117.1201, 36.6512],
  青岛: [120.3826, 36.0671], 厦门: [118.0894, 24.4798], 福州: [119.2965, 26.0745],
  兰州: [103.8343, 36.0611], 西宁: [101.7782, 36.6171], 乌鲁木齐: [87.6168, 43.8256],
  拉萨: [91.1409, 29.6456], 昆明: [102.8329, 24.8801], 贵阳: [106.6302, 26.647], 
  南宁: [108.3669, 22.817], 海口: [110.1983, 20.044], 哈尔滨: [126.5349, 45.8038],
  长春: [125.3235, 43.8171], 沈阳: [123.4315, 41.8057], 大连: [121.6147, 38.914],
  呼和浩特: [111.7492, 40.8426], 太原: [112.5489, 37.8706], 合肥: [117.2272, 31.8206],
  南昌: [115.8582, 28.6829], 苏州: [120.5853, 31.2989], 敦煌: [94.662, 40.1421],
};

// Update this city when the author’s current location changes.
export const currentCity = "银川";

export const visitedCities = ["银川", "北京", "上海", "柳州", "桂林", "丽江", "香格里拉", "南昌", "兰州", "西安", "三亚", "迪庆藏族自治州", "合肥", "甘孜藏族自治州", "乌海", "南宁", "平凉", "天水", "武威"] as const;

export function mapPoint(longitude: number, latitude: number): [number, number] {
  return [28 + (longitude - 73) * 11.8, 28 + (54 - latitude) * 14];
}

export function resolveMapCity(place: string): string | null {
  return Object.keys(cityCoordinates).sort((a, b) => b.length - a.length).find((name) => place.includes(name)) ?? null;
}

export function displayMapCity(place: string, city?: string): string {
  const known = resolveMapCity(city || "") || resolveMapCity(place);
  if (known) return known;
  const parts = place.split(/[·•/、,，\s]+/).filter(Boolean);
  const cityPart = city?.trim() || parts.find((part) => /(?:市|自治州|地区|盟)$/.test(part)) || parts.at(-1) || place;
  return cityPart.replace(/市$/, "");
}

export function locatePlace(place: string, longitude?: number | null, latitude?: number | null): [number, number] | null {
  if (longitude != null && latitude != null) {
    return longitude >= 73 && longitude <= 135.5 && latitude >= 18 && latitude <= 54
      ? [longitude, latitude] : null;
  }
  const city = resolveMapCity(place);
  return city ? cityCoordinates[city] : null;
}
