package com.vahitkeskin.bilbakalimbenkimimapp.di

import com.vahitkeskin.bilbakalimbenkimimapp.data.local.FileStorage
import com.vahitkeskin.bilbakalimbenkimimapp.data.vision.FaceDetector
import com.vahitkeskin.bilbakalimbenkimimapp.data.vision.FaceEmbedder
import com.vahitkeskin.bilbakalimbenkimimapp.data.vision.ImageDecoder
import com.vahitkeskin.bilbakalimbenkimimapp.data.vision.ImageEncoder

expect fun createFileStorage(): FileStorage
expect fun createImageDecoder(): ImageDecoder
expect fun createImageEncoder(): ImageEncoder
expect fun createFaceDetector(): FaceDetector
expect fun createFaceEmbedder(): FaceEmbedder
