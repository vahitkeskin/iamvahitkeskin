package com.vahitkeskin.bilbakalimbenkimimapp.data.vision

import com.vahitkeskin.bilbakalimbenkimimapp.di.AndroidPlatformContext
import com.vahitkeskin.bilbakalimbenkimimapp.domain.model.FaceRecognitionDefaults
import org.tensorflow.lite.Interpreter
import java.nio.ByteBuffer
import java.nio.ByteOrder

class AndroidRetinaFaceDetector : FaceDetector {
    private val interpreter: Interpreter by lazy { Interpreter(loadModel("models/face_detector.tflite")) }
    private val decoder = RetinaFaceDecoder()

    override suspend fun detect(image: RgbImage): List<RawDetectedFace> {
        val resized = ImageOps.resize(image, 640, 640)
        val input = ByteBuffer.allocateDirect(1 * 640 * 640 * 3 * 4).order(ByteOrder.nativeOrder())
        for (y in 0 until 640) {
            for (x in 0 until 640) {
                val pixel = resized.pixel(x, y)
                input.putFloat(resized.red(pixel) / 255f)
                input.putFloat(resized.green(pixel) / 255f)
                input.putFloat(resized.blue(pixel) / 255f)
            }
        }
        input.rewind()

        val boxes = Array(1) { Array(16800) { FloatArray(4) } }
        val scores = Array(1) { Array(16800) { FloatArray(2) } }
        val landmarks = Array(1) { Array(16800) { FloatArray(10) } }
        val outputs = hashMapOf<Int, Any>(
            outputIndex("bbox_regressions", 0) to boxes,
            outputIndex("classifications", 1) to scores,
            outputIndex("landmark_regressions", 2) to landmarks,
        )
        interpreter.runForMultipleInputsOutputs(arrayOf(input), outputs)

        return decoder.decode(
            bboxRegressions = flatten3(boxes),
            classifications = flatten3(scores),
            landmarkRegressions = flatten3(landmarks),
            detectorHeight = 640,
            detectorWidth = 640,
            originalHeight = image.height,
            originalWidth = image.width,
        )
    }

    private fun outputIndex(name: String, fallback: Int): Int {
        return try {
            interpreter.getOutputIndex(name)
        } catch (_: Throwable) {
            fallback
        }
    }
}

class AndroidMobileFaceNetEmbedder : FaceEmbedder {
    override val modelId: String = FaceRecognitionDefaults.MOBILE_FACENET_MODEL_ID
    private val interpreter: Interpreter by lazy { Interpreter(loadModel("models/face_recognizer.tflite")) }

    override suspend fun embed(alignedFace: RgbImage): FloatArray {
        val resized = ImageOps.resize(alignedFace, 112, 112)
        val input = nchwBuffer(resized)
        val copy = nchwBuffer(resized)
        val output = Array(2) { FloatArray(128) }
        interpreter.runForMultipleInputsOutputs(arrayOf(input, copy), mapOf(0 to output))
        return output[0]
    }

    private fun nchwBuffer(image: RgbImage): ByteBuffer {
        val buffer = ByteBuffer.allocateDirect(1 * 3 * 112 * 112 * 4).order(ByteOrder.nativeOrder())
        val channels = arrayOf(
            { pixel: Int -> image.red(pixel) / 255f },
            { pixel: Int -> image.green(pixel) / 255f },
            { pixel: Int -> image.blue(pixel) / 255f },
        )
        for (channel in channels) {
            for (y in 0 until 112) {
                for (x in 0 until 112) {
                    buffer.putFloat(channel(image.pixel(x, y)))
                }
            }
        }
        buffer.rewind()
        return buffer
    }
}

private fun loadModel(assetPath: String): ByteBuffer {
    val bytes = AndroidPlatformContext.applicationContext.assets.open(assetPath).use { it.readBytes() }
    return ByteBuffer.allocateDirect(bytes.size).order(ByteOrder.nativeOrder()).apply {
        put(bytes)
        rewind()
    }
}

private fun flatten3(values: Array<Array<FloatArray>>): FloatArray {
    val first = values[0]
    val output = FloatArray(first.size * first[0].size)
    var cursor = 0
    for (row in first) {
        for (value in row) {
            output[cursor++] = value
        }
    }
    return output
}
