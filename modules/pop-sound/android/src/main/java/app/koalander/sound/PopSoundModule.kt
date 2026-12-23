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
  private var month = 0
  private var week = 0
  private val ready = mutableSetOf<Int>()
  /** Asked for before it was loaded, right after launch. */
  private var waiting = 0
  private var playing = 0

  private val context: Context
    get() = appContext.reactContext?.applicationContext ?: throw Exceptions.ReactContextLost()

  override fun definition() = ModuleDefinition {
    Name("PopSound")

    Function("play") { isMonth: Boolean ->
      synchronized(ready) {
        val sounds = pool ?: load()
        val sound = if (isMonth) month else week
        if (sound in ready) start(sounds, sound) else waiting = sound
      }
    }

    OnDestroy {
      synchronized(ready) {
        pool?.release()
        pool = null
        ready.clear()
      }
    }
  }

  private fun load(): SoundPool {
    val attributes = AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ASSISTANCE_SONIFICATION).setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build()
    val sounds = SoundPool.Builder().setMaxStreams(2).setAudioAttributes(attributes).build()
    sounds.setOnLoadCompleteListener { _, sound, status ->
      synchronized(ready) {
        if (status == 0) ready.add(sound)
        if (status == 0 && sound == waiting) start(sounds, sound)
      }
    }
    month = sounds.load(context, R.raw.pops_month, 1)
    week = sounds.load(context, R.raw.pops_week, 1)
    pool = sounds
    return sounds
  }

  private fun start(sounds: SoundPool, sound: Int) {
    waiting = 0
    sounds.stop(playing)
    playing = sounds.play(sound, VOLUME, VOLUME, 1, 0, 1f)
  }

  private companion object {
    const val VOLUME = 0.4f
  }
}
