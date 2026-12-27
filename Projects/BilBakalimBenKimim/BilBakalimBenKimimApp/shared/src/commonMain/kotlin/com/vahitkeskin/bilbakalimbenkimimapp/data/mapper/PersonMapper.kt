package com.vahitkeskin.bilbakalimbenkimimapp.data.mapper

import com.vahitkeskin.bilbakalimbenkimimapp.data.local.PersonRecord
import com.vahitkeskin.bilbakalimbenkimimapp.domain.model.FaceEmbedding
import com.vahitkeskin.bilbakalimbenkimimapp.domain.model.Person

object PersonMapper {
    fun toRecord(person: Person): PersonRecord = PersonRecord(
        id = person.id,
        name = person.name,
        photoFileName = photoFileName(person.id),
        embedding = person.embedding.values.toList(),
        modelId = person.embedding.modelId,
        createdAtEpochMs = person.createdAtEpochMs,
    )

    fun toDomain(record: PersonRecord, photoBytes: ByteArray): Person = Person(
        id = record.id,
        name = record.name,
        photoBytes = photoBytes,
        embedding = FaceEmbedding(record.embedding.toFloatArray(), record.modelId),
        createdAtEpochMs = record.createdAtEpochMs,
    )

    fun photoFileName(id: String): String = "person_$id.jpg"
}
