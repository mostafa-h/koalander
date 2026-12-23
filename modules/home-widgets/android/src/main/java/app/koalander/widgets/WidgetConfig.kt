package app.koalander.widgets

import android.content.Context
import android.graphics.Color
import org.json.JSONArray
import org.json.JSONObject
import java.text.DateFormatSymbols
import java.util.Calendar

/** How the day widget looks. A color left out follows light and dark. */
class DayStyle(
  /** `solid`, `glass` or `clear`. */
  val surface: String = "solid",
  val background: Int? = null,
  val text: Int? = null,
  val ring: Int? = null,
  /** Reaches past the widget's own space, toward the edge of the screen. */
  val toEdge: Boolean = false,
)

/** What the app last told the widgets. Before its first launch they follow the phone. */
class WidgetConfig(
  val isShamsi: Boolean,
  val isPersian: Boolean,
  val months: List<String>,
  /** Sunday first. */
  val weekdays: List<String>,
  /** The font of the clock: `aladin`, `arizonia`, `imperial`, `bitcount`, `latin` or `persian`. */
  val clockFace: String,
  val clockColor: Int,
  val dotColor: Int,
  val day: DayStyle,
) {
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
        clockColor = Color.parseColor(config.getString("clockColor")),
        dotColor = Color.parseColor(config.getString("dotColor")),
        day = config.optJSONObject("day")?.let { DayStyle(it.getString("surface"), it.color("background"), it.color("text"), it.color("ring"), it.getBoolean("toEdge")) } ?: DayStyle(),
      )
    }

    private fun JSONObject.color(key: String): Int? = if (isNull(key)) null else Color.parseColor(getString(key))

    private fun JSONArray.strings(count: Int): List<String> {
      require(length() == count)
      return List(count) { getString(it) }
    }

    private fun default(): WidgetConfig {
      val names = DateFormatSymbols.getInstance()
      return WidgetConfig(false, false, names.months.take(12), names.weekdays.drop(1), "aladin", Color.parseColor("#FAF9E0"), Color.parseColor("#95C13D"), DayStyle())
    }
  }
}
