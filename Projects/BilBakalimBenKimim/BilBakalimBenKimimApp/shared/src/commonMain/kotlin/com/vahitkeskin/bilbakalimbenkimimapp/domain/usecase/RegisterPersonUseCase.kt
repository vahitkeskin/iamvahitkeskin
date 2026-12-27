package com.vahitkeskin.bilbakalimbenkimimapp.domain.usecase

import com.vahitkeskin.bilbakalimbenkimimapp.domain.model.DomainError
import com.vahitkeskin.bilbakalimbenkimimapp.domain.model.EncodedImage
import com.vahitkeskin.bilbakalimbenkimimapp.domain.model.Person
import com.vahitkeskin.bilbakalimbenkimimapp.domain.repository.FaceRecognitionRepository
import com.vahitkeskin.bilbakalimbenkimimapp.domain.repository.PersonRepository
import kotlin.time.Clock
import kotlin.uuid.ExperimentalUuidApi
import kotlin.uuid.Uuid

class RegisterPersonUseCase(
    private val personRepository: PersonRepository,
    private val faceRecognitionRepository: FaceRecognitionRepository,
) {
    @OptIn(ExperimentalUuidApi::class)
    suspend operator fun invoke(name: String, image: EncodedImage): Person {
        val trimmed = name.trim()
        if (trimmed.isEmpty()) throw DomainError.InvalidName()

        val faces = faceRecognitionRepository.detectAndEmbed(image)
        val primary = faces.maxByOrNull { face ->
            val box = face.boundingBox
            (box.right - box.left) * (box.bottom - box.top) * face.score
        } ?: throw DomainError.FaceNotFound()

        val person = Person(
            id = Uuid.random().toString(),
            name = trimmed,
            photoBytes = image.bytes,
            embedding = primary.embedding,
            createdAtEpochMs = Clock.System.now().toEpochMilliseconds(),
        )
        personRepository.save(person)
        return person
    }
}
