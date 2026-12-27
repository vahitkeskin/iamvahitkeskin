package com.vahitkeskin.bilbakalimbenkimimapp.data.vision

import android.graphics.Bitmap
import android.graphics.BitmapFactory
import com.vahitkeskin.bilbakalimbenkimimapp.domain.model.DomainError
import java.io.ByteArrayOutputStream

class AndroidImageDecoder : ImageDecoder {
    override fun decode(bytes: ByteArray): RgbImage {
        val bitmap = BitmapFactory.decodeByteArray(bytes, 0, bytes.size)
            ?: throw DomainError.InvalidImage()
        val software = if (bitmap.config == Bitmap.Config.HARDWARE) {
            bitmap.copy(Bitmap.Config.ARGB_8888, false)
        } else {
            bitmap
        }
        val width = software.width
        val height = software.height
        val pixels = IntArray(width * height)
        software.getPixels(pixels, 0, width, 0, 0, width, height)
        if (software !== bitmap) software.recycle()
        bitmap.recycle()
        return RgbImage(width, height, pixels)
    }
}

class AndroidImageEncoder : ImageEncoder {
    override fun encodeJpeg(image: RgbImage, quality: Int): ByteArray {
        val bitmap = Bitmap.createBitmap(image.width, image.height, Bitmap.Config.ARGB_8888)
        bitmap.setPixels(image.argb, 0, image.width, 0, 0, image.width, image.height)
        val stream = ByteArrayOutputStream()
        bitmap.compress(Bitmap.CompressFormat.JPEG, quality, stream)
        bitmap.recycle()
        return stream.toByteArray()
    }
}
