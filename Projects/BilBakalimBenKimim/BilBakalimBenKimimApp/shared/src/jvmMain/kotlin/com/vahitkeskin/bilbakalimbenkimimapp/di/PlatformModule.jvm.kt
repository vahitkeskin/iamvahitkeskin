package com.vahitkeskin.bilbakalimbenkimimapp.di

import com.vahitkeskin.bilbakalimbenkimimapp.data.local.FileStorage
import com.vahitkeskin.bilbakalimbenkimimapp.data.local.JvmFileStorage
import com.vahitkeskin.bilbakalimbenkimimapp.data.vision.FaceDetector
import com.vahitkeskin.bilbakalimbenkimimapp.data.vision.FaceEmbedder
import com.vahitkeskin.bilbakalimbenkimimapp.data.vision.ImageDecoder
import com.vahitkeskin.bilbakalimbenkimimapp.data.vision.ImageEncoder
import com.vahitkeskin.bilbakalimbenkimimapp.data.vision.JvmImageDecoder
import com.vahitkeskin.bilbakalimbenkimimapp.data.vision.JvmImageEncoder
import com.vahitkeskin.bilbakalimbenkimimapp.data.vision.JvmMobileFaceNetEmbedder
import com.vahitkeskin.bilbakalimbenkimimapp.data.vision.JvmRetinaFaceDetector

actual fun createFileStorage(): FileStorage = JvmFileStorage()
actual fun createImageDecoder(): ImageDecoder = JvmImageDecoder()
actual fun createImageEncoder(): ImageEncoder = JvmImageEncoder()
actual fun createFaceDetector(): FaceDetector = JvmRetinaFaceDetector()
actual fun createFaceEmbedder(): FaceEmbedder = JvmMobileFaceNetEmbedder()
