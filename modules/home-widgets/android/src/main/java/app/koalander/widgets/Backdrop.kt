package app.koalander.widgets

import android.content.Context
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Path
import android.view.View
import android.widget.RemoteViews
import kotlin.random.Random

/**
 * What lies behind a widget: `solid`, `glass`, `frost` or `clear`. Android gives widgets no way to
 * blur the wallpaper, so glass is a thin layer with light on it, and frost a thicker one with grain.
 */
class Backdrop(val surface: String, val color: Int?) {
  fun applyTo(views: RemoteViews, context: Context, widthDp: Int, heightDp: Int) {
    val isFrost = surface == "frost"
    val isGlass = surface == "glass"
    views.setViewVisibility(R.id.card, if (surface == "clear") View.GONE else View.VISIBLE)
    views.setViewVisibility(R.id.shine, if (isGlass || isFrost) View.VISIBLE else View.GONE)
    views.setViewVisibility(R.id.grain, if (isFrost) View.VISIBLE else View.GONE)
    // Without a color, a solid card follows light and dark.
    (color ?: if (isGlass || isFrost) Color.WHITE else null)?.let { views.setInt(R.id.card, "setColorFilter", it) }
    views.setInt(R.id.card, "setImageAlpha", if (isGlass) GLASS else if (isFrost) FROST else 255)
    if (isFrost) views.setImageViewBitmap(R.id.grain, grain(widthDp, heightDp))
  }

  /** Only strengths, which the layout tints white: a quarter of the memory of colors. */
  private fun grain(widthDp: Int, heightDp: Int): Bitmap {
    val width = widthDp.coerceIn(1, MAX_GRAIN)
    val height = heightDp.coerceIn(1, MAX_GRAIN)
    // Always the same grain, so that it does not flicker when the widget is redrawn.
    val random = Random(7)
    val specks = Bitmap.createBitmap(IntArray(width * height) { Color.argb(random.nextInt(GRAIN), 255, 255, 255) }, width, height, Bitmap.Config.ARGB_8888)
    val bitmap = Bitmap.createBitmap(width, height, Bitmap.Config.ALPHA_8)
    val canvas = Canvas(bitmap)
    canvas.clipPath(Path().apply { addRoundRect(0f, 0f, width.toFloat(), height.toFloat(), CORNER_DP, CORNER_DP, Path.Direction.CW) })
    canvas.drawBitmap(specks, 0f, 0f, null)
    return bitmap
  }

  private companion object {
    const val GLASS = 77
    const val FROST = 140
    const val GRAIN = 90
    const val CORNER_DP = 24f
    const val MAX_GRAIN = 400
  }
}
