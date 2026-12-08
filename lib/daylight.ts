export type Season = 'spring' | 'summer' | 'autumn' | 'winter'

export interface Daylight {
  season: Season
  /** The sun is down at this hour of this season. */
  night: boolean
}

/**
 * The season and the time of day of a visitor, from the clock and the time
 * zone of the browser. Nothing leaves the browser, and the page asks for no
 * location.
 *
 * The time zone gives only the half of the earth: a zone in the south has the
 * seasons of the north six months later. A zone that isn't in the list counts
 * as north. The hours of the day are those of the middle latitudes, so they
 * are an estimate: a long day in summer and a short one in winter.
 *
 * **Keep this function free of imports, of names from outside its body, and
 * of new syntax.** `dayGuardScript` writes its source into the HTML shell,
 * where it runs alone before the first paint.
 */
export function daylight(now: Date, timeZone: string): Daylight {
  const south =
    /^(Australia|Antarctica)\/|^Pacific\/(Auckland|Chatham|Fiji|Tongatapu|Apia|Noumea|Port_Moresby|Efate|Guadalcanal|Rarotonga|Tahiti|Easter|Norfolk|Pago_Pago|Niue)$|^America\/(Argentina\/.*|Buenos_Aires|Sao_Paulo|Santiago|Punta_Arenas|Montevideo|Asuncion|La_Paz|Lima|Campo_Grande|Cuiaba|Bahia|Maceio|Recife|Porto_Velho|Rio_Branco)$|^Africa\/(Johannesburg|Maputo|Harare|Windhoek|Gaborone|Lusaka|Maseru|Mbabane|Blantyre|Luanda|Lubumbashi|Dar_es_Salaam)$|^Indian\/(Mauritius|Reunion|Antananarivo|Mayotte|Comoro)$|^Atlantic\/(Stanley|South_Georgia|St_Helena)$/.test(
      timeZone,
    )
  // December, January and February are the first quarter: the winter of the north.
  const quarter = Math.floor(((now.getMonth() + 1) % 12) / 3)
  const seasons = ['winter', 'spring', 'summer', 'autumn'] as const
  const season = seasons[south ? (quarter + 2) % 4 : quarter] as Season
  // Sunrise and sunset, in hours.
  const days = { winter: [7.5, 17], spring: [6.5, 18.5], summer: [5.5, 20], autumn: [6.5, 18] }
  const day = days[season]
  const hour = now.getHours() + now.getMinutes() / 60
  return { season: season, night: hour < (day[0] as number) || hour >= (day[1] as number) }
}

/** Where the theme toggle keeps the choice of a visitor, for the visit: `sessionStorage`. */
export const MODE_CHOICE_KEY = 'rootnative.mode-choice'

/**
 * The script for the HTML shell, in place of `schemeGuardScript` of
 * `@rootnative/core/static-export`. That one reads the scheme of the system.
 * This one reads the choice of the visitor, then the clock, and writes the
 * scheme to `<html>` under `attribute`. `schemeGuardCss` then hides the light
 * first paint from a visitor who gets the dark theme.
 *
 * It also gives the `theme-color` tags the colour of that scheme, so the bar
 * of the browser has the colour of the page from the first paint. The tags of
 * `shellTags` follow the system scheme, which this site doesn't use. After
 * hydration `useBrowserThemeColor` keeps the colour correct.
 */
export function dayGuardScript(
  attribute: string,
  themeColor: { light: string; dark: string },
): string {
  const literal = (value: string) => JSON.stringify(value).replace(/</g, '\\u003c')
  return `(function () {
  try {
    var stored = null
    try { stored = window.sessionStorage.getItem(${literal(MODE_CHOICE_KEY)}) } catch (e) {}
    var zone = ''
    try { zone = Intl.DateTimeFormat().resolvedOptions().timeZone || '' } catch (e) {}
    var scheme = stored === 'dark' || stored === 'light'
      ? stored
      : (${daylight.toString()})(new Date(), zone).night
        ? 'dark'
        : 'light'
    document.documentElement.setAttribute(${literal(attribute)}, scheme)
    var color = scheme === 'dark' ? ${literal(themeColor.dark)} : ${literal(themeColor.light)}
    var tags = document.querySelectorAll('meta[name="theme-color"]')
    for (var index = 0; index < tags.length; index++) tags[index].setAttribute('content', color)
  } catch (e) {}
})()
`
}
