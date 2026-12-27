package com.vahitkeskin.bilbakalimbenkimimapp.presentation.home

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.Button
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

@Composable
fun HomeScreen(
    viewModel: HomeViewModel,
    onScan: () -> Unit,
    onRegister: () -> Unit,
    onPeople: () -> Unit,
) {
    val people by viewModel.people.collectAsState()
    Column(
        modifier = Modifier
            .fillMaxSize()
            .padding(24.dp),
        verticalArrangement = Arrangement.Center,
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        Text(
            text = "Bil Bakalım Ben Kimim",
            style = MaterialTheme.typography.headlineMedium,
            fontWeight = FontWeight.Bold,
            color = MaterialTheme.colorScheme.onBackground,
        )
        Spacer(Modifier.height(8.dp))
        Text(
            text = "Kameradan, galeriden veya web görselinden yüzü tara; kayıtlı kişilerle eşleştir.",
            style = MaterialTheme.typography.bodyLarge,
            color = MaterialTheme.colorScheme.onBackground,
        )
        Spacer(Modifier.height(12.dp))
        Text(
            text = "${people.size} kişi kayıtlı",
            color = MaterialTheme.colorScheme.secondary,
            fontSize = 16.sp,
        )
        Spacer(Modifier.height(32.dp))
        Button(onClick = onScan, modifier = Modifier.fillMaxWidth()) {
            Text("Yüz tara")
        }
        Spacer(Modifier.height(12.dp))
        Button(onClick = onRegister, modifier = Modifier.fillMaxWidth()) {
            Text("Kişi kaydet")
        }
        Spacer(Modifier.height(12.dp))
        OutlinedButton(onClick = onPeople, modifier = Modifier.fillMaxWidth()) {
            Text("Kayıtlı kişiler")
        }
    }
}
