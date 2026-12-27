package com.vahitkeskin.bilbakalimbenkimimapp.di

import com.vahitkeskin.bilbakalimbenkimimapp.data.local.FileStorage
import com.vahitkeskin.bilbakalimbenkimimapp.data.local.IosFileStorage
import com.vahitkeskin.bilbakalimbenkimimapp.data.vision.FaceDetector
import com.vahitkeskin.bilbakalimbenkimimapp.data.vision.FaceEmbedder
import com.vahitkeskin.bilbakalimbenkimimapp.data.vision.ImageDecoder
import com.vahitkeskin.bilbakalimbenkimimapp.data.vision.ImageEncoder
import com.vahitkeskin.bilbakalimbenkimimapp.data.vision.IosAppearanceFaceEmbedder
import com.vahitkeskin.bilbakalimbenkimimapp.data.vision.IosImageDecoder
import com.vahitkeskin.bilbakalimbenkimimapp.data.vision.IosImageEncoder
import com.vahitkeskin.bilbakalimbenkimimapp.data.vision.IosVisionFaceDetector

actual fun createFileStorage(): FileStorage = IosFileStorage()
actual fun createImageDecoder(): ImageDecoder = IosImageDecoder()
actual fun createImageEncoder(): ImageEncoder = IosImageEncoder()
actual fun createFaceDetector(): FaceDetector = IosVisionFaceDetector()
actual fun createFaceEmbedder(): FaceEmbedder = IosAppearanceFaceEmbedder()
