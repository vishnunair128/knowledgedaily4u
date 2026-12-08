package online.knowledgedaily4u.leanplate.preview

import android.content.ActivityNotFoundException
import android.content.Intent
import android.net.Uri
import androidx.activity.result.ActivityResult
import androidx.health.connect.client.HealthConnectClient
import androidx.health.connect.client.PermissionController
import androidx.health.connect.client.permission.HealthPermission
import androidx.health.connect.client.records.StepsRecord
import androidx.health.connect.client.request.AggregateRequest
import androidx.health.connect.client.time.TimeRangeFilter
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.ActivityCallback
import com.getcapacitor.annotation.CapacitorPlugin
import java.time.ZonedDateTime
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancel
import kotlinx.coroutines.launch

@CapacitorPlugin(name = "LeanPlateSteps")
class LeanPlateStepsPlugin : Plugin() {
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Main.immediate)
    private val permissions = setOf(HealthPermission.getReadPermission(StepsRecord::class))
    private val permissionContract = PermissionController.createRequestPermissionResultContract()

    @PluginMethod
    fun getToday(call: PluginCall) = withClient(call) { client ->
        if (!client.permissionController.getGrantedPermissions().containsAll(permissions)) {
            call.resolve(state("disconnected"))
            return@withClient
        }

        val now = ZonedDateTime.now()
        val start = now.toLocalDate().atStartOfDay(now.zone).toInstant()
        val end = now.toInstant()
        val total = if (end.isAfter(start)) {
            client.aggregate(
                AggregateRequest(
                    metrics = setOf(StepsRecord.COUNT_TOTAL),
                    timeRangeFilter = TimeRangeFilter.between(start, end),
                ),
            )[StepsRecord.COUNT_TOTAL]
        } else {
            null
        }
        val result = state("connected")
        if (total != null) result.put("steps", total)
        call.resolve(result)
    }

    @PluginMethod
    fun connect(call: PluginCall) = withClient(call) { client ->
        if (client.permissionController.getGrantedPermissions().containsAll(permissions)) {
            call.resolve(state("connected"))
            return@withClient
        }
        startActivityForResult(call, permissionContract.createIntent(context, permissions), "onPermissionResult")
    }

    @ActivityCallback
    private fun onPermissionResult(call: PluginCall?, result: ActivityResult) {
        if (call == null) return
        val granted = permissionContract.parseResult(result.resultCode, result.data)
        call.resolve(state(if (granted.containsAll(permissions)) "connected" else "disconnected"))
    }

    @PluginMethod
    fun disconnect(call: PluginCall) = withClient(call) { client ->
        client.permissionController.revokeAllPermissions()
        call.resolve(state("disconnected"))
    }

    @PluginMethod
    fun openProviderListing(call: PluginCall) {
        val listing = Uri.parse("https://play.google.com/store/apps/details?id=com.google.android.apps.healthdata")
        try {
            activity.startActivity(Intent(Intent.ACTION_VIEW, listing))
            call.resolve()
        } catch (_: ActivityNotFoundException) {
            call.reject("The Health Connect listing could not be opened.")
        }
    }

    private fun withClient(call: PluginCall, action: suspend (HealthConnectClient) -> Unit) {
        scope.launch {
            try {
                when (HealthConnectClient.getSdkStatus(context)) {
                    HealthConnectClient.SDK_AVAILABLE -> action(HealthConnectClient.getOrCreate(context))
                    HealthConnectClient.SDK_UNAVAILABLE_PROVIDER_UPDATE_REQUIRED -> call.resolve(state("updateRequired"))
                    else -> call.resolve(state("unsupported"))
                }
            } catch (error: CancellationException) {
                throw error
            } catch (_: SecurityException) {
                call.resolve(state("disconnected"))
            } catch (_: Exception) {
                call.reject("Health Connect couldn’t complete the request. Please try again.")
            }
        }
    }

    private fun state(status: String) = JSObject().put("status", status)

    override fun handleOnDestroy() {
        scope.cancel()
        super.handleOnDestroy()
    }
}
