package com.vahitkeskin.bilbakalimbenkimimapp.domain.model

sealed class DomainError(message: String) : Exception(message) {
    class InvalidName : DomainError("Kişi adı boş olamaz.")
    class InvalidImage : DomainError("Görsel okunamadı.")
    class InvalidUrl : DomainError("Geçerli bir http veya https adresi gir.")
    class ImageDownloadFailed : DomainError("Web görseli indirilemedi.")
    class FaceNotFound : DomainError("Görselde yüz bulunamadı.")
    class PersonNotFound : DomainError("Kişi bulunamadı.")
    class CameraUnavailable : DomainError("Kamera bu cihazda kullanılamıyor.")
}
