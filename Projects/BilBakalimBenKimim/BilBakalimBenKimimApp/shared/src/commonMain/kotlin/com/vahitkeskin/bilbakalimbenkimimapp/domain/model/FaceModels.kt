package com.vahitkeskin.bilbakalimbenkimimapp.domain.model

data class EncodedImage(
    val bytes: ByteArray,
) {
    init {
        require(bytes.isNotEmpty()) { "Görsel verisi boş olamaz." }
    }

    override fun equals(other: Any?): Boolean {
        if (this === other) return true
        if (other == null || this::class != other::class) return false
        other as EncodedImage
        return bytes.contentEquals(other.bytes)
    }

    override fun hashCode(): Int = bytes.contentHashCode()
}

data class FaceBoundingBox(
    val left: Float,
    val top: Float,
    val right: Float,
    val bottom: Float,
)

data class FaceLandmarks(
    val leftEyeX: Float,
    val leftEyeY: Float,
    val rightEyeX: Float,
    val rightEyeY: Float,
    val noseX: Float,
    val noseY: Float,
    val leftMouthX: Float,
    val leftMouthY: Float,
    val rightMouthX: Float,
    val rightMouthY: Float,
)

data class DetectedFace(
    val boundingBox: FaceBoundingBox,
    val landmarks: FaceLandmarks?,
    val score: Float,
    val embedding: FaceEmbedding,
)

data class FaceMatch(
    val person: Person,
    val similarity: Float,
)

sealed interface IdentificationResult {
    data class Matched(
        val match: FaceMatch,
        val scannedImage: EncodedImage,
        val face: DetectedFace,
    ) : IdentificationResult

    data class Unknown(
        val scannedImage: EncodedImage,
        val face: DetectedFace,
        val closest: FaceMatch?,
    ) : IdentificationResult

    data class NoFace(
        val scannedImage: EncodedImage,
    ) : IdentificationResult
}

enum class ScanSource {
    CAMERA,
    GALLERY,
    WEB,
}

object FaceRecognitionDefaults {
    const val MOBILE_FACENET_MODEL_ID = "mobilefacenet-v1"
    const val APPEARANCE_MODEL_ID = "appearance-v1"
    const val MATCH_SIMILARITY_THRESHOLD = 0.45f
    const val EMBEDDING_SIZE = 128
}
