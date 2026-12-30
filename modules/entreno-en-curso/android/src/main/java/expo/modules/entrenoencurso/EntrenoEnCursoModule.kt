package expo.modules.entrenoencurso

import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import expo.modules.kotlin.records.Field
import expo.modules.kotlin.records.Record

class Action : Record {
  @Field val id: String = ""
  @Field val label: String = ""
}

/** Un momento del entrenamiento. Lo describe src/lib/live.ts. */
class Segment : Record {
  @Field val until: Long? = null
  @Field val title: String = ""
  @Field val text: String = ""
  @Field val actions: List<Action> = emptyList()
}

class EntrenoEnCursoModule : Module() {
  private val context get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()
  private val listener: (String) -> Unit = { sendEvent("onAction", mapOf("id" to it)) }

  override fun definition() = ModuleDefinition {
    Name("EntrenoEnCurso")
    Events("onAction")

    OnCreate { EntrenoService.listener = listener }
    // Sin JavaScript los botones no harían nada: se quita la notificación.
    OnDestroy {
      if (EntrenoService.listener === listener) {
        EntrenoService.listener = null
        appContext.reactContext?.let { EntrenoService.hide(it) }
      }
    }

    Function("show") { segments: List<Segment>, vibrate: Boolean -> EntrenoService.show(context, segments, vibrate) }
    Function("hide") { EntrenoService.hide(context) }
  }
}
