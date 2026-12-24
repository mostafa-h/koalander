package app.koalander.widgets

import android.annotation.TargetApi
import android.content.Context
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.PorterDuff
import android.graphics.PorterDuffXfermode
import android.graphics.Typeface
import android.os.Build
import android.text.TextPaint
import android.text.TextUtils
import android.view.View
import android.widget.RemoteViews
import kotlin.math.min
import kotlin.math.sqrt

/** The fonts of the widgets' pictures. */
@TargetApi(Build.VERSION_CODES.O)
class Fonts(private val context: Context, private val isPersian: Boolean, private val face: String?) {
  val numerals: Typeface by lazy {
    when (face ?: if (isPersian) "persian" else "inter") {
      "persian" -> app("Vazirmatn_700Bold")
      "aladin" -> context.resources.getFont(R.font.dial_aladin)
      "arizonia" -> context.resources.getFont(R.font.dial_arizonia)
      "imperial" -> context.resources.getFont(R.font.dial_imperial)
      "bitcount" -> context.resources.getFont(R.font.dial_bitcount)
      "koalander" -> context.resources.getFont(R.font.dial_koalander)
      "latin" -> context.resources.getFont(R.font.dial_abril)
      else -> context.resources.getFont(R.font.dial_latin)
    }
  }
  val strong: Typeface by lazy { app(if (isPersian) "Vazirmatn_600SemiBold" else "Inter_600SemiBold") }
  val plain: Typeface by lazy { app(if (isPersian) "Vazirmatn_400Regular" else "Inter_400Regular") }

  /** The app's own fonts, built in by expo-font (see app.json). */
  private fun app(name: String): Typeface = runCatching { Typeface.createFromAsset(context.assets, "fonts/$name.ttf") }.getOrDefault(Typeface.DEFAULT)
}

/**
 * A picture in two masks, so that the words and what has the second color can be colored apart. It has
 * measures of its own, with x from the side where reading starts, and is scaled to the space there is.
 */
class Sketch(density: Float, widthDp: Float, heightDp: Float, val width: Float, val height: Float, private val isPersian: Boolean, maxPixels: Int) {
  enum class Align { START, CENTER, END }

  private val scale = min(min(widthDp / width, heightDp / height) * density, sqrt(maxPixels / (width * height))).coerceAtLeast(1 / min(width, height))
  val ink = Layer()
  val accent = Layer()
  /** What lies on the second color and has to be read there. */
  val top by lazy { Layer().also { hasTop = true } }
  var hasTop = false
    private set

  inner class Layer {
    val bitmap: Bitmap = Bitmap.createBitmap((width * scale).toInt().coerceAtLeast(1), (height * scale).toInt().coerceAtLeast(1), Bitmap.Config.ALPHA_8)
    private val canvas = Canvas(bitmap).apply { scale(scale, scale) }
    private fun across(x: Float) = if (isPersian) width - x else x

    /** A line of text with its middle at `y`. What is wider than `room` is cut short, or made smaller if it `fits`. Returns its width. */
    fun text(text: String, x: Float, y: Float, size: Float, font: Typeface, strength: Int = FULL, align: Align = Align.START, room: Float = Float.MAX_VALUE, fits: Boolean = false, cut: Boolean = false): Float {
      val paint = TextPaint(Paint.ANTI_ALIAS_FLAG or Paint.SUBPIXEL_TEXT_FLAG).apply { typeface = font; textSize = size; alpha = strength }
      if (cut) paint.xfermode = PorterDuffXfermode(PorterDuff.Mode.CLEAR)
      val whole = paint.measureText(text)
      if (fits && whole > room) paint.textSize = size * room / whole
      val shown = if (fits || whole <= room) text else TextUtils.ellipsize(text, paint, room, TextUtils.TruncateAt.END).toString()
      paint.textAlign = if (align == Align.CENTER) Paint.Align.CENTER else if ((align == Align.START) != isPersian) Paint.Align.LEFT else Paint.Align.RIGHT
      canvas.drawText(shown, across(x), y + paint.textSize * MIDDLE, paint)
      return min(whole, room)
    }

    fun disc(x: Float, y: Float, radius: Float, strength: Int = FULL) =
      canvas.drawCircle(across(x), y, radius, Paint(Paint.ANTI_ALIAS_FLAG).apply { alpha = strength })

    fun circle(x: Float, y: Float, radius: Float, line: Float, strength: Int = FULL) =
      canvas.drawCircle(across(x), y, radius, Paint(Paint.ANTI_ALIAS_FLAG).apply { style = Paint.Style.STROKE; strokeWidth = line; alpha = strength })

    fun rule(from: Float, to: Float, y: Float, line: Float, strength: Int) =
      canvas.drawLine(across(from), y, across(to), y, Paint(Paint.ANTI_ALIAS_FLAG).apply { strokeWidth = line; alpha = strength })
  }

  /** All in one picture, in its final colors, with more drawn on top. */
  fun paint(inkColor: Int, accentColor: Int, more: (Canvas) -> Unit): Bitmap {
    val picture = Bitmap.createBitmap(ink.bitmap.width, ink.bitmap.height, Bitmap.Config.ARGB_8888)
    val canvas = Canvas(picture)
    // A mask is drawn in the color of the paint.
    fun layer(mask: Layer, color: Int) = canvas.drawBitmap(mask.bitmap, 0f, 0f, Paint().apply { this.color = color })
    layer(ink, inkColor)
    layer(accent, accentColor)
    if (hasTop) layer(top, readableOn(accentColor))
    canvas.scale(scale, scale)
    more(canvas)
    return picture
  }

  /** Hands the masks to the widget's pictures, each with its color. */
  fun applyTo(views: RemoteViews, inkView: Int, accentView: Int, topView: Int, inkColor: Int?, accentColor: Int) {
    views.setImageViewBitmap(inkView, ink.bitmap)
    inkColor?.let { views.setInt(inkView, "setColorFilter", it) }
    views.setImageViewBitmap(accentView, accent.bitmap)
    views.setInt(accentView, "setColorFilter", accentColor)
    if (!hasTop) return
    views.setViewVisibility(topView, View.VISIBLE)
    views.setImageViewBitmap(topView, top.bitmap)
    views.setInt(topView, "setColorFilter", readableOn(accentColor))
  }

  companion object {
    /** As the text on the app's own colored circles. */
    fun readableOn(color: Int) = if (Color.luminance(color) > .25f) Color.parseColor("#1A1A1A") else Color.WHITE

    /** From the baseline to the middle of a digit, for its size. */
    const val MIDDLE = 0.36f
    const val FULL = 235
    const val MUTED = 165
    const val FAINT = 60
  }
}
