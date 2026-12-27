package com.vahitkeskin.bilbakalimbenkimimapp.data.vision

import com.vahitkeskin.bilbakalimbenkimimapp.domain.model.DetectedFace
import com.vahitkeskin.bilbakalimbenkimimapp.domain.model.FaceLandmarks
import kotlin.math.atan2
import kotlin.math.cos
import kotlin.math.sin

class FaceAligner(
    private val outputSize: Int = 112,
) {
    fun align(image: RgbImage, face: RawDetectedFace): RgbImage {
        val landmarks = face.landmarks
        return if (landmarks != null) {
            alignByEyes(image, landmarks)
        } else {
            cropAndResize(image, face)
        }
    }

    fun align(image: RgbImage, face: DetectedFace): RgbImage {
        return align(
            image,
            RawDetectedFace(
                left = face.boundingBox.left,
                top = face.boundingBox.top,
                right = face.boundingBox.right,
                bottom = face.boundingBox.bottom,
                score = face.score,
                landmarks = face.landmarks,
            ),
        )
    }

    private fun cropAndResize(image: RgbImage, face: RawDetectedFace): RgbImage {
        val box = ImageOps.expandBox(
            face.left,
            face.top,
            face.right,
            face.bottom,
            image.width,
            image.height,
        )
        val cropped = ImageOps.crop(image, box[0], box[1], box[2], box[3])
        return ImageOps.resize(cropped, outputSize, outputSize)
    }

    private fun alignByEyes(image: RgbImage, landmarks: FaceLandmarks): RgbImage {
        val leftEyeX = landmarks.leftEyeX
        val leftEyeY = landmarks.leftEyeY
        val rightEyeX = landmarks.rightEyeX
        val rightEyeY = landmarks.rightEyeY
        val dx = rightEyeX - leftEyeX
        val dy = rightEyeY - leftEyeY
        val angle = atan2(dy, dx)
        val eyeDistance = kotlin.math.sqrt(dx * dx + dy * dy).coerceAtLeast(1f)
        val desiredDistance = outputSize * 0.35f
        val scale = desiredDistance / eyeDistance
        val centerX = (leftEyeX + rightEyeX) / 2f
        val centerY = (leftEyeY + rightEyeY) / 2f
        val destCenterX = outputSize / 2f
        val destCenterY = outputSize * 0.42f
        val cosA = cos(angle)
        val sinA = sin(angle)
        val output = IntArray(outputSize * outputSize)
        for (y in 0 until outputSize) {
            for (x in 0 until outputSize) {
                val dxDest = (x - destCenterX) / scale
                val dyDest = (y - destCenterY) / scale
                val srcX = cosA * dxDest + sinA * dyDest + centerX
                val srcY = -sinA * dxDest + cosA * dyDest + centerY
                output[y * outputSize + x] = ImageOps.sample(image, srcX, srcY)
            }
        }
        return RgbImage(outputSize, outputSize, output)
    }
}

data class RawDetectedFace(
    val left: Float,
    val top: Float,
    val right: Float,
    val bottom: Float,
    val score: Float,
    val landmarks: FaceLandmarks?,
)
