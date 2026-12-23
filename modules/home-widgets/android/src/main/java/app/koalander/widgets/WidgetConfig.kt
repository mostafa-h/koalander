package app.koalander.widgets

import android.content.Context
import android.graphics.Color
import org.json.JSONArray
import org.json.JSONObject
import java.text.DateFormatSymbols
import java.util.Calendar

/** How the day widget looks. A color left out follows light and dark. */
class DayStyle(
  val backdrop: Backdrop = Backdrop("solid", null),
  val text: Int? = null,
  val ring: Int? = null,
  /** Reaches past the widget's own space, toward the edge of the screen. */
  val toEdge: Boolean = false,
  /** The font of the numbers: `inter`, `persian`, or one of those of the clock. */
  val face: String? = null,
  /** 1 is the usual size of the text. */
  val size: Float = 1f,
  /** Days are cards to swipe through, instead of dates to tap. */
  val swipes: Boolean = false,
)

/** What the app last told the widgets. Before its first launch they follow the phone. */
class WidgetConfig(
  val isShamsi: Boolean,
  val isPersian: Boolean,
  val months: List<String>,
  /** Sunday first. */
  val weekdays: List<String>,
  /** The font of the clock: `aladin`, `arizonia`, `imperial`, `bitcount`, `koalander`, `latin` or `persian`. */
  val clockFace: String,
  /** 1 fills the widget. */
  val clockSize: Float,
  val clockBackdrop: Backdrop,
  val clockColor: Int,
  val dotColor: Int,
  val day: DayStyle,
  /** The word for it, read aloud and shown when the dial is turned. */
  val today: String,
) {
  fun describe(day: Calendar): String {
    val date = dateOf(day)
    return "${weekdays[day.get(Calendar.DAY_OF_WEEK) - 1]} ${digits(date.day)} ${months[date.month - 1]}"
  }

  fun dateOf(day: Calendar): CalendarDate {
    val month = day.get(Calendar.MONTH) + 1
    val date = day.get(Calendar.DAY_OF_MONTH)
    return if (isShamsi) Shamsi.of(day.get(Calendar.YEAR), month, date) else CalendarDate(month, date)
  }

  fun digits(day: Int): String {
    val text = day.toString().padStart(2, '0')
    return if (isPersian) text.map { '۰' + (it - '0') }.joinToString("") else text
  }

  companion object {
    private const val FILE = "home_widgets"
    private const val KEY = "config"

    fun save(context: Context, json: String) {
      parse(json)
      context.getSharedPreferences(FILE, Context.MODE_PRIVATE).edit().putString(KEY, json).apply()
    }

    fun load(context: Context): WidgetConfig =
      context.getSharedPreferences(FILE, Context.MODE_PRIVATE).getString(KEY, null)?.let { runCatching { parse(it) }.getOrNull() } ?: default()

    private fun parse(json: String): WidgetConfig {
      val config = JSONObject(json)
      return WidgetConfig(
        isShamsi = config.getString("calendar") == "shamsi",
        isPersian = config.getString("language") == "fa",
        months = config.getJSONArray("months").strings(12),
        weekdays = config.getJSONArray("weekdays").strings(7),
        // Left out by versions of the app before fonts could be chosen.
        clockFace = config.optString("clockFace").ifEmpty { if (config.getString("language") == "fa") "persian" else "aladin" },
        clockSize = config.size("clockSize"),
        clockBackdrop = Backdrop(config.optString("clockSurface", "clear"), config.color("clockBackground")),
        clockColor = Color.parseColor(config.getString("clockColor")),
        dotColor = Color.parseColor(config.getString("dotColor")),
        day = config.optJSONObject("day")?.let { DayStyle(Backdrop(it.getString("surface"), it.color("background")), it.color("text"), it.color("ring"), it.getBoolean("toEdge"), it.optString("face").ifEmpty { null }, it.size("size"), it.optBoolean("swipes")) } ?: DayStyle(),
        today = config.optString("today", "Today"),
      )
    }

    private fun JSONObject.size(key: String) = optDouble(key, 1.0).toFloat().coerceIn(0.3f, 1.5f)

    private fun JSONObject.color(key: String): Int? = if (isNull(key)) null else Color.parseColor(getString(key))

    private fun JSONArray.strings(count: Int): List<String> {
      require(length() == count)
      return List(count) { getString(it) }
    }

    private fun default(): WidgetConfig {
      val names = DateFormatSymbols.getInstance()
      return WidgetConfig(false, false, names.months.take(12), names.weekdays.drop(1), "aladin", 1f, Backdrop("clear", null), Color.parseColor("#FAF9E0"), Color.parseColor("#95C13D"), DayStyle(), "Today")
    }
  }
}
