package com.vahitkeskin.bilbakalimbenkimimapp.data.local

import kotlinx.serialization.Serializable

@Serializable
data class PersonRecord(
    val id: String,
    val name: String,
    val photoFileName: String,
    val embedding: List<Float>,
    val modelId: String,
    val createdAtEpochMs: Long,
)

@Serializable
data class PersonStoreDto(
    val people: List<PersonRecord> = emptyList(),
)
