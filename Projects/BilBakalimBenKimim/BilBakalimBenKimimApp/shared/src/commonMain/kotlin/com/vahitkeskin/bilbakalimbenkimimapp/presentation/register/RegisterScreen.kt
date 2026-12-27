package com.vahitkeskin.bilbakalimbenkimimapp.presentation.register

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.ui.draw.clip
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Button
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalFocusManager
import androidx.compose.ui.platform.LocalSoftwareKeyboardController
import androidx.compose.ui.unit.dp
import com.vahitkeskin.bilbakalimbenkimimapp.presentation.components.PhotoImage
import com.vahitkeskin.bilbakalimbenkimimapp.presentation.platform.CameraPreview
import com.vahitkeskin.bilbakalimbenkimimapp.presentation.platform.isCameraSupported
import com.vahitkeskin.bilbakalimbenkimimapp.presentation.platform.rememberImagePicker

@Composable
fun RegisterScreen(
    viewModel: RegisterViewModel,
    onBack: () -> Unit,
) {
    val state by viewModel.state.collectAsState()
    val pickImage = rememberImagePicker(viewModel::onGalleryPicked)
    val focusManager = LocalFocusManager.current
    val keyboardController = LocalSoftwareKeyboardController.current

    fun hideKeyboard() {
        focusManager.clearFocus()
        keyboardController?.hide()
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .imePadding()
            .padding(16.dp),
    ) {
        Column(
            modifier = Modifier
                .weight(1f)
                .verticalScroll(rememberScrollState()),
        ) {
            OutlinedButton(onClick = onBack) { Text("Geri") }
            Spacer(Modifier.height(12.dp))
            Text("Kişi kaydet", style = MaterialTheme.typography.headlineSmall)
            Spacer(Modifier.height(12.dp))
            OutlinedTextField(
                value = state.name,
                onValueChange = viewModel::onNameChange,
                modifier = Modifier.fillMaxWidth(),
                label = { Text("Ad") },
                singleLine = true,
            )
            Spacer(Modifier.height(12.dp))

            if (isCameraSupported()) {
                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(200.dp)
                        .clip(RoundedCornerShape(16.dp)),
                ) {
                    CameraPreview(
                        modifier = Modifier.fillMaxSize(),
                        onFrame = viewModel::onCameraFrame,
                    )
                }
                Spacer(Modifier.height(8.dp))
                OutlinedButton(
                    onClick = viewModel::captureCamera,
                    modifier = Modifier.fillMaxWidth(),
                ) {
                    Text("Kameradan çek")
                }
            }

            Spacer(Modifier.height(8.dp))
            OutlinedButton(onClick = pickImage, modifier = Modifier.fillMaxWidth()) {
                Text("Galeriden seç")
            }
            Spacer(Modifier.height(12.dp))
            OutlinedTextField(
                value = state.url,
                onValueChange = viewModel::onUrlChange,
                modifier = Modifier.fillMaxWidth(),
                label = { Text("Web görsel adresi") },
                singleLine = true,
            )
            Spacer(Modifier.height(8.dp))
            OutlinedButton(
                onClick = {
                    hideKeyboard()
                    viewModel.loadFromWeb()
                },
                enabled = !state.isBusy,
                modifier = Modifier.fillMaxWidth(),
            ) {
                Text("Web'den yükle")
            }

            state.photoBytes?.let { bytes ->
                Spacer(Modifier.height(12.dp))
                PhotoImage(
                    bytes = bytes,
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(160.dp),
                    contentDescription = "Kayıt fotoğrafı",
                )
            }
        }

        Spacer(Modifier.height(12.dp))
        Button(
            onClick = {
                hideKeyboard()
                viewModel.save()
            },
            enabled = !state.isBusy,
            modifier = Modifier.fillMaxWidth(),
        ) {
            Text("Kaydet")
        }

        if (state.isBusy) {
            Spacer(Modifier.height(12.dp))
            CircularProgressIndicator()
        }
        state.errorMessage?.let {
            Spacer(Modifier.height(8.dp))
            Text(it, color = MaterialTheme.colorScheme.error)
        }
        state.savedName?.let {
            Spacer(Modifier.height(8.dp))
            Text("$it kaydedildi.", color = MaterialTheme.colorScheme.secondary)
        }
    }
}
