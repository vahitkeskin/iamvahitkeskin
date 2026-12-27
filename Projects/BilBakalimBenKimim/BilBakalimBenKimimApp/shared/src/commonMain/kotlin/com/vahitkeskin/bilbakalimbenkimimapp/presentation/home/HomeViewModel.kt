package com.vahitkeskin.bilbakalimbenkimimapp.presentation.home

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.vahitkeskin.bilbakalimbenkimimapp.domain.model.Person
import com.vahitkeskin.bilbakalimbenkimimapp.domain.usecase.ObservePeopleUseCase
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.stateIn

class HomeViewModel(
    observePeople: ObservePeopleUseCase,
) : ViewModel() {
    val people: StateFlow<List<Person>> = observePeople().stateIn(
        scope = viewModelScope,
        started = SharingStarted.WhileSubscribed(5_000),
        initialValue = emptyList(),
    )
}
