package com.vahitkeskin.bilbakalimbenkimimapp.data.local

import com.vahitkeskin.bilbakalimbenkimimapp.di.AndroidPlatformContext
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.io.File

class AndroidFileStorage : FileStorage {
    private val root: File
        get() = File(AndroidPlatformContext.applicationContext.filesDir, "face_store").apply { mkdirs() }

    override suspend fun readText(fileName: String): String? = withContext(Dispatchers.IO) {
        val file = File(root, fileName)
        if (file.exists()) file.readText() else null
    }

    override suspend fun writeText(fileName: String, content: String) = withContext(Dispatchers.IO) {
        File(root, fileName).writeText(content)
    }

    override suspend fun readBytes(fileName: String): ByteArray? = withContext(Dispatchers.IO) {
        val file = File(root, fileName)
        if (file.exists()) file.readBytes() else null
    }

    override suspend fun writeBytes(fileName: String, content: ByteArray) = withContext(Dispatchers.IO) {
        File(root, fileName).writeBytes(content)
    }

    override suspend fun delete(fileName: String) = withContext(Dispatchers.IO) {
        File(root, fileName).delete()
        Unit
    }
}
