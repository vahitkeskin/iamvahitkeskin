package com.vahitkeskin.bilbakalimbenkimimapp.presentation.scan

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.ui.draw.clip
import androidx.compose.foundation.shape.RoundedCornerShape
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
import androidx.compose.ui.unit.dp
import com.vahitkeskin.bilbakalimbenkimimapp.domain.model.IdentificationResult
import com.vahitkeskin.bilbakalimbenkimimapp.presentation.components.PhotoImage
import com.vahitkeskin.bilbakalimbenkimimapp.presentation.platform.CameraPreview
import com.vahitkeskin.bilbakalimbenkimimapp.presentation.platform.isCameraSupported
import com.vahitkeskin.bilbakalimbenkimimapp.presentation.platform.rememberImagePicker
import kotlin.math.roundToInt

@Composable
fun ScanScreen(
    viewModel: ScanViewModel,
    onBack: () -> Unit,
) {
    val state by viewModel.state.collectAsState()
    val pickImage = rememberImagePicker(viewModel::scanGallery)

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(16.dp),
    ) {
        OutlinedButton(onClick = onBack) { Text("Geri") }
        Spacer(Modifier.height(12.dp))
        Text("Yüz tara", style = MaterialTheme.typography.headlineSmall)
        Spacer(Modifier.height(12.dp))

        if (isCameraSupported()) {
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .height(280.dp)
                    .clip(RoundedCornerShape(16.dp)),
            ) {
                CameraPreview(
                    modifier = Modifier.fillMaxSize(),
                    onFrame = viewModel::onCameraFrame,
                )
            }
            Spacer(Modifier.height(12.dp))
            Button(
                onClick = viewModel::scanCamera,
                enabled = !state.isBusy,
                modifier = Modifier.fillMaxWidth(),
            ) {
                Text("Kameradan tara")
            }
        } else {
            Text("Bu platformda kamera yok. Galeri veya web kullan.")
        }

        Spacer(Modifier.height(12.dp))
        OutlinedButton(
            onClick = pickImage,
            enabled = !state.isBusy,
            modifier = Modifier.fillMaxWidth(),
        ) {
            Text("Galeriden tara")
        }

        Spacer(Modifier.height(16.dp))
        OutlinedTextField(
            value = state.url,
            onValueChange = viewModel::onUrlChange,
            modifier = Modifier.fillMaxWidth(),
            label = { Text("Web görsel adresi") },
            placeholder = { Text("https://...") },
            singleLine = true,
        )
        Spacer(Modifier.height(8.dp))
        Button(
            onClick = viewModel::scanWeb,
            enabled = !state.isBusy,
            modifier = Modifier.fillMaxWidth(),
        ) {
            Text("Web'den tara")
        }

        if (state.isBusy) {
            Spacer(Modifier.height(16.dp))
            CircularProgressIndicator()
        }
        state.errorMessage?.let { message ->
            Spacer(Modifier.height(12.dp))
            Text(message, color = MaterialTheme.colorScheme.error)
        }
        state.result?.let { result ->
            Spacer(Modifier.height(16.dp))
            ResultCard(result)
        }
    }
}

@Composable
private fun ResultCard(result: IdentificationResult) {
    Column(
        modifier = Modifier.fillMaxWidth(),
        verticalArrangement = Arrangement.spacedBy(8.dp),
    ) {
        when (result) {
            is IdentificationResult.Matched -> {
                Text("Bu kişi: ${result.match.person.name}", style = MaterialTheme.typography.titleLarge)
                Text("Benzerlik: %${(result.match.similarity * 100).roundToInt()}")
                Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                    PhotoImage(
                        bytes = result.scannedImage.bytes,
                        modifier = Modifier
                            .weight(1f)
                            .height(140.dp),
                        contentDescription = "Taranan yüz",
                    )
                    PhotoImage(
                        bytes = result.match.person.photoBytes,
                        modifier = Modifier
                            .weight(1f)
                            .height(140.dp),
                        contentDescription = result.match.person.name,
                    )
                }
            }
            is IdentificationResult.Unknown -> {
                Text("Kayıtlı kişiler arasında eşleşme yok.", style = MaterialTheme.typography.titleLarge)
                result.closest?.let {
                    Text("En yakın kayıt: ${it.person.name} (%${(it.similarity * 100).roundToInt()})")
                }
                PhotoImage(
                    bytes = result.scannedImage.bytes,
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(180.dp),
                    contentDescription = "Taranan yüz",
                )
            }
            is IdentificationResult.NoFace -> {
                Text("Görselde yüz bulunamadı.", style = MaterialTheme.typography.titleLarge)
            }
        }
    }
}
