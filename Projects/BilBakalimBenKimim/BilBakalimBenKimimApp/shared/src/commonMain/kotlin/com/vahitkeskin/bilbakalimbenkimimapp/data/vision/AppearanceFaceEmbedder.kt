package com.vahitkeskin.bilbakalimbenkimimapp.data.vision

import com.vahitkeskin.bilbakalimbenkimimapp.domain.model.FaceEmbedding
import com.vahitkeskin.bilbakalimbenkimimapp.domain.model.FaceRecognitionDefaults
import kotlin.math.sqrt

class AppearanceFaceEmbedder {
    fun embed(alignedFace: RgbImage): FaceEmbedding {
        val resized = ImageOps.resize(alignedFace, 32, 32)
        val values = FloatArray(FaceRecognitionDefaults.EMBEDDING_SIZE)
        var cursor = 0
        for (blockY in 0 until 8) {
            for (blockX in 0 until 8) {
                var sum = 0f
                for (y in 0 until 4) {
                    for (x in 0 until 4) {
                        val pixel = resized.pixel(blockX * 4 + x, blockY * 4 + y)
                        val gray = (
                            0.299f * resized.red(pixel) +
                                0.587f * resized.green(pixel) +
                                0.114f * resized.blue(pixel)
                            ) / 255f
                        sum += gray
                    }
                }
                values[cursor++] = sum / 16f
            }
        }
        for (row in 0 until 8) {
            var sum = 0f
            for (x in 0 until 32) {
                val pixel = resized.pixel(x, row * 4 + 2)
                sum += (
                    0.299f * resized.red(pixel) +
                        0.587f * resized.green(pixel) +
                        0.114f * resized.blue(pixel)
                    ) / 255f
            }
            values[cursor++] = sum / 32f
        }
        for (col in 0 until 8) {
            var sum = 0f
            for (y in 0 until 32) {
                val pixel = resized.pixel(col * 4 + 2, y)
                sum += (
                    0.299f * resized.red(pixel) +
                        0.587f * resized.green(pixel) +
                        0.114f * resized.blue(pixel)
                    ) / 255f
            }
            values[cursor++] = sum / 32f
        }
        while (cursor < values.size) {
            values[cursor] = values[cursor % 64]
            cursor++
        }
        return FaceEmbedding(l2Normalize(values), FaceRecognitionDefaults.APPEARANCE_MODEL_ID)
    }

    private fun l2Normalize(values: FloatArray): FloatArray {
        var sum = 0f
        for (value in values) sum += value * value
        val norm = sqrt(sum).coerceAtLeast(1e-6f)
        return FloatArray(values.size) { index -> values[index] / norm }
    }
}
