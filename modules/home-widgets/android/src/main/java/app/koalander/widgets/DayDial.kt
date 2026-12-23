package app.koalander.widgets

import android.annotation.TargetApi
import android.content.Context
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.Typeface
import android.os.Build
import android.text.TextPaint
import android.text.TextUtils
import java.util.Calendar
import kotlin.math.cos
import kotlin.math.min
import kotlin.math.sin
import kotlin.math.sqrt

/**
 * A day beside a large circle that carries the days around it. Drawn as two masks, so that the text
 * and the ring can be colored apart. The measures match src/components/clock/DayDial.tsx.
 */
@TargetApi(Build.VERSION_CODES.O)
class DayDial(private val context: Context, private val config: WidgetConfig, private val day: Calendar, private val widthDp: Int, heightDp: Int, private val edgeDp: Int, private val isTurned: Boolean = false, maxPixels: Int) {
  private val fonts = Fonts(context, config.isPersian, config.day.face)
  private val numerals = fonts.numerals
  private val strong = fonts.strong
  private val plain = fonts.plain
  private val density = min(context.resources.displayMetrics.density, sqrt(maxPixels.toFloat() / ((widthDp + edgeDp) * heightDp).coerceAtLeast(1)))
  private val width = ((widthDp + edgeDp) * density).toInt().coerceAtLeast(1)
  private val height = (heightDp * density).toInt().coerceAtLeast(1)
  /** The circle always enters from the edge where reading starts. */
  private val side = if (config.isPersian) -1f else 1f

  /** Larger numbers need more room on both sides. */
  private val more = (config.day.size - 1).coerceAtLeast(0f)

  private val scale = min(widthDp * density / WIDTH, height / HEIGHT)

  /** Plans stay large enough to read where the dial itself is small. */
  private val planSize = (11.5f * density / scale).coerceIn(28f, 34f)

  private class Line(val plan: Plan, val top: Float)
  private val plans = config.plansOf(day)
  private val start = NAMES + 130 * more
  /** Plans may use all the space beside the dial, where a widget is wider than it needs to be. */
  private val planLines: List<Line> = run {
    var y = if (isTurned) 92f * config.day.size else 58f * config.day.size
    val shown = mutableListOf<Line>()
    for (plan in plans) {
      val tall = if (plan.time.isEmpty()) planSize * 1.45f else planSize * 2.4f
      // The numbers after today come closer further down.
      if (y + tall > LOWEST) break
      shown += Line(plan, y)
      y += tall
    }
    shown
  }

  private fun mask(paint: (Canvas) -> Unit): Bitmap {
    val bitmap = Bitmap.createBitmap(width, height, Bitmap.Config.ALPHA_8)
    val canvas = Canvas(bitmap)
    val edge = edgeDp * density
    canvas.translate(if (config.isPersian) width - edge else edge, height / 2f)
    canvas.scale(scale, scale)
    paint(canvas)
    return bitmap
  }

  private fun forEachDay(place: (offset: Int, degrees: Float, x: Float, y: Float) -> Unit) {
    for (offset in -AROUND..AROUND) {
      val radians = Math.toRadians((offset * STEP).toDouble())
      place(offset, offset * STEP, cos(radians).toFloat(), sin(radians).toFloat())
    }
  }

  fun ring(): Bitmap = mask { canvas ->
    // A color chosen for the ring is shown at full strength.
    val quiet = if (config.day.ring == null) FAINT else 255
    canvas.drawCircle(side * CENTER, 0f, RADIUS, Paint(Paint.ANTI_ALIAS_FLAG).apply { style = Paint.Style.STROKE; strokeWidth = if (config.day.ring == null) 2f else 3f; alpha = quiet })
    forEachDay { offset, _, x, y ->
      canvas.drawCircle(side * (CENTER + RADIUS * x), RADIUS * y, if (offset == 0) 7f else 5f, Paint(Paint.ANTI_ALIAS_FLAG).apply { alpha = if (offset == 0) FULL else quiet })
    }
    for (line in planLines) if (line.plan.isOccasion) canvas.drawCircle(side * (start + 9f), line.top + planSize * .56f, planSize * .27f, Paint(Paint.ANTI_ALIAS_FLAG).apply { style = Paint.Style.STROKE; strokeWidth = 4f; alpha = FULL })
  }

