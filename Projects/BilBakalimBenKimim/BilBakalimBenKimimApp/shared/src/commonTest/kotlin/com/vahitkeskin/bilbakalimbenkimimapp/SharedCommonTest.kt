package com.vahitkeskin.bilbakalimbenkimimapp

import com.vahitkeskin.bilbakalimbenkimimapp.data.local.FileStorage
import com.vahitkeskin.bilbakalimbenkimimapp.data.repository.PersonRepositoryImpl
import com.vahitkeskin.bilbakalimbenkimimapp.data.vision.RetinaFaceDecoder
import com.vahitkeskin.bilbakalimbenkimimapp.domain.model.EncodedImage
import com.vahitkeskin.bilbakalimbenkimimapp.domain.model.FaceEmbedding
import com.vahitkeskin.bilbakalimbenkimimapp.domain.model.IdentificationResult
import com.vahitkeskin.bilbakalimbenkimimapp.domain.model.Person
import com.vahitkeskin.bilbakalimbenkimimapp.domain.repository.FaceRecognitionRepository
import com.vahitkeskin.bilbakalimbenkimimapp.domain.repository.ImageRepository
import com.vahitkeskin.bilbakalimbenkimimapp.domain.repository.PersonRepository
import com.vahitkeskin.bilbakalimbenkimimapp.domain.service.FaceMatcher
import com.vahitkeskin.bilbakalimbenkimimapp.domain.usecase.IdentifyPersonFromUrlUseCase
import com.vahitkeskin.bilbakalimbenkimimapp.domain.usecase.IdentifyPersonUseCase
import com.vahitkeskin.bilbakalimbenkimimapp.domain.usecase.LoadImageFromUrlUseCase
import com.vahitkeskin.bilbakalimbenkimimapp.domain.usecase.RegisterPersonUseCase
import com.vahitkeskin.bilbakalimbenkimimapp.domain.model.DetectedFace
import com.vahitkeskin.bilbakalimbenkimimapp.domain.model.FaceBoundingBox
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.runBlocking
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertTrue

class SharedCommonTest {

    @Test
    fun retinaFacePriorCountMatchesDetectorOutput() {
        val priors = RetinaFaceDecoder().makePriors(640, 640)
        assertEquals(16800 * 4, priors.size)
    }

    @Test
    fun matcherFindsSamePerson() {
        val matcher = FaceMatcher(threshold = 0.8f)
        val embedding = FaceEmbedding(floatArrayOf(0.2f, 0.4f, 0.8f), "test")
        val person = Person("1", "Ada", byteArrayOf(1), embedding, 0L)
        val best = matcher.findBestMatch(embedding, listOf(person))
        assertTrue(best != null && matcher.isMatch(best.similarity))
        assertEquals("Ada", best.person.name)
    }

    @Test
    fun registerAndIdentifyUseCasesWorkWithFakes() = runBlocking {
        val people = FakePersonRepository()
        val faces = FakeFaceRecognitionRepository()
        val register = RegisterPersonUseCase(people, faces)
        val identify = IdentifyPersonUseCase(people, faces, FaceMatcher(0.8f))

        register("Ada", EncodedImage(byteArrayOf(1, 2, 3)))
        val result = identify(EncodedImage(byteArrayOf(9, 9, 9)))
        assertTrue(result is IdentificationResult.Matched)
        assertEquals("Ada", result.match.person.name)
    }

    @Test
    fun webScanRejectsInvalidUrl() = runBlocking {
        val useCase = IdentifyPersonFromUrlUseCase(
            loadImageFromUrl = LoadImageFromUrlUseCase(FakeImageRepository()),
            identifyPerson = IdentifyPersonUseCase(
                FakePersonRepository(),
                FakeFaceRecognitionRepository(),
                FaceMatcher(),
            ),
        )
        val error = runCatching { useCase("ftp://example.com/a.jpg") }.exceptionOrNull()
        assertTrue(error != null)
    }

    @Test
    fun observePeopleLoadsPersistedRecords() = runBlocking {
        val storage = InMemoryFileStorage()
        val writer = PersonRepositoryImpl(storage)
        writer.save(
            Person(
                id = "1",
                name = "Ada",
                photoBytes = byteArrayOf(1, 2, 3),
                embedding = FaceEmbedding(floatArrayOf(0.1f, 0.2f), "test"),
                createdAtEpochMs = 1L,
            ),
        )

        val reader = PersonRepositoryImpl(storage)
        val loaded = reader.observePeople().first()
        assertEquals(1, loaded.size)
        assertEquals("Ada", loaded.first().name)
    }
}

private class FakePersonRepository : PersonRepository {
    private val items = MutableStateFlow<List<Person>>(emptyList())
    override fun observePeople(): Flow<List<Person>> = items
    override suspend fun getPeople(): List<Person> = items.value
    override suspend fun getPerson(id: String): Person? = items.value.firstOrNull { it.id == id }
    override suspend fun save(person: Person) {
        items.value = items.value.filterNot { it.id == person.id } + person
    }
    override suspend fun delete(id: String) {
        items.value = items.value.filterNot { it.id == id }
    }
}

private class FakeFaceRecognitionRepository : FaceRecognitionRepository {
    override suspend fun detectAndEmbed(image: EncodedImage): List<DetectedFace> {
        return listOf(
            DetectedFace(
                boundingBox = FaceBoundingBox(0f, 0f, 10f, 10f),
                landmarks = null,
                score = 0.99f,
                embedding = FaceEmbedding(floatArrayOf(0.1f, 0.2f, 0.3f), "test"),
            ),
        )
    }
}

private class FakeImageRepository : ImageRepository {
    override suspend fun download(url: String): EncodedImage = EncodedImage(byteArrayOf(1, 2, 3))
}

private class InMemoryFileStorage : FileStorage {
    private val files = mutableMapOf<String, ByteArray>()

    override suspend fun readText(fileName: String): String? =
        files[fileName]?.decodeToString()

    override suspend fun writeText(fileName: String, content: String) {
        files[fileName] = content.encodeToByteArray()
    }

    override suspend fun readBytes(fileName: String): ByteArray? = files[fileName]

    override suspend fun writeBytes(fileName: String, content: ByteArray) {
        files[fileName] = content
    }

    override suspend fun delete(fileName: String) {
        files.remove(fileName)
    }
}
