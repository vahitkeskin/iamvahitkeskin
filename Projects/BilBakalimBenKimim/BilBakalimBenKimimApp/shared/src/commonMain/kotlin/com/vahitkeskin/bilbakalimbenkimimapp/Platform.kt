package com.vahitkeskin.bilbakalimbenkimimapp

interface Platform {
    val name: String
}

expect fun getPlatform(): Platform
