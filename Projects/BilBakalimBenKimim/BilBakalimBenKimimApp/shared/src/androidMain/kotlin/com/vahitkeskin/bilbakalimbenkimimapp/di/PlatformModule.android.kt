package com.vahitkeskin.bilbakalimbenkimimapp.di

import com.vahitkeskin.bilbakalimbenkimimapp.data.local.AndroidFileStorage
import com.vahitkeskin.bilbakalimbenkimimapp.data.local.FileStorage
import com.vahitkeskin.bilbakalimbenkimimapp.data.vision.AndroidImageDecoder
import com.vahitkeskin.bilbakalimbenkimimapp.data.vision.AndroidImageEncoder
import com.vahitkeskin.bilbakalimbenkimimapp.data.vision.AndroidMobileFaceNetEmbedder
import com.vahitkeskin.bilbakalimbenkimimapp.data.vision.AndroidRetinaFaceDetector
import com.vahitkeskin.bilbakalimbenkimimapp.data.vision.FaceDetector
import com.vahitkeskin.bilbakalimbenkimimapp.data.vision.FaceEmbedder
import com.vahitkeskin.bilbakalimbenkimimapp.data.vision.ImageDecoder
import com.vahitkeskin.bilbakalimbenkimimapp.data.vision.ImageEncoder

actual fun createFileStorage(): FileStorage = AndroidFileStorage()
actual fun createImageDecoder(): ImageDecoder = AndroidImageDecoder()
actual fun createImageEncoder(): ImageEncoder = AndroidImageEncoder()
actual fun createFaceDetector(): FaceDetector = AndroidRetinaFaceDetector()
actual fun createFaceEmbedder(): FaceEmbedder = AndroidMobileFaceNetEmbedder()
