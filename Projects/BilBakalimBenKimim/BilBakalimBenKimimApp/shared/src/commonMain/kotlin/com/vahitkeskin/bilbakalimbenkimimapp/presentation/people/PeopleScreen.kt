package com.vahitkeskin.bilbakalimbenkimimapp.presentation.people

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.vahitkeskin.bilbakalimbenkimimapp.presentation.components.PhotoImage

@Composable
fun PeopleScreen(
    viewModel: PeopleViewModel,
    onBack: () -> Unit,
) {
    val people by viewModel.people.collectAsState()
    val error by viewModel.errorMessage.collectAsState()

    Column(
        modifier = Modifier
            .fillMaxSize()
            .padding(16.dp),
    ) {
        OutlinedButton(onClick = onBack) { Text("Geri") }
        Spacer(Modifier.height(12.dp))
        Text("Kayıtlı kişiler", style = MaterialTheme.typography.headlineSmall)
        error?.let {
            Spacer(Modifier.height(8.dp))
            Text(it, color = MaterialTheme.colorScheme.error)
        }
        Spacer(Modifier.height(12.dp))
        if (people.isEmpty()) {
            Text("Henüz kayıtlı kişi yok.")
        } else {
            LazyColumn(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                items(people, key = { it.id }) { person ->
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        PhotoImage(
                            bytes = person.photoBytes,
                            modifier = Modifier.size(64.dp),
                            contentDescription = person.name,
                        )
                        Text(
                            text = person.name,
                            modifier = Modifier
                                .weight(1f)
                                .padding(horizontal = 12.dp),
                            style = MaterialTheme.typography.titleMedium,
                        )
                        TextButton(onClick = { viewModel.delete(person.id) }) {
                            Text("Sil")
                        }
                    }
                }
            }
        }
    }
}
