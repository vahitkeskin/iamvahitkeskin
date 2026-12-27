package com.vahitkeskin.bilbakalimbenkimimapp.data.vision

import com.vahitkeskin.bilbakalimbenkimimapp.data.local.toNSData
import com.vahitkeskin.bilbakalimbenkimimapp.domain.model.FaceLandmarks
import com.vahitkeskin.bilbakalimbenkimimapp.domain.model.FaceRecognitionDefaults
import kotlinx.cinterop.ExperimentalForeignApi
import kotlinx.cinterop.get
import kotlinx.cinterop.useContents
import platform.UIKit.UIImage
import platform.Vision.VNDetectFaceLandmarksRequest
import platform.Vision.VNFaceLandmarkRegion2D
import platform.Vision.VNFaceObservation
import platform.Vision.VNImageRequestHandler

@OptIn(ExperimentalForeignApi::class)
class IosVisionFaceDetector(
    private val imageEncoder: ImageEncoder = IosImageEncoder(),
) : FaceDetector {
    override suspend fun detect(image: RgbImage): List<RawDetectedFace> {
        val jpeg = imageEncoder.encodeJpeg(image)
        val uiImage = UIImage.imageWithData(jpeg.toNSData()) ?: return emptyList()
        val cgImage = uiImage.CGImage ?: return emptyList()
        val request = VNDetectFaceLandmarksRequest()
        val handler = VNImageRequestHandler(cgImage, options = emptyMap<Any?, Any>())
        handler.performRequests(listOf(request), null)
        val observations = request.results?.mapNotNull { it as? VNFaceObservation }.orEmpty()
        return observations.map { observation ->
            val box = observation.boundingBox.useContents {
                val left = origin.x.toFloat() * image.width
                val width = size.width.toFloat() * image.width
                val height = size.height.toFloat() * image.height
                val top = (1.0 - origin.y - size.height).toFloat() * image.height
                floatArrayOf(left, top, left + width, top + height)
            }
            RawDetectedFace(
                left = box[0],
                top = box[1],
                right = box[2],
                bottom = box[3],
                score = observation.confidence,
                landmarks = observation.toLandmarks(image.width, image.height, box),
            )
        }
    }
}

class IosAppearanceFaceEmbedder : FaceEmbedder {
    override val modelId: String = FaceRecognitionDefaults.APPEARANCE_MODEL_ID
    private val embedder = AppearanceFaceEmbedder()

    override suspend fun embed(alignedFace: RgbImage): FloatArray = embedder.embed(alignedFace).values
}

@OptIn(ExperimentalForeignApi::class)
private fun VNFaceObservation.toLandmarks(
    imageWidth: Int,
    imageHeight: Int,
    box: FloatArray,
): FaceLandmarks? {
    val landmarks = landmarks ?: return null
    val leftEye = landmarks.leftEye.centerInImage(imageWidth, imageHeight, box) ?: return null
    val rightEye = landmarks.rightEye.centerInImage(imageWidth, imageHeight, box) ?: return null
    val nose = landmarks.nose.centerInImage(imageWidth, imageHeight, box) ?: return null
    val mouth = landmarks.outerLips ?: landmarks.innerLips
    val mouthPoints = mouth.pointsInImage(imageWidth, imageHeight, box)
    val leftMouth = mouthPoints.minByOrNull { it.first } ?: (nose.first - 8f to nose.second + 12f)
    val rightMouth = mouthPoints.maxByOrNull { it.first } ?: (nose.first + 8f to nose.second + 12f)
    return FaceLandmarks(
        leftEyeX = leftEye.first,
        leftEyeY = leftEye.second,
        rightEyeX = rightEye.first,
        rightEyeY = rightEye.second,
        noseX = nose.first,
        noseY = nose.second,
        leftMouthX = leftMouth.first,
        leftMouthY = leftMouth.second,
        rightMouthX = rightMouth.first,
        rightMouthY = rightMouth.second,
    )
}

@OptIn(ExperimentalForeignApi::class)
private fun VNFaceLandmarkRegion2D?.centerInImage(
    imageWidth: Int,
    imageHeight: Int,
    box: FloatArray,
): Pair<Float, Float>? {
    val points = pointsInImage(imageWidth, imageHeight, box)
    if (points.isEmpty()) return null
    val x = points.map { it.first }.average().toFloat()
    val y = points.map { it.second }.average().toFloat()
    return x to y
}

@OptIn(ExperimentalForeignApi::class)
private fun VNFaceLandmarkRegion2D?.pointsInImage(
    imageWidth: Int,
    imageHeight: Int,
    box: FloatArray,
): List<Pair<Float, Float>> {
    val region = this ?: return emptyList()
    val count = region.pointCount.toInt()
    if (count <= 0) return emptyList()
    val points = region.normalizedPoints ?: return emptyList()
    val boxWidth = box[2] - box[0]
    val boxHeight = box[3] - box[1]
    return (0 until count).map { index ->
        val point = points[index]
        val x = box[0] + point.x.toFloat() * boxWidth
        val y = box[1] + (1f - point.y.toFloat()) * boxHeight
        x.coerceIn(0f, imageWidth.toFloat()) to y.coerceIn(0f, imageHeight.toFloat())
    }
}
