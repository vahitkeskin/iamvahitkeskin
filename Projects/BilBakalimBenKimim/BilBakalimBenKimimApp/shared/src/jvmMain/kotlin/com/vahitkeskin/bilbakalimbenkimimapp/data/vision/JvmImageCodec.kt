package com.vahitkeskin.bilbakalimbenkimimapp.data.vision

import com.vahitkeskin.bilbakalimbenkimimapp.domain.model.DomainError
import java.awt.image.BufferedImage
import java.io.ByteArrayInputStream
import java.io.ByteArrayOutputStream
import javax.imageio.ImageIO

class JvmImageDecoder : ImageDecoder {
    override fun decode(bytes: ByteArray): RgbImage {
        val buffered = ImageIO.read(ByteArrayInputStream(bytes)) ?: throw DomainError.InvalidImage()
        val width = buffered.width
        val height = buffered.height
        val pixels = IntArray(width * height)
        buffered.getRGB(0, 0, width, height, pixels, 0, width)
        return RgbImage(width, height, pixels)
    }
}

class JvmImageEncoder : ImageEncoder {
    override fun encodeJpeg(image: RgbImage, quality: Int): ByteArray {
        val buffered = BufferedImage(image.width, image.height, BufferedImage.TYPE_INT_RGB)
        buffered.setRGB(0, 0, image.width, image.height, image.argb, 0, image.width)
        val stream = ByteArrayOutputStream()
        ImageIO.write(buffered, "jpg", stream)
        return stream.toByteArray()
    }
}
