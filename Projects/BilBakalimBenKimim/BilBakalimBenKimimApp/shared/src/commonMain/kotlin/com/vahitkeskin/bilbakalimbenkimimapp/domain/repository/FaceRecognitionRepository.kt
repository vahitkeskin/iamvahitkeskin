package com.vahitkeskin.bilbakalimbenkimimapp.domain.repository

import com.vahitkeskin.bilbakalimbenkimimapp.domain.model.DetectedFace
import com.vahitkeskin.bilbakalimbenkimimapp.domain.model.EncodedImage

interface FaceRecognitionRepository {
    suspend fun detectAndEmbed(image: EncodedImage): List<DetectedFace>
}
