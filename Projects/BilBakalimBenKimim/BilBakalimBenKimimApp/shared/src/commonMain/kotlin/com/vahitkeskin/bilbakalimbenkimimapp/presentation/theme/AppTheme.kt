package com.vahitkeskin.bilbakalimbenkimimapp.presentation.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color

private val Scheme = darkColorScheme(
    primary = Color(0xFFE8B86D),
    onPrimary = Color(0xFF1B1408),
    secondary = Color(0xFF7ED0C6),
    background = Color(0xFF10141C),
    surface = Color(0xFF1A2130),
    onBackground = Color(0xFFF4F1EA),
    onSurface = Color(0xFFF4F1EA),
    error = Color(0xFFFF8A80),
)

@Composable
fun AppTheme(content: @Composable () -> Unit) {
    MaterialTheme(colorScheme = Scheme, content = content)
}
