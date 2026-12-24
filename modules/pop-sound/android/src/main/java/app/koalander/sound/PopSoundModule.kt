package app.koalander.sound

import android.content.Context
import android.media.AudioAttributes
import android.media.SoundPool
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/** Pops for the circles of the calendar. A system sound, so it is quiet when the phone is, and leaves music playing. */
class PopSoundModule : Module() {
  private var pool: SoundPool? = null
  /** The number of each sound in the pool, by the name of its file. */
  private val numbers = mutableMapOf<String, Int>()
  private val ready = mutableSetOf<Int>()
  /** Asked for before it was loaded. */
  private var waiting = 0
  private var playing = 0

  private val context: Context
    get() = appContext.reactContext?.applicationContext ?: throw Exceptions.ReactContextLost()

  override fun definition() = ModuleDefinition {
    Name("PopSound")

    Function("prepare") { sound: String ->
      synchronized(ready) { load(sound) }
      Unit
    }

    Function("play") { sound: String ->
      synchronized(ready) {
        val number = load(sound)
        if (number in ready) start(number) else waiting = number
      }
    }

    OnDestroy {
      synchronized(ready) {
        pool?.release()
        pool = null
        numbers.clear()
        ready.clear()
      }
    }
  }

  /** 0, which plays nothing, when there is no such sound. */
  private fun load(sound: String): Int = numbers.getOrPut(sound) {
    val file = context.resources.getIdentifier(sound, "raw", context.packageName)
    if (file == 0) 0 else open().load(context, file, 1)
  }

  private fun open(): SoundPool = pool ?: SoundPool.Builder()
    .setMaxStreams(2)
    .setAudioAttributes(AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ASSISTANCE_SONIFICATION).setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build())
    .build()
    .also {
      it.setOnLoadCompleteListener { _, number, status ->
        synchronized(ready) {
          if (status == 0) ready.add(number)
          if (status == 0 && number == waiting) start(number)
        }
      }
      pool = it
    }

  private fun start(number: Int) {
    waiting = 0
    pool?.stop(playing)
    playing = pool?.play(number, VOLUME, VOLUME, 1, 0, 1f) ?: 0
  }

  private companion object {
    const val VOLUME = 0.5f
  }
}
