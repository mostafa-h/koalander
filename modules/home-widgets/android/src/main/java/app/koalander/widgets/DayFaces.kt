package app.koalander.widgets

import android.content.Context
import java.util.Calendar
import kotlin.math.min

/** The styles of the date besides the dial. The measures match src/components/clock/DayFaces.tsx. */
class DayFaces(private val context: Context, private val config: WidgetConfig, private val day: Calendar, private val widthDp: Int, private val heightDp: Int, private val maxPixels: Int) {
  private val style = config.day
  private val fonts = Fonts(context, config.isPersian, style.face)
  private val isToday = Plan.key(day) == Plan.key(Calendar.getInstance())
  private val plans = config.plansOf(day)
  private val date = config.dateOf(day)
  private val weekday = config.weekdays[day.get(Calendar.DAY_OF_WEEK) - 1]

  private fun sketch(width: Float, height: Float) =
    Sketch(context.resources.displayMetrics.density, (widthDp - 2 * PADDING_DP).coerceAtLeast(20f) * style.size, (heightDp - 2 * PADDING_DP).coerceAtLeast(20f) * style.size, width, height, config.isPersian, maxPixels)

  fun draw(): Sketch = when (style.style) {
    "month" -> month()
    "duo" -> duo()
    "agenda" -> agenda()
    "year" -> year()
    else -> number()
  }

  private fun number(): Sketch {
    val lines = min(plans.size, 3)
    return sketch(360f, 300f + if (lines > 0) 24f + lines * LINE else 0f).apply {
      accent.text(config.digits(date.day), 0f, 92f, 220f, fonts.numerals, room = 350f, fits = true)
      ink.text(config.months[date.month - 1].uppercase(), 2f, 212f, 44f, fonts.strong, room = 350f, fits = true)
      ink.text(weekday, 2f, 264f, 34f, fonts.plain, Sketch.MUTED, room = 240f, fits = true)
      ink.text(config.number(date.year), 356f, 264f, 34f, fonts.plain, Sketch.MUTED, Sketch.Align.END)
      list(plans, 330f, lines)
    }
  }

  private fun duo(): Sketch {
    val lines = min(plans.size, 3)
    val other = config.otherDateOf(day)
    return sketch(380f, 290f + if (lines > 0) 24f + lines * LINE else 0f).apply {
      ink.text(config.digits(date.day), 95f, 100f, 150f, fonts.numerals, align = Sketch.Align.CENTER, room = 184f, fits = true)
      accent.circle(285f, 100f, 80f, 7f)
      ink.text(config.digits(other.day), 285f, 100f, 78f, fonts.numerals, align = Sketch.Align.CENTER, room = 124f, fits = true)
      ink.text(config.months[date.month - 1], 95f, 212f, 32f, fonts.strong, align = Sketch.Align.CENTER, room = 180f, fits = true)
      ink.text(config.otherMonths[other.month - 1], 285f, 212f, 32f, fonts.strong, align = Sketch.Align.CENTER, room = 180f, fits = true)
      ink.text(weekday, 190f, 262f, 30f, fonts.plain, Sketch.MUTED, Sketch.Align.CENTER)
      list(plans, 318f, lines)
    }
  }

  /** One line for each plan. The last one says how many more there are. */
  private fun Sketch.list(plans: List<Plan>, top: Float, lines: Int) {
    for ((i, plan) in plans.take(lines).withIndex()) {
      val y = top + (i + .5f) * LINE - 10f
      if (i == lines - 1 && plans.size > lines) {
        ink.text(config.more(plans.size - lines + 1), 28f, y, 26f, fonts.plain, Sketch.MUTED)
        break
      }
      if (plan.isOccasion) accent.circle(9f, y, 7f, 4f) else accent.disc(9f, y, 6f)
      val time = if (plan.hour == null) "" else plan.start()
      val used = if (time.isEmpty()) 0f else ink.text(time, 28f, y, 26f, fonts.plain, Sketch.MUTED) + 12f
      ink.text(plan.title, 28f + used, y, 26f, fonts.strong, room = width - 30f - used)
    }
  }

  private fun month(): Sketch {
    val month = config.monthOf(day)
    val before = ((month.first().get(Calendar.DAY_OF_WEEK) - 1 - config.weekStart) + 7) % 7
    val rows = (before + month.size + 6) / 7
    return sketch(364f, 100f + rows * CELL).apply {
      ink.text(config.months[date.month - 1], 6f, 24f, 34f, fonts.strong, room = 240f, fits = true)
      ink.text(config.number(date.year), 358f, 24f, 30f, fonts.plain, Sketch.MUTED, Sketch.Align.END)
      for (i in 0 until 7) ink.text(config.narrowWeekdays[(config.weekStart + i) % 7], 26f + i * CELL, 74f, 18f, fonts.plain, Sketch.MUTED, Sketch.Align.CENTER)
      for ((i, at) in month.withIndex()) {
        val x = 26f + (before + i) % 7 * CELL
        val y = 122f + (before + i) / 7 * CELL
        circle(at, x, y, 21f, 20f, i + 1)
        if (config.plansOf(at).isNotEmpty()) accent.disc(x, y + 26f, 3.5f)
      }
    }
  }

