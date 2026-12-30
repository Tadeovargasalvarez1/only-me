package expo.modules.entrenoencurso

import android.app.ActivityManager
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.media.AudioAttributes
import android.net.Uri
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.os.PowerManager
import android.os.VibrationEffect
import android.os.Vibrator
import android.util.Log
import androidx.core.app.NotificationCompat
import androidx.core.app.ServiceCompat

/**
 * Mantiene viva la app durante la sesión y enseña por dónde va. Android dibuja la cuenta atrás;
 * aquí solo se pasa al siguiente momento cuando llega su hora. Todo ocurre en el hilo principal.
 */
class EntrenoService : Service() {
  private val timer = Handler(Looper.getMainLooper())
  private val awake by lazy {
    (getSystemService(POWER_SERVICE) as PowerManager).newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "onlyme:entreno").apply { setReferenceCounted(false) }
  }

  override fun onBind(intent: Intent?): IBinder? = null

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    // Los botones llegan como intent con su id. Lo que hacen lo decide workout.ts, que vuelve a llamar a show().
    intent?.action?.let { id -> listener?.invoke(id) }
    if (instance == null) start()
    return START_NOT_STICKY
  }

  override fun onDestroy() {
    instance = null
    timer.removeCallbacksAndMessages(null)
    if (awake.isHeld) awake.release()
    super.onDestroy()
  }

  private fun start() {
    val now = current() ?: return stopSelf()
    try {
      ServiceCompat.startForeground(this, NOTIFICATION, build(now), if (Build.VERSION.SDK_INT >= 34) ServiceInfo.FOREGROUND_SERVICE_TYPE_HEALTH else 0)
      instance = this
      schedule(now)
    } catch (e: RuntimeException) {
      // Android puede negarlo, por ejemplo si la app acaba de irse al fondo. Al volver a abrirla se intenta otra vez.
      Log.w(TAG, "No se pudo mostrar el entrenamiento", e)
      stopSelf()
    }
  }

  private fun render() {
    val now = current() ?: return stopSelf()
    manager(this).notify(NOTIFICATION, build(now))
    schedule(now)
  }

  private fun schedule(now: Segment) {
    timer.removeCallbacksAndMessages(null)
    val until = now.until
    if (until == null) {
      if (awake.isHeld) awake.release()
      timer.postDelayed({ stopSelf() }, FORGOTTEN_MS)
      return
    }
    // Con el procesador dormido el cambio llegaría tarde. El límite cubre el resto de la cuenta y nada más.
    val last = segments.mapNotNull { it.until }.max()
    awake.acquire(last - System.currentTimeMillis() + 5_000)
    timer.postDelayed({
      buzz()
      render()
    }, maxOf(0, until - System.currentTimeMillis()) + 20) // Un poco después: si llegara antes de hora, avisaría dos veces.
  }

  /** Con la app a la vista ya vibra ella. */
  private fun buzz() {
    val me = ActivityManager.RunningAppProcessInfo().also { ActivityManager.getMyMemoryState(it) }
    if (!vibrate || me.importance <= ActivityManager.RunningAppProcessInfo.IMPORTANCE_FOREGROUND) return
    val pattern = longArrayOf(0, 300, 150, 300)
    val usage = AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ALARM).build()
    @Suppress("DEPRECATION")
    val vibrator = getSystemService(VIBRATOR_SERVICE) as Vibrator
    @Suppress("DEPRECATION")
    if (Build.VERSION.SDK_INT >= 26) vibrator.vibrate(VibrationEffect.createWaveform(pattern, -1), usage) else vibrator.vibrate(pattern, -1, usage)
  }

  private fun build(now: Segment): Notification {
    val open = Intent(Intent.ACTION_VIEW, Uri.parse("forma85://sesion")).setPackage(packageName).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP)
    // El icono blanco lo genera expo-notifications a partir de app.json.
    val icon = resources.getIdentifier("notification_icon", "drawable", packageName).takeIf { it != 0 } ?: applicationInfo.icon
    val n = NotificationCompat.Builder(this, CHANNEL)
      .setSmallIcon(icon)
      .setColor(0xFFB4DDAC.toInt())
      .setContentTitle(now.title)
      .setContentText(now.text)
      .setContentIntent(PendingIntent.getActivity(this, 0, open, FLAGS))
      .setOngoing(true)
      .setOnlyAlertOnce(true)
      .setCategory(NotificationCompat.CATEGORY_WORKOUT)
      .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
      .setForegroundServiceBehavior(NotificationCompat.FOREGROUND_SERVICE_IMMEDIATE)
      .setRequestPromotedOngoing(true)
      .setShowWhen(now.until != null)
    now.until?.let { n.setWhen(it).setUsesChronometer(true).setChronometerCountDown(true) }
    // El id va en la acción del intent: así cada serie tiene su botón y un segundo toque no marca la siguiente.
    for (a in now.actions) n.addAction(0, a.label, PendingIntent.getService(this, 0, Intent(this, EntrenoService::class.java).setAction(a.id), FLAGS))
    return n.build()
  }

  companion object {
    private const val TAG = "EntrenoEnCurso"
    private const val CHANNEL = "entreno-en-curso"
    private const val NOTIFICATION = 8585
    /** Una sesión olvidada no deja la app encendida toda la noche. */
    private const val FORGOTTEN_MS = 2 * 3_600_000L
    private const val FLAGS = PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT

    @Volatile var listener: ((String) -> Unit)? = null
    private var instance: EntrenoService? = null
    private var segments: List<Segment> = emptyList()
    private var vibrate = true
    private val main = Handler(Looper.getMainLooper())

    private fun manager(context: Context) = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
    private fun current() = System.currentTimeMillis().let { now -> segments.firstOrNull { s -> s.until.let { it == null || it > now } } }

    fun show(context: Context, list: List<Segment>, buzz: Boolean) = main.post {
      segments = list
      vibrate = buzz
      createChannel(context)
      val running = instance
      if (running != null) return@post running.render()
      try {
        context.startService(Intent(context, EntrenoService::class.java))
      } catch (e: IllegalStateException) {
        Log.w(TAG, "La app no está a la vista", e)
      }
    }

    fun hide(context: Context) = main.post { context.stopService(Intent(context, EntrenoService::class.java)) }

    /** Sin sonido ni vibración, pero de importancia normal: muchos teléfonos esconden los avisos silenciosos en el bloqueo. */
    private fun createChannel(context: Context) {
      if (Build.VERSION.SDK_INT < 26) return
      val channel = NotificationChannel(CHANNEL, "Entrenamiento en curso", NotificationManager.IMPORTANCE_DEFAULT).apply {
        description = "Serie, descanso e intervalos en la pantalla de bloqueo"
        setSound(null, null)
        enableVibration(false)
        setShowBadge(false)
        lockscreenVisibility = Notification.VISIBILITY_PUBLIC
      }
      manager(context).createNotificationChannel(channel)
    }
  }
}
