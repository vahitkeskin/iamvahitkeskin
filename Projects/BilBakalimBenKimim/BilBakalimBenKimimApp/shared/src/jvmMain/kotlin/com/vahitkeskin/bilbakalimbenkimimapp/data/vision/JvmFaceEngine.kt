package com.vahitkeskin.bilbakalimbenkimimapp.data.vision

import ai.onnxruntime.OnnxTensor
import ai.onnxruntime.OrtEnvironment
import ai.onnxruntime.OrtSession
import com.vahitkeskin.bilbakalimbenkimimapp.domain.model.FaceRecognitionDefaults
import java.io.File
import java.nio.FloatBuffer

class JvmRetinaFaceDetector : FaceDetector {
    private val decoder = RetinaFaceDecoder()
    private val environment = OrtEnvironment.getEnvironment()
    private val session: OrtSession by lazy {
        environment.createSession(extractModel("face_detector.onnx", "face_detector.data").absolutePath)
    }

    override suspend fun detect(image: RgbImage): List<RawDetectedFace> {
        val resized = ImageOps.resize(image, 640, 640)
        val input = FloatArray(1 * 3 * 640 * 640)
        var cursor = 0
        val channels = arrayOf(
            { pixel: Int -> resized.red(pixel) / 255f },
            { pixel: Int -> resized.green(pixel) / 255f },
            { pixel: Int -> resized.blue(pixel) / 255f },
        )
        for (channel in channels) {
            for (y in 0 until 640) {
                for (x in 0 until 640) {
                    input[cursor++] = channel(resized.pixel(x, y))
                }
            }
        }
        OnnxTensor.createTensor(environment, FloatBuffer.wrap(input), longArrayOf(1, 3, 640, 640)).use { tensor ->
            session.run(mapOf(session.inputNames.first() to tensor)).use { result ->
                val boxes = flatten(result[0].value)
                val scores = flatten(result[1].value)
                val landmarks = flatten(result[2].value)
                return decoder.decode(
                    bboxRegressions = boxes,
                    classifications = scores,
                    landmarkRegressions = landmarks,
                    detectorHeight = 640,
                    detectorWidth = 640,
                    originalHeight = image.height,
                    originalWidth = image.width,
                )
            }
        }
    }
}

class JvmMobileFaceNetEmbedder : FaceEmbedder {
    override val modelId: String = FaceRecognitionDefaults.MOBILE_FACENET_MODEL_ID
    private val environment = OrtEnvironment.getEnvironment()
    private val session: OrtSession by lazy {
        environment.createSession(extractModel("face_recognizer.onnx", "face_recognizer.data").absolutePath)
    }

    override suspend fun embed(alignedFace: RgbImage): FloatArray {
        val resized = ImageOps.resize(alignedFace, 112, 112)
        val input = nchw(resized)
        val names = session.inputNames.toList()
        OnnxTensor.createTensor(environment, FloatBuffer.wrap(input), longArrayOf(1, 3, 112, 112)).use { first ->
            OnnxTensor.createTensor(environment, FloatBuffer.wrap(input.copyOf()), longArrayOf(1, 3, 112, 112)).use { second ->
                session.run(mapOf(names[0] to first, names[1] to second)).use { result ->
                    val values = flatten(result[0].value)
                    return values.copyOfRange(0, 128)
                }
            }
        }
    }

    private fun nchw(image: RgbImage): FloatArray {
        val output = FloatArray(1 * 3 * 112 * 112)
        var cursor = 0
        val channels = arrayOf(
            { pixel: Int -> image.red(pixel) / 255f },
            { pixel: Int -> image.green(pixel) / 255f },
            { pixel: Int -> image.blue(pixel) / 255f },
        )
        for (channel in channels) {
            for (y in 0 until 112) {
                for (x in 0 until 112) {
                    output[cursor++] = channel(image.pixel(x, y))
                }
            }
        }
        return output
    }
}

private fun extractModel(modelName: String, dataName: String): File {
    val directory = File(System.getProperty("user.home"), ".bilbakalimbenkimim/models").apply { mkdirs() }
    copyResource("models/$modelName", File(directory, modelName))
    copyResource("models/$dataName", File(directory, dataName))
    return File(directory, modelName)
}

private fun copyResource(resourcePath: String, target: File) {
    if (target.exists() && target.length() > 0L) return
    val stream = checkNotNull(JvmRetinaFaceDetector::class.java.classLoader.getResourceAsStream(resourcePath)) {
        "Model bulunamadı: $resourcePath"
    }
    stream.use { input -> target.outputStream().use { output -> input.copyTo(output) } }
}

private fun flatten(value: Any?): FloatArray {
    return when (value) {
        is FloatArray -> value
        is Array<*> -> {
            val nested = value.flatMap { flatten(it).asList() }
            nested.toFloatArray()
        }
        else -> error("Beklenmeyen model çıktısı: ${value?.javaClass}")
    }
}
