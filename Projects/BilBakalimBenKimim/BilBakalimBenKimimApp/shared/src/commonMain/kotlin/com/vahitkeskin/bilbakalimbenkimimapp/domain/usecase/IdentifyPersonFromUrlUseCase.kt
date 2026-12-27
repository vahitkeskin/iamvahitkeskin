package com.vahitkeskin.bilbakalimbenkimimapp.domain.usecase

import com.vahitkeskin.bilbakalimbenkimimapp.domain.model.IdentificationResult

class IdentifyPersonFromUrlUseCase(
    private val loadImageFromUrl: LoadImageFromUrlUseCase,
    private val identifyPerson: IdentifyPersonUseCase,
) {
    suspend operator fun invoke(url: String): IdentificationResult {
        val image = loadImageFromUrl(url)
        return identifyPerson(image)
    }
}
