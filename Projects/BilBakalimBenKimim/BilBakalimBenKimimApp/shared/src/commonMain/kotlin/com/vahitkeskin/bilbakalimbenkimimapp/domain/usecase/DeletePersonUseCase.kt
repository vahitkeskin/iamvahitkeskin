package com.vahitkeskin.bilbakalimbenkimimapp.domain.usecase

import com.vahitkeskin.bilbakalimbenkimimapp.domain.model.DomainError
import com.vahitkeskin.bilbakalimbenkimimapp.domain.repository.PersonRepository

class DeletePersonUseCase(
    private val personRepository: PersonRepository,
) {
    suspend operator fun invoke(id: String) {
        personRepository.getPerson(id) ?: throw DomainError.PersonNotFound()
        personRepository.delete(id)
    }
}
