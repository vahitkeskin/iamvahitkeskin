package com.vahitkeskin.bilbakalimbenkimimapp.presentation.navigation

sealed interface AppScreen {
    data object Home : AppScreen
    data object Scan : AppScreen
    data object Register : AppScreen
    data object People : AppScreen
}