  fun text(): Bitmap = mask { canvas ->
    forEachDay { offset, degrees, x, y ->
      val isCenter = offset == 0
      val near = (day.clone() as Calendar).apply { add(Calendar.DAY_OF_MONTH, offset) }
      val reach = if (isCenter) TODAY_REACH + 65 * more else REACH + 45 * more
      canvas.save()
      canvas.translate(side * (CENTER + reach * x), reach * y)
      canvas.rotate(side * degrees)
      val quiet = if (config.day.text == null) FAINT else FAINT_CHOSEN
      val paint = text(numerals, (if (isCenter) TODAY_SIZE else DAY_SIZE) * config.day.size, if (isCenter) FULL else quiet).apply { textAlign = Paint.Align.CENTER }
      canvas.drawText(config.digits(config.dateOf(near).day), 0f, paint.textSize * MIDDLE, paint)
      canvas.restore()
    }
    val month = config.months[config.dateOf(day).month - 1]
    val weekday = config.weekdays[day.get(Calendar.DAY_OF_WEEK) - 1]
    val lines = listOf(Triple(month, strong, -6f), Triple(weekday, plain, 28f)) + if (isTurned) listOf(Triple("↺ ${config.today}", strong, 72f)) else emptyList()
    val room = WIDTH - start - 12f
    // Long names make all of them smaller.
    val fit = lines.minOf { (name, font) -> (room / text(font, NAME_SIZE * config.day.size, FULL).measureText(name)).coerceAtMost(1f) }
    for ((name, font, baseline) in lines) {
      val paint = text(font, NAME_SIZE * config.day.size * fit, if (font === strong) FULL else MUTED).apply { textAlign = if (config.isPersian) Paint.Align.RIGHT else Paint.Align.LEFT }
      canvas.drawText(name, side * start, baseline * config.day.size * fit, paint)
    }
    val wide = widthDp * density / scale - start - 12f
    fun line(words: String, inset: Float, baseline: Float, font: Typeface, size: Float, strength: Int) {
      val paint = TextPaint(text(font, size, strength)).apply { textAlign = if (config.isPersian) Paint.Align.RIGHT else Paint.Align.LEFT }
      // A little smaller, before it is cut short.
      paint.textSize *= ((wide - inset) / paint.measureText(words)).coerceIn(SMALLEST, 1f)
      canvas.drawText(TextUtils.ellipsize(words, paint, wide - inset, TextUtils.TruncateAt.END).toString(), side * (start + inset), baseline, paint)
    }
    for ((i, line) in planLines.withIndex()) {
      if (i == planLines.size - 1 && plans.size > planLines.size) {
        line(config.more(plans.size - planLines.size + 1), 0f, line.top + planSize * .92f, plain, planSize, MUTED)
        break
      }
      line(line.plan.title, if (line.plan.isOccasion) planSize else 0f, line.top + planSize * .92f, strong, planSize, FULL)
      if (line.plan.time.isNotEmpty()) line(line.plan.time, 0f, line.top + planSize * 1.92f, plain, planSize * .83f, MUTED)
    }
  }

  private fun text(font: Typeface, size: Float, strength: Int) = Paint(Paint.ANTI_ALIAS_FLAG).apply { typeface = font; textSize = size; alpha = strength }

  companion object {
    const val WIDTH = 522f
    const val HEIGHT = 700f
    private const val CENTER = -145f
    private const val RADIUS = 301f
    private const val STEP = 25f
    private const val AROUND = 2
    private const val REACH = 368f
    private const val TODAY_REACH = 384f
    private const val DAY_SIZE = 62f
    private const val TODAY_SIZE = 86f
    private const val NAMES = 316f
    private const val NAME_SIZE = 30f
    private const val SMALLEST = .78f
    private const val LOWEST = 330f
    /** From the baseline to the middle of a digit, for its size. */
    private const val MIDDLE = 0.36f
    private const val FULL = 235
    private const val MUTED = 165
    private const val FAINT = 48
    /** Over a wallpaper or a chosen color, the other days need more strength. */
    private const val FAINT_CHOSEN = 110
  }
}
