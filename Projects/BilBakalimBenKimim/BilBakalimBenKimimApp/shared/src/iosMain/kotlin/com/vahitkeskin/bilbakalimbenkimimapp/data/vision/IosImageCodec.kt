package com.vahitkeskin.bilbakalimbenkimimapp.data.vision

import com.vahitkeskin.bilbakalimbenkimimapp.data.local.toByteArray
import com.vahitkeskin.bilbakalimbenkimimapp.data.local.toNSData
import com.vahitkeskin.bilbakalimbenkimimapp.domain.model.DomainError
import kotlinx.cinterop.ExperimentalForeignApi
import kotlinx.cinterop.addressOf
import kotlinx.cinterop.useContents
import kotlinx.cinterop.usePinned
import platform.CoreGraphics.CGBitmapContextCreate
import platform.CoreGraphics.CGColorSpaceCreateDeviceRGB
import platform.CoreGraphics.CGContextDrawImage
import platform.CoreGraphics.CGImageAlphaInfo
import platform.CoreGraphics.CGRectMake
import platform.UIKit.UIImage
import platform.UIKit.UIImageJPEGRepresentation

@OptIn(ExperimentalForeignApi::class)
class IosImageDecoder : ImageDecoder {
    override fun decode(bytes: ByteArray): RgbImage {
        val image = UIImage.imageWithData(bytes.toNSData()) ?: throw DomainError.InvalidImage()
        val cgImage = image.CGImage ?: throw DomainError.InvalidImage()
        val width = image.size.useContents { this.width }.toInt().coerceAtLeast(1)
        val height = image.size.useContents { this.height }.toInt().coerceAtLeast(1)
        val pixels = IntArray(width * height)
        pixels.usePinned { pinned ->
            val context = CGBitmapContextCreate(
                data = pinned.addressOf(0),
                width = width.toULong(),
                height = height.toULong(),
                bitsPerComponent = 8u,
                bytesPerRow = (width * 4).toULong(),
                space = CGColorSpaceCreateDeviceRGB(),
                bitmapInfo = CGImageAlphaInfo.kCGImageAlphaPremultipliedLast.value,
            ) ?: throw DomainError.InvalidImage()
            CGContextDrawImage(context, CGRectMake(0.0, 0.0, width.toDouble(), height.toDouble()), cgImage)
        }
        val argb = IntArray(width * height)
        for (index in pixels.indices) {
            val rgba = pixels[index]
            val r = rgba and 0xFF
            val g = (rgba shr 8) and 0xFF
            val b = (rgba shr 16) and 0xFF
            val a = (rgba shr 24) and 0xFF
            argb[index] = (a shl 24) or (r shl 16) or (g shl 8) or b
        }
        return RgbImage(width, height, argb)
    }
}

@OptIn(ExperimentalForeignApi::class)
class IosImageEncoder : ImageEncoder {
    override fun encodeJpeg(image: RgbImage, quality: Int): ByteArray {
        val uiImage = rgbToUiImage(image) ?: throw DomainError.InvalidImage()
        val data = UIImageJPEGRepresentation(uiImage, quality / 100.0) ?: throw DomainError.InvalidImage()
        return data.toByteArray()
    }

    private fun rgbToUiImage(image: RgbImage): UIImage? {
        val rgba = ByteArray(image.width * image.height * 4)
        for (index in image.argb.indices) {
            val pixel = image.argb[index]
            val offset = index * 4
            rgba[offset] = ((pixel shr 16) and 0xFF).toByte()
            rgba[offset + 1] = ((pixel shr 8) and 0xFF).toByte()
            rgba[offset + 2] = (pixel and 0xFF).toByte()
            rgba[offset + 3] = ((pixel shr 24) and 0xFF).toByte()
        }
        return rgba.usePinned { pinned ->
            val context = CGBitmapContextCreate(
                data = pinned.addressOf(0),
                width = image.width.toULong(),
                height = image.height.toULong(),
                bitsPerComponent = 8u,
                bytesPerRow = (image.width * 4).toULong(),
                space = CGColorSpaceCreateDeviceRGB(),
                bitmapInfo = CGImageAlphaInfo.kCGImageAlphaPremultipliedLast.value,
            ) ?: return null
            val cgImage = platform.CoreGraphics.CGBitmapContextCreateImage(context) ?: return null
            UIImage.imageWithCGImage(cgImage)
        }
    }
}
