package com.vahitkeskin.bilbakalimbenkimimapp.domain.usecase

import com.vahitkeskin.bilbakalimbenkimimapp.domain.model.Person
import com.vahitkeskin.bilbakalimbenkimimapp.domain.repository.PersonRepository
import kotlinx.coroutines.flow.Flow

class ObservePeopleUseCase(
    private val personRepository: PersonRepository,
) {
    operator fun invoke(): Flow<List<Person>> = personRepository.observePeople()
}
