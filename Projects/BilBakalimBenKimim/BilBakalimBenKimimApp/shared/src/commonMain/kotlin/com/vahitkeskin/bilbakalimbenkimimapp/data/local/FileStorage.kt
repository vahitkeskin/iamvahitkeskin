package com.vahitkeskin.bilbakalimbenkimimapp.data.local

interface FileStorage {
    suspend fun readText(fileName: String): String?
    suspend fun writeText(fileName: String, content: String)
    suspend fun readBytes(fileName: String): ByteArray?
    suspend fun writeBytes(fileName: String, content: ByteArray)
    suspend fun delete(fileName: String)
}
