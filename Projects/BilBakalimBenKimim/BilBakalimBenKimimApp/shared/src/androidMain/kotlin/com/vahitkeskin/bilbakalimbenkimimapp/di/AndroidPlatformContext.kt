package com.vahitkeskin.bilbakalimbenkimimapp.di

import android.content.Context

object AndroidPlatformContext {
    lateinit var applicationContext: Context
        private set

    fun init(context: Context) {
        applicationContext = context.applicationContext
    }
}
