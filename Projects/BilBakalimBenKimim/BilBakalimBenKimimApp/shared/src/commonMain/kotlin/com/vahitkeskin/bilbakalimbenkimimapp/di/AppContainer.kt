package com.vahitkeskin.bilbakalimbenkimimapp.di

import com.vahitkeskin.bilbakalimbenkimimapp.data.network.createHttpClient
import com.vahitkeskin.bilbakalimbenkimimapp.data.remote.RemoteImageDataSource
import com.vahitkeskin.bilbakalimbenkimimapp.data.repository.FaceRecognitionRepositoryImpl
import com.vahitkeskin.bilbakalimbenkimimapp.data.repository.ImageRepositoryImpl
import com.vahitkeskin.bilbakalimbenkimimapp.data.repository.PersonRepositoryImpl
import com.vahitkeskin.bilbakalimbenkimimapp.domain.repository.FaceRecognitionRepository
import com.vahitkeskin.bilbakalimbenkimimapp.domain.repository.ImageRepository
import com.vahitkeskin.bilbakalimbenkimimapp.domain.repository.PersonRepository
import com.vahitkeskin.bilbakalimbenkimimapp.domain.service.FaceMatcher
import com.vahitkeskin.bilbakalimbenkimimapp.domain.usecase.DeletePersonUseCase
import com.vahitkeskin.bilbakalimbenkimimapp.domain.usecase.IdentifyPersonFromUrlUseCase
import com.vahitkeskin.bilbakalimbenkimimapp.domain.usecase.IdentifyPersonUseCase
import com.vahitkeskin.bilbakalimbenkimimapp.domain.usecase.LoadImageFromUrlUseCase
import com.vahitkeskin.bilbakalimbenkimimapp.domain.usecase.ObservePeopleUseCase
import com.vahitkeskin.bilbakalimbenkimimapp.domain.usecase.RegisterPersonUseCase

class AppContainer(
    personRepository: PersonRepository = PersonRepositoryImpl(createFileStorage()),
    faceRecognitionRepository: FaceRecognitionRepository = FaceRecognitionRepositoryImpl(
        imageDecoder = createImageDecoder(),
        faceDetector = createFaceDetector(),
        faceEmbedder = createFaceEmbedder(),
    ),
    imageRepository: ImageRepository = ImageRepositoryImpl(
        RemoteImageDataSource(createHttpClient()),
    ),
    faceMatcher: FaceMatcher = FaceMatcher(),
) {
    val observePeople = ObservePeopleUseCase(personRepository)
    val deletePerson = DeletePersonUseCase(personRepository)
    val registerPerson = RegisterPersonUseCase(personRepository, faceRecognitionRepository)
    val identifyPerson = IdentifyPersonUseCase(personRepository, faceRecognitionRepository, faceMatcher)
    val loadImageFromUrl = LoadImageFromUrlUseCase(imageRepository)
    val identifyPersonFromUrl = IdentifyPersonFromUrlUseCase(loadImageFromUrl, identifyPerson)
}
