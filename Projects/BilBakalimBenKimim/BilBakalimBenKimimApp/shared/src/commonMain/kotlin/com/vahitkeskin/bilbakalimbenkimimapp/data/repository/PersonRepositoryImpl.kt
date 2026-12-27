package com.vahitkeskin.bilbakalimbenkimimapp.data.repository

import com.vahitkeskin.bilbakalimbenkimimapp.data.local.FileStorage
import com.vahitkeskin.bilbakalimbenkimimapp.data.local.PersonStoreDto
import com.vahitkeskin.bilbakalimbenkimimapp.data.mapper.PersonMapper
import com.vahitkeskin.bilbakalimbenkimimapp.domain.model.Person
import com.vahitkeskin.bilbakalimbenkimimapp.domain.repository.PersonRepository
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.onStart
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import kotlinx.serialization.json.Json

class PersonRepositoryImpl(
    private val fileStorage: FileStorage,
    private val json: Json = Json { ignoreUnknownKeys = true; prettyPrint = true },
) : PersonRepository {
    private val mutex = Mutex()
    private val people = MutableStateFlow<List<Person>>(emptyList())
    private var loaded = false

    override fun observePeople(): Flow<List<Person>> = people.asStateFlow().onStart { ensureLoaded() }

    override suspend fun getPeople(): List<Person> {
        ensureLoaded()
        return people.value
    }

    override suspend fun getPerson(id: String): Person? {
        ensureLoaded()
        return people.value.firstOrNull { it.id == id }
    }

    override suspend fun save(person: Person) {
        mutex.withLock {
            ensureLoadedLocked()
            fileStorage.writeBytes(PersonMapper.photoFileName(person.id), person.photoBytes)
            val updated = people.value.filterNot { it.id == person.id } + person
            persist(updated)
            people.value = updated.sortedBy { it.name.lowercase() }
        }
    }

    override suspend fun delete(id: String) {
        mutex.withLock {
            ensureLoadedLocked()
            fileStorage.delete(PersonMapper.photoFileName(id))
            val updated = people.value.filterNot { it.id == id }
            persist(updated)
            people.value = updated
        }
    }

    private suspend fun ensureLoaded() {
        mutex.withLock { ensureLoadedLocked() }
    }

    private suspend fun ensureLoadedLocked() {
        if (loaded) return
        val raw = fileStorage.readText(STORE_FILE)
        val records = if (raw.isNullOrBlank()) {
            emptyList()
        } else {
            json.decodeFromString(PersonStoreDto.serializer(), raw).people
        }
        people.value = records.mapNotNull { record ->
            val photo = fileStorage.readBytes(record.photoFileName) ?: return@mapNotNull null
            PersonMapper.toDomain(record, photo)
        }.sortedBy { it.name.lowercase() }
        loaded = true
    }

    private suspend fun persist(people: List<Person>) {
        val dto = PersonStoreDto(people.map(PersonMapper::toRecord))
        fileStorage.writeText(STORE_FILE, json.encodeToString(PersonStoreDto.serializer(), dto))
    }

    private companion object {
        const val STORE_FILE = "people.json"
    }
}
