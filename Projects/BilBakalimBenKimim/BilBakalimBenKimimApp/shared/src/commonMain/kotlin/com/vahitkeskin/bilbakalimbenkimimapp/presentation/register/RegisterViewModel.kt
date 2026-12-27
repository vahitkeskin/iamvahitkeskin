package com.vahitkeskin.bilbakalimbenkimimapp.presentation.register

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.vahitkeskin.bilbakalimbenkimimapp.domain.model.EncodedImage
import com.vahitkeskin.bilbakalimbenkimimapp.domain.usecase.LoadImageFromUrlUseCase
import com.vahitkeskin.bilbakalimbenkimimapp.domain.usecase.RegisterPersonUseCase
import com.vahitkeskin.bilbakalimbenkimimapp.presentation.scan.toUserMessage
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch

data class RegisterUiState(
    val name: String = "",
    val url: String = "",
    val photoBytes: ByteArray? = null,
    val isBusy: Boolean = false,
    val errorMessage: String? = null,
    val savedName: String? = null,
)

class RegisterViewModel(
    private val registerPerson: RegisterPersonUseCase,
    private val loadImageFromUrl: LoadImageFromUrlUseCase,
) : ViewModel() {
    private val _state = MutableStateFlow(RegisterUiState())
    val state: StateFlow<RegisterUiState> = _state.asStateFlow()

    private var latestCameraFrame: ByteArray? = null

    fun onNameChange(value: String) {
        _state.update { it.copy(name = value, errorMessage = null, savedName = null) }
    }

    fun onUrlChange(value: String) {
        _state.update { it.copy(url = value, errorMessage = null) }
    }

    fun onCameraFrame(bytes: ByteArray) {
        latestCameraFrame = bytes
    }

    fun captureCamera() {
        val frame = latestCameraFrame
        if (frame == null) {
            _state.update { it.copy(errorMessage = "Kameradan kare alınamadı.") }
            return
        }
        _state.update { it.copy(photoBytes = frame, errorMessage = null, savedName = null) }
    }

    fun onGalleryPicked(bytes: ByteArray) {
        _state.update { it.copy(photoBytes = bytes, errorMessage = null, savedName = null) }
    }

    fun loadFromWeb() {
        viewModelScope.launch {
            _state.update { it.copy(isBusy = true, errorMessage = null) }
            runCatching { loadImageFromUrl(_state.value.url) }
                .onSuccess { image ->
                    _state.update { it.copy(isBusy = false, photoBytes = image.bytes) }
                }
                .onFailure { error ->
                    _state.update { it.copy(isBusy = false, errorMessage = error.toUserMessage()) }
                }
        }
    }

    fun save() {
        val photo = _state.value.photoBytes
        if (photo == null) {
            _state.update { it.copy(errorMessage = "Önce bir yüz fotoğrafı seç.") }
            return
        }
        viewModelScope.launch {
            _state.update { it.copy(isBusy = true, errorMessage = null) }
            runCatching { registerPerson(_state.value.name, EncodedImage(photo)) }
                .onSuccess { person ->
                    _state.update {
                        it.copy(
                            isBusy = false,
                            savedName = person.name,
                            name = "",
                            photoBytes = null,
                            url = "",
                        )
                    }
                }
                .onFailure { error ->
                    _state.update { it.copy(isBusy = false, errorMessage = error.toUserMessage()) }
                }
        }
    }
}
