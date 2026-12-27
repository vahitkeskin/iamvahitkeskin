package com.vahitkeskin.bilbakalimbenkimimapp.presentation.platform

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import java.awt.FileDialog
import java.awt.Frame
import java.io.File

@Composable
actual fun CameraPreview(
    modifier: Modifier,
    onFrame: (ByteArray) -> Unit,
) {
    Box(modifier = modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
        Text("Masaüstünde kamera yok. Galeri veya web adresinden tara.")
    }
}

@Composable
actual fun rememberImagePicker(onPicked: (ByteArray) -> Unit): () -> Unit {
    return {
        val dialog = FileDialog(null as Frame?, "Görsel seç", FileDialog.LOAD)
        dialog.isVisible = true
        val fileName = dialog.file
        val directory = dialog.directory
        if (fileName != null && directory != null) {
            onPicked(File(directory, fileName).readBytes())
        }
    }
}

actual fun isCameraSupported(): Boolean = false
