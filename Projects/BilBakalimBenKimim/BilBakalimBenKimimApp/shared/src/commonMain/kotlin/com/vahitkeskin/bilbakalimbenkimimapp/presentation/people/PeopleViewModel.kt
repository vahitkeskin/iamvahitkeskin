package com.vahitkeskin.bilbakalimbenkimimapp.presentation.people

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.vahitkeskin.bilbakalimbenkimimapp.domain.model.Person
import com.vahitkeskin.bilbakalimbenkimimapp.domain.usecase.DeletePersonUseCase
import com.vahitkeskin.bilbakalimbenkimimapp.domain.usecase.ObservePeopleUseCase
import com.vahitkeskin.bilbakalimbenkimimapp.presentation.scan.toUserMessage
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch

class PeopleViewModel(
    observePeople: ObservePeopleUseCase,
    private val deletePerson: DeletePersonUseCase,
) : ViewModel() {
    val people: StateFlow<List<Person>> = observePeople().stateIn(
        scope = viewModelScope,
        started = SharingStarted.WhileSubscribed(5_000),
        initialValue = emptyList(),
    )

    private val _errorMessage = MutableStateFlow<String?>(null)
    val errorMessage: StateFlow<String?> = _errorMessage.asStateFlow()

    fun delete(id: String) {
        viewModelScope.launch {
            runCatching { deletePerson(id) }
                .onFailure { error -> _errorMessage.value = error.toUserMessage() }
        }
    }
}
