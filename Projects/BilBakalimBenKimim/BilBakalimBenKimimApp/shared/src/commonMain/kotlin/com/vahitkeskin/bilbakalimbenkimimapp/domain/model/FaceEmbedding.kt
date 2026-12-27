package com.vahitkeskin.bilbakalimbenkimimapp.domain.model

data class FaceEmbedding(
    val values: FloatArray,
    val modelId: String,
) {
    init {
        require(values.isNotEmpty()) { "Embedding boş olamaz." }
    }

    override fun equals(other: Any?): Boolean {
        if (this === other) return true
        if (other == null || this::class != other::class) return false
        other as FaceEmbedding
        return modelId == other.modelId && values.contentEquals(other.values)
    }

    override fun hashCode(): Int = 31 * modelId.hashCode() + values.contentHashCode()
}
