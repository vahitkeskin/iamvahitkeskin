package com.vahitkeskin.bilbakalimbenkimimapp.domain.service

import com.vahitkeskin.bilbakalimbenkimimapp.domain.model.FaceEmbedding
import com.vahitkeskin.bilbakalimbenkimimapp.domain.model.FaceMatch
import com.vahitkeskin.bilbakalimbenkimimapp.domain.model.FaceRecognitionDefaults
import com.vahitkeskin.bilbakalimbenkimimapp.domain.model.Person
import kotlin.math.sqrt

class FaceMatcher(
    private val threshold: Float = FaceRecognitionDefaults.MATCH_SIMILARITY_THRESHOLD,
) {
    fun cosineSimilarity(left: FaceEmbedding, right: FaceEmbedding): Float {
        if (left.modelId != right.modelId) return -1f
        if (left.values.size != right.values.size) return -1f

        var dot = 0f
        var leftNorm = 0f
        var rightNorm = 0f
        for (index in left.values.indices) {
            val a = left.values[index]
            val b = right.values[index]
            dot += a * b
            leftNorm += a * a
            rightNorm += b * b
        }
        val denominator = sqrt(leftNorm) * sqrt(rightNorm)
        if (denominator == 0f) return -1f
        return (dot / denominator).coerceIn(-1f, 1f)
    }

    fun findBestMatch(probe: FaceEmbedding, people: List<Person>): FaceMatch? {
        return people
            .map { person -> FaceMatch(person, cosineSimilarity(probe, person.embedding)) }
            .maxByOrNull { it.similarity }
    }

    fun isMatch(similarity: Float): Boolean = similarity >= threshold
}
