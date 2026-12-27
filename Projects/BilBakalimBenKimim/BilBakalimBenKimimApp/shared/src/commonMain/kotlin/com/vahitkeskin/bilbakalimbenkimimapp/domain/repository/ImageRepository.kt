package com.vahitkeskin.bilbakalimbenkimimapp.domain.repository

import com.vahitkeskin.bilbakalimbenkimimapp.domain.model.EncodedImage

interface ImageRepository {
    suspend fun download(url: String): EncodedImage
}
