// Trip status is personal. Example itineraries and stock photography are illustrative only.
// Coordinates are [longitude, latitude]. The include list groups additional map shapes.
const trips = [
  {
    "key": "cn",
    "id": "156",
    "include": [
      "158",
      "344",
      "446"
    ],
    "name": "China",
    "flag": "🇨🇳",
    "point": [104, 35],
    "center": [104, 36],
    "span": 70,
    "regions": [
      {
        "key": "hk",
        "id": "344",
        "name": "Hong Kong",
        "point": [114.17, 22.32],
        "side": "right",
        "color": "#ff92bb",
        "span": 1.25
      },
      {
        "key": "mo",
        "id": "446",
        "name": "Macao",
        "point": [113.55, 22.17],
        "side": "left",
        "color": "#c2a3ff",
        "span": 0.38
      },
      {
        "key": "tw",
        "id": "158",
        "name": "Taiwan",
        "point": [120.97, 23.76],
        "side": "above",
        "color": "#ffbc70",
        "span": 6.5
      }
    ],
    "example": [
      {
        "key": "beijing",
        "name": "Beijing",
        "point": [116.4, 39.9],
        "side": "above",
        "days": "1–3",
        "note": "Visit the Forbidden City and the Temple of Heaven, then spend a day hiking the Great Wall at Mutianyu."
      },
      {
        "key": "shanghai",
        "name": "Shanghai",
        "point": [121.47, 31.23],
        "side": "right",
        "days": "4–6",
        "note": "Ride the train south, explore the old streets around Yu Garden and watch the skyline light up from the Bund."
      },
      {
        "key": "guilin",
        "name": "Guilin",
        "point": [110.29, 25.27],
        "side": "below",
        "days": "7–9",
        "note": "Follow the Li River to Yangshuo and cycle past rice fields beneath the limestone peaks."
      }
    ]
  },
  {
    "key": "jp",
    "id": "392",
    "name": "Japan",
    "flag": "🇯🇵",
    "point": [139, 36.3],
    "center": [137.5, 38.3],
    "span": 23,
    "example": [
      {
        "key": "tokyo",
        "name": "Tokyo",
        "point": [139.69, 35.68],
        "side": "right",
        "days": "1–3",
        "note": "Walk through Asakusa, spend an afternoon in Ueno Park and see the lights of Shibuya after dark."
      },
      {
        "key": "kyoto",
        "name": "Kyoto",
        "point": [135.77, 35.01],
        "side": "above",
        "days": "4–5",
        "note": "Take the train to Kyoto. Visit Fushimi Inari early, then follow the lanes of Higashiyama into Gion."
      },
      {
        "key": "osaka",
        "name": "Osaka",
        "point": [135.5, 34.69],
        "side": "below",
        "days": "6–7",
        "note": "Start at Osaka Castle, stop at Kuromon Market for lunch and walk along the Dotonbori canal at night."
      }
    ]
  },
  {
    "key": "kr",
    "id": "410",
    "name": "South Korea",
    "flag": "🇰🇷",
    "point": [127.65, 36.1],
    "center": [127.8, 36],
    "span": 8.5
  },
  {
    "key": "tr",
    "id": "792",
    "name": "Türkiye",
    "flag": "🇹🇷",
    "point": [35, 39],
    "center": [35, 39],
    "span": 23
  },
  {
    "key": "qa",
    "id": "634",
    "name": "Qatar",
    "flag": "🇶🇦",
    "point": [51.2, 25.35],
    "center": [51.2, 25.33],
    "span": 2.15
  },
  {
    "key": "us",
    "id": "840",
    "name": "United States",
    "flag": "🇺🇸",
    "point": [-99, 39],
    "center": [-97, 38],
    "span": 70,
    "example": [
      {
        "key": "seattle",
        "name": "Seattle",
        "point": [-122.33, 47.61],
        "side": "right",
        "days": "1–2",
        "note": "Start at Pike Place Market, visit the waterfront and head to Kerry Park for the evening skyline."
      },
      {
        "key": "san-francisco",
        "name": "San Francisco",
        "point": [-122.42, 37.77],
        "side": "right",
        "days": "3–5",
        "note": "Ride the cable car, picnic by the Painted Ladies and walk out to the Golden Gate Bridge."
      },
      {
        "key": "new-york",
        "name": "New York",
        "point": [-74, 40.71],
        "side": "below",
        "days": "6–9",
        "note": "Fly east for walks through Central Park and across Brooklyn Bridge, with a final evening in the West Village."
      }
    ]
  },
  {
    "key": "ca",
    "id": "124",
    "name": "Canada",
    "flag": "🇨🇦",
    "point": [-106, 56],
    "center": [-97, 62],
    "span": 123
  },
  {
    "key": "gb",
    "id": "826",
    "name": "United Kingdom",
    "flag": "🇬🇧",
    "point": [-2.3, 53],
    "center": [-3.2, 55],
    "span": 23,
    "upcoming": true
  }
];
