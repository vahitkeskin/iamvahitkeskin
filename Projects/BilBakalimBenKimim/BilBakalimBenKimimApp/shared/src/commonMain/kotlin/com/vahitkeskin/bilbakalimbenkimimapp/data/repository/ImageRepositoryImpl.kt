package com.vahitkeskin.bilbakalimbenkimimapp.data.repository

import com.vahitkeskin.bilbakalimbenkimimapp.data.remote.RemoteImageDataSource
import com.vahitkeskin.bilbakalimbenkimimapp.domain.model.DomainError
import com.vahitkeskin.bilbakalimbenkimimapp.domain.model.EncodedImage
import com.vahitkeskin.bilbakalimbenkimimapp.domain.repository.ImageRepository

class ImageRepositoryImpl(
    private val remoteImageDataSource: RemoteImageDataSource,
) : ImageRepository {
    override suspend fun download(url: String): EncodedImage {
        return try {
            EncodedImage(remoteImageDataSource.download(url))
        } catch (error: DomainError) {
            throw error
        } catch (_: Throwable) {
            throw DomainError.ImageDownloadFailed()
        }
    }
}
