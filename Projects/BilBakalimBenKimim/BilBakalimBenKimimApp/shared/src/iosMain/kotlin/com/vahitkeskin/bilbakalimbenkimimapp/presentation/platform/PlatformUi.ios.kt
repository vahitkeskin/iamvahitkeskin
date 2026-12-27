package com.vahitkeskin.bilbakalimbenkimimapp.presentation.platform

import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.interop.UIKitView
import com.vahitkeskin.bilbakalimbenkimimapp.data.local.toByteArray
import kotlinx.cinterop.ExperimentalForeignApi
import platform.AVFoundation.AVCaptureDevice
import platform.AVFoundation.AVCaptureDeviceInput
import platform.AVFoundation.AVCaptureSession
import platform.AVFoundation.AVCaptureSessionPreset640x480
import platform.AVFoundation.AVCaptureVideoDataOutput
import platform.AVFoundation.AVCaptureVideoDataOutputSampleBufferDelegateProtocol
import platform.AVFoundation.AVCaptureVideoPreviewLayer
import platform.AVFoundation.AVLayerVideoGravityResizeAspectFill
import platform.AVFoundation.AVMediaTypeVideo
import platform.CoreMedia.CMSampleBufferRef
import platform.CoreVideo.CVImageBufferRef
import platform.CoreVideo.CVPixelBufferGetBaseAddress
import platform.CoreVideo.CVPixelBufferGetBytesPerRow
import platform.CoreVideo.CVPixelBufferGetHeight
import platform.CoreVideo.CVPixelBufferGetWidth
import platform.CoreVideo.CVPixelBufferLockBaseAddress
import platform.CoreVideo.CVPixelBufferUnlockBaseAddress
import platform.PhotosUI.PHPickerConfiguration
import platform.PhotosUI.PHPickerResult
import platform.PhotosUI.PHPickerViewController
import platform.PhotosUI.PHPickerViewControllerDelegateProtocol
import platform.UIKit.UIApplication
import platform.UIKit.UIImage
import platform.UIKit.UIImageJPEGRepresentation
import platform.UIKit.UIView
import platform.darwin.DISPATCH_QUEUE_PRIORITY_DEFAULT
import platform.darwin.NSObject
import platform.darwin.dispatch_get_global_queue

@OptIn(ExperimentalForeignApi::class)
@Composable
actual fun CameraPreview(
    modifier: Modifier,
    onFrame: (ByteArray) -> Unit,
) {
    val controller = remember { IosCameraController(onFrame) }
    DisposableEffect(Unit) {
        controller.start()
        onDispose { controller.stop() }
    }
    UIKitView(
        modifier = modifier,
        factory = { controller.previewView },
        update = { controller.layoutPreview() },
    )
}

@Composable
actual fun rememberImagePicker(onPicked: (ByteArray) -> Unit): () -> Unit {
    val picker = remember { IosImagePicker(onPicked) }
    return { picker.present() }
}

actual fun isCameraSupported(): Boolean = true

@OptIn(ExperimentalForeignApi::class)
private class IosCameraController(
    private val onFrame: (ByteArray) -> Unit,
) : NSObject(), AVCaptureVideoDataOutputSampleBufferDelegateProtocol {
    val previewView = UIView()
    private val session = AVCaptureSession()
    private val previewLayer = AVCaptureVideoPreviewLayer(session = session)

    fun start() {
        session.beginConfiguration()
        session.sessionPreset = AVCaptureSessionPreset640x480
        val device = AVCaptureDevice.defaultDeviceWithMediaType(AVMediaTypeVideo)
        if (device != null) {
            val input = AVCaptureDeviceInput.deviceInputWithDevice(device, null) as? AVCaptureDeviceInput
            if (input != null && session.canAddInput(input)) session.addInput(input)
        }
        val output = AVCaptureVideoDataOutput()
        output.setSampleBufferDelegate(this, dispatch_get_global_queue(DISPATCH_QUEUE_PRIORITY_DEFAULT.toLong(), 0u))
        if (session.canAddOutput(output)) session.addOutput(output)
        session.commitConfiguration()
        previewLayer.videoGravity = AVLayerVideoGravityResizeAspectFill
        previewView.layer.addSublayer(previewLayer)
        session.startRunning()
        layoutPreview()
    }

    fun layoutPreview() {
        previewLayer.frame = previewView.bounds
    }

    fun stop() {
        session.stopRunning()
    }

    override fun captureOutput(
        output: platform.AVFoundation.AVCaptureOutput,
        didOutputSampleBuffer: CMSampleBufferRef?,
        fromConnection: platform.AVFoundation.AVCaptureConnection,
    ) {
        val sample = didOutputSampleBuffer ?: return
        val jpeg = sampleBufferToJpeg(sample) ?: return
        onFrame(jpeg)
    }
}

@OptIn(ExperimentalForeignApi::class)
private class IosImagePicker(
    private val onPicked: (ByteArray) -> Unit,
) : NSObject(), PHPickerViewControllerDelegateProtocol {
    fun present() {
        val configuration = PHPickerConfiguration()
        configuration.selectionLimit = 1
        val picker = PHPickerViewController(configuration)
        picker.delegate = this
        val root = UIApplication.sharedApplication.keyWindow?.rootViewController
        root?.presentViewController(picker, true, null)
    }

    override fun picker(picker: PHPickerViewController, didFinishPicking: List<*>) {
        picker.dismissViewControllerAnimated(true, null)
        val result = didFinishPicking.firstOrNull() as? PHPickerResult ?: return
        result.itemProvider.loadDataRepresentationForTypeIdentifier("public.image") { data, _ ->
            val bytes = data?.toByteArray() ?: return@loadDataRepresentationForTypeIdentifier
            onPicked(bytes)
        }
    }
}

@OptIn(ExperimentalForeignApi::class)
private fun sampleBufferToJpeg(sampleBuffer: CMSampleBufferRef): ByteArray? {
    val pixelBuffer: CVImageBufferRef = platform.CoreMedia.CMSampleBufferGetImageBuffer(sampleBuffer) ?: return null
    CVPixelBufferLockBaseAddress(pixelBuffer, 0u)
    val width = CVPixelBufferGetWidth(pixelBuffer).toInt()
    val height = CVPixelBufferGetHeight(pixelBuffer).toInt()
    val bytesPerRow = CVPixelBufferGetBytesPerRow(pixelBuffer).toInt()
    val base = CVPixelBufferGetBaseAddress(pixelBuffer)
    if (base == null) {
        CVPixelBufferUnlockBaseAddress(pixelBuffer, 0u)
        return null
    }
    val colorSpace = platform.CoreGraphics.CGColorSpaceCreateDeviceRGB()
    val context = platform.CoreGraphics.CGBitmapContextCreate(
        data = base,
        width = width.toULong(),
        height = height.toULong(),
        bitsPerComponent = 8u,
        bytesPerRow = bytesPerRow.toULong(),
        space = colorSpace,
        bitmapInfo = platform.CoreGraphics.CGImageAlphaInfo.kCGImageAlphaPremultipliedFirst.value,
    )
    val cgImage = context?.let { platform.CoreGraphics.CGBitmapContextCreateImage(it) }
    CVPixelBufferUnlockBaseAddress(pixelBuffer, 0u)
    val uiImage = cgImage?.let { UIImage.imageWithCGImage(it) } ?: return null
    return UIImageJPEGRepresentation(uiImage, 0.85)?.toByteArray()
}
