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
  /** Taps on the sides lead to other days. The dial always turns, by its dates. */
  val pages: Boolean = false,
  /** `dial`, `number`, `month`, `duo`, `agenda` or `year`. */
  val style: String = "dial",
  /** The accent of the app, for the styles that need a second color when none is chosen. */
  val accent: Int = Color.parseColor("#F4653B"),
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
  /** `stacked`, `line`, `ring`, `orbit`, `hands` or `week`. */
  val clockStyle: String = "stacked",
  private val words: Words = Words(),
  /** The clock widget may have another calendar than the date widget. */
  private val clockIsShamsi: Boolean = isShamsi,
  val clockWeekStart: Int = words.weekStart,
  /** What is planned, by day: only what the person chose to show on the home screen. */
  private val plans: Map<String, List<Plan>> = emptyMap(),
  clockWords: ClockWords? = null,
) {
  /** The names the clock shows, which may be in another language than those of the date. */
  class ClockWords(val isPersian: Boolean, val months: List<String>, val weekdays: List<String>, val narrowWeekdays: List<String>) {
    fun number(value: Int) = localized(value.toString(), isPersian)
  }

  /** Words and names that only some styles need. */
  class Words(
    val narrowWeekdays: List<String> = listOf("S", "M", "T", "W", "T", "F", "S"),
    val otherMonths: List<String> = emptyList(),
    val weekStart: Int = 0,
    val nothingPlanned: String = "",
    val allDone: String = "",
    /** With # for the number. */
    val more: String = "+#",
    val daysLeft: String = "#",
  )

  val narrowWeekdays get() = words.narrowWeekdays
  /** Of the calendar that is not the chosen one. */
  val otherMonths get() = words.otherMonths.ifEmpty { months }
  val weekStart get() = words.weekStart
  val nothingPlanned get() = words.nothingPlanned
  val allDone get() = words.allDone
  val daysLeft get() = words.daysLeft
  fun more(count: Int) = words.more.replace("#", number(count))

  fun hadPlans(day: Calendar) = !plans[Plan.key(day)].isNullOrEmpty()

  /** What is planned on a day and not over yet. */
  fun plansOf(day: Calendar): List<Plan> {
    val now = System.currentTimeMillis()
    return plans[Plan.key(day)].orEmpty().filter { it.ends == null || it.ends > now || Plan.key(day) != Plan.key(Calendar.getInstance()) }
  }

  /** When the next of today's plans is over. */
  fun nextEnd(): Long? = plansOf(Calendar.getInstance()).mapNotNull { it.ends }.minOrNull()

  /** Every day of the month around `day`. */
  fun monthOf(day: Calendar): List<Calendar> = around(day) { it.day == 1 }

  fun yearOf(day: Calendar): List<Calendar> = around(day) { it.day == 1 && it.month == 1 }

  private fun around(day: Calendar, isFirst: (CalendarDate) -> Boolean): List<Calendar> {
    fun step(from: Calendar, by: Int) = (from.clone() as Calendar).apply { add(Calendar.DAY_OF_MONTH, by) }
    val before = generateSequence(day) { if (isFirst(dateOf(it))) null else step(it, -1) }.toList().reversed()
    return before + generateSequence(step(day, 1)) { step(it, 1) }.takeWhile { !isFirst(dateOf(it)) }
  }

  fun describe(day: Calendar): String {
    val date = dateOf(day)
    return "${weekdays[day.get(Calendar.DAY_OF_WEEK) - 1]} ${digits(date.day)} ${months[date.month - 1]}"
  }

  fun describeWithPlans(day: Calendar): String = (listOf(describe(day)) + plansOf(day).map { listOf(it.title, it.time).filter(String::isNotEmpty).joinToString(" ") }).joinToString(", ")

  fun dateOf(day: Calendar) = dateIn(day, isShamsi)
  val clock = clockWords ?: ClockWords(isPersian, if (clockIsShamsi == isShamsi) months else otherMonths, weekdays, narrowWeekdays)
  fun clockDateOf(day: Calendar) = dateIn(day, clockIsShamsi)
  fun otherDateOf(day: Calendar) = dateIn(day, !isShamsi)

  private fun dateIn(day: Calendar, shamsi: Boolean): CalendarDate {
    val year = day.get(Calendar.YEAR)
    val month = day.get(Calendar.MONTH) + 1
    val date = day.get(Calendar.DAY_OF_MONTH)
    return if (shamsi) Shamsi.of(year, month, date) else CalendarDate(year, month, date)
  }

  /** Always two digits. */
  fun digits(day: Int) = localized(day.toString().padStart(2, '0'), isPersian)
  fun number(value: Int) = localized(value.toString(), isPersian)

  companion object {
    private const val FILE = "home_widgets"
    private const val KEY = "config"

    private fun localized(text: String, isPersian: Boolean) = if (isPersian) text.map { '۰' + (it - '0') }.joinToString("") else text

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
        day = config.optJSONObject("day")?.let { DayStyle(Backdrop(it.getString("surface"), it.color("background")), it.color("text"), it.color("ring"), it.getBoolean("toEdge"), it.optString("face").ifEmpty { null }, it.size("size"), it.optBoolean("pages"), it.optString("style", "dial"), it.color("accent") ?: DayStyle().accent) } ?: DayStyle(),
        today = config.optString("today", "Today"),
        clockStyle = config.optString("clockStyle", "stacked"),
        words = config.optJSONObject("words")?.let {
          Words(it.getJSONArray("narrowWeekdays").strings(7), it.getJSONArray("otherMonths").strings(12), it.getInt("weekStart"), it.getString("nothingPlanned"), it.getString("allDone"), it.getString("more"), it.getString("daysLeft"))
        } ?: Words(),
        clockIsShamsi = config.optString("clockCalendar", config.getString("calendar")) == "shamsi",
        clockWeekStart = config.optInt("clockWeekStart"),
        plans = config.optJSONObject("plans")?.let { all -> all.keys().asSequence().associateWith { day -> all.getJSONArray(day).let { list -> List(list.length()) { Plan.parse(list.getJSONObject(it)) } } } } ?: emptyMap(),
        // Left out by versions of the app before each widget had a language.
        clockWords = config.optJSONObject("clockWords")?.let { ClockWords(it.getString("language") == "fa", it.getJSONArray("months").strings(12), it.getJSONArray("weekdays").strings(7), it.getJSONArray("narrowWeekdays").strings(7)) },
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
