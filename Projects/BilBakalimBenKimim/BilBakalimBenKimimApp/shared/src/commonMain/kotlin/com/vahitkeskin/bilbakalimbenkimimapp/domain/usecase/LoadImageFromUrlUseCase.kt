package com.vahitkeskin.bilbakalimbenkimimapp.domain.usecase

import com.vahitkeskin.bilbakalimbenkimimapp.domain.model.DomainError
import com.vahitkeskin.bilbakalimbenkimimapp.domain.model.EncodedImage
import com.vahitkeskin.bilbakalimbenkimimapp.domain.repository.ImageRepository

class LoadImageFromUrlUseCase(
    private val imageRepository: ImageRepository,
) {
    suspend operator fun invoke(url: String): EncodedImage {
        val normalized = url.trim()
        val isHttp = normalized.startsWith("https://", ignoreCase = true) ||
            normalized.startsWith("http://", ignoreCase = true)
        if (!isHttp || normalized.length < 10) {
            throw DomainError.InvalidUrl()
        }
        return imageRepository.download(normalized)
    }
}
