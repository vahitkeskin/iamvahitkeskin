package com.vahitkeskin.bilbakalimbenkimimapp.presentation.scan

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.vahitkeskin.bilbakalimbenkimimapp.domain.model.DomainError
import com.vahitkeskin.bilbakalimbenkimimapp.domain.model.EncodedImage
import com.vahitkeskin.bilbakalimbenkimimapp.domain.model.IdentificationResult
import com.vahitkeskin.bilbakalimbenkimimapp.domain.model.ScanSource
import com.vahitkeskin.bilbakalimbenkimimapp.domain.usecase.IdentifyPersonFromUrlUseCase
import com.vahitkeskin.bilbakalimbenkimimapp.domain.usecase.IdentifyPersonUseCase
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch

data class ScanUiState(
    val url: String = "",
    val isBusy: Boolean = false,
    val errorMessage: String? = null,
    val result: IdentificationResult? = null,
    val lastSource: ScanSource? = null,
)

class ScanViewModel(
    private val identifyPerson: IdentifyPersonUseCase,
    private val identifyPersonFromUrl: IdentifyPersonFromUrlUseCase,
) : ViewModel() {
    private val _state = MutableStateFlow(ScanUiState())
    val state: StateFlow<ScanUiState> = _state.asStateFlow()

    private var latestCameraFrame: ByteArray? = null

    fun onCameraFrame(bytes: ByteArray) {
        latestCameraFrame = bytes
    }

    fun onUrlChange(value: String) {
        _state.update { it.copy(url = value, errorMessage = null) }
    }

    fun scanCamera() {
        val frame = latestCameraFrame
        if (frame == null) {
            _state.update { it.copy(errorMessage = "Kameradan kare alınamadı.") }
            return
        }
        scanBytes(frame, ScanSource.CAMERA)
    }

    fun scanGallery(bytes: ByteArray) {
        scanBytes(bytes, ScanSource.GALLERY)
    }

    fun scanWeb() {
        val url = _state.value.url
        viewModelScope.launch {
            _state.update { it.copy(isBusy = true, errorMessage = null, result = null) }
            runCatching { identifyPersonFromUrl(url) }
                .onSuccess { result ->
                    _state.update {
                        it.copy(isBusy = false, result = result, lastSource = ScanSource.WEB)
                    }
                }
                .onFailure { error ->
                    _state.update { it.copy(isBusy = false, errorMessage = error.toUserMessage()) }
                }
        }
    }

    fun clearResult() {
        _state.update { it.copy(result = null, errorMessage = null) }
    }

    private fun scanBytes(bytes: ByteArray, source: ScanSource) {
        viewModelScope.launch {
            _state.update { it.copy(isBusy = true, errorMessage = null, result = null) }
            runCatching { identifyPerson(EncodedImage(bytes)) }
                .onSuccess { result ->
                    _state.update { it.copy(isBusy = false, result = result, lastSource = source) }
                }
                .onFailure { error ->
                    _state.update { it.copy(isBusy = false, errorMessage = error.toUserMessage()) }
                }
        }
    }
}

internal fun Throwable.toUserMessage(): String = when (this) {
    is DomainError -> message ?: "İşlem tamamlanamadı."
    else -> message ?: "Beklenmeyen bir hata oluştu."
}
