package com.vahitkeskin.bilbakalimbenkimimapp.data.vision

import com.vahitkeskin.bilbakalimbenkimimapp.domain.model.FaceLandmarks
import kotlin.math.ceil
import kotlin.math.exp
import kotlin.math.max
import kotlin.math.min

class RetinaFaceDecoder(
    private val scoreThreshold: Float = 0.9f,
    private val confidenceThreshold: Float = 0.02f,
    private val nmsThreshold: Float = 0.4f,
    private val topK: Int = 5000,
    private val keepTopK: Int = 750,
) {
    fun decode(
        bboxRegressions: FloatArray,
        classifications: FloatArray,
        landmarkRegressions: FloatArray,
        detectorHeight: Int,
        detectorWidth: Int,
        originalHeight: Int,
        originalWidth: Int,
    ): List<RawDetectedFace> {
        val priors = makePriors(detectorHeight, detectorWidth)
        val anchorCount = priors.size / 4
        val boxes = FloatArray(anchorCount * 4)
        val landmarks = FloatArray(anchorCount * 10)
        val scores = FloatArray(anchorCount)

        for (index in 0 until anchorCount) {
            val priorOffset = index * 4
            val cx = priors[priorOffset]
            val cy = priors[priorOffset + 1]
            val pw = priors[priorOffset + 2]
            val ph = priors[priorOffset + 3]
            val boxOffset = index * 4
            val decodedCx = cx + bboxRegressions[boxOffset] * 0.1f * pw
            val decodedCy = cy + bboxRegressions[boxOffset + 1] * 0.1f * ph
            val decodedW = pw * exp(bboxRegressions[boxOffset + 2] * 0.2f)
            val decodedH = ph * exp(bboxRegressions[boxOffset + 3] * 0.2f)
            boxes[boxOffset] = (decodedCx - decodedW / 2f) * detectorWidth
            boxes[boxOffset + 1] = (decodedCy - decodedH / 2f) * detectorHeight
            boxes[boxOffset + 2] = (decodedCx + decodedW / 2f) * detectorWidth
            boxes[boxOffset + 3] = (decodedCy + decodedH / 2f) * detectorHeight

            val landmarkOffset = index * 10
            for (point in 0 until 5) {
                landmarks[landmarkOffset + point * 2] =
                    (cx + landmarkRegressions[landmarkOffset + point * 2] * 0.1f * pw) * detectorWidth
                landmarks[landmarkOffset + point * 2 + 1] =
                    (cy + landmarkRegressions[landmarkOffset + point * 2 + 1] * 0.1f * ph) * detectorHeight
            }
            scores[index] = classifications[index * 2 + 1]
        }

        val order = scores.indices
            .filter { scores[it] >= confidenceThreshold }
            .sortedByDescending { scores[it] }
            .take(topK)

        val kept = nms(order, boxes, scores)
            .take(keepTopK)
            .filter { scores[it] >= scoreThreshold }

        val scaleX = originalWidth.toFloat() / detectorWidth
        val scaleY = originalHeight.toFloat() / detectorHeight
        return kept.map { index ->
            val boxOffset = index * 4
            val landmarkOffset = index * 10
            RawDetectedFace(
                left = boxes[boxOffset] * scaleX,
                top = boxes[boxOffset + 1] * scaleY,
                right = boxes[boxOffset + 2] * scaleX,
                bottom = boxes[boxOffset + 3] * scaleY,
                score = scores[index],
                landmarks = FaceLandmarks(
                    leftEyeX = landmarks[landmarkOffset] * scaleX,
                    leftEyeY = landmarks[landmarkOffset + 1] * scaleY,
                    rightEyeX = landmarks[landmarkOffset + 2] * scaleX,
                    rightEyeY = landmarks[landmarkOffset + 3] * scaleY,
                    noseX = landmarks[landmarkOffset + 4] * scaleX,
                    noseY = landmarks[landmarkOffset + 5] * scaleY,
                    leftMouthX = landmarks[landmarkOffset + 6] * scaleX,
                    leftMouthY = landmarks[landmarkOffset + 7] * scaleY,
                    rightMouthX = landmarks[landmarkOffset + 8] * scaleX,
                    rightMouthY = landmarks[landmarkOffset + 9] * scaleY,
                ),
            )
        }
    }

    fun makePriors(imageHeight: Int, imageWidth: Int): FloatArray {
        val steps = intArrayOf(8, 16, 32)
        val minSizes = arrayOf(
            intArrayOf(16, 32),
            intArrayOf(64, 128),
            intArrayOf(256, 512),
        )
        val anchors = ArrayList<Float>(16800 * 4)
        for (k in steps.indices) {
            val featureH = ceil(imageHeight / steps[k].toFloat()).toInt()
            val featureW = ceil(imageWidth / steps[k].toFloat()).toInt()
            for (i in 0 until featureH) {
                for (j in 0 until featureW) {
                    for (minSize in minSizes[k]) {
                        val sKx = minSize / imageWidth.toFloat()
                        val sKy = minSize / imageHeight.toFloat()
                        val cx = (j + 0.5f) * steps[k] / imageWidth
                        val cy = (i + 0.5f) * steps[k] / imageHeight
                        anchors += cx
                        anchors += cy
                        anchors += sKx
                        anchors += sKy
                    }
                }
            }
        }
        return anchors.toFloatArray()
    }

    private fun nms(order: List<Int>, boxes: FloatArray, scores: FloatArray): List<Int> {
        val remaining = order.toMutableList()
        val kept = mutableListOf<Int>()
        while (remaining.isNotEmpty()) {
            val current = remaining.removeAt(0)
            kept += current
            remaining.removeAll { candidate ->
                iou(boxes, current, candidate) > nmsThreshold
            }
        }
        return kept.sortedByDescending { scores[it] }
    }

    private fun iou(boxes: FloatArray, leftIndex: Int, rightIndex: Int): Float {
        val a = leftIndex * 4
        val b = rightIndex * 4
        val x1 = max(boxes[a], boxes[b])
        val y1 = max(boxes[a + 1], boxes[b + 1])
        val x2 = min(boxes[a + 2], boxes[b + 2])
        val y2 = min(boxes[a + 3], boxes[b + 3])
        val intersection = max(0f, x2 - x1) * max(0f, y2 - y1)
        val areaA = max(0f, boxes[a + 2] - boxes[a]) * max(0f, boxes[a + 3] - boxes[a + 1])
        val areaB = max(0f, boxes[b + 2] - boxes[b]) * max(0f, boxes[b + 3] - boxes[b + 1])
        val union = areaA + areaB - intersection
        return if (union <= 0f) 0f else intersection / union
    }
}
