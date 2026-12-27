package com.vahitkeskin.bilbakalimbenkimimapp.data.remote

import com.vahitkeskin.bilbakalimbenkimimapp.domain.model.DomainError
import io.ktor.client.HttpClient
import io.ktor.client.request.get
import io.ktor.client.statement.readRawBytes
import io.ktor.http.isSuccess

class RemoteImageDataSource(
    private val httpClient: HttpClient,
) {
    suspend fun download(url: String): ByteArray {
        val response = httpClient.get(url)
        if (!response.status.isSuccess()) {
            throw DomainError.ImageDownloadFailed()
        }
        val bytes = response.readRawBytes()
        if (bytes.isEmpty()) throw DomainError.ImageDownloadFailed()
        return bytes
    }
}
