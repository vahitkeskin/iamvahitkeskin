package com.vahitkeskin.bilbakalimbenkimimapp.data.repository

import com.vahitkeskin.bilbakalimbenkimimapp.data.vision.FaceAligner
import com.vahitkeskin.bilbakalimbenkimimapp.data.vision.FaceDetector
import com.vahitkeskin.bilbakalimbenkimimapp.data.vision.FaceEmbedder
import com.vahitkeskin.bilbakalimbenkimimapp.data.vision.ImageDecoder
import com.vahitkeskin.bilbakalimbenkimimapp.domain.model.DetectedFace
import com.vahitkeskin.bilbakalimbenkimimapp.domain.model.EncodedImage
import com.vahitkeskin.bilbakalimbenkimimapp.domain.model.FaceBoundingBox
import com.vahitkeskin.bilbakalimbenkimimapp.domain.model.FaceEmbedding
import com.vahitkeskin.bilbakalimbenkimimapp.domain.repository.FaceRecognitionRepository
import kotlin.math.sqrt

class FaceRecognitionRepositoryImpl(
    private val imageDecoder: ImageDecoder,
    private val faceDetector: FaceDetector,
    private val faceEmbedder: FaceEmbedder,
    private val faceAligner: FaceAligner = FaceAligner(),
) : FaceRecognitionRepository {
    override suspend fun detectAndEmbed(image: EncodedImage): List<DetectedFace> {
        val decoded = imageDecoder.decode(image.bytes)
        return faceDetector.detect(decoded).map { raw ->
            val aligned = faceAligner.align(decoded, raw)
            val embedding = l2Normalize(faceEmbedder.embed(aligned))
            DetectedFace(
                boundingBox = FaceBoundingBox(raw.left, raw.top, raw.right, raw.bottom),
                landmarks = raw.landmarks,
                score = raw.score,
                embedding = FaceEmbedding(embedding, faceEmbedder.modelId),
            )
        }
    }

    private fun l2Normalize(values: FloatArray): FloatArray {
        var sum = 0f
        for (value in values) sum += value * value
        val norm = sqrt(sum).coerceAtLeast(1e-6f)
        return FloatArray(values.size) { index -> values[index] / norm }
    }
}
