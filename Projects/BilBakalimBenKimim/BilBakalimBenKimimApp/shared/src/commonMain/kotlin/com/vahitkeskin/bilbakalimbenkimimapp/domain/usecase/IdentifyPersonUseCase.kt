package com.vahitkeskin.bilbakalimbenkimimapp.domain.usecase

import com.vahitkeskin.bilbakalimbenkimimapp.domain.model.EncodedImage
import com.vahitkeskin.bilbakalimbenkimimapp.domain.model.IdentificationResult
import com.vahitkeskin.bilbakalimbenkimimapp.domain.repository.FaceRecognitionRepository
import com.vahitkeskin.bilbakalimbenkimimapp.domain.repository.PersonRepository
import com.vahitkeskin.bilbakalimbenkimimapp.domain.service.FaceMatcher

class IdentifyPersonUseCase(
    private val personRepository: PersonRepository,
    private val faceRecognitionRepository: FaceRecognitionRepository,
    private val faceMatcher: FaceMatcher,
) {
    suspend operator fun invoke(image: EncodedImage): IdentificationResult {
        val faces = faceRecognitionRepository.detectAndEmbed(image)
        val primary = faces.maxByOrNull { face ->
            val box = face.boundingBox
            (box.right - box.left) * (box.bottom - box.top) * face.score
        } ?: return IdentificationResult.NoFace(image)

        val people = personRepository.getPeople()
        val best = faceMatcher.findBestMatch(primary.embedding, people)
        return if (best != null && faceMatcher.isMatch(best.similarity)) {
            IdentificationResult.Matched(
                match = best,
                scannedImage = image,
                face = primary,
            )
        } else {
            IdentificationResult.Unknown(
                scannedImage = image,
                face = primary,
                closest = best,
            )
        }
    }
}
