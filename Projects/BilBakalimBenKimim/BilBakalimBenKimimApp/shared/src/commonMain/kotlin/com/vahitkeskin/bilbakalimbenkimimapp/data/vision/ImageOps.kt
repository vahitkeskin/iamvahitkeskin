package com.vahitkeskin.bilbakalimbenkimimapp.data.vision

import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt

object ImageOps {
    fun resize(image: RgbImage, targetWidth: Int, targetHeight: Int): RgbImage {
        if (image.width == targetWidth && image.height == targetHeight) return image
        val output = IntArray(targetWidth * targetHeight)
        val xRatio = image.width.toFloat() / targetWidth
        val yRatio = image.height.toFloat() / targetHeight
        for (y in 0 until targetHeight) {
            val srcY = ((y + 0.5f) * yRatio - 0.5f).coerceIn(0f, (image.height - 1).toFloat())
            val y0 = srcY.toInt()
            val y1 = min(y0 + 1, image.height - 1)
            val fy = srcY - y0
            for (x in 0 until targetWidth) {
                val srcX = ((x + 0.5f) * xRatio - 0.5f).coerceIn(0f, (image.width - 1).toFloat())
                val x0 = srcX.toInt()
                val x1 = min(x0 + 1, image.width - 1)
                val fx = srcX - x0
                val c00 = image.pixel(x0, y0)
                val c10 = image.pixel(x1, y0)
                val c01 = image.pixel(x0, y1)
                val c11 = image.pixel(x1, y1)
                output[y * targetWidth + x] = bilinear(c00, c10, c01, c11, fx, fy)
            }
        }
        return RgbImage(targetWidth, targetHeight, output)
    }

    fun crop(
        image: RgbImage,
        left: Float,
        top: Float,
        right: Float,
        bottom: Float,
    ): RgbImage {
        val x0 = left.roundToInt().coerceIn(0, image.width - 1)
        val y0 = top.roundToInt().coerceIn(0, image.height - 1)
        val x1 = right.roundToInt().coerceIn(x0 + 1, image.width)
        val y1 = bottom.roundToInt().coerceIn(y0 + 1, image.height)
        val width = x1 - x0
        val height = y1 - y0
        val output = IntArray(width * height)
        for (y in 0 until height) {
            for (x in 0 until width) {
                output[y * width + x] = image.pixel(x0 + x, y0 + y)
            }
        }
        return RgbImage(width, height, output)
    }

    fun sample(image: RgbImage, x: Float, y: Float): Int {
        val sx = x.coerceIn(0f, (image.width - 1).toFloat())
        val sy = y.coerceIn(0f, (image.height - 1).toFloat())
        val x0 = sx.toInt()
        val y0 = sy.toInt()
        val x1 = min(x0 + 1, image.width - 1)
        val y1 = min(y0 + 1, image.height - 1)
        return bilinear(
            image.pixel(x0, y0),
            image.pixel(x1, y0),
            image.pixel(x0, y1),
            image.pixel(x1, y1),
            sx - x0,
            sy - y0,
        )
    }

    private fun bilinear(c00: Int, c10: Int, c01: Int, c11: Int, fx: Float, fy: Float): Int {
        fun channel(shift: Int): Int {
            val v00 = (c00 shr shift) and 0xFF
            val v10 = (c10 shr shift) and 0xFF
            val v01 = (c01 shr shift) and 0xFF
            val v11 = (c11 shr shift) and 0xFF
            val top = v00 + (v10 - v00) * fx
            val bottom = v01 + (v11 - v01) * fx
            return (top + (bottom - top) * fy).roundToInt().coerceIn(0, 255)
        }
        val a = channel(24)
        val r = channel(16)
        val g = channel(8)
        val b = channel(0)
        return (a shl 24) or (r shl 16) or (g shl 8) or b
    }

    fun expandBox(
        left: Float,
        top: Float,
        right: Float,
        bottom: Float,
        imageWidth: Int,
        imageHeight: Int,
        paddingRatio: Float = 0.25f,
    ): FloatArray {
        val width = max(1f, right - left)
        val height = max(1f, bottom - top)
        val padX = width * paddingRatio
        val padY = height * paddingRatio
        return floatArrayOf(
            (left - padX).coerceAtLeast(0f),
            (top - padY).coerceAtLeast(0f),
            (right + padX).coerceAtMost(imageWidth.toFloat()),
            (bottom + padY).coerceAtMost(imageHeight.toFloat()),
        )
    }
}
