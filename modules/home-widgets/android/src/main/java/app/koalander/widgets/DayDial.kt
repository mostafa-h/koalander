package app.koalander.widgets

import android.annotation.TargetApi
import android.content.Context
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.Typeface
import android.os.Build
import java.util.Calendar
import kotlin.math.cos
import kotlin.math.min
import kotlin.math.sin

/**
 * Today beside a large circle that carries the days around it. Drawn as two masks, so that the text
 * and the ring can be colored apart. The measures match src/components/clock/DayDial.tsx.
 */
@TargetApi(Build.VERSION_CODES.O)
class DayDial(private val context: Context, private val config: WidgetConfig, private val today: Calendar, private val widthDp: Int, heightDp: Int, private val edgeDp: Int) {
  private val numerals = if (config.isPersian) appFont("Vazirmatn_700Bold") else context.resources.getFont(R.font.dial_latin)
  private val strong = appFont(if (config.isPersian) "Vazirmatn_600SemiBold" else "Inter_600SemiBold")
  private val plain = appFont(if (config.isPersian) "Vazirmatn_400Regular" else "Inter_400Regular")
  private val density = min(context.resources.displayMetrics.density, MAX_SIDE / maxOf(widthDp + edgeDp, heightDp, 1).toFloat())
  private val width = ((widthDp + edgeDp) * density).toInt().coerceAtLeast(1)
  private val height = (heightDp * density).toInt().coerceAtLeast(1)
  /** The circle always enters from the edge where reading starts. */
  private val side = if (config.isPersian) -1f else 1f

  /** The app's own fonts, built in by expo-font (see app.json). */
  private fun appFont(name: String): Typeface = runCatching { Typeface.createFromAsset(context.assets, "fonts/$name.ttf") }.getOrDefault(Typeface.DEFAULT)

  private fun mask(paint: (Canvas) -> Unit): Bitmap {
    val bitmap = Bitmap.createBitmap(width, height, Bitmap.Config.ALPHA_8)
    val canvas = Canvas(bitmap)
    val scale = min(widthDp * density / WIDTH, height / HEIGHT)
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
  }

  fun text(): Bitmap = mask { canvas ->
    forEachDay { offset, degrees, x, y ->
      val isToday = offset == 0
      val day = (today.clone() as Calendar).apply { add(Calendar.DAY_OF_MONTH, offset) }
      val reach = if (isToday) TODAY_REACH else REACH
      canvas.save()
      canvas.translate(side * (CENTER + reach * x), reach * y)
      canvas.rotate(side * degrees)
      val quiet = if (config.day.text == null) FAINT else FAINT_CHOSEN
      val paint = text(numerals, if (isToday) TODAY_SIZE else DAY_SIZE, if (isToday) FULL else quiet).apply { textAlign = Paint.Align.CENTER }
      canvas.drawText(config.digits(config.dateOf(day).day), 0f, paint.textSize * MIDDLE, paint)
      canvas.restore()
    }
    val month = config.months[config.dateOf(today).month - 1]
    val weekday = config.weekdays[today.get(Calendar.DAY_OF_WEEK) - 1]
    for ((name, font, baseline) in listOf(Triple(month, strong, -6f), Triple(weekday, plain, 28f))) {
      val paint = text(font, NAME_SIZE, if (font === strong) FULL else MUTED).apply { textAlign = if (config.isPersian) Paint.Align.RIGHT else Paint.Align.LEFT }
      val room = WIDTH - NAMES - 12f
      val wide = paint.measureText(name)
      if (wide > room) paint.textSize *= room / wide
      canvas.drawText(name, side * NAMES, baseline, paint)
    }
  }

  private fun text(font: Typeface, size: Float, strength: Int) = Paint(Paint.ANTI_ALIAS_FLAG).apply { typeface = font; textSize = size; alpha = strength }

  private companion object {
    const val WIDTH = 522f
    const val HEIGHT = 700f
    const val CENTER = -145f
    const val RADIUS = 301f
    const val STEP = 25f
    const val AROUND = 2
    const val REACH = 368f
    const val TODAY_REACH = 384f
    const val DAY_SIZE = 62f
    const val TODAY_SIZE = 86f
    const val NAMES = 316f
    const val NAME_SIZE = 30f
    /** From the baseline to the middle of a digit, for its size. */
    const val MIDDLE = 0.36f
    const val FULL = 235
    const val MUTED = 165
    const val FAINT = 48
    /** Over a wallpaper or a chosen color, the other days need more strength. */
    const val FAINT_CHOSEN = 110
    /** Keeps the picture well within what Android accepts from a widget. */
    const val MAX_SIDE = 900
  }
}
