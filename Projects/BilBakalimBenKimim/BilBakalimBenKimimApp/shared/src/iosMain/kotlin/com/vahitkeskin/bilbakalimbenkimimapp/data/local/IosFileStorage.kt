package com.vahitkeskin.bilbakalimbenkimimapp.data.local

import kotlinx.cinterop.ExperimentalForeignApi
import kotlinx.cinterop.addressOf
import kotlinx.cinterop.usePinned
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import platform.Foundation.NSData
import platform.Foundation.NSDocumentDirectory
import platform.Foundation.NSFileManager
import platform.Foundation.NSSearchPathForDirectoriesInDomains
import platform.Foundation.NSString
import platform.Foundation.NSUTF8StringEncoding
import platform.Foundation.NSUserDomainMask
import platform.Foundation.create
import platform.Foundation.dataWithContentsOfFile
import platform.Foundation.writeToFile
import platform.posix.memcpy

@OptIn(ExperimentalForeignApi::class)
class IosFileStorage : FileStorage {
    private val root: String by lazy {
        val documents = NSSearchPathForDirectoriesInDomains(
            NSDocumentDirectory,
            NSUserDomainMask,
            true,
        ).first() as String
        val path = "$documents/face_store"
        NSFileManager.defaultManager.createDirectoryAtPath(path, true, null, null)
        path
    }

    override suspend fun readText(fileName: String): String? = withContext(Dispatchers.Default) {
        val data = NSData.dataWithContentsOfFile("$root/$fileName") ?: return@withContext null
        NSString.create(data, NSUTF8StringEncoding)?.toString()
    }

    override suspend fun writeText(fileName: String, content: String) = withContext(Dispatchers.Default) {
        val nsString = NSString.create(string = content)
        nsString.writeToFile("$root/$fileName", true, NSUTF8StringEncoding, null)
        Unit
    }

    override suspend fun readBytes(fileName: String): ByteArray? = withContext(Dispatchers.Default) {
        val data = NSData.dataWithContentsOfFile("$root/$fileName") ?: return@withContext null
        data.toByteArray()
    }

    override suspend fun writeBytes(fileName: String, content: ByteArray) = withContext(Dispatchers.Default) {
        content.toNSData().writeToFile("$root/$fileName", true)
        Unit
    }

    override suspend fun delete(fileName: String) = withContext(Dispatchers.Default) {
        NSFileManager.defaultManager.removeItemAtPath("$root/$fileName", null)
        Unit
    }
}

@OptIn(ExperimentalForeignApi::class)
internal fun NSData.toByteArray(): ByteArray {
    val size = length.toInt()
    if (size == 0) return ByteArray(0)
    val output = ByteArray(size)
    output.usePinned { pinned ->
        memcpy(pinned.addressOf(0), bytes, length)
    }
    return output
}

@OptIn(ExperimentalForeignApi::class)
internal fun ByteArray.toNSData(): NSData {
    if (isEmpty()) return NSData()
    return usePinned { pinned ->
        NSData.create(bytes = pinned.addressOf(0), length = size.toULong())
    }
}
