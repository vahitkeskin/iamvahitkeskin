package com.vahitkeskin.bilbakalimbenkimimapp

import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.safeContentPadding
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.lifecycle.viewmodel.compose.viewModel
import com.vahitkeskin.bilbakalimbenkimimapp.di.AppContainer
import com.vahitkeskin.bilbakalimbenkimimapp.presentation.home.HomeScreen
import com.vahitkeskin.bilbakalimbenkimimapp.presentation.home.HomeViewModel
import com.vahitkeskin.bilbakalimbenkimimapp.presentation.navigation.AppScreen
import com.vahitkeskin.bilbakalimbenkimimapp.presentation.people.PeopleScreen
import com.vahitkeskin.bilbakalimbenkimimapp.presentation.people.PeopleViewModel
import com.vahitkeskin.bilbakalimbenkimimapp.presentation.register.RegisterScreen
import com.vahitkeskin.bilbakalimbenkimimapp.presentation.register.RegisterViewModel
import com.vahitkeskin.bilbakalimbenkimimapp.presentation.scan.ScanScreen
import com.vahitkeskin.bilbakalimbenkimimapp.presentation.scan.ScanViewModel
import com.vahitkeskin.bilbakalimbenkimimapp.presentation.theme.AppTheme

@Composable
fun App(container: AppContainer = remember { AppContainer() }) {
    AppTheme {
        Surface(
            modifier = Modifier.fillMaxSize(),
            color = MaterialTheme.colorScheme.background,
            contentColor = MaterialTheme.colorScheme.onBackground,
        ) {
        var screen by remember { mutableStateOf<AppScreen>(AppScreen.Home) }
        var scanSession by remember { mutableStateOf(0) }
        var registerSession by remember { mutableStateOf(0) }
        val modifier = Modifier
            .fillMaxSize()
            .safeContentPadding()

        when (screen) {
            AppScreen.Home -> {
                val viewModel = viewModel { HomeViewModel(container.observePeople) }
                androidx.compose.foundation.layout.Box(modifier) {
                    HomeScreen(
                        viewModel = viewModel,
                        onScan = {
                            scanSession += 1
                            screen = AppScreen.Scan
                        },
                        onRegister = {
                            registerSession += 1
                            screen = AppScreen.Register
                        },
                        onPeople = { screen = AppScreen.People },
                    )
                }
            }
            AppScreen.Scan -> {
                val viewModel = viewModel(key = "scan-$scanSession") {
                    ScanViewModel(container.identifyPerson, container.identifyPersonFromUrl)
                }
                androidx.compose.foundation.layout.Box(modifier) {
                    ScanScreen(viewModel = viewModel, onBack = { screen = AppScreen.Home })
                }
            }
            AppScreen.Register -> {
                val viewModel = viewModel(key = "register-$registerSession") {
                    RegisterViewModel(container.registerPerson, container.loadImageFromUrl)
                }
                androidx.compose.foundation.layout.Box(modifier) {
                    RegisterScreen(viewModel = viewModel, onBack = { screen = AppScreen.Home })
                }
            }
            AppScreen.People -> {
                val viewModel = viewModel {
                    PeopleViewModel(container.observePeople, container.deletePerson)
                }
                androidx.compose.foundation.layout.Box(modifier) {
                    PeopleScreen(viewModel = viewModel, onBack = { screen = AppScreen.Home })
                }
            }
        }
        }
    }
}
