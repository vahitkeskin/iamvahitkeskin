package com.vahitkeskin.bilbakalimbenkimimapp.data.vision

interface FaceDetector {
    suspend fun detect(image: RgbImage): List<RawDetectedFace>
}

interface FaceEmbedder {
    val modelId: String
    suspend fun embed(alignedFace: RgbImage): FloatArray
}
