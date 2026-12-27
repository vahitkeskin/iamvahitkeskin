package com.vahitkeskin.bilbakalimbenkimimapp.data.vision

data class RgbImage(
    val width: Int,
    val height: Int,
    val argb: IntArray,
) {
    init {
        require(width > 0 && height > 0) { "Görsel boyutu geçersiz." }
        require(argb.size == width * height) { "Piksel sayısı boyutla uyuşmuyor." }
    }

    fun pixel(x: Int, y: Int): Int = argb[y * width + x]

    fun red(pixel: Int): Int = (pixel shr 16) and 0xFF
    fun green(pixel: Int): Int = (pixel shr 8) and 0xFF
    fun blue(pixel: Int): Int = pixel and 0xFF

    override fun equals(other: Any?): Boolean {
        if (this === other) return true
        if (other == null || this::class != other::class) return false
        other as RgbImage
        return width == other.width && height == other.height && argb.contentEquals(other.argb)
    }

    override fun hashCode(): Int {
        var result = width
        result = 31 * result + height
        result = 31 * result + argb.contentHashCode()
        return result
    }
}

interface ImageDecoder {
    fun decode(bytes: ByteArray): RgbImage
}

interface ImageEncoder {
    fun encodeJpeg(image: RgbImage, quality: Int = 90): ByteArray
}
