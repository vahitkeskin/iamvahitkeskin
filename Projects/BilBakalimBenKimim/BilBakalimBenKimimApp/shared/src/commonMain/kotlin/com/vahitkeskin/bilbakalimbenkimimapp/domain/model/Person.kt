package com.vahitkeskin.bilbakalimbenkimimapp.domain.model

data class Person(
    val id: String,
    val name: String,
    val photoBytes: ByteArray,
    val embedding: FaceEmbedding,
    val createdAtEpochMs: Long,
) {
    override fun equals(other: Any?): Boolean {
        if (this === other) return true
        if (other == null || this::class != other::class) return false
        other as Person
        return id == other.id &&
            name == other.name &&
            photoBytes.contentEquals(other.photoBytes) &&
            embedding == other.embedding &&
            createdAtEpochMs == other.createdAtEpochMs
    }

    override fun hashCode(): Int {
        var result = id.hashCode()
        result = 31 * result + name.hashCode()
        result = 31 * result + photoBytes.contentHashCode()
        result = 31 * result + embedding.hashCode()
        result = 31 * result + createdAtEpochMs.hashCode()
        return result
    }
}
