package com.vahitkeskin.bilbakalimbenkimimapp.presentation.platform

import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier

@Composable
expect fun CameraPreview(
    modifier: Modifier,
    onFrame: (ByteArray) -> Unit,
)

@Composable
expect fun rememberImagePicker(onPicked: (ByteArray) -> Unit): () -> Unit

expect fun isCameraSupported(): Boolean
