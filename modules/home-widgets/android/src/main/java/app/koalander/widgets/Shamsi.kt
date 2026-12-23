package app.koalander.widgets

class CalendarDate(val year: Int, val month: Int, val day: Int)

/** The same method as jalaali-js, which the app itself uses, so both always show the same date. */
object Shamsi {
  private val breaks = intArrayOf(-61, 9, 38, 199, 426, 686, 756, 818, 1111, 1181, 1210, 1635, 2060, 2097, 2192, 2262, 2324, 2394, 2456, 3178)

  private class NewYear(val yearsSinceLeap: Int, val dayInMarch: Int)

  private fun newYear(year: Int): NewYear {
    val gregorianYear = year + 621
    var leaps = -14
    var start = breaks[0]
    var jump = 0
    for (next in breaks.drop(1)) {
      jump = next - start
      if (year < next) break
      leaps += jump / 33 * 8 + jump % 33 / 4
      start = next
    }
    var n = year - start
    leaps += n / 33 * 8 + (n % 33 + 3) / 4
    if (jump % 33 == 4 && jump - n == 4) leaps += 1
    val gregorianLeaps = gregorianYear / 4 - (gregorianYear / 100 + 1) * 3 / 4 - 150
    val march = 20 + leaps - gregorianLeaps
    if (jump - n < 6) n = n - jump + (jump + 4) / 33 * 33
    var sinceLeap = ((n + 1) % 33 - 1) % 4
    if (sinceLeap == -1) sinceLeap = 4
    return NewYear(sinceLeap, march)
  }

  private fun dayNumber(year: Int, month: Int, day: Int): Int {
    val base = (year + (month - 8) / 6 + 100100) * 1461 / 4 + (153 * ((month + 9) % 12) + 2) / 5 + day - 34840408
    return base - (year + 100100 + (month - 8) / 6) / 100 * 3 / 4 + 752
  }

  fun of(year: Int, month: Int, day: Int): CalendarDate {
    val start = newYear(year - 621)
    var k = dayNumber(year, month, day) - dayNumber(year, 3, start.dayInMarch)
    if (k in 0..185) return CalendarDate(year - 621, 1 + k / 31, k % 31 + 1)
    val isBefore = k < 0
    if (k >= 0) k -= 186 else k += if (start.yearsSinceLeap == 1) 180 else 179
    return CalendarDate(if (isBefore) year - 622 else year - 621, 7 + k / 30, k % 30 + 1)
  }
}