  /** A day as in the app's calendar: gone, chosen, or to come. */
  private fun Sketch.circle(at: Calendar, x: Float, middle: Float, radius: Float, size: Float, number: Int) {
    // Persian digits are not as high as others.
    val y = if (config.isPersian) middle - size * LOWER else middle
    val text = config.number(number)
    val order = Plan.key(at).compareTo(Plan.key(day))
    when {
      order == 0 -> { accent.disc(x, middle, radius, 255); top.text(text, x, y, size, fonts.strong, align = Sketch.Align.CENTER) }
      order < 0 -> { ink.disc(x, middle, radius); ink.text(text, x, y, size, fonts.plain, align = Sketch.Align.CENTER, cut = true) }
      else -> { ink.disc(x, middle, radius, Sketch.FAINT); ink.text(text, x, y, size, fonts.plain, align = Sketch.Align.CENTER) }
    }
  }

  /** Fills its widget: a taller one shows more. */
  private fun agenda(): Sketch {
    val across = (widthDp - 2 * PADDING_DP).coerceAtLeast(60f)
    val down = (heightDp - 2 * PADDING_DP).coerceAtLeast(40f)
    val unit = (across / 330f).coerceIn(.5f, 1f) * style.size
    val box = Sketch(context.resources.displayMetrics.density, across, down, across / unit, down / unit, config.isPersian, maxPixels)
    val rows = ((box.height - 92f) / ROW).toInt().coerceAtLeast(0)
    return box.apply {
      val used = accent.text(config.digits(date.day), 0f, 38f, 84f, fonts.numerals, room = 140f, fits = true)
      ink.text(config.months[date.month - 1], used + 16f, 22f, 26f, fonts.strong, room = width - used - 18f)
      ink.text(weekday, used + 16f, 54f, 24f, fonts.plain, Sketch.MUTED, room = width - used - 18f)
      if (plans.isEmpty() && rows > 0) ink.text(if (isToday && config.hadPlans(day)) config.allDone else config.nothingPlanned, 0f, 92f + ROW / 2, 24f, fonts.plain, Sketch.MUTED, room = width)
      for ((i, plan) in plans.take(rows).withIndex()) {
        val top = 92f + i * ROW
        val y = top + ROW / 2
        ink.rule(0f, width, top, 1.5f, Sketch.FAINT)
        if (i == rows - 1 && plans.size > rows) {
          ink.text(config.more(plans.size - rows + 1), 0f, y, 24f, fonts.plain, Sketch.MUTED)
          break
        }
        val start = 104f
        if (plan.isOccasion) accent.circle(14f, y, 10f, 5f)
        else if (plan.hour != null) {
          // Hours stand left of minutes in every language.
          val aside = { x: Float -> ink.text(plan.half, x, y + 11f, 13f, fonts.plain, Sketch.MUTED).coerceAtLeast(ink.text(plan.minute, x, y - 9f, 18f, fonts.strong, Sketch.MUTED)) }
          val hour = if (config.isPersian) aside(0f) + 5f else 0f
          val used = ink.text(plan.hour, hour, y, 42f, fonts.numerals, room = 62f, fits = true)
          if (!config.isPersian) aside(used + 5f)
        } else ink.text(plan.time, 0f, y, 20f, fonts.strong, Sketch.MUTED, room = 92f, fits = true)
        val at = if (plan.isOccasion) 36f else start
        ink.text(plan.title, at, y, 25f, fonts.strong, room = width - at)
      }
    }
  }

  /** Twelve months of dots. */
  private fun year(): Sketch {
    val days = config.yearOf(day)
    val gone = days.indexOfFirst { Plan.key(it) == Plan.key(day) }
    return sketch(372f, 320f).apply {
      ink.text(config.number(date.year), 2f, 26f, 48f, fonts.numerals)
      ink.text(config.daysLeft.replace("#", config.number(days.size - gone - 1)), 368f, 30f, 24f, fonts.plain, Sketch.MUTED, Sketch.Align.END, room = 220f, fits = true)
      for ((i, at) in days.withIndex()) {
        val of = config.dateOf(at)
        val x = 6f + (of.day - 1) * 12f
        val y = 82f + (of.month - 1) * 20.8f
        if (i == gone) accent.disc(x, y, 9f, 255) else ink.disc(x, y, 4.3f, if (i < gone) Sketch.FULL else Sketch.FAINT)
      }
    }
  }

  companion object {
    /** As in widget_day_plain.xml. */
    const val PADDING_DP = 12f
    private const val LINE = 38f
    /** How much lower the middle of a Persian digit is than Sketch.MIDDLE, for its size. */
    private const val LOWER = .034f
    private const val CELL = 52f
    private const val ROW = 54f
  }
}

/** The start in one piece, such as 9:30 PM. */
fun Plan.start() = listOf("$hour:$minute", half).filter { it.isNotEmpty() }.joinToString(" ")
